# ArtNote: agent guide

ArtNote publishes scholarly notices about paintings for a French-speaking (Belgian) audience. Readers browse and read notices; admins write them in `/dashboard`.

Stack: TanStack Start (React 19, Vite, Nitro), TanStack Router (file routes), Prisma 7 on PostgreSQL, Better Auth, Tailwind 4 + shadcn, Tiptap, Zod 4. Toolchain: Vite+ (`vp`: Node.js and package manager, Vite, Vitest, Oxlint, Oxfmt) plus knip, configured in `vite.config.ts` and `package.json`. Self-hosted on Dokploy with MinIO for uploads. Single app, not a monorepo.

## Local setup

Needs the global Vite+ CLI (`vp`, https://viteplus.dev/guide/) and Docker. `vp` provides Node 26 (`devEngines.runtime`) and Bun, the package manager under it (`packageManager`), from `package.json`; there is no nvm or `.nvmrc`.

```bash
vp install
vp run worktree:setup   # write .env, start Postgres and MinIO, create this worktree's database, migrate, generate, seed
vp run dev              # the URL worktree:setup printed (BASE_URL in .env)
```

In T3 Code, `t3.json` runs `vp install && vp run worktree:setup` when a worktree is created, and offers Dev and Check actions. That hook does not always run: when `vp run dev` or `vp run check` stops with "This checkout is not set up" (`scripts/preflight.ts`), run `vp install && vp run worktree:setup` and try again.

Each worktree gets its own database and dev port. On its first run, `worktree:setup` writes `.env` in three layers, each overriding the last: `.env.example`, the main checkout's `.env` (the first path `git worktree list` prints), then this worktree's own database, named after its folder (`artnote_<folder>`) in the shared Docker Postgres, and a free port in 3100–3999 as `BASE_URL` (`scripts/worktree-env.ts`). An existing `.env` is never overwritten: to pick up later changes to the main `.env`, stop the dev server, delete this `.env` and run `vp run worktree:setup` again; the database and port stay the same. The dev server listens on `BASE_URL`'s port and fails rather than move to another one, because Better Auth rejects sign-ins from any other origin.

Seeded accounts (password `artnote-dev-password`):

| Email                | Role   | Use it to test                                           |
| -------------------- | ------ | -------------------------------------------------------- |
| `admin@example.com`  | admin  | the dashboard, as writer of every seed notice            |
| `writer@example.com` | admin  | notice ownership: another writer's notices are not found |
| `user@example.com`   | user   | a signed-in reader, refused from `/dashboard`            |
| `banned@example.com` | banned | a refused sign-in                                        |

The seed also creates 4 places (one whose only notice is a draft, one without a notice), 3 artists, 3 glossary terms and 4 notices (3 published, 1 draft), all by `admin@example.com`. « L’Adoration de l’Agneau mystique » has one image, hotlinked from Wikimedia Commons, and one detail on it.

Image and avatar uploads go to the local MinIO that `worktree:setup` starts (`compose.yaml`, bucket `artnote` shared by every worktree). A `.env` that lacks the `S3_*` variables, or still names ports 5432 and 9000, is outdated: copy the `S3_*` variables and the database port from `.env.example`, in the main checkout first, because new worktrees copy its `.env`.

## Commands

| Command                               | Use                                                                                                                                |
| ------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| `vp run check`                        | Everything CI runs: Prisma generate, validate and format check, `vp check` (format, lint, type check), `vp test`, knip, `vp build` |
| `vp run fix`                          | Format and apply lint fixes (`vp check --fix`)                                                                                     |
| `vp check`                            | Format check, type-aware lint and TypeScript type check in one pass; needs a generated Prisma client                               |
| `vp test` / `vp test watch`           | Vitest unit tests (`src/**/*.test.ts`, `scripts/**/*.test.ts`); tests import from `vite-plus/test`                                 |
| `vp run test:e2e`                     | Playwright end-to-end tests (`e2e/`) on a throwaway database; needs the Docker Postgres and MinIO (End-to-end tests below)         |
| `vp exec knip`                        | Unused files, exports and dependencies. Delete what it reports rather than ignoring it                                             |
| `vp run worktree:setup`               | Write `.env` if missing, start Postgres and MinIO, create this worktree's database, migrate, generate, seed. Safe to re-run.       |
| `vp run db:seed`                      | Re-run the seed (idempotent)                                                                                                       |
| `vp run db:reset`                     | Drop this worktree's database and set it up from scratch; other worktrees keep theirs                                              |
| `vp run db:down`                      | Stop the Postgres and MinIO containers, for every worktree                                                                         |
| `vp run prisma:migrate --name <name>` | Create a migration after editing `prisma/schema.prisma`                                                                            |

Use `vp` for everything: `vp run <script>` runs a `package.json` script (`vp dev`, `vp build`, `vp test` and `vp check` are Vite+ built-ins, so the `dev` script with its setup check is `vp run dev`), `vp exec <bin>` a dependency's binary, `vpx <file.ts>` a TypeScript script, `vp add` / `vp remove` / `vp update` change dependencies, and `vp pm <command>` forwards anything else to Bun. Never call `bun`, `bunx`, `npx` or `nvm` directly. A pre-commit hook (`.vite-hooks/pre-commit`, installed by `vp install`) runs `vp check --fix` on staged files.

To verify a change: run `vp run check` and commit any `src/routeTree.gen.ts` change it makes (CI fails on an uncommitted one), then `vp run test:e2e`. When a change alters what a reader or writer can see or do, add or update a test in `e2e/` for it. For UI details no test covers, also run the app and check the change in a browser, signed in with a seeded account when needed.

### End-to-end tests

`e2e/*.spec.ts` drive the real app in Chromium through Playwright (`playwright.config.ts`): sign-ins, access to the dashboard, notice ownership, publishing and reading. Each run recreates a database of its own, `<this worktree's database>_e2e` (`scripts/e2e-database.ts`: drop, create, `migrate deploy`, seed), and copies it for each of the 4 workers (`…_e2e1` to `…_e2e3`). It then builds the app and serves the build (`vp build`, `node .output/server/index.mjs`) once per worker, on 4 ports of its own in 10000–13999 (`scripts/e2e-env.ts`). Tests may create and change data freely without touching the worktree's database or its dev server.

- Run one spec with `vp run test:e2e e2e/<name>.spec.ts`. Don't add `--`: with it, Playwright drops the filter and runs the whole suite.
- Import `test` and `expect` from `e2e/fixtures.ts`, not `@playwright/test`. Its `signIn('admin' | 'writer' | 'user' | 'banned')` fixture signs in through Better Auth's endpoint; `notices` and `places` name the seed rows (`prisma/seed-data/`, which the seed writes from); `startNotice` opens the notice editor with a title.
- Leave the seed as you found it: change an account `newReader` signed up for the test, a record the test created, or restore the row through the `db` fixture. CI does not retry a failed test.
- Tests run in parallel (`fullyParallel`, 4 workers). Each worker has its own server and database, so a test never sees another worker's writes. The tests of one worker run one after another on its database, in an order that changes between runs: leave the seed as you found it, or create the rows the test changes. A test that depends on everything published while it runs goes in the `new-notices` project, which runs alone before the others.
- Find elements by role, label or the French text a reader sees. `page.goto` and `page.reload` wait until React has hydrated the page, Suspense content included (`waitForHydration`, `e2e/fixtures.ts`): input before it is lost. A page made from `browser` (`browser.newPage()`, `browser.newContext()`) does not: call `await waitForHydration(<page>)` after its `goto`.
- An assertion that something is absent (`toHaveCount(0)`) proves nothing until the page has loaded: assert something visible first, such as an empty state.
- Chromium and WebKit come from `vp exec playwright install chromium webkit`, once per machine. Tests whose title names an iPhone run in WebKit with iPhone emulation, the others in Chromium.
- A failure leaves a trace and a screenshot in `test-results/`. In CI, each failed E2E shard uploads them as a `playwright-report-<n>` artifact.

## Environments and QA

| Environment | URL                             | Deploys                                                      | Data                                  |
| ----------- | ------------------------------- | ------------------------------------------------------------ | ------------------------------------- |
| Local       | `BASE_URL` in `.env`            | `vp run dev`                                                 | this worktree's database, local MinIO |
| Preview     | a `*.artnote.melvyn.be` address | each push to a PR labelled `preview`; removed when it closes | staging's database and MinIO          |
| Staging     | https://stg.artnote.melvyn.be   | each push to `main` (a merged PR), a few minutes later       | its own, seeded                       |
| Production  | https://artnote.melvyn.be       | a push to `production`, moved by the Release workflow        | real notices and readers              |

Dokploy builds the `Dockerfile` for each one; the container migrates the database before it starts. Deploys don't wait for CI. Dokploy posts a preview's address on its PR.

**QA a change on staging or its preview, never on production.** Staging has the same four accounts as the local seed, with their own passwords. They live in the main checkout's `.env`, so `worktree:setup` copies them into this worktree's `.env`: `STAGING_URL`, `QA_ADMIN_EMAIL`/`QA_ADMIN_PASSWORD`, `QA_WRITER_…`, `QA_USER_…` and `QA_BANNED_…`. Read them from there:

```bash
set -a; source .env; set +a
```

- Don't print the passwords, paste them into PRs or comments, or change them. If the `QA_*` variables are missing from this worktree's `.env` (it predates them), delete it and run `vp run worktree:setup` again. If they are missing from the main checkout's `.env` too, or an account doesn't work, ask Melvyn instead of creating one.
- A preview shares staging's database: a migration on a labelled PR reaches staging at once, and what you create in a preview shows on staging. Start the titles of test notices, artists and places with `[QA]` and delete them afterwards. Leave the seed content as it is.
- Uploads on staging and previews are public files under `files.stg.artnote.melvyn.be`: upload only test images.
- Better Auth limits sign-ins per IP: space out sign-ins (about 10 seconds) when switching accounts.
- Umami does not measure staging or previews, so test page views and notice readings through the tests in `features/analytics`.

## Code layout

```
src/
  routes/              Pages and layouts (file routes). routes/api/** holds only the Better Auth
                       handler and the cron endpoint.
  features/<feature>/
    actions/           Server code: <entity>-queries.ts (reads), <entity>-mutations.ts (writes),
                       server-only helpers (they import '@tanstack/react-start/server-only').
    components/        React components of the feature.
    hooks/             React hooks, including React Query hooks and their query-key factories.
    lib/               Pure logic (no React, no Prisma client calls, no request; `import type`
                       of Prisma types is fine): filters, policies, aggregation.
                       Unit-tested next to the code as <name>.test.ts.
  schemas/             Zod schemas, a folder per entity and a file per use (row, form, filters,
                       inputs); enums.ts holds the allowed values of the plain-string columns.
  lib/                 Cross-feature infrastructure: env, Prisma, Better Auth, permissions,
                       guard middleware, uploads, SEO; and for the UI runMutation and format
                       (dates, counts, plurals).
  hooks/               Cross-feature React hooks (useDebounce, useIsMobile, useConstant).
  components/          UI shared by several features: StatCard, Painting, UserAvatar,
                       FullPageMessage, useValidatedForm. ui/: shadcn components, nothing else.
                       rich-text/: the rich text editors and viewer (a field adds its own marks
                       and buttons: the notice's terms and details live in notice-text/).
                       map/: the MapLibre map, its markers and popups. layout/: the app
                       shell, which composes features as routes do. data-table/: the dashboard tables (TableView, PagedTable,
                       RowMenu, SearchInput, useTableFilters).
e2e/                   Playwright end-to-end tests and their fixtures (fixtures.ts).
scripts/               Setup scripts: worktree setup, the e2e database, preflight checks.
```

Features: `artworks` (notices, public and dashboard, and the view count), `artists`, `exhibitions` (the writer's exhibitions and the reader's published ones: `/expositions`. A reader walks through one in « Promenade », a Three.js room driven by the page's scroll, or reads it in « Lecture »; the reading page stays in the document in both, hidden from sight in the first. `lib/promenade/` plans the walk, `components/promenade/` draws it; only `furnish-room.ts` and `room/` import Three.js, and `open-room.ts` downloads them when a promenade opens. « La salle », `/salle`, admins only for now, hangs every published notice with an image in one room to walk through freely: `hall` in code. `lib/hall/` reads the year and the size from free text, plans the room, finds the way around its partitions and moves the visitor; `components/hall/` draws it with the promenade's `room/` modules, and only its own `room/` imports Three.js. A notice opens over the room (`HallSheet`), without counting a view), `places` (and the maps), `terms` (the glossary), `analytics` (the Umami tracker: page views and notice readings), `admin-dashboard` (the dashboard home's own cards: content figures, quick actions and the link to Umami), `user-management`, `profile`, `auth`, `install` (the prompt to add ArtNote to a phone's home screen: a strip under the header, and the home page's card for 30 days after the strip is dismissed), `saved-notices` (« Enregistrer » on a notice and the account's `/notices-enregistrees` page; `SavedArtwork` in code), `new-notices` (the dot on « Notices » and the « Nouveau » tag: what each reader has seen, in the browser and, signed in, on the account), `notifications` (Web Push: the « Ne manquez aucune notice » invitation above the notices list and the bell in the header, device subscriptions, the service worker `public/sw.js`, and `notifySubscribers`, which the notice and exhibition mutations call at a first publication).

Dashboard lists come in two kinds. Artists, places and terms are server-paginated: `PagedTable` (`src/components/data-table/paged-table.tsx`) renders one page, the server filters, orders and pages (`paginate`, `pageWindow` in `src/lib/db/pagination.ts`), and each feature keeps its filter-to-`where` mapping as a pure builder in `lib/` (`buildPlaceWhere`; the text filters match through `idsContainingWords` and `idsContaining` (`src/lib/db/text-search.ts`), which ignores case and accents with Postgres `unaccent`). The writer's notices and the users are small lists loaded whole and filtered in the browser by tested `lib/` functions (`filterAdminArtworks`, `filterUsers`; users are capped at 100 by `fetchUsers`). The artists, places and users tables filter through `useTableFilters`, and every dashboard row's actions are a `RowMenu` (`EditMenuItem`, `DeleteMenuItem`). `buildArtworkWhere` belongs to the public notices list, not the dashboard.

Import from the file that defines a symbol (`@/features/artworks/actions/artwork-queries`). There are no barrel `index.ts` files; do not add any. A feature may import another feature's `actions/`, `hooks/` and `lib/` (the dashboard composes `artworks` and `user-management` queries); UI shared by several features lives in `src/components/`.

## Domain terms in code

Some domain terms carry other names in the schema and code:

| Term                      | In code                                                                              |
| ------------------------- | ------------------------------------------------------------------------------------ |
| Notice                    | `Artwork` model, `artwork*` in code; `noticeId` in the Umami notice reading          |
| Image attachment          | `ArtworkImage` model                                                                 |
| Artist credit             | `ArtworkArtist` model (an artist credited on one notice)                             |
| Writer / Author           | `Artwork.writer` (a `User`) / `AuthorSchema`                                         |
| Page view, notice reading | Umami page views and `notice_read` events, sent from `features/analytics` (no table) |
| View count                | `Artwork.viewCount`; its deduplication records are the `ViewRecord` model            |
| New notice                | `isNewNotice`; for an account, `User.noticesSeenAt` and `NoticeOpening`              |
| La salle                  | `Hall`, `hall*`: the room of every published notice (no table)                       |

## Writing a server function

All app data goes through `createServerFn` server functions. They are public HTTP endpoints, so each one has a guard (unless it serves public data) and a Zod validator:

```ts
export const updatePlace = createServerFn({ method: 'POST' })
  .middleware([requirePermission({ place: ['manage'] })]) // guard
  .validator(UpdatePlaceSchema) // Zod schema from src/schemas: parses the untrusted input
  .handler(async ({ data, context: { user } }) => {
    await prisma.place.update({ where: { id: data.id }, data: { /* … */ updatedById: user.id } });
  });
```

- **Guards** come from `src/lib/auth/functions.ts`: `dashboardAccessMiddleware` (admins: dashboard reads and notice writes), `requirePermission({ <resource>: [<action>] })` for a specific permission, `requireAuth` for a user's own data. Read the user from `context.user`, never from a second session lookup. Roles and permissions live in `src/lib/auth/permissions.ts`; `hasRolePermission` is the one check, used by the guards and by `PermissionGate` in the UI.
- **Validation**: pass a Zod schema to `.validator()`; never a pass-through function like `(x: T) => x`. Bound every string and number that reaches a query (`IdSchema`, `SearchTextSchema`, `.max()`).
- **Enforced by a test**: `src/lib/server-functions.test.ts` reads every `createServerFn` and fails when one has no guard (unless listed in its `PUBLIC_SERVER_FUNCTIONS`) or reads input without a schema. Adding a public server function means adding it to that list, on purpose.
- **Output**: parse Prisma results through the schemas in `src/schemas/`. Zod drops every key a schema does not declare, so the schema decides what leaves the server. Public reads use the public schemas: `PublicArtworkSchema` (no `writerId` or view counters), `PublicPlaceSchema` and `PublicArtistSchema` (no audit ids), and `AuthorSchema` for a writer (`id`, `name`, `image`), never `UserSchema`.
- **Rich text**: a server function that returns a text to read renders it with `renderRichText` (`src/lib/text/render-rich-text.ts`), which filters the stored HTML through the editor's schema. `RichTextViewer` inserts only its `RenderedText`, so public pages load no Tiptap: never import `extensions.ts` or a mark from a page's component.
- **Request limits** (`src/lib/request/`). Above one, the answer is a 429 (413 for a body) with a French message:

  | What                                                         | Limit                   | Where                                                        |
  | ------------------------------------------------------------ | ----------------------- | ------------------------------------------------------------ |
  | Request body                                                 | 11 MB (an image + 1 MB) | `server-entry.ts`, `limit-middleware.ts`                     |
  | Requests in progress                                         | 20 per client           | `limit-middleware.ts`                                        |
  | Requests the app handles (pages, server functions, `/api/*`) | 100 per 10 s per client | `limits.ts`, `src/start.ts`                                  |
  | Calls to `/stats/*`, counted apart                           | 100 per 10 s per client | `features/analytics/actions/umami-proxy.ts`                  |
  | Subscriptions to notifications                               | 10 per hour per client  | `limits.ts`                                                  |
  | Sign-ups                                                     | 10 per hour per client  | `limits.ts`, `lib/auth/server-auth.ts`                       |
  | Confirmation and password reset emails                       | 10 per hour per client  | the same; the email is not sent, the answer is the usual one |

  A client is an IPv4 address or an IPv6 /64 network (`networkOf`). Static files don't count, nor do the server functions a page calls while it renders. The counters live in memory, which assumes one container per environment. The address comes from `CLIENT_IP_HEADER`; without it only the body is limited. Better Auth also has its own limits for `/api/auth`. On staging and production, Traefik also caps each client at 250 requests in progress, static files included: the `inFlightReq` middleware of the app's Traefik config, set in Dokploy and not in this repository.

- **Errors**: server functions throw. A missing record is `throw notFound()`; a broken rule is `throw new Error('<message in French>')`. They never return `{ success, error }` objects and never swallow errors into `null` or `[]`. Guards are the one exception: they throw `UNAUTHORIZED_ERROR`, a marker that `UnauthorizedOrError` (`components/layout/unauthorized.tsx`) renders as a French page.
- **Notice ownership**: a writer reads, edits, publishes and deletes only their own notices in the dashboard: every such query filters with `ownedBy(user.id, …)` (`features/artworks/lib/artwork-status.ts`), and another writer's notice is reported as not found. Any admin can preview any notice. Public reads filter with `publishedWhere`.
- **Loaders have no side effects**: the router preloads a route's loader when a link is hovered (`defaultPreload: 'intent'`), so a loader's server function must only read. Writes triggered by visiting a page run from the page component (see `useRecordNoticeView`).
- **User administration** calls Better Auth's server API (`auth.api.*` with `getRequestHeaders()`), never the browser `authClient`.

## Reading and mutating from the UI

- **Page data**: the route `loader` calls server functions. The router waits for fresh loader data before it shows a page (`defaultStaleReloadMode: 'blocking'`), so a form may read its record once, on mount. Return un-awaited promises for content that streams behind `<Suspense>` and `use()` (see `routes/dashboard/index.tsx`); a `StatCard` takes such a promise and shows its own skeleton.
- **Client-driven reads** (tables with filters, pickers): React Query hooks in `features/<feature>/hooks/`, keyed by the feature's key factory (`artistKeys`, `placeKeys`, `userKeys`).
- **Mutations**: go through `runMutation` (`src/lib/run-mutation.ts`): its callback calls the server function, then refreshes, `router.invalidate()` for loader data, `queryClient.invalidateQueries({ queryKey: <keys>.all })` for React Query data. It toasts the success, and on failure logs the error and toasts the French message the component gives; never show `error.message`, which can carry internals.
- **Forms**: validate with the same Zod schema the server function uses: `zodResolver(Schema)` for react-hook-form forms (the notice editor, the profile, sign-in), `useValidatedForm(Schema, save)` for plain forms read from `FormData` (artists, places), which shows each field's message beside it. The one extension is the notice editor: `ArtworkEditorSchema` adds each attached image's details for previews, and `ArtworkFormSchema` drops them on the server. Import `z` from `@/lib/zod`, never from `'zod'`: it sets French default messages, so give a field a custom message only when the default is unclear.

## Analytics

Audience measurement uses Umami Cloud. The root layout renders Umami's script only where `UMAMI_WEBSITE_ID` is set (production), served with its collect endpoint under `/stats/` on our own domain (`umami-proxy.ts`, a Nitro handler). A call Umami does not answer within 10 seconds gets a 504, and `log-umami-errors.ts` (a Nitro plugin) logs it. Automatic page views are off: `useUmamiPageViews` sends one for each page, except where a route declares `staticData: { measured: false }` (the dashboard and notice previews), and notice pages send a `notice_read` with its reading-time bracket when the reader leaves (`useNoticeReading`). The rules live in the pure, tested `features/analytics/lib/umami.ts`. Every send goes through `trackEvent` (`features/analytics/hooks/track-event.ts`); each feature names its own events. The install prompt sends `install_prompt_opened`, `install_prompt_dismissed` and `app_installed` (Android only: iOS reports no install). The invitation and the bell send `push_subscribed` and `push_unsubscribed`. Umami is cookieless, and missing or blocked it does nothing. Admins read the figures in Umami, from the "Voir les statistiques" link on the dashboard home; the app has no analytics charts or queries. The first-party analytics tables were dropped; their earlier daily summaries survive only in a CSV archive outside the repo.

`Artwork.viewCount` is a separate server-side counter: the notice page calls `recordNoticeView` on mount (`useRecordNoticeView`), which counts published notices only, once per client IP per 30 minutes, and stores only salted IP hashes (`features/artworks/actions/view-count.ts`). A Dokploy schedule calls `/api/cron/prune-view-records` nightly with `CRON_SECRET` to delete the deduplication records that can no longer affect a count, and the images no notice or exhibition uses, with their files, a day after their upload (`features/artworks/actions/image-cleanup.ts`), and to measure the stored images whose width or height is missing (`features/artworks/actions/image-sizes.ts`); it is the only cron (README, Deployments). The IP comes from the header named by `CLIENT_IP_HEADER` (`x-real-ip`, set by Traefik); where it is unset, such as on the local dev server, views are not counted.

## Environment

Read configuration from `env` (`src/lib/env/env.ts`), never from `process.env`. The schema is in `src/lib/env/schema.ts`. With `NODE_ENV=production` (the Docker image) the server refuses to start without `BETTER_AUTH_SECRET`. On a Dokploy preview, `DOKPLOY_DEPLOY_URL` replaces `BASE_URL`. The `S3_*` variables are all set or all unset; without them uploads fail. The cron endpoint rejects every request when `CRON_SECRET` is unset. `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY` and `VAPID_SUBJECT` are all set or all unset; push is on only with them and without `DOKPLOY_DEPLOY_URL`, so the invitation and the bell are hidden on previews and on a dev server without a key pair. `RESEND_API_KEY` is set on staging and production only; previews and the dev server log the email links instead of sending them. `UMAMI_WEBSITE_ID` is optional and set in production only; without it no Umami script is rendered. `ALLOW_INDEXING=true` is set in production only and decides what "production" means for search engines: without it (staging, previews, the dev server) every response carries `X-Robots-Tag: noindex, nofollow` (`src/start.ts`) and `/robots.txt` disallows everything (`src/lib/search-indexing.ts`); with it, `/robots.txt` names `/sitemap.xml`, which lists the public pages and every published notice and exhibition.

## Database

- `PRISMA_DATABASE_URL` selects the connection (`src/lib/db/client.ts`), a `postgresql://` URL through `@prisma/adapter-pg`. A connection not obtained within 5 s and a query not answered within 15 s fail; `prisma migrate` has no such limits.
- Schema: `prisma/schema.prisma`. The client is generated into `src/generated/prisma` (gitignored) and imported from `@/generated/prisma/client`.
- `status`, `role` and place `type` are plain strings; the allowed values live in Zod enums in `src/schemas/enums.ts`.
- Every container runs `prisma migrate deploy` when it starts, previews included, and previews share staging's database, so a migration reaches it as soon as a branch deploys: keep migrations backward compatible.
- Worktrees share one Postgres container (`compose.yaml`, port 5442) but each uses its own database, so seeding or resetting one never touches another.
- Only run migrations, resets and seeds against the local Docker database. `worktree:setup`, `db:reset` and the seed refuse a non-local host (`scripts/assert-local-db.ts`).

## Lint

`vp check` runs Oxlint as `lint.config.ts` sets it up, type-aware; CI fails on any diagnostic. The rules come in three layers, each in its own file in `lint/`:

- **Oxlint** (`lint/oxlint.ts`): every category but nursery (correctness, suspicious, pedantic, perf, style, restriction), with the `eslint`, `typescript`, `react`, `unicorn`, `oxc`, `import`, `promise`, `vitest`, `jsx-a11y` and `node` plugins. `OXLINT_OFF` lists the rules that are off: each one contradicts the code style (`func-style`, `no-ternary`, `no-null`, `sort-imports`, which Oxfmt does), or the stack (`react-in-jsx-scope`, `no-nodejs-modules`). `OXLINT_SETTINGS` holds the rule options, such as `max-lines-per-function` at 50 lines and `strict-boolean-expressions` with nullable strings allowed.
- **Package plugins** (`lint/packages.ts`): the recommended rules of the TanStack Router and Query, Zod and Playwright plugins, `vite-plus/prefer-vite-plus-imports`, better-tailwindcss, `@shadcn/lint`, the leaked-resource rules of `@eslint-react` and `prisma/no-unsafe`.
- **Landmines** (`lint/landmines.ts`): the `@interfere/landmines` rules that the first two layers do not cover.

Overrides in `lint.config.ts`: tests and `e2e/` relax the unsafe-type rules and the function length; `e2e/` adds the Playwright rules and drops their vitest twins; `public/` (the service worker, no types) drops the unsafe-type rules; `e2e/`, `prisma/` and `scripts/` may `await` in a loop.

What the rules ask of the code:

- No comments except a one-line `// WARNING: …` for a real footgun (put the rationale in the PR) and JSDoc on exports. No explicit return types (use `satisfies` for a contract). At most six exports per module, few files per folder, tests beside their module, a blank line between statements, braces on every `if` and loop.
- Import across folders through an alias, never `../`: `@/` for `src/`, `~/` for the repository root (`~/prisma/seed-data/users` from `e2e/`). Oxfmt sorts the imports.
- Restyle a shadcn component through its variants, never its `className`: `<Button variant="ghost-muted" shape="pill">`. `className` may set layout and spacing only. When no variant fits, add one in `src/components/ui/`. A `Skeleton` may also set its shape.
- No arbitrary Tailwind values (`text-[2.1rem]`) or raw palette colours: use the scale, or a token or utility in `src/styles.css` (`text-title`, `h-map`). No inline styles but CSS custom properties, read by a class (`left-(--region-x)`).
- Dashboard table columns set their layout in `meta.layout` (`{ from: '2xl' }` shows the column from a 42rem-wide table), not in classes.
- In unit tests, `describe(fn, …)` names the tested function, and `toStrictEqual` compares objects.

`vp run fix` applies the fixable rules. `src/components/ui/` (shadcn components only) is not linted or type-checked by `vp check`; `vp build` still bundles it, without a type check. knip skips it too, because shadcn components export variants the app may not use yet.

Lint enforces no boundaries. Keep them by hand: pages, components, hooks and feature `lib/` code never import `@/lib/db/prisma`, `@/lib/auth/server-auth`, `@/lib/auth/session` or `@/lib/env/env`; they reach the server through server functions. Modules that must stay on the server import `@tanstack/react-start/server-only`, so the build fails if one reaches the browser bundle. Type-only imports use `import type`.

The mass style commits are listed in `.git-blame-ignore-revs`: run `git config blame.ignoreRevsFile .git-blame-ignore-revs` once to skip them in `git blame`.

## Conventions

- User-facing text is French; code, identifiers and commits are English.
- Commits follow Conventional Commits (`feat:`, `fix(scope):`, `chore:`).
- New pure logic gets a unit test next to it. Unit tests do not need a database; keep Prisma calls in `actions/` and the logic they feed in `lib/`. Behaviour that needs the database, the server and the UI together is tested in `e2e/`.

## Branches and releases

- Branch from `main` as `feat/*` or `fix/*` and open the PR against `main`. `main` deploys to staging; the `preview` label on a PR gives it a Dokploy preview.
- CI (`.github/workflows/ci.yml`) has two required checks on `main`. "Check" runs `vp run check`, fails if the build changed committed files, and runs `vp pm audit -- --audit-level=high`. "E2E" passes when three parallel shards of `vp run test:e2e` pass, each against its own Postgres service.
- Nobody pushes to `main`, `v*` tags or `production`. A release is the Release workflow (`workflow_dispatch` with `patch`, `minor` or `major`): it bumps `package.json`, tags, creates the GitHub Release and moves `production`; Rollback moves `production` to an earlier tag. See the README's Deployments section.
