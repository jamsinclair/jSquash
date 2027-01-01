/**
 * Lossless JPEG optimiser, in the spirit of mozjpeg's jpegtran.
 *
 * It reads the existing DCT coefficients and re-encodes them with optimised
 * Huffman tables and (optionally) progressive scans. No pixels are decoded, so
 * the output is mathematically lossless: re-running a decoder on the result
 * gives the same pixels as the input. This is the only operation here; it does
 * not expose any lossy path, and it only handles untrusted JPEG input that the
 * caller already holds.
 */
#include <emscripten/bind.h>
#include <emscripten/val.h>
#include <stdlib.h>
#include <string.h>
#include "config.h"
#include "jpeglib.h"

using namespace emscripten;

struct MozJpegOptimiseOptions {
  bool progressive;
  int copy_markers;  // 0 = strip all, 1 = ICC only, 2 = all
};

thread_local const val Uint8Array = val::global("Uint8Array");

// Ask the decoder to keep the markers we intend to copy to the output.
static void save_markers(j_decompress_ptr src, int copy_markers) {
  if (copy_markers == 1) {
    jpeg_save_markers(src, JPEG_APP0 + 2, 0xFFFF);  // ICC profile lives in APP2
  } else if (copy_markers == 2) {
    jpeg_save_markers(src, JPEG_COM, 0xFFFF);
    for (int m = 0; m < 16; m++) {
      jpeg_save_markers(src, JPEG_APP0 + m, 0xFFFF);
    }
  }
}

// Copy saved markers to the output, minus the ones libjpeg writes itself.
static void write_markers(j_decompress_ptr src, j_compress_ptr dst) {
  for (jpeg_saved_marker_ptr marker = src->marker_list; marker;
       marker = marker->next) {
    if (dst->write_JFIF_header && marker->marker == JPEG_APP0 &&
        marker->data_length >= 5 && memcmp(marker->data, "JFIF", 5) == 0) {
      continue;
    }
    if (dst->write_Adobe_marker && marker->marker == JPEG_APP0 + 14 &&
        marker->data_length >= 5 && memcmp(marker->data, "Adobe", 5) == 0) {
      continue;
    }
    jpeg_write_marker(dst, marker->marker, marker->data, marker->data_length);
  }
}

val optimise(std::string image_in, MozJpegOptimiseOptions opts) {
  jpeg_decompress_struct srcinfo;
  jpeg_compress_struct dstinfo;
  jpeg_error_mgr srcerr, dsterr;

  srcinfo.err = jpeg_std_error(&srcerr);
  jpeg_create_decompress(&srcinfo);
  dstinfo.err = jpeg_std_error(&dsterr);
  jpeg_create_compress(&dstinfo);

  jpeg_mem_src(&srcinfo, (const unsigned char*)image_in.c_str(), image_in.size());
  save_markers(&srcinfo, opts.copy_markers);
  jpeg_read_header(&srcinfo, TRUE);

  // Read coefficients only. No IDCT/FDCT runs, so nothing is requantised.
  jvirt_barray_ptr* coef_arrays = jpeg_read_coefficients(&srcinfo);
  jpeg_copy_critical_parameters(&srcinfo, &dstinfo);

  // Pin the DC scan optimisation mode so the output does not silently change
  // with the mozjpeg version's default. 1 matches mozjpeg 3.3.1's default.
  jpeg_c_set_int_param(&dstinfo, JINT_DC_SCAN_OPT_MODE, 1);
  dstinfo.optimize_coding = TRUE;

  if (opts.progressive) {
    jpeg_simple_progression(&dstinfo);
  } else {
    dstinfo.num_scans = 0;
    dstinfo.scan_info = NULL;
  }

  unsigned char* output = nullptr;
  unsigned long size = 0;
  jpeg_mem_dest(&dstinfo, &output, &size);

  jpeg_write_coefficients(&dstinfo, coef_arrays);
  write_markers(&srcinfo, &dstinfo);
  jpeg_finish_compress(&dstinfo);

  val result = Uint8Array.new_(typed_memory_view(size, output));

  jpeg_destroy_compress(&dstinfo);
  jpeg_finish_decompress(&srcinfo);
  jpeg_destroy_decompress(&srcinfo);
  free(output);

  return result;
}

EMSCRIPTEN_BINDINGS(mozjpeg_opt) {
  value_object<MozJpegOptimiseOptions>("MozJpegOptimiseOptions")
      .field("progressive", &MozJpegOptimiseOptions::progressive)
      .field("copy_markers", &MozJpegOptimiseOptions::copy_markers);

  function("optimise", &optimise);
}
