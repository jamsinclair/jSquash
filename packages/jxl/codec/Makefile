# libjxl v0.13.0
export LIBJXL_URL = https://github.com/libjxl/libjxl.git
export LIBJXL_COMMIT = 5a7da83447212fe4900fc29ce97430b881caa67e

export BUILD_DIR = node_modules/build
export LIBJXL_DIR = node_modules/libjxl
SOURCES = $(LIBJXL_DIR)/.fetched

# The decoder only returns pixels. It skips the code that rebuilds JPEG files
# and reads metadata, which saves about 60 KB with brotli.
DEC_CMAKE_FLAGS = -DJPEGXL_ENABLE_TRANSCODE_JPEG=0 -DJPEGXL_ENABLE_BOXES=0

OUTPUTS = \
	enc/jxl_enc.js \
	enc/jxl_enc_simd.js \
	enc/jxl_enc_mt_simd.js \
	dec/jxl_dec.js \
	dec/jxl_dec_simd.js

.PHONY: all clean

all: $(OUTPUTS)

enc/jxl_enc.js: enc/jxl_enc.cpp $(SOURCES)
	$(MAKE) -f build.Makefile OUT_JS=$@ OUT_CPP=$<

enc/jxl_enc_simd.js: enc/jxl_enc.cpp $(SOURCES)
	$(MAKE) -f build.Makefile OUT_JS=$@ OUT_CPP=$< SIMD=1

enc/jxl_enc_mt_simd.js: enc/jxl_enc.cpp threads.js $(SOURCES)
	$(MAKE) -f build.Makefile OUT_JS=$@ OUT_CPP=$< SIMD=1 THREADS=1

# -Os makes this build four times slower on lossy images, but not the SIMD one
dec/jxl_dec.js: dec/jxl_dec.cpp $(SOURCES)
	$(MAKE) -f build.Makefile OUT_JS=$@ OUT_CPP=$< CMAKE_FLAGS="$(DEC_CMAKE_FLAGS)"

dec/jxl_dec_simd.js: dec/jxl_dec.cpp $(SOURCES)
	$(MAKE) -f build.Makefile OUT_JS=$@ OUT_CPP=$< SIMD=1 \
		BUILD_FLAGS=-Os CMAKE_FLAGS="$(DEC_CMAKE_FLAGS)"

$(LIBJXL_DIR)/.fetched:
	git init $(@D)
	git -C $(@D) fetch --depth 1 $(LIBJXL_URL) $(LIBJXL_COMMIT)
	git -C $(@D) checkout FETCH_HEAD
	git -C $(@D) submodule update --init --depth 1 \
		third_party/brotli third_party/highway third_party/skcms
	touch $@

clean:
	$(RM) $(OUTPUTS) $(OUTPUTS:.js=.wasm)
	$(RM) -r $(BUILD_DIR)
