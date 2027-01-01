CODEC_VERSION = 1.6.0
CODEC_URL = https://github.com/webmproject/libwebp/archive/refs/tags/v$(CODEC_VERSION).tar.gz
CODEC_DIR = node_modules/libwebp
CODEC_BUILD_ROOT := $(CODEC_DIR)/build
CODEC_BASELINE_BUILD_DIR := $(CODEC_BUILD_ROOT)/baseline
CODEC_SIMD_BUILD_DIR := $(CODEC_BUILD_ROOT)/simd
ENVIRONMENT = web,worker

PRE_JS = pre.js
OUT_JS = enc/webp_enc.js enc/webp_enc_simd.js \
	enc/webp_enc_animated.js enc/webp_enc_animated_simd.js \
	dec/webp_dec.js
OUT_WASM := $(OUT_JS:.js=.wasm)

.PHONY: all clean

all: $(OUT_JS)

# Define dependencies for all variations of build artifacts.
enc/webp_enc.js enc/webp_enc_simd.js: enc/webp_enc.o
enc/webp_enc_animated.js enc/webp_enc_animated_simd.js: enc/webp_enc_animated.o
dec/webp_dec.js: dec/webp_dec.o
enc/webp_enc.o enc/webp_enc_animated.o: enc/webp_config.inc
# Animations need these two. Keep them before libwebp.a in the link order.
dec/webp_dec.js: $(CODEC_BASELINE_BUILD_DIR)/libwebpdemux.a
enc/webp_enc_animated.js: $(CODEC_BASELINE_BUILD_DIR)/libwebpmux.a
enc/webp_enc_animated_simd.js: $(CODEC_SIMD_BUILD_DIR)/libwebpmux.a
enc/webp_enc.js enc/webp_enc_animated.js dec/webp_dec.js: $(CODEC_BASELINE_BUILD_DIR)/libwebp.a
enc/webp_enc_simd.js enc/webp_enc_animated_simd.js: $(CODEC_SIMD_BUILD_DIR)/libwebp.a
# The encoders need libsharpyuv, a separate library since libwebp 1.3.0.
# Keep it after libwebp.a in the link order.
enc/webp_enc.js enc/webp_enc_animated.js: $(CODEC_BASELINE_BUILD_DIR)/libsharpyuv.a
enc/webp_enc_simd.js enc/webp_enc_animated_simd.js: $(CODEC_SIMD_BUILD_DIR)/libsharpyuv.a

$(OUT_JS):
	$(LD) \
		$(LDFLAGS) \
		--pre-js $(PRE_JS) \
		--bind \
		-s ENVIRONMENT=$(ENVIRONMENT) \
		-s EXPORT_ES6=1 \
		-s DYNAMIC_EXECUTION=0 \
		-s MODULARIZE=1 \
		-o $@ \
		$+

%.o: %.cpp $(CODEC_DIR)/CMakeLists.txt
	$(CXX) -c \
		$(CXXFLAGS) \
		-I $(CODEC_DIR) \
		-o $@ \
		$<

# One CMake invocation produces all the archives.
%/libwebp.a %/libsharpyuv.a %/libwebpmux.a %/libwebpdemux.a: %/Makefile
	$(MAKE) -C $(@D)

# Enable SIMD on a SIMD build. libwebp 1.6.0 needs help to pick the right extensions:
# - WEBP_HAVE_SSE2: its CMake check skips SSE2 on Emscripten. Remove this once a
#   release includes https://github.com/webmproject/libwebp/commit/453a18c4
# - -U__AVX2__: the AVX2 sources don't compile with Emscripten 4.0.16, and libwebp
#   doesn't use them in wasm builds.
# - DONT_USE_COMBINED_SHANNON_ENTROPY_SSE2_FUNC: the SSE2 version is slower than
#   the C one in wasm. Check if lossless still needs this when updating libwebp.
# Emscripten 5.0.4+ also needs -DEMSCRIPTEN here, or libwebp builds without
# errors but doesn't use any of its SIMD code.
SIMD_CFLAGS = -msimd128 -msse4.1 -DWEBP_HAVE_SSE2 -U__AVX2__ \
	-DDONT_USE_COMBINED_SHANNON_ENTROPY_SSE2_FUNC
$(CODEC_SIMD_BUILD_DIR)/Makefile: CMAKE_FLAGS+=-DWEBP_ENABLE_SIMD=1 -DCMAKE_C_FLAGS="$(CFLAGS) $(SIMD_CFLAGS)"

%/Makefile: $(CODEC_DIR)/CMakeLists.txt
	emcmake cmake \
		$(CMAKE_FLAGS) \
		-DWEBP_USE_THREAD=0 \
		-DWEBP_BUILD_ANIM_UTILS=0 \
		-DWEBP_BUILD_CWEBP=0 \
		-DWEBP_BUILD_DWEBP=0 \
		-DWEBP_BUILD_GIF2WEBP=0 \
		-DWEBP_BUILD_IMG2WEBP=0 \
		-DWEBP_BUILD_VWEBP=0 \
		-DWEBP_BUILD_WEBPINFO=0 \
		-DWEBP_BUILD_WEBPMUX=0 \
		-DWEBP_BUILD_EXTRAS=0 \
		-B $(@D) \
		$(<D)

$(CODEC_DIR)/CMakeLists.txt:
	mkdir -p $(CODEC_DIR)
	curl -sL $(CODEC_URL) | tar xz --strip 1 -C $(CODEC_DIR)

clean:
	$(RM) $(OUT_JS) $(OUT_WASM)
	$(MAKE) -C $(CODEC_BASELINE_BUILD_DIR) clean
	$(MAKE) -C $(CODEC_SIMD_BUILD_DIR) clean
