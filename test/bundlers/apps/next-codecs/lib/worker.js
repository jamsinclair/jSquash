import { runChecks, avifSpec, jxlSpec } from '../../shared/checks.js';
import * as avif from '@jsquash/avif/encode';
import * as jxl from '@jsquash/jxl/encode';

runChecks([avifSpec(avif), jxlSpec(jxl)]);
