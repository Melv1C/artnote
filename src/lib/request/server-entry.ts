import { defineServerEntry } from 'nitro';

import { MAX_BODY_BYTES } from './body-limit';

/** Nitro's server options: reading a body over the limit fails with a 413 error. */
// oxlint-disable-next-line import/no-default-export
export default defineServerEntry({ maxRequestBodySize: MAX_BODY_BYTES });
