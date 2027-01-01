import { runChecks, oxipngSpec } from '../../shared/checks.js';
import * as oxipng from '@jsquash/oxipng/optimise';

runChecks([oxipngSpec(oxipng)]);
