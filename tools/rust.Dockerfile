ARG RUST_IMG=rust:1.101

FROM $RUST_IMG AS rust
ARG RUST_IMG

RUN cargo install --locked wasm-pack --version 0.13.1

WORKDIR /src
CMD ["sh", "-c", "rm -rf pkg && wasm-pack build --target web -- --verbose --locked && rm pkg/.gitignore"]