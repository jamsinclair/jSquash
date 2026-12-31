# The encoder and decoder use different libavif versions
LIBAVIF_ENC_URL = https://github.com/AOMediaCodec/libavif/archive/refs/tags/v1.0.1.tar.gz
LIBAVIF_DEC_URL = https://github.com/AOMediaCodec/libavif/archive/refs/tags/v1.4.2.tar.gz

# The encoder uses libaom from https://aomedia.googlesource.com/aom
LIBAOM_URL = https://aomedia.googlesource.com/aom/+archive/v3.7.0.tar.gz

# The decoder uses dav1d from https://code.videolan.org/videolan/dav1d
DAV1D_URL = https://downloads.videolan.org/pub/videolan/dav1d/1.6.0/dav1d-1.6.0.tar.xz

# We must build libsharpyuv from a specific libwebp commit
# See ext/libsharpyuv.cmd in libavif 1.0.1 for more detail
LIBWEBP_URL = https://chromium.googlesource.com/webm/libwebp/+archive/e2c85878f6a33f29948b43d3492d9cdaf801aa54.tar.gz

export BUILD_DIR = node_modules/build
export LIBAVIF_ENC_DIR = node_modules/libavif-enc
export LIBAVIF_DEC_DIR = node_modules/libavif-dec
export LIBAOM_DIR = node_modules/libaom
export DAV1D_DIR = node_modules/dav1d
export LIBWEBP_DIR = node_modules/libwebp

ENC_SOURCES = $(LIBAVIF_ENC_DIR)/.extracted $(LIBAOM_DIR)/.c-only $(LIBWEBP_DIR)/.extracted
DEC_SOURCES = $(LIBAVIF_DEC_DIR)/.extracted $(DAV1D_DIR)/.extracted

# libaom's NEON code, compiled to wasm SIMD.
# Don't add -sSUPPORT_LONGJMP=wasm: it fails to link at -O2 and above.
SIMD_FLAGS = -O2 -DNDEBUG -msimd128 -mfpu=neon
SIMD_LIBAOM_FLAGS = \
	-DAOM_TARGET_CPU=arm64 \
	-DENABLE_ARM_CRC32=0 \
	-DENABLE_NEON_DOTPROD=0 \
	-DENABLE_NEON_I8MM=0 \
	-DENABLE_SVE=0 \
	-DENABLE_SVE2=0

# The NEON versions of these functions give different results from the C ones on
# 10 and 12-bit images, so the encoded files would change. Use the C versions.
LIBAOM_C_ONLY = aom_fdct4x4 aom_hadamard_16x16 aom_hadamard_32x32 av1_quantize_fp
LIBAOM_RTCD = aom_dsp/aom_dsp_rtcd_defs.pl av1/common/av1_rtcd_defs.pl

# CMake adds -O3 after our flags in Release builds. That would override -O2.
SIMD_LIBAOM_BUILD_TYPE = None

OUTPUTS = enc/avif_enc.js enc/avif_enc_simd.js enc/avif_enc_mt_simd.js dec/avif_dec.js

.PHONY: all clean

all: $(OUTPUTS)

enc/avif_enc.js: enc/avif_enc.cpp $(ENC_SOURCES)
	$(MAKE) -f encoder.Makefile OUT_JS=$@ \
		LIBAOM_FLAGS="-DAOM_TARGET_CPU=generic" \
		LIBAOM_BUILD_TYPE=Release

enc/avif_enc_simd.js: enc/avif_enc.cpp $(ENC_SOURCES)
	$(MAKE) -f encoder.Makefile OUT_JS=$@ \
		BUILD_FLAGS="$(SIMD_FLAGS)" \
		LIBAOM_FLAGS="$(SIMD_LIBAOM_FLAGS)" \
		LIBAOM_BUILD_TYPE=$(SIMD_LIBAOM_BUILD_TYPE)

enc/avif_enc_mt_simd.js: enc/avif_enc.cpp threads.js $(ENC_SOURCES)
	$(MAKE) -f encoder.Makefile OUT_JS=$@ \
		BUILD_FLAGS="$(SIMD_FLAGS) -pthread" \
		LIBAOM_FLAGS="$(SIMD_LIBAOM_FLAGS)" \
		LIBAOM_BUILD_TYPE=$(SIMD_LIBAOM_BUILD_TYPE) \
		THREADS=1

dec/avif_dec.js: dec/avif_dec.cpp $(DEC_SOURCES)
	$(MAKE) -f decoder.Makefile OUT_JS=$@

# Download and extract the sources. The googlesource.com archives have no
# top-level folder, so they don't need --strip.
$(LIBAVIF_ENC_DIR)/.extracted: SOURCE_URL = $(LIBAVIF_ENC_URL)
$(LIBAVIF_ENC_DIR)/.extracted: TAR_FLAGS = -z --strip 1
$(LIBAVIF_DEC_DIR)/.extracted: SOURCE_URL = $(LIBAVIF_DEC_URL)
$(LIBAVIF_DEC_DIR)/.extracted: TAR_FLAGS = -z --strip 1
$(DAV1D_DIR)/.extracted: SOURCE_URL = $(DAV1D_URL)
$(DAV1D_DIR)/.extracted: TAR_FLAGS = -J --strip 1
$(LIBAOM_DIR)/.extracted: SOURCE_URL = $(LIBAOM_URL)
$(LIBAOM_DIR)/.extracted: TAR_FLAGS = -z
$(LIBWEBP_DIR)/.extracted: SOURCE_URL = $(LIBWEBP_URL)
$(LIBWEBP_DIR)/.extracted: TAR_FLAGS = -z

%/.extracted:
	mkdir -p $(@D)
	curl -fsSL $(SOURCE_URL) -o $(@D).download
	tar -x $(TAR_FLAGS) -m -C $(@D) -f $(@D).download
	touch $@

$(LIBAOM_DIR)/.c-only: $(LIBAOM_DIR)/.extracted
	for name in $(LIBAOM_C_ONLY); do \
		sed -i "/specialize qw\/$$name /s/ neon//" $(addprefix $(LIBAOM_DIR)/,$(LIBAOM_RTCD)); \
	done
	touch $@

clean:
	$(RM) $(OUTPUTS) $(OUTPUTS:.js=.wasm)
	$(RM) -r $(BUILD_DIR)
