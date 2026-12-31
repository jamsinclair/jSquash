# Builds libjxl and one wrapper.
#
# The caller sets:
#   OUT_JS       such as enc/jxl_enc_simd.js
#   OUT_CPP      the wrapper's source
#   SIMD         1 for a SIMD build
#   THREADS      1 for a threaded build
#   BUILD_FLAGS  compiler flags to add to the defaults in tools/cpp.Dockerfile
#   CMAKE_FLAGS  extra CMake options for libjxl

SIMD ?= 0
THREADS ?= 0

# Each output gets its own build folder, so builds can run in parallel
OUT_DIR := $(BUILD_DIR)/$(basename $(OUT_JS))
LINKED_JS := $(OUT_DIR)/linked/$(notdir $(OUT_JS))

# The decoder doesn't need brotli, so name it here or it won't be built
LIB_TARGETS = jxl jxl_cms brotlienc brotlidec brotlicommon hwy
LIBS = \
	$(OUT_DIR)/lib/libjxl.a \
	$(OUT_DIR)/lib/libjxl_cms.a \
	$(OUT_DIR)/third_party/brotli/libbrotlienc.a \
	$(OUT_DIR)/third_party/brotli/libbrotlidec.a \
	$(OUT_DIR)/third_party/brotli/libbrotlicommon.a \
	$(OUT_DIR)/third_party/highway/libhwy.a

ALL_FLAGS = $(BUILD_FLAGS) -DNDEBUG
WASM_THREADS = OFF

ifeq ($(SIMD),1)
ALL_FLAGS += -msimd128
endif

ifeq ($(THREADS),1)
ALL_FLAGS += -pthread
WASM_THREADS = ON
LIB_TARGETS += jxl_threads
LIBS := $(OUT_DIR)/lib/libjxl_threads.a $(LIBS)
LINK_FLAGS = --js-library threads.js -s "PTHREAD_POOL_SIZE=Module['threads']"
endif

override CFLAGS += $(ALL_FLAGS)
override CXXFLAGS += $(ALL_FLAGS) -Wno-deprecated-declarations
override LDFLAGS += $(ALL_FLAGS)
export CFLAGS CXXFLAGS LDFLAGS

# Matches any instruction that uses a SIMD type
SIMD_INSTRUCTION = \((v128|i8x16|i16x8|i32x4|i64x2|f32x4|f64x2)\.

.DEFAULT_GOAL = $(OUT_JS)

# A build that lost its SIMD flag still works, only slower. So count the SIMD
# instructions, and fail if a SIMD build has few or a fallback build has any.
$(OUT_JS): $(LINKED_JS)
	/emsdk/upstream/bin/wasm-dis --all-features $(<:.js=.wasm) -o $(OUT_DIR)/linked/out.wat
	count=$$(grep -cE '$(SIMD_INSTRUCTION)' $(OUT_DIR)/linked/out.wat); \
	echo "$@: $$count SIMD instructions"; \
	if [ $(SIMD) = 1 ]; then [ $$count -ge 1000 ]; else [ $$count -eq 0 ]; fi
	cp $(<:.js=.wasm) $(@:.js=.wasm)
	cp $< $@

$(LINKED_JS): $(OUT_CPP) pre.js $(OUT_DIR)/.built
	mkdir -p $(@D)
	$(CXX) \
		-I $(OUT_DIR)/lib/include \
		-I $(LIBJXL_DIR)/lib/include \
		-I $(LIBJXL_DIR)/third_party/skcms \
		$(CXXFLAGS) \
		$(LDFLAGS) \
		$(LINK_FLAGS) \
		--pre-js pre.js \
		--bind \
		-s ERROR_ON_UNDEFINED_SYMBOLS=1 \
		-s ENVIRONMENT=web,worker \
		-s EXPORT_ES6=1 \
		-s DYNAMIC_EXECUTION=0 \
		-s MODULARIZE=1 \
		-s STACK_SIZE=5242880 \
		-o $@ \
		$(OUT_CPP) $(LIBS)

# CMake adds its own -O level after ours unless the build type is None
$(OUT_DIR)/.built: $(LIBJXL_DIR)/.fetched
	emcmake cmake \
		-DCMAKE_BUILD_TYPE=None \
		-DBUILD_SHARED_LIBS=0 \
		-DBUILD_TESTING=0 \
		-DJPEGXL_BUNDLE_LIBPNG=0 \
		-DJPEGXL_ENABLE_BENCHMARK=0 \
		-DJPEGXL_ENABLE_DOXYGEN=0 \
		-DJPEGXL_ENABLE_EXAMPLES=0 \
		-DJPEGXL_ENABLE_JNI=0 \
		-DJPEGXL_ENABLE_MANPAGES=0 \
		-DJPEGXL_ENABLE_OPENEXR=0 \
		-DJPEGXL_ENABLE_SJPEG=0 \
		-DJPEGXL_ENABLE_SKCMS=1 \
		-DJPEGXL_ENABLE_TOOLS=0 \
		-DJPEGXL_ENABLE_WASM_THREADS=$(WASM_THREADS) \
		$(CMAKE_FLAGS) \
		-S $(LIBJXL_DIR) \
		-B $(@D)
	$(MAKE) -C $(@D) $(LIB_TARGETS)
	touch $@
