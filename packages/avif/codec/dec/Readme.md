# AVIF decoder

- Source: <https://github.com/AOMediaCodec/libavif>
- Version: v1.4.2, with dav1d v1.6.0

## Example

See `example.html`

## API

### `RawImage decode(std::string buffer)`

Decodes the given avif buffer into raw RGBA. `RawImage` is a class with 3 fields: `buffer`, `width`, and `height`.
