# Codec license

`dec/heic_dec.wasm` contains two libraries. Both use the GNU Lesser General Public License, version 3 or later:

| Library | Version | Copyright | Source |
| --- | --- | --- | --- |
| libheif | 1.23.7 | Copyright (c) 2017-2020 Struktur AG, Copyright (c) 2017-2026 Dirk Farin | [Source code](https://github.com/strukturag/libheif/archive/refs/tags/v1.23.7.tar.gz) |
| libde265 | 1.1.3 | Copyright (c) 2013-2014 Struktur AG, Dirk Farin | [Source code](https://github.com/strukturag/libde265/archive/refs/tags/v1.1.3.tar.gz) |

The authors provide both libraries without any warranty. Read the full terms in [LGPL-3.0.txt](LGPL-3.0.txt) and [GPL-3.0.txt](GPL-3.0.txt).

The rest of `@jsquash/heic`, including `dec/heic_dec.cpp`, uses the Apache License 2.0.

## Changes to the libraries

We changed libheif on 1 January 2027. The `Makefile` deletes the two lines in `libheif/plugins/decoder_libde265.cc` that turn off HEVC's deblocking and SAO filters in Emscripten builds. We use libde265 unmodified.

## Rebuild the Wasm

You can change either library and use your own build. This folder has the files you need, and the `Makefile` downloads the library sources. With Docker running, copy the folder out of `node_modules` and build it:

```sh
cp -r node_modules/@jsquash/heic/codec heic-codec
cd heic-codec
docker run --rm -v "$PWD:/src" -w /src emscripten/emsdk:7.0.5 emmake make
```

To change a library:

1. Edit its source in `node_modules/libheif` or `node_modules/libde265`. To use another version, change its URL at the top of the `Makefile` and delete its folder in `node_modules` instead.
2. Run the Docker command again with `emmake make clean all`.

Then copy `dec/heic_dec.js` and `dec/heic_dec.wasm` over the files in `node_modules/@jsquash/heic/codec/dec`. Replace both, because each build's JS and Wasm belong together.
