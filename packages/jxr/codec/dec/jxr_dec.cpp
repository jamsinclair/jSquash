#include <algorithm>
#include <cmath>
#include <cstdint>
#include <cstdlib>
#include <cstring>
#include <memory>
#include <string>
#include <vector>

#include <emscripten/bind.h>
#include <emscripten/val.h>

#include "JXRGlue.h"

// jxrlib defines these as macros
#undef min
#undef max

using namespace emscripten;

thread_local const val Uint8ClampedArray = val::global("Uint8ClampedArray");
thread_local const val Float32Array = val::global("Float32Array");
thread_local const val ImageData = val::global("ImageData");

namespace {

struct FreeDeleter {
  void operator()(uint8_t* ptr) const { std::free(ptr); }
};
using Buffer = std::unique_ptr<uint8_t, FreeDeleter>;

// Returns null when there isn't enough memory, where std::vector would abort
Buffer allocate(size_t size) {
  return Buffer(static_cast<uint8_t*>(std::calloc(size, 1)));
}

// PKImageDecode_Create_WMP leaves the stream for us to close
struct Decoder {
  WMPStream* stream = nullptr;
  PKImageDecode* decoder = nullptr;

  ~Decoder() {
    if (decoder) decoder->Release(&decoder);
    if (stream) stream->Close(&stream);
  }
};

struct Format {
  BITDEPTH_BITS depth;
  size_t bits_per_pixel;
  bool gray;
  bool bgr;
  bool alpha;
  bool premultiplied;
  bool rgbe;
  bool black_is_one;

  // Float and fixed point pixels hold linear light, where 1.0 is SDR white and
  // HDR images go above it. Other pixels are ready to display.
  bool linear() const {
    return rgbe || depth == BD_16S || depth == BD_16F || depth == BD_32S ||
           depth == BD_32F;
  }
};

bool get_format(PKImageDecode* decoder, Format& format) {
  PKPixelInfo info;
  info.pGUIDPixFmt = &decoder->guidPixFormat;
  if (PixelFormatLookup(&info, LOOKUP_FORWARD)) return false;

  // The container and the image data inside it each state a format. We size the
  // buffer from the first and jxrlib writes the second, so they have to match.
  const CWMImageInfo& image = decoder->WMP.wmiI;
  if (image.cfColorFormat != info.cfColorFormat ||
      image.bdBitDepth != info.bdBitDepth) {
    return false;
  }

  // Leaves out CMYK, YUV and images with other kinds of channels
  if (info.cfColorFormat != Y_ONLY && info.cfColorFormat != CF_RGB &&
      info.cfColorFormat != CF_RGBE) {
    return false;
  }

  format.depth = info.bdBitDepth;
  format.bits_per_pixel = info.cbitUnit;
  format.gray = info.cfColorFormat == Y_ONLY;
  format.bgr = info.grBit & PK_pixfmtBGR;
  format.alpha = info.grBit & PK_pixfmtHasAlpha;
  format.premultiplied = info.grBit & PK_pixfmtPreMul;
  format.rgbe = info.cfColorFormat == CF_RGBE;
  format.black_is_one = decoder->WMP.wmiSCP.bBlackWhite;
  return true;
}

template <typename T>
T read(const uint8_t* ptr, size_t index = 0) {
  T value;
  std::memcpy(&value, ptr + index * sizeof(T), sizeof(T));
  return value;
}

struct Color {
  float r, g, b, a;
};

float half_to_float(uint16_t half) {
  const int exponent = (half >> 10) & 0x1f;
  const int mantissa = half & 0x3ff;
  float value;
  if (exponent == 0x1f) {
    value = mantissa ? NAN : INFINITY;
  } else if (exponent == 0) {
    value = std::ldexp(static_cast<float>(mantissa), -24);
  } else {
    value = std::ldexp(static_cast<float>(mantissa | 0x400), exponent - 25);
  }
  return half & 0x8000 ? -value : value;
}

// Integers become 0 to 1. Fixed point and float pixels keep their value.
float read_channel(const uint8_t* pixel, size_t channel, BITDEPTH_BITS depth) {
  switch (depth) {
    case BD_16:
      return read<uint16_t>(pixel, channel) / 65535.0f;
    case BD_16S:
      return read<int16_t>(pixel, channel) / static_cast<float>(1 << 13);
    case BD_16F:
      return half_to_float(read<uint16_t>(pixel, channel));
    case BD_32S:
      return read<int32_t>(pixel, channel) / static_cast<float>(1 << 24);
    case BD_32F:
      return read<float>(pixel, channel);
    default:
      return pixel[channel] / 255.0f;
  }
}

float read_bits(uint32_t value, int shift, int bits) {
  const uint32_t max = (1 << bits) - 1;
  return ((value >> shift) & max) / static_cast<float>(max);
}

Color read_pixel(const uint8_t* row, size_t x, const Format& format) {
  const uint8_t* pixel = row + x * format.bits_per_pixel / 8;

  if (format.rgbe) {
    const float scale = pixel[3] ? std::ldexp(1.0f, pixel[3] - 136) : 0.0f;
    return {pixel[0] * scale, pixel[1] * scale, pixel[2] * scale, 1.0f};
  }

  switch (format.depth) {
    case BD_1: {
      const bool bit = (*pixel >> (7 - x % 8)) & 1;
      const float gray = bit != format.black_is_one ? 1.0f : 0.0f;
      return {gray, gray, gray, 1.0f};
    }
    case BD_5: {
      const uint32_t value = read<uint16_t>(pixel);
      return {read_bits(value, 10, 5), read_bits(value, 5, 5),
              read_bits(value, 0, 5), 1.0f};
    }
    case BD_565: {
      const uint32_t value = read<uint16_t>(pixel);
      return {read_bits(value, 11, 5), read_bits(value, 5, 6),
              read_bits(value, 0, 5), 1.0f};
    }
    case BD_10: {
      const uint32_t value = read<uint32_t>(pixel);
      return {read_bits(value, 20, 10), read_bits(value, 10, 10),
              read_bits(value, 0, 10), 1.0f};
    }
    default:
      break;
  }

  if (format.gray) {
    const float gray = read_channel(pixel, 0, format.depth);
    return {gray, gray, gray, 1.0f};
  }

  Color color = {read_channel(pixel, format.bgr ? 2 : 0, format.depth),
                 read_channel(pixel, 1, format.depth),
                 read_channel(pixel, format.bgr ? 0 : 2, format.depth), 1.0f};
  if (format.alpha) {
    color.a = read_channel(pixel, 3, format.depth);
    if (format.premultiplied && color.a > 0.0f) {
      color.r /= color.a;
      color.g /= color.a;
      color.b /= color.a;
    }
  }
  return color;
}

// Files can hold NaN, infinity and negative values. NaN becomes 0, as the
// comparison is false for it. 65504 is the largest half float.
float clean(float value) {
  return value > 0.0f ? std::min(value, 65504.0f) : 0.0f;
}

Color clean(const Color& color) {
  return {clean(color.r), clean(color.g), clean(color.b), clean(color.a)};
}

float luminance(const Color& color) {
  return color.r * 0.2126f + color.g * 0.7152f + color.b * 0.0722f;
}

// The 99th percentile of luminance, from a sample of the pixels
float find_white(const uint8_t* pixels, size_t count, const Format& format) {
  const size_t step = std::max<size_t>(1, count / 16384);
  const size_t pixel_bytes = format.bits_per_pixel / 8;
  std::vector<float> samples;
  samples.reserve(count / step + 1);
  for (size_t i = 0; i < count; i += step) {
    const uint8_t* pixel = pixels + i * pixel_bytes;
    samples.push_back(luminance(clean(read_pixel(pixel, 0, format))));
  }
  const auto white = samples.begin() + (samples.size() - 1) * 99 / 100;
  std::nth_element(samples.begin(), white, samples.end());
  return *white;
}

// Extended Reinhard. It darkens the image so that `white` becomes 1.0.
void tone_map(Color& color, float white) {
  const float light = luminance(color);
  const float scale = (1.0f + light / (white * white)) / (1.0f + light);
  color.r *= scale;
  color.g *= scale;
  color.b *= scale;
}

float to_srgb(float value) {
  return value <= 0.0031308f
             ? value * 12.92f
             : 1.055f * std::pow(value, 1.0f / 2.4f) - 0.055f;
}

float to_linear(float value) {
  return value <= 0.04045f ? value / 12.92f
                           : std::pow((value + 0.055f) / 1.055f, 2.4f);
}

uint8_t to_byte(float value) {
  return std::min(value, 1.0f) * 255.0f + 0.5f;
}

// Some HDR screenshots have an alpha channel that is 0 everywhere
bool has_visible_pixel(const uint8_t* pixels, size_t count,
                       const Format& format) {
  const size_t pixel_bytes = format.bits_per_pixel / 8;
  for (size_t i = 0; i < count; i++) {
    if (read_channel(pixels + i * pixel_bytes, 3, format.depth) > 0.0f) {
      return true;
    }
  }
  return false;
}

// Where each pixel goes when the file says to flip or rotate the image
struct Placement {
  size_t width, height;
  bool rotate, flip_x, flip_y;

  Placement(size_t width, size_t height, ORIENTATION orientation)
      : width(width),
        height(height),
        rotate(orientation >= O_RCW),
        flip_x(orientation == O_FLIPH || orientation == O_FLIPVH ||
               orientation == O_RCW_FLIPV || orientation == O_RCW_FLIPVH),
        flip_y(orientation == O_FLIPV || orientation == O_FLIPVH ||
               orientation == O_RCW || orientation == O_RCW_FLIPV) {}

  size_t index(size_t x, size_t y) const {
    if (flip_x) x = width - 1 - x;
    if (flip_y) y = height - 1 - y;
    return rotate ? x * height + y : y * width + x;
  }
};

}  // namespace

// A bit depth of 32 returns linear floats. Anything else returns 8-bit sRGB.
val decode(std::string image, int bit_depth) {
  Decoder handle;
  if (CreateWS_Memory(&handle.stream, image.data(), image.size()) ||
      PKImageDecode_Create_WMP(&handle.decoder)) {
    return val::null();
  }
  PKImageDecode* decoder = handle.decoder;
  if (decoder->Initialize(decoder, handle.stream)) return val::null();

  Format format;
  if (!get_format(decoder, format)) return val::null();

  // jxrlib leaves the alpha channel empty unless we ask for it
  decoder->WMP.wmiSCP.uAlphaMode = format.alpha ? 2 : 0;

  // jxrlib can't rotate while it decodes row by row, so we do it below
  const ORIENTATION orientation = decoder->WMP.wmiI.oOrientation;
  decoder->WMP.wmiI.oOrientation = O_NONE;

  const size_t width = decoder->uWidth;
  const size_t height = decoder->uHeight;
  const uint64_t row_bytes =
      (static_cast<uint64_t>(width) * format.bits_per_pixel + 7) / 8;
  const bool as_float = bit_depth == 32;
  const size_t output_pixel_bytes = as_float ? sizeof(Color) : 4;
  const uint64_t output_bytes =
      static_cast<uint64_t>(width) * height * output_pixel_bytes;
  const uint64_t decoded_bytes = std::max(row_bytes * height, output_bytes);
  if (decoded_bytes == 0 || decoded_bytes > INT32_MAX) return val::null();

  Buffer decoded = allocate(decoded_bytes);
  if (!decoded) return val::null();
  const PKRect rect = {0, 0, static_cast<I32>(width),
                       static_cast<I32>(height)};
  if (decoder->Copy(decoder, &rect, decoded.get(), row_bytes)) {
    return val::null();
  }

  // Large images use a lot of memory, so write the output over the decoded
  // pixels when we can
  Buffer rotated;
  if (orientation != O_NONE) {
    rotated = allocate(output_bytes);
    if (!rotated) return val::null();
  }
  const uint8_t* source = decoded.get();
  uint8_t* output = rotated ? rotated.get() : decoded.get();

  const size_t count = width * height;
  const bool linear = format.linear();
  const float white =
      linear && !as_float ? find_white(source, count, format) : 1.0f;
  if (linear && format.alpha && !has_visible_pixel(source, count, format)) {
    format.alpha = false;
  }

  const Placement placement(width, height, orientation);
  // Go backwards when the output pixels are larger, so that they don't overwrite
  // pixels we have yet to read
  const bool backwards = format.bits_per_pixel < output_pixel_bytes * 8;
  for (size_t i = 0; i < count; i++) {
    const size_t position = backwards ? count - 1 - i : i;
    const size_t x = position % width;
    const size_t y = position / width;
    uint8_t* target = output + placement.index(x, y) * output_pixel_bytes;
    Color color = read_pixel(source + y * row_bytes, x, format);

    if (as_float) {
      if (!linear) {
        color.r = to_linear(color.r);
        color.g = to_linear(color.g);
        color.b = to_linear(color.b);
      }
      std::memcpy(target, &color, sizeof(color));
      continue;
    }

    if (linear) {
      color = clean(color);
      if (white > 1.0f) tone_map(color, white);
      color.r = to_srgb(color.r);
      color.g = to_srgb(color.g);
      color.b = to_srgb(color.b);
    }
    const uint8_t bytes[] = {to_byte(color.r), to_byte(color.g),
                             to_byte(color.b), to_byte(color.a)};
    std::memcpy(target, bytes, sizeof(bytes));
  }

  const size_t output_width = placement.rotate ? height : width;
  const size_t output_height = placement.rotate ? width : height;
  if (as_float) {
    val result = val::object();
    result.set("data", Float32Array.new_(typed_memory_view(
                           count * 4, reinterpret_cast<float*>(output))));
    result.set("width", output_width);
    result.set("height", output_height);
    return result;
  }
  return ImageData.new_(
      Uint8ClampedArray.new_(typed_memory_view(count * 4, output)),
      output_width, output_height);
}

EMSCRIPTEN_BINDINGS(my_module) {
  function("decode", &decode);
}
