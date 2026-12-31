# Builds one encoder: libaom, libsharpyuv and libavif, then the wrapper.
#
# The caller sets OUT_JS and BUILD_FLAGS (see link.Makefile), and:
#   LIBAOM_FLAGS       CMake options for libaom
#   LIBAOM_BUILD_TYPE  CMake build type for libaom
#   THREADS            1 for the threaded build

THREADS ?= 0

ifeq ($(THREADS),1)
LINK_FLAGS = --js-library threads.js -s "PTHREAD_POOL_SIZE=Module['threads']"
endif

LIBAOM = $(BUILD_DIR)/$(basename $(OUT_JS))/libaom/libaom.a
LIBSHARPYUV = $(BUILD_DIR)/$(basename $(OUT_JS))/libwebp/libsharpyuv.a
LIBAVIF = $(BUILD_DIR)/$(basename $(OUT_JS))/libavif/libavif.a

OUT_CPP = enc/avif_enc.cpp
INCLUDES = -I $(LIBAVIF_ENC_DIR)/include
LIBS = $(LIBAVIF) $(LIBAOM) $(LIBSHARPYUV)

include link.Makefile

$(LIBAOM): $(LIBAOM_DIR)/.c-only
	emcmake cmake \
		-DCMAKE_BUILD_TYPE=$(LIBAOM_BUILD_TYPE) \
		-DENABLE_CCACHE=0 \
		-DENABLE_DOCS=0 \
		-DENABLE_TESTS=0 \
		-DENABLE_EXAMPLES=0 \
		-DENABLE_TOOLS=0 \
		-DCONFIG_ACCOUNTING=0 \
		-DCONFIG_INSPECTION=0 \
		-DCONFIG_RUNTIME_CPU_DETECT=0 \
		-DCONFIG_WEBM_IO=0 \
		-DCONFIG_AV1_DECODER=0 \
		-DCONFIG_AV1_HIGHBITDEPTH=1 \
		-DCONFIG_MULTITHREAD=$(THREADS) \
		$(LIBAOM_FLAGS) \
		-S $(LIBAOM_DIR) \
		-B $(@D)
	$(MAKE) -C $(@D) aom

$(LIBSHARPYUV): $(LIBWEBP_DIR)/.extracted
	emcmake cmake \
		-DWEBP_USE_THREAD=$(THREADS) \
		-DWEBP_BUILD_ANIM_UTILS=OFF \
		-DWEBP_BUILD_CWEBP=OFF \
		-DWEBP_BUILD_DWEBP=OFF \
		-DWEBP_BUILD_GIF2WEBP=OFF \
		-DWEBP_BUILD_IMG2WEBP=OFF \
		-DWEBP_BUILD_VWEBP=OFF \
		-DWEBP_BUILD_WEBPINFO=OFF \
		-DWEBP_BUILD_LIBWEBPMUX=OFF \
		-DWEBP_BUILD_WEBPMUX=OFF \
		-DWEBP_BUILD_EXTRAS=OFF \
		-DBUILD_SHARED_LIBS=OFF \
		-DCMAKE_BUILD_TYPE=Release \
		-S $(LIBWEBP_DIR) \
		-B $(@D)
	$(MAKE) -C $(@D) sharpyuv

$(LIBAVIF): $(LIBAVIF_ENC_DIR)/.extracted $(LIBAOM) $(LIBSHARPYUV)
	emcmake cmake \
		-DCMAKE_BUILD_TYPE=Release \
		-DBUILD_SHARED_LIBS=0 \
		-DAVIF_CODEC_AOM=1 \
		-DAVIF_CODEC_AOM_DECODE=0 \
		-DAOM_LIBRARY=$(abspath $(LIBAOM)) \
		-DAOM_INCLUDE_DIR=$(abspath $(LIBAOM_DIR)) \
		-DLIBSHARPYUV_LIBRARY=$(abspath $(LIBSHARPYUV)) \
		-DLIBSHARPYUV_INCLUDE_DIR=$(abspath $(LIBWEBP_DIR)) \
		-S $(LIBAVIF_ENC_DIR) \
		-B $(@D)
	$(MAKE) -C $(@D) avif
