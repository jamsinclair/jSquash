use std::io::Cursor;

use gif::{ColorOutput, DecodeOptions, DisposalMethod, Frame, MemoryLimit, Repeat};
use js_sys::Uint8ClampedArray;
use wasm_bindgen::prelude::*;

#[wasm_bindgen]
extern "C" {
    #[wasm_bindgen(typescript_type = "import('../../decoded-image.js').DecodedImage")]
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
    /// The RGBA pixels of the last frame, before they are drawn.
    frame: Vec<u8>,
    duration: u32,
    has_frame: bool,
    max_pixels: u64,
}

#[wasm_bindgen]
impl GifDecoder {
    /// `max_pixels` limits the size of the image and of each frame.
    #[wasm_bindgen(constructor)]
    pub fn new(data: Vec<u8>, max_pixels: f64) -> Result<GifDecoder, JsError> {
        // Infinity becomes the largest u64. Formatting a float in an error would add 16KB.
        let max_pixels = max_pixels as u64;
        let mut options = DecodeOptions::new();
        options.set_color_output(ColorOutput::RGBA);
        // next_frame checks the size. The crate's limit also counts metadata.
        options.set_memory_limit(MemoryLimit::Unlimited);
        // Browsers skip these too
        options.allow_unknown_blocks(true);
        let decoder = options.read_info(Cursor::new(data)).map_err(error)?;
        let (width, height) = (decoder.width(), decoder.height());
        if u64::from(width) * u64::from(height) > max_pixels {
            return Err(over_limit("the image", width, height, max_pixels));
        }
        let canvas = Canvas::new(width, height)?;
        Ok(GifDecoder {
            decoder,
            canvas,
            frame: Vec::new(),
            duration: 0,
            has_frame: false,
            max_pixels,
        })
    }

    /// Returns undefined after the last frame. If the file is damaged, the last
    /// frame is the one before the damage. Throws if there are no frames at all.
    pub fn next_frame(&mut self) -> Result<Option<ImageData>, JsError> {
        let (area, delay, dispose) = match self.decoder.next_frame_info() {
            Ok(Some(frame)) => (Area::from(frame), frame.delay, frame.dispose),
            _ if self.has_frame => return Ok(None),
            Ok(None) => return Err(error("there are no frames")),
            Err(cause) => return Err(error(cause)),
        };

        // A frame can be larger than the image, so it needs its own check
        let (width, height) = (area.width, area.height);
        if u64::from(width) * u64::from(height) > self.max_pixels {
            return Err(over_limit("a frame", width, height, self.max_pixels));
        }
        fill_with_zeros(&mut self.frame, width, height)
            .ok_or_else(|| too_large("a frame", width, height))?;
        if let Err(cause) = self.decoder.read_into_buffer(&mut self.frame) {
            return match self.has_frame {
                true => Ok(None),
                false => Err(error(cause)),
            };
        }
        self.has_frame = true;

        self.duration = match u32::from(delay) * 10 {
            0..=SHORTEST_DURATION => DEFAULT_DURATION,
            duration => duration,
        };

        let previous = match dispose {
            DisposalMethod::Previous => Some(self.canvas.pixels.clone()),
            _ => None,
        };
        self.canvas.draw(area, &self.frame);
        let image = self.canvas.to_image_data();
        match previous {
            Some(pixels) => self.canvas.pixels = pixels,
            None if dispose == DisposalMethod::Background => self.canvas.clear(area),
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

/// Where a frame goes on the canvas.
#[derive(Clone, Copy)]
struct Area {
    left: u16,
    top: u16,
    width: u16,
    height: u16,
}

impl From<&Frame<'_>> for Area {
    fn from(frame: &Frame) -> Area {
        Area {
            left: frame.left,
            top: frame.top,
            width: frame.width,
            height: frame.height,
        }
    }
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
        fill_with_zeros(&mut pixels, width, height)
            .ok_or_else(|| too_large("the image", width, height))?;
        Ok(Canvas {
            width: width.into(),
            height: height.into(),
            pixels,
        })
    }

    /// The rows of the canvas in the area, cut off at the canvas edge.
    fn rows(&mut self, area: Area) -> impl Iterator<Item = &mut [u8]> {
        let left = usize::from(area.left).min(self.width);
        let right = (left + usize::from(area.width)).min(self.width);
        let top = usize::from(area.top).min(self.height);
        self.pixels
            .chunks_exact_mut(self.width * 4)
            .skip(top)
            .take(area.height.into())
            .map(move |row| &mut row[left * 4..right * 4])
    }

    fn draw(&mut self, area: Area, rgba: &[u8]) {
        if area.width == 0 {
            return;
        }
        let source = rgba.chunks_exact(usize::from(area.width) * 4);
        for (to, from) in self.rows(area).zip(source) {
            for (to, from) in to.chunks_exact_mut(4).zip(from.chunks_exact(4)) {
                if from[3] != 0 {
                    to.copy_from_slice(from);
                }
            }
        }
    }

    fn clear(&mut self, area: Area) {
        for row in self.rows(area) {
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

/// Resizes the buffer for RGBA pixels. Returns None if there isn't enough memory.
fn fill_with_zeros(buffer: &mut Vec<u8>, width: u16, height: u16) -> Option<()> {
    let size = usize::from(width)
        .checked_mul(height.into())?
        .checked_mul(4)?;
    buffer.clear();
    buffer.try_reserve_exact(size).ok()?;
    buffer.resize(size, 0);
    Some(())
}

fn too_large(what: &str, width: u16, height: u16) -> JsError {
    error(format!(
        "{what} is {width}x{height}, which needs too much memory"
    ))
}

fn over_limit(what: &str, width: u16, height: u16, max_pixels: u64) -> JsError {
    error(format!(
        "{what} is {width}x{height}, which is over the limit of {max_pixels} pixels. \
         Pass a higher maxPixels to decode it."
    ))
}

fn error(cause: impl std::fmt::Display) -> JsError {
    JsError::new(&format!("Could not decode the GIF: {cause}"))
}
