# Shared by encoder.Makefile and decoder.Makefile.
#
# The caller sets:
#   OUT_JS       such as enc/avif_enc_simd.js
#   BUILD_FLAGS  compiler flags to add to the defaults
# The including file sets OUT_CPP, INCLUDES and LIBS. It can set LINK_FLAGS to
# override the defaults in tools/cpp.Dockerfile.

# Each output gets its own build folder, so builds can run in parallel
OUT_DIR := $(BUILD_DIR)/$(basename $(OUT_JS))

override CFLAGS += -Wno-unused-macros $(BUILD_FLAGS)
override CXXFLAGS += $(BUILD_FLAGS)
override LDFLAGS += $(BUILD_FLAGS)
export CFLAGS CXXFLAGS LDFLAGS

.DEFAULT_GOAL = $(OUT_JS)

$(OUT_JS): $(OUT_CPP) pre.js $(LIBS)
	$(CXX) \
		$(INCLUDES) \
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
		-s INITIAL_MEMORY=16777216 \
		-o $@ \
		$(OUT_CPP) $(LIBS)
