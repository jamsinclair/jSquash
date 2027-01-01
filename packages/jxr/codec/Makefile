# A maintained fork of Microsoft's jxrlib, with fixes for the original's
# security bugs
CODEC_URL = https://github.com/mircomir/jxrlib/archive/refs/tags/1.5.0.tar.gz
CODEC_DIR = node_modules/jxrlib
BUILD_DIR = node_modules/build

OUT_JS = dec/jxr_dec.js
OUT_CPP = dec/jxr_dec.cpp

# The decoder's share of the files in jxrlib's own Makefile
SOURCES = \
	image/sys/adapthuff.c \
	image/sys/image.c \
	image/sys/memory_lim.c \
	image/sys/perfTimerANSI.c \
	image/sys/strcodec.c \
	image/sys/strPredQuant.c \
	image/sys/strTransform.c \
	image/decode/decode.c \
	image/decode/JXRTranscode.c \
	image/decode/postprocess.c \
	image/decode/segdec.c \
	image/decode/strdec.c \
	image/decode/strInvTransform.c \
	image/decode/strPredQuantDec.c \
	jxrgluelib/JXRGlue.c \
	jxrgluelib/JXRGlueJxr.c \
	jxrgluelib/JXRGluePFC.c \
	jxrgluelib/JXRMeta.c

OBJECTS = $(SOURCES:%.c=$(BUILD_DIR)/%.o)

# NDEBUG turns off asserts, which would stop the Wasm on some damaged files
JXR_FLAGS = \
	-D__ANSI__ \
	-DDISABLE_PERF_MEASUREMENT \
	-DNDEBUG \
	-I $(CODEC_DIR)/common/include \
	-I $(CODEC_DIR)/image/sys \
	-I $(CODEC_DIR)/jxrgluelib

.PHONY: all clean

all: $(OUT_JS)

$(OUT_JS): $(OUT_CPP) pre.js $(OBJECTS)
	$(CXX) \
		$(CXXFLAGS) \
		$(JXR_FLAGS) \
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
		$(OUT_CPP) $(OBJECTS)

$(OUT_CPP): $(CODEC_DIR)/.extracted

$(BUILD_DIR)/%.o: $(CODEC_DIR)/.extracted
	mkdir -p $(@D)
	$(CC) $(CFLAGS) $(JXR_FLAGS) -w -c $(CODEC_DIR)/$*.c -o $@

$(CODEC_DIR)/.extracted:
	mkdir -p $(@D)
	curl -fsSL $(CODEC_URL) -o $(@D).download
	tar -xz --strip 1 -m -C $(@D) -f $(@D).download
	touch $@

clean:
	$(RM) $(OUT_JS) $(OUT_JS:.js=.wasm)
	$(RM) -r $(BUILD_DIR)
