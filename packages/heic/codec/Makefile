# libheif reads the HEIC file and libde265 decodes the HEVC image inside it
LIBHEIF_URL = https://github.com/strukturag/libheif/archive/refs/tags/v1.23.7.tar.gz
LIBDE265_URL = https://github.com/strukturag/libde265/archive/refs/tags/v1.1.3.tar.gz

LIBHEIF_DIR = node_modules/libheif
LIBDE265_DIR = node_modules/libde265
BUILD_DIR = node_modules/build

LIBHEIF = $(BUILD_DIR)/libheif/libheif/libheif.a
LIBDE265 = $(BUILD_DIR)/libde265/libde265/libde265.a

OUT_JS = dec/heic_dec.js
OUT_CPP = dec/heic_dec.cpp

# tools/cpp.Dockerfile sets these. The defaults are for building without it, as
# LICENSE.codec.md describes.
CFLAGS ?= -Oz -flto
CXXFLAGS ?= $(CFLAGS) -std=c++17
LDFLAGS ?= $(CFLAGS) -s FILESYSTEM=0 -s ALLOW_MEMORY_GROWTH=1 -s TEXTDECODER=1
export CFLAGS CXXFLAGS LDFLAGS

# CMake adds -O3 after our flags in Release builds. That would override -Oz.
CMAKE_FLAGS = \
	-DCMAKE_BUILD_TYPE=None \
	-DBUILD_SHARED_LIBS=OFF

.PHONY: all clean

all: $(OUT_JS)

$(OUT_JS): $(OUT_CPP) pre.js $(LIBHEIF) $(LIBDE265)
	$(CXX) \
		-I $(LIBHEIF_DIR)/libheif/api \
		-I $(BUILD_DIR)/libheif \
		$(CXXFLAGS) \
		$(LDFLAGS) \
		--pre-js pre.js \
		--bind \
		-s ERROR_ON_UNDEFINED_SYMBOLS=1 \
		-s ENVIRONMENT=web,worker \
		-s EXPORT_ES6=1 \
		-s DYNAMIC_EXECUTION=0 \
		-s MODULARIZE=1 \
		-s STACK_SIZE=5242880 \
		-s INITIAL_MEMORY=16777216 \
		-o $@ \
		$(OUT_CPP) $(LIBHEIF) $(LIBDE265)

# libheif looks for de265-version.h next to the other libde265 headers
$(LIBDE265): $(LIBDE265_DIR)/.extracted
	emcmake cmake $(CMAKE_FLAGS) \
		-DCMAKE_CXX_FLAGS_NONE=-DNDEBUG \
		-DENABLE_SDL=OFF \
		-DENABLE_SIMD=OFF \
		-DENABLE_ENCODER=OFF \
		-DENABLE_DECODER=ON \
		-S $(LIBDE265_DIR) \
		-B $(BUILD_DIR)/libde265
	$(MAKE) -C $(BUILD_DIR)/libde265
	cp $(BUILD_DIR)/libde265/libde265/de265-version.h $(LIBDE265_DIR)/libde265/

# The STANDALONE define leaves out libheif's own JavaScript bindings
$(LIBHEIF): $(LIBHEIF_DIR)/.filters-on $(LIBDE265)
	emcmake cmake $(CMAKE_FLAGS) \
		-DCMAKE_CXX_FLAGS_NONE="-DNDEBUG -D__EMSCRIPTEN_STANDALONE_WASM__=1" \
		-DENABLE_PLUGIN_LOADING=OFF \
		-DENABLE_MULTITHREADING_SUPPORT=OFF \
		-DBUILD_TESTING=OFF \
		-DWITH_EXAMPLES=OFF \
		-DWITH_GDK_PIXBUF=OFF \
		-DWITH_LIBSHARPYUV=OFF \
		-DWITH_AOM_DECODER=OFF \
		-DWITH_AOM_ENCODER=OFF \
		-DWITH_OpenH264_DECODER=OFF \
		-DWITH_X264=OFF \
		-DWITH_X265=OFF \
		-DWITH_LIBDE265=ON \
		-DLIBDE265_INCLUDE_DIR=$(abspath $(LIBDE265_DIR)) \
		-DLIBDE265_LIBRARY=$(abspath $(LIBDE265)) \
		-S $(LIBHEIF_DIR) \
		-B $(BUILD_DIR)/libheif
	$(MAKE) -C $(BUILD_DIR)/libheif heif

# libheif turns off HEVC's deblocking and SAO filters in Emscripten builds to
# save time. Images then have visible block edges, so turn the filters back on.
$(LIBHEIF_DIR)/.filters-on: $(LIBHEIF_DIR)/.extracted
	sed -i '/DE265_DECODER_PARAM_DISABLE_/d' $(LIBHEIF_DIR)/libheif/plugins/decoder_libde265.cc
	touch $@

$(LIBHEIF_DIR)/.extracted: SOURCE_URL = $(LIBHEIF_URL)
$(LIBDE265_DIR)/.extracted: SOURCE_URL = $(LIBDE265_URL)

%/.extracted:
	mkdir -p $(@D)
	curl -fsSL $(SOURCE_URL) -o $(@D).download
	tar -xz --strip 1 -m -C $(@D) -f $(@D).download
	touch $@

# Keeps the downloaded sources, so you can edit them and build again
clean:
	$(RM) $(OUT_JS) $(OUT_JS:.js=.wasm)
	$(RM) -r $(BUILD_DIR)
