import { definePlugin } from 'nitro';

/** Log the calls to Umami that fail or time out: Nitro's proxy answers them with a 502 or 504 and logs nothing. */
// oxlint-disable-next-line import/no-default-export
export default definePlugin(({ hooks }) => {
  hooks.hook('error', (cause, { event }) => {
    const path = event && new URL(event.req.url).pathname;

    if (path?.startsWith('/stats/') === true) {
      console.error(`Failed to reach Umami for ${path}`, cause);
    }
  });
});
