import { createServerFn } from '@tanstack/react-start';

import { requireAuth } from '@/lib/auth/functions';
import { renderRichText } from '@/lib/text/render-rich-text';

/** The signed-in user's biography, rendered for their profile. */
export const fetchOwnBiography = createServerFn({ method: 'GET' })
  .middleware([requireAuth])
  .handler(({ context: { user } }) => renderRichText(user.bio ?? null));
