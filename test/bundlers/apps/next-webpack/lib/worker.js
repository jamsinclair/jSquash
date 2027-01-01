import { runChecks, avifSpec, jxlSpec, oxipngSpec } from '../../shared/checks.js';
import * as avif from '@jsquash/avif/encode';
import * as jxl from '@jsquash/jxl/encode';
import * as oxipng from '@jsquash/oxipng/optimise';

runChecks([avifSpec(avif), jxlSpec(jxl), oxipngSpec(oxipng)]);
