import { z } from 'zod';
import { fr } from 'zod/locales';

// Validation messages reach the UI: default them to French. Import `z` from here, never from
// 'zod' (lint enforces it), so the locale is set wherever a schema is defined.
z.config(fr());
// No schemas compiled with `new Function`: the Content-Security-Policy forbids eval
z.config({ jitless: true });

export { z };
