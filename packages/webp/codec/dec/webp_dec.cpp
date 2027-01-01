#include <memory>
#include <string>
#include "emscripten/bind.h"
#include "emscripten/val.h"
#include "src/webp/decode.h"
#include "src/webp/demux.h"

using namespace emscripten;

int version() {
  return WebPGetDecoderVersion();
}

thread_local const val Uint8ClampedArray = val::global("Uint8ClampedArray");
thread_local const val ImageData = val::global("ImageData");

val toImageData(const uint8_t* rgba, int width, int height) {
  return ImageData.new_(Uint8ClampedArray.new_(typed_memory_view((size_t)width * height * 4, rgba)),
                        width, height);
}

// Returns null if the file is damaged, or the first frame if `first_only` is set
val decodeFrames(const std::string& buffer, bool first_only) {
  WebPData data = {(const uint8_t*)buffer.data(), buffer.size()};
  WebPAnimDecoderOptions options;
  if (!WebPAnimDecoderOptionsInit(&options)) return val::null();
  options.color_mode = MODE_RGBA;

  std::unique_ptr<WebPAnimDecoder, decltype(&WebPAnimDecoderDelete)> decoder(
      WebPAnimDecoderNew(&data, &options), WebPAnimDecoderDelete);
  WebPAnimInfo info;
  if (!decoder || !WebPAnimDecoderGetInfo(decoder.get(), &info)) return val::null();

  val frames = val::array();
  int count = 0;
  int previous_end = 0;
  while (WebPAnimDecoderHasMoreFrames(decoder.get())) {
    uint8_t* rgba;
    int end;
    if (!WebPAnimDecoderGetNext(decoder.get(), &rgba, &end)) return val::null();
    val image_data = toImageData(rgba, info.canvas_width, info.canvas_height);
    if (first_only) return image_data;
    val frame = val::object();
    frame.set("imageData", image_data);
    frame.set("duration", end - previous_end);
    frames.set(count++, frame);
    previous_end = end;
  }
  if (count == 0) return val::null();

  val result = val::object();
  result.set("frames", frames);
  result.set("loopCount", (int)info.loop_count);
  return result;
}

val decode(std::string buffer) {
  const uint8_t* data = (const uint8_t*)buffer.data();
  int width, height;
  std::unique_ptr<uint8_t, decltype(&WebPFree)> rgba(
      WebPDecodeRGBA(data, buffer.size(), &width, &height), WebPFree);
  if (rgba) return toImageData(rgba.get(), width, height);

  // WebPDecodeRGBA doesn't support animations
  WebPBitstreamFeatures features;
  bool is_animation = WebPGetFeatures(data, buffer.size(), &features) == VP8_STATUS_OK &&
                      features.has_animation;
  return is_animation ? decodeFrames(buffer, true) : val::null();
}

// Returns only the size if the image has more than `max_pixels`
val decodeAnimated(std::string buffer, double max_pixels) {
  WebPBitstreamFeatures features;
  if (WebPGetFeatures((const uint8_t*)buffer.data(), buffer.size(), &features) != VP8_STATUS_OK) {
    return val::null();
  }
  if ((double)features.width * features.height > max_pixels) {
    val size = val::object();
    size.set("width", features.width);
    size.set("height", features.height);
    return size;
  }
  return decodeFrames(buffer, false);
}

// Returns 0 if the file is damaged
int countFrames(std::string buffer) {
  WebPData data = {(const uint8_t*)buffer.data(), buffer.size()};
  WebPDemuxer* demuxer = WebPDemux(&data);
  if (!demuxer) return 0;
  int count = WebPDemuxGetI(demuxer, WEBP_FF_FRAME_COUNT);
  WebPDemuxDelete(demuxer);
  return count;
}

EMSCRIPTEN_BINDINGS(my_module) {
  function("decode", &decode);
  function("decodeAnimated", &decodeAnimated);
  function("countFrames", &countFrames);
  function("version", &version);
}
