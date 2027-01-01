#include <emscripten/bind.h>
#include <emscripten/val.h>
#include <limits.h>
#include <math.h>
#include <string>
#include "src/webp/encode.h"
#include "src/webp/mux.h"

using namespace emscripten;

int version() {
  return WebPGetEncoderVersion();
}

thread_local const val Uint8Array = val::global("Uint8Array");

bool addFrame(WebPAnimEncoder* encoder,
              const std::string& rgba,
              int width,
              int height,
              int start,
              const WebPConfig& config) {
  WebPPicture pic;
  if (!WebPPictureInit(&pic)) return false;
  // WebPAnimEncoder compares frames in ARGB
  pic.use_argb = 1;
  pic.width = width;
  pic.height = height;
  bool ok = WebPPictureImportRGBA(&pic, (const uint8_t*)rgba.data(), width * 4) &&
            WebPAnimEncoderAdd(encoder, &pic, start, &config);
  WebPPictureFree(&pic);
  return ok;
}

// The caller checks that all frames have this width and height
val encodeAnimated(val frames, int width, int height, int loop_count, WebPConfig config) {
  WebPAnimEncoderOptions options;
  if (!WebPAnimEncoderOptionsInit(&options)) return val::null();
  options.anim_params.loop_count = loop_count;
  WebPAnimEncoder* encoder = WebPAnimEncoderNew(width, height, &options);
  if (!encoder) return val::null();

  bool ok = true;
  // Rounding the start times, not the durations, keeps the total time right
  double time = 0;
  int count = frames["length"].as<int>();
  for (int i = 0; ok && i < count; i++) {
    val frame = frames[i];
    ok = addFrame(encoder, frame["imageData"]["data"].as<std::string>(), width, height,
                  (int)round(time), config);
    time += frame["duration"].as<double>();
    ok = ok && time < INT_MAX;
  }

  WebPData output;
  WebPDataInit(&output);
  // The empty frame marks where the last one ends
  ok = ok && WebPAnimEncoderAdd(encoder, nullptr, (int)round(time), nullptr) &&
       WebPAnimEncoderAssemble(encoder, &output);
  val js_result = ok ? Uint8Array.new_(typed_memory_view(output.size, output.bytes)) : val::null();
  WebPDataClear(&output);
  WebPAnimEncoderDelete(encoder);
  return js_result;
}

EMSCRIPTEN_BINDINGS(my_module) {
#include "webp_config.inc"

  function("version", &version);
  function("encodeAnimated", &encodeAnimated);
}
