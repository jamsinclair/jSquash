use std::io::Cursor;

use gif::{ColorOutput, DecodeOptions, DecodingError, DisposalMethod, Frame, MemoryLimit, Repeat};
use js_sys::Uint8ClampedArray;
use wasm_bindgen::prelude::*;

#[wasm_bindgen]
extern "C" {
    #[wasm_bindgen(typescript_type = ImageData)]
    pub type ImageData;

    #[wasm_bindgen(constructor)]
    fn new(data: &Uint8ClampedArray, width: u32, height: u32) -> ImageData;
}

// Browsers play anything this short or shorter at DEFAULT_DURATION
const SHORTEST_DURATION: u32 = 10;
const DEFAULT_DURATION: u32 = 100;

/// Draws one frame at a time onto a canvas the size of the whole image.
#[wasm_bindgen]
pub struct GifDecoder {
    decoder: gif::Decoder<Cursor<Vec<u8>>>,
    canvas: Canvas,
    duration: u32,
    has_frame: bool,
}

#[wasm_bindgen]
impl GifDecoder {
    #[wasm_bindgen(constructor)]
    pub fn new(data: Vec<u8>) -> Result<GifDecoder, JsError> {
        let mut options = DecodeOptions::new();
        options.set_color_output(ColorOutput::RGBA);
        // The default is 50MB per frame, which rejects images over 12.5 megapixels
        options.set_memory_limit(MemoryLimit::Unlimited);
        // Browsers skip these too
        options.allow_unknown_blocks(true);
        let decoder = options.read_info(Cursor::new(data)).map_err(error)?;
        let canvas = Canvas::new(decoder.width(), decoder.height())?;
        Ok(GifDecoder {
            decoder,
            canvas,
            duration: 0,
            has_frame: false,
        })
    }

    /// Returns undefined after the last frame. If the file is damaged, the last
    /// frame is the one before the damage. Throws if there are no frames at all.
    pub fn next_frame(&mut self) -> Result<Option<ImageData>, JsError> {
        let frame = match self.decoder.read_next_frame() {
            Ok(Some(frame)) => frame,
            // Not damage, so don't pass off the frames so far as the whole animation
            Err(cause @ DecodingError::OutOfMemory) => return Err(error(cause)),
            _ if self.has_frame => return Ok(None),
            Ok(None) => return Err(error("there are no frames")),
            Err(cause) => return Err(error(cause)),
        };
        self.has_frame = true;

        self.duration = match u32::from(frame.delay) * 10 {
            0..=SHORTEST_DURATION => DEFAULT_DURATION,
            duration => duration,
        };

        let previous = match frame.dispose {
            DisposalMethod::Previous => Some(self.canvas.pixels.clone()),
            _ => None,
        };
        self.canvas.draw(frame);
        let image = self.canvas.to_image_data();
        match previous {
            Some(pixels) => self.canvas.pixels = pixels,
            None if frame.dispose == DisposalMethod::Background => self.canvas.clear(frame),
            None => {}
        }
        Ok(Some(image))
    }

    /// Milliseconds to show the frame that `next_frame` last returned.
    #[wasm_bindgen(getter)]
    pub fn duration(&self) -> u32 {
        self.duration
    }

    /// Times to play the animation, or 0 for forever. Read it after the last frame.
    #[wasm_bindgen(getter)]
    pub fn loop_count(&self) -> u16 {
        match self.decoder.repeat() {
            Repeat::Infinite => 0,
            // GIF stores the repeats after the first play
            Repeat::Finite(repeats) => repeats.saturating_add(1),
        }
    }
}

/// Reads up to the second frame without decoding any pixels.
#[wasm_bindgen]
pub fn is_animated(data: &[u8]) -> Result<bool, JsError> {
    let mut options = DecodeOptions::new();
    options.skip_frame_decoding(true);
    options.allow_unknown_blocks(true);
    let mut decoder = options.read_info(data).map_err(error)?;
    for _ in 0..2 {
        if !matches!(decoder.next_frame_info(), Ok(Some(_))) {
            return Ok(false);
        }
    }
    Ok(true)
}

struct Canvas {
    width: usize,
    height: usize,
    pixels: Vec<u8>,
}

impl Canvas {
    fn new(width: u16, height: u16) -> Result<Canvas, JsError> {
        if width == 0 || height == 0 {
            return Err(error(format!("the image is {width}x{height}")));
        }
        let mut pixels = Vec::new();
        usize::from(width)
            .checked_mul(usize::from(height))
            .and_then(|size| size.checked_mul(4))
            .and_then(|size| {
                pixels.try_reserve_exact(size).ok()?;
                pixels.resize(size, 0);
                Some(())
            })
            .ok_or_else(|| {
                error(format!(
                    "the image is {width}x{height}, which needs too much memory"
                ))
            })?;
        Ok(Canvas {
            width: width.into(),
            height: height.into(),
            pixels,
        })
    }

    /// The rows of the canvas that the frame covers, cut off at the canvas edge.
    fn rows(&mut self, frame: &Frame) -> impl Iterator<Item = &mut [u8]> {
        let left = usize::from(frame.left).min(self.width);
        let right = (left + usize::from(frame.width)).min(self.width);
        let top = usize::from(frame.top).min(self.height);
        self.pixels
            .chunks_exact_mut(self.width * 4)
            .skip(top)
            .take(frame.height.into())
            .map(move |row| &mut row[left * 4..right * 4])
    }

    fn draw(&mut self, frame: &Frame) {
        if frame.width == 0 {
            return;
        }
        let source = frame.buffer.chunks_exact(usize::from(frame.width) * 4);
        for (to, from) in self.rows(frame).zip(source) {
            for (to, from) in to.chunks_exact_mut(4).zip(from.chunks_exact(4)) {
                if from[3] != 0 {
                    to.copy_from_slice(from);
                }
            }
        }
    }

    fn clear(&mut self, frame: &Frame) {
        for row in self.rows(frame) {
            row.fill(0);
        }
    }

    fn to_image_data(&self) -> ImageData {
        ImageData::new(
            &Uint8ClampedArray::from(self.pixels.as_slice()),
            self.width as u32,
            self.height as u32,
        )
    }
}

fn error(cause: impl std::fmt::Display) -> JsError {
    JsError::new(&format!("Could not decode the GIF: {cause}"))
}
