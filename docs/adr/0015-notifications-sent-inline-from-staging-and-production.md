---
status: accepted
---

# Notifications are sent inline, from staging and production only

When a notice gets a publication date, the server function that published it sends a Web Push notification to every subscription, after its database write, and deletes the subscriptions the push service reports as gone (404 or 410). A failed send never fails the publication. Each environment signs with its own VAPID key pair, and only staging and production have one (a developer may add one to a local `.env`): previews share staging's database (ADR 0006), and a subscription accepts any sender that holds its key, so a preview with staging's keys would notify staging's subscribers. Push is also off when `DOKPLOY_DEPLOY_URL` is set, in case a preview inherits the keys.

## Considered options

- **A cron that sends for notices published since its last run**: survives a crash between the write and the send, but delays every notification and needs a "notified" marker on the notice.
- **A queue**: retries and isolation, but new infrastructure for a few notices a week.

## Consequences

- **Changing the key pair ends every subscription**: readers must subscribe again.
- **A service worker is installed on readers' devices.** It only shows notifications and opens the notice: it caches nothing, so it cannot serve stale pages.
- **A subscription is new personal data**: a device's push endpoint and its keys, with no link to an account, kept until the reader unsubscribes or the push service reports it gone. The privacy page says so.
- **A notice archived and published again notifies again**, as it becomes a new notice again.
