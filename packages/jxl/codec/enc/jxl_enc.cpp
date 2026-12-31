#include <emscripten/bind.h>
#include <emscripten/val.h>

#include <jxl/encode.h>
#include <jxl/encode_cxx.h>
#ifdef __EMSCRIPTEN_PTHREADS__
#include <jxl/thread_parallel_runner.h>
#endif

#include <string>
#include <vector>

using namespace emscripten;

thread_local const val Uint8Array = val::global("Uint8Array");

struct JXLOptions {
  int effort;
  float quality;
  bool progressive;
  int epf;
  bool lossyPalette;
  int decodingSpeedTier;
  float photonNoiseIso;
  bool lossyModular;
};

#define EXPECT_SUCCESS(a)      \
  if ((a) != JXL_ENC_SUCCESS) { \
    return val::null();        \
  }

#ifdef __EMSCRIPTEN_PTHREADS__
// Every encode uses the same threads. Stopping them after each one could leave
// the next encode waiting for workers that haven't returned to the pool.
void* GetRunner() {
  static void* runner = JxlThreadParallelRunnerCreate(
      nullptr, JxlThreadParallelRunnerDefaultNumWorkerThreads());
  return runner;
}
#endif

val encode(std::string image, int width, int height, JXLOptions options) {
  auto encoder = JxlEncoderMake(nullptr);
#ifdef __EMSCRIPTEN_PTHREADS__
  EXPECT_SUCCESS(JxlEncoderSetParallelRunner(encoder.get(), JxlThreadParallelRunner, GetRunner()));
#endif

  const bool lossless = options.quality >= 100;
  const bool modular = lossless || options.lossyModular || options.lossyPalette;

  JxlBasicInfo info;
  JxlEncoderInitBasicInfo(&info);
  info.xsize = width;
  info.ysize = height;
  info.bits_per_sample = 8;
  info.num_extra_channels = 1;
  info.alpha_bits = 8;
  // Lossless needs the original colors. Lossy uses JPEG XL's own color space.
  info.uses_original_profile = lossless;
  EXPECT_SUCCESS(JxlEncoderSetBasicInfo(encoder.get(), &info));

  JxlColorEncoding color;
  JxlColorEncodingSetToSRGB(&color, /*is_gray=*/JXL_FALSE);
  EXPECT_SUCCESS(JxlEncoderSetColorEncoding(encoder.get(), &color));

  JxlEncoderFrameSettings* settings = JxlEncoderFrameSettingsCreate(encoder.get(), nullptr);
  auto set = [settings](JxlEncoderFrameSettingId id, int64_t value) {
    return JxlEncoderFrameSettingsSetOption(settings, id, value);
  };

  EXPECT_SUCCESS(set(JXL_ENC_FRAME_SETTING_EFFORT, options.effort));
  EXPECT_SUCCESS(set(JXL_ENC_FRAME_SETTING_EPF, options.epf));
  EXPECT_SUCCESS(set(JXL_ENC_FRAME_SETTING_DECODING_SPEED, options.decodingSpeedTier));
  EXPECT_SUCCESS(JxlEncoderFrameSettingsSetFloatOption(
      settings, JXL_ENC_FRAME_SETTING_PHOTON_NOISE, options.photonNoiseIso));
  // Turn off streaming. It skips the search for repeated shapes, such as
  // letters, and makes some screenshots more than twice as large.
  EXPECT_SUCCESS(set(JXL_ENC_FRAME_SETTING_BUFFERING, 0));
  // At low quality, libjxl halves the image size by default. That blurs alpha.
  EXPECT_SUCCESS(set(JXL_ENC_FRAME_SETTING_RESAMPLING, 1));

  if (lossless) {
    EXPECT_SUCCESS(JxlEncoderSetFrameLossless(settings, JXL_TRUE));
  } else {
    EXPECT_SUCCESS(
        JxlEncoderSetFrameDistance(settings, JxlEncoderDistanceFromQuality(options.quality)));
    // Keep alpha lossless
    EXPECT_SUCCESS(JxlEncoderSetExtraChannelDistance(settings, 0, 0));
    if (modular) {
      EXPECT_SUCCESS(set(JXL_ENC_FRAME_SETTING_MODULAR, 1));
    }
  }

  if (options.lossyPalette) {
    EXPECT_SUCCESS(set(JXL_ENC_FRAME_SETTING_LOSSY_PALETTE, 1));
    EXPECT_SUCCESS(set(JXL_ENC_FRAME_SETTING_PALETTE_COLORS, 0));
    EXPECT_SUCCESS(set(JXL_ENC_FRAME_SETTING_MODULAR_PREDICTOR, 0));
    EXPECT_SUCCESS(set(JXL_ENC_FRAME_SETTING_RESPONSIVE, 0));
  }

  if (options.progressive) {
    EXPECT_SUCCESS(set(JXL_ENC_FRAME_SETTING_RESPONSIVE, 1));
    EXPECT_SUCCESS(set(JXL_ENC_FRAME_SETTING_QPROGRESSIVE_AC, 1));
    if (!modular) {
      EXPECT_SUCCESS(set(JXL_ENC_FRAME_SETTING_PROGRESSIVE_DC, 1));
    }
  }

  const JxlPixelFormat format = {4, JXL_TYPE_UINT8, JXL_NATIVE_ENDIAN, 0};
  EXPECT_SUCCESS(JxlEncoderAddImageFrame(settings, &format, image.data(), image.size()));
  JxlEncoderCloseInput(encoder.get());

  std::vector<uint8_t> output(1 << 16);
  uint8_t* next_out = output.data();
  size_t avail_out = output.size();
  JxlEncoderStatus status;
  while ((status = JxlEncoderProcessOutput(encoder.get(), &next_out, &avail_out)) ==
         JXL_ENC_NEED_MORE_OUTPUT) {
    const size_t written = next_out - output.data();
    output.resize(output.size() * 2);
    next_out = output.data() + written;
    avail_out = output.size() - written;
  }
  EXPECT_SUCCESS(status);

  const size_t written = next_out - output.data();
  return Uint8Array.new_(typed_memory_view(written, output.data()));
}

EMSCRIPTEN_BINDINGS(my_module) {
  value_object<JXLOptions>("JXLOptions")
      .field("effort", &JXLOptions::effort)
      .field("quality", &JXLOptions::quality)
      .field("progressive", &JXLOptions::progressive)
      .field("lossyPalette", &JXLOptions::lossyPalette)
      .field("decodingSpeedTier", &JXLOptions::decodingSpeedTier)
      .field("photonNoiseIso", &JXLOptions::photonNoiseIso)
      .field("lossyModular", &JXLOptions::lossyModular)
      .field("epf", &JXLOptions::epf);

  function("encode", &encode);
}
