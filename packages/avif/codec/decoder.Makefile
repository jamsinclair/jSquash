# Builds the decoder: dav1d and libavif, then the wrapper.
#
# The caller sets OUT_JS and BUILD_FLAGS (see link.Makefile).

DAV1D = $(BUILD_DIR)/$(basename $(OUT_JS))/dav1d/src/libdav1d.a
# libavif 1.4 uses this name for the library without its dependencies
LIBAVIF = $(BUILD_DIR)/$(basename $(OUT_JS))/libavif/libavif_internal.a

OUT_CPP = dec/avif_dec.cpp
INCLUDES = -I $(LIBAVIF_DEC_DIR)/include
LIBS = $(LIBAVIF) $(DAV1D)

include link.Makefile

EMPTY :=
SPACE := $(EMPTY) $(EMPTY)
COMMA := ,

# Meson ignores CFLAGS when it cross-compiles, so we add them to the cross file
$(DAV1D): $(DAV1D_DIR)/.extracted
	mkdir -p $(OUT_DIR)
	sed '/^exe_wrapper/d' $(DAV1D_DIR)/package/crossfiles/wasm32.meson > $(OUT_DIR)/cross.meson
	printf '[built-in options]\nc_args = [%s]\n' \
		"$(subst $(SPACE),$(COMMA),$(patsubst %,'%',$(CFLAGS)))" >> $(OUT_DIR)/cross.meson
	env -u CFLAGS -u CXXFLAGS -u LDFLAGS meson setup $(OUT_DIR)/dav1d $(DAV1D_DIR) \
		--buildtype release \
		--default-library static \
		--cross-file $(OUT_DIR)/cross.meson \
		-Denable_asm=false \
		-Denable_tools=false \
		-Denable_tests=false
	ninja -C $(OUT_DIR)/dav1d

# libyuv would be faster, but it changes pixel values. See the package README.
$(LIBAVIF): $(LIBAVIF_DEC_DIR)/.extracted $(DAV1D)
	emcmake cmake \
		-DCMAKE_BUILD_TYPE=Release \
		-DBUILD_SHARED_LIBS=0 \
		-DAVIF_CODEC_AOM=OFF \
		-DAVIF_CODEC_DAV1D=SYSTEM \
		-DAVIF_LIBYUV=OFF \
		-DAVIF_LIBSHARPYUV=OFF \
		-DDAV1D_LIBRARY=$(abspath $(DAV1D)) \
		-DDAV1D_INCLUDE_DIR=$(abspath $(DAV1D_DIR)/include) \
		-S $(LIBAVIF_DEC_DIR) \
		-B $(@D)
	$(MAKE) -C $(@D) avif
