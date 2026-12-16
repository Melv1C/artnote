import * as z from 'zod';
import { fr } from 'zod/locales';

export * as z from 'zod';

// WARNING: import `z` from here, never from 'zod', so validation messages are in French
z.config(fr());

// WARNING: the Content-Security-Policy forbids eval: no schemas compiled with `new Function`
z.config({ jitless: true });
