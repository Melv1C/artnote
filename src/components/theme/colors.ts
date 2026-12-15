/**
 * The browser bar's colour for each theme, also in the root route's head. The static
 * public/manifest.webmanifest repeats the light one (`theme_color`, `background_color`): JSON
 * cannot import it, so change both together.
 */
export const THEME_COLORS = { light: '#fafafc', dark: '#121016' } as const;
