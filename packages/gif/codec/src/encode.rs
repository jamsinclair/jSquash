use std::collections::HashMap;

use color_quant::NeuQuant;
use gif::{DisposalMethod, Encoder, Frame, Repeat};
use wasm_bindgen::prelude::*;

// 1 is the best quality and 30 the fastest. color_quant suggests 10.
const QUANTISER_SPEED: i32 = 10;
// Browsers slow down anything shorter than 20ms to 100ms
const SHORTEST_DELAY: f64 = 2.0;

/// A pixel as RGBA bytes. A GIF pixel is either opaque or this.
const TRANSPARENT: u32 = 0;

/// Encodes an animation from one full-size RGBA frame at a time.
#[wasm_bindgen]
pub struct GifEncoder {
    encoder: Option<Encoder<Vec<u8>>>,
    width: usize,
    height: usize,
    /// What a player shows once it has disposed of the last written frame.
    canvas: Vec<u32>,
    has_frame: bool,
    /// Held back because how it is written depends on the frame after it.
    pending: Option<(Vec<u32>, u16)>,
    /// Time lost by rounding the last duration to GIF's 10ms units.
    rounding: f64,
}

#[wasm_bindgen]
impl GifEncoder {
    /// `loop_count` is the times to play the animation, or 0 for forever.
    #[wasm_bindgen(constructor)]
    pub fn new(width: u16, height: u16, loop_count: u16) -> Result<GifEncoder, JsError> {
        let mut encoder = Encoder::new(Vec::new(), width, height, &[]).map_err(error)?;
        match loop_count {
            0 => encoder.set_repeat(Repeat::Infinite).map_err(error)?,
            // A GIF with no loop extension plays once
            1 => {}
            // GIF stores the repeats after the first play
            _ => encoder
                .set_repeat(Repeat::Finite(loop_count - 1))
                .map_err(error)?,
        }
        let (width, height) = (usize::from(width), usize::from(height));
        Ok(GifEncoder {
            encoder: Some(encoder),
            width,
            height,
            canvas: vec![TRANSPARENT; width * height],
            has_frame: false,
            pending: None,
            rounding: 0.0,
        })
    }

    /// `rgba` must hold `width * height` pixels. `duration` is in milliseconds.
    pub fn add_frame(&mut self, rgba: &[u8], duration: f64) -> Result<(), JsError> {
        let pixels: Vec<u32> = rgba
            .chunks_exact(4)
            .map(|p| match p[3] {
                0..=127 => TRANSPARENT,
                _ => u32::from_le_bytes([p[0], p[1], p[2], 255]),
            })
            .collect();
        let delay = self.next_delay(duration);

        if let Some((previous, previous_delay)) = self.pending.take() {
            self.write(previous, previous_delay, Some(&pixels))?;
        }
        self.pending = Some((pixels, delay));
        Ok(())
    }

    pub fn finish(&mut self) -> Result<Vec<u8>, JsError> {
        if let Some((pixels, delay)) = self.pending.take() {
            self.write(pixels, delay, None)?;
        }
        let encoder = self
            .encoder
            .take()
            .ok_or_else(|| error("already finished"))?;
        encoder.into_inner().map_err(error)
    }
}

impl GifEncoder {
    /// Carries the rounding over, so a steady frame rate keeps its overall speed.
    fn next_delay(&mut self, duration: f64) -> u16 {
        let exact = duration / 10.0 + self.rounding;
        let delay = exact.round().clamp(SHORTEST_DELAY, u16::MAX.into());
        self.rounding = (exact - delay).clamp(-0.5, 0.5);
        delay as u16
    }

    /// Writes only the area that changed, with the unchanged pixels in it transparent.
    fn write(&mut self, pixels: Vec<u32>, delay: u16, next: Option<&[u32]>) -> Result<(), JsError> {
        // A frame can't erase pixels. They have to go when this frame is disposed of.
        let must_clear =
            |i: usize| next.is_some_and(|next| next[i] == TRANSPARENT) && pixels[i] != TRANSPARENT;
        let mut clears = false;
        let (mut left, mut top, mut right, mut bottom) = match self.has_frame {
            true => (self.width, self.height, 0, 0),
            // Some decoders, such as FFmpeg's, fill what the first frame leaves out
            // with an opaque colour
            false => (0, 0, self.width, self.height),
        };
        self.has_frame = true;
        for y in 0..self.height {
            for x in 0..self.width {
                let i = y * self.width + x;
                let clear = must_clear(i);
                if clear || pixels[i] != self.canvas[i] {
                    clears |= clear;
                    left = left.min(x);
                    right = right.max(x + 1);
                    top = top.min(y);
                    bottom = bottom.max(y + 1);
                }
            }
        }
        if right == 0 {
            // Nothing changed, but the frame still needs a pixel to carry its delay
            (left, top, right, bottom) = (0, 0, 1, 1);
        }

        let mut changed = Vec::with_capacity((right - left) * (bottom - top));
        for y in top..bottom {
            for i in y * self.width + left..y * self.width + right {
                changed.push(match pixels[i] == self.canvas[i] {
                    true => TRANSPARENT,
                    false => pixels[i],
                });
            }
        }
        // Some decoders erase a frame to an opaque colour if it has no transparent one
        let (palette, buffer, transparent) = to_palette(&changed, clears);
        let frame = Frame {
            left: left as u16,
            top: top as u16,
            width: (right - left) as u16,
            height: (bottom - top) as u16,
            delay,
            dispose: match clears {
                true => DisposalMethod::Background,
                false => DisposalMethod::Keep,
            },
            palette: Some(palette),
            buffer: buffer.into(),
            transparent,
            ..Frame::default()
        };
        self.encoder
            .as_mut()
            .ok_or_else(|| error("already finished"))?
            .write_frame(&frame)
            .map_err(error)?;

        self.canvas = pixels;
        if clears {
            for row in self
                .canvas
                .chunks_exact_mut(self.width)
                .take(bottom)
                .skip(top)
            {
                row[left..right].fill(TRANSPARENT);
            }
        }
        Ok(())
    }
}

/// Returns the RGB palette, an index into it for each pixel, and the transparent
/// index. Exact if the colours fit in one palette.
fn to_palette(pixels: &[u32], needs_transparent: bool) -> (Vec<u8>, Vec<u8>, Option<u8>) {
    let has_transparent = needs_transparent || pixels.contains(&TRANSPARENT);
    // Transparency has its own index, so that no opaque pixel can be given it
    let max_colours = 256 - usize::from(has_transparent);

    let mut indices = HashMap::new();
    let mut palette = Vec::with_capacity(256 * 3);
    for &pixel in pixels {
        if pixel == TRANSPARENT || indices.contains_key(&pixel) {
            continue;
        }
        if indices.len() == max_colours {
            return quantise(pixels, max_colours, has_transparent);
        }
        indices.insert(pixel, indices.len() as u8);
        palette.extend_from_slice(&pixel.to_le_bytes()[..3]);
    }

    let transparent = has_transparent.then_some(indices.len() as u8);
    if let Some(index) = transparent {
        indices.insert(TRANSPARENT, index);
        palette.extend_from_slice(&[0, 0, 0]);
    }
    let buffer = pixels.iter().map(|pixel| indices[pixel]).collect();
    (palette, buffer, transparent)
}

fn quantise(
    pixels: &[u32],
    max_colours: usize,
    has_transparent: bool,
) -> (Vec<u8>, Vec<u8>, Option<u8>) {
    let opaque: Vec<u8> = pixels
        .iter()
        .filter(|&&pixel| pixel != TRANSPARENT)
        .flat_map(|pixel| pixel.to_le_bytes())
        .collect();
    let quantiser = NeuQuant::new(QUANTISER_SPEED, max_colours, &opaque);
    let mut palette = quantiser.color_map_rgb();

    let transparent = has_transparent.then_some(max_colours as u8);
    if has_transparent {
        palette.extend_from_slice(&[0, 0, 0]);
    }
    let buffer = pixels
        .iter()
        .map(|&pixel| match pixel {
            TRANSPARENT => max_colours as u8,
            _ => quantiser.index_of(&pixel.to_le_bytes()) as u8,
        })
        .collect();
    (palette, buffer, transparent)
}

fn error(cause: impl std::fmt::Display) -> JsError {
    JsError::new(&format!("Could not encode the GIF: {cause}"))
}
