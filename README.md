# BUYTIVA Procurement Platform


BUYTIVA is a procurement platform built with Flutter and Dart in apps/mobile, SvelteKit in apps/web, a Node.js, TypeScript, and Fastify API in root src, and PostgreSQL with Prisma in root prisma.

The Ansofra structure is preserved as the complete file map. A path being present does not mean its capability is implemented. Identity, applications, staff management and an initial procurement workflow are implemented in part. Messaging is available for existing shopping requests on web and mobile. Checkout, payment collection, payouts, reviews and file moderation remain incomplete. See `docs/implementation/PHASE_0_TO_2_MASTER_CHECKLIST.md` and `docs/implementation/RELEASE_READINESS.md` for evidence and open release gates.

The delivery plan is maintained in the [master roadmap](docs/roadmap/MASTER_ROADMAP.md), [implementation backlog](docs/roadmap/IMPLEMENTATION_BACKLOG.md), [dependency matrix](docs/roadmap/DEPENDENCY_MATRIX.md), [release gates](docs/roadmap/RELEASE_GATES.md), and [backend/frontend parity matrix](docs/roadmap/FRONTEND_BACKEND_MATRIX.md). The machine-readable work-package checklist is `docs/roadmap/feature-checklist.json`.

## Current verified behavior

- Fastify serves GET /api/v1/health and returns a successful status response.
- The web app renders the procurement landing page with BUYTIVA branding.
- The Flutter app renders the procurement entry screen with the existing green Material 3 theme.
- Customer shopping lists persist through the authenticated API on web and mobile. Messaging persists text, replies, timestamps and attachment metadata in PostgreSQL, uses short-lived Socket.IO tickets for live updates, and keeps a bounded client cache (web localStorage; mobile secure storage).
- Message images are stored on the API host filesystem and are inaccessible after 14 days; a scheduled cleanup removes expired files while retaining message metadata.
- A generated Prisma baseline migration creates the current schema on fresh databases. `pnpm db:migrate:deploy` is used for clean deployments and CI.
- No production database has been synchronized by this workspace.

See the migration plan at docs/architecture/marketplaceMigration.md for the compatibility audit, phase results, tests, and external blockers. The Ansofra layout remains documented in ansofra-procurement-corrected-structure.md.

## Requirements

- Node.js 22.17 or newer and pnpm 11.24.0
- PostgreSQL for database-backed features
- Flutter 3.50.1 (Dart 3.14) or newer for mobile analysis, tests, and Android builds

## Start the backend

```sh
cp .env.example .env
pnpm install
pnpm dev
```

The API listens on port 3000. Identity, customer shopping-list, conversation and message routes are registered alongside GET /api/v1/health; see the generated OpenAPI documentation at /api/v1/docs. Conversations are limited to existing shopping requests. Shopping-list submission alone does not create a quotation or order, and no real payment verification is integrated.

## Start the web app

```sh
pnpm --filter @buytiva/web dev
```

## Start the mobile app

```sh
cd apps/mobile
flutter pub get
```

Pass `--dart-define=API_BASE_URL=https://<your-api-origin>` to `flutter run` or `flutter build apk`. Android CI always runs Flutter analysis and tests. The APK artifact is optional: CI skips its build and upload when the repository variable `API_BASE_URL` is unset, and rejects it if configured with a non-HTTPS URL or a path/query/fragment. Configure the public HTTPS API origin to produce the artifact; no placeholder URL or nonfunctional APK is generated. The uploaded release APK is unsigned; production signing is not configured.

## Messaging media storage

The API currently stores image bytes under `MESSAGE_MEDIA_DIRECTORY` (default `storage/message-media`). Production deployments must mount a persistent, private volume at this path, back it up according to operational policy, and restrict filesystem access to the API process. Cloudflare Workers do not provide durable local disk; do not deploy local media storage there. For a Workers deployment, configure a durable object store such as R2 before enabling uploads. The R2 adapter and production bucket configuration are not included.

Text messages and reply relationships are retained in PostgreSQL. Image access expires at 14 days even if the hourly deletion worker has not run yet; the worker removes expired files and leaves message history intact. Web message cache entries are scoped to the signed-in user and refreshed after 30 seconds; mobile caches use platform secure storage with the same freshness window.

## Checks

```sh
pnpm db:generate
pnpm --filter @buytiva/web check
pnpm test
pnpm typecheck
pnpm build
pnpm check:file-length
pnpm --filter @buytiva/web check
pnpm db:validate
```

Use `pnpm db:migrate:deploy` for a fresh database. The checked-in migration is an initial baseline generated from the current Prisma schema. Existing databases created with `db:sync` must be backed up and schema-compared before adoption; do not apply the initial migration blindly or use `migrate resolve` without verifying every object. `pnpm db:sync` is restricted to isolated disposable databases. Production financial transfers stay disabled until Paystack eligibility, funds availability, compliance, and approvals are verified.

CI applies the checked-in migration to a disposable PostgreSQL database before running database-backed tests. To run them locally, set `DATABASE_URL` and `AUTH_TEST_DATABASE_URL` to the same dedicated test database, run `pnpm db:migrate:deploy`, then `pnpm test --no-file-parallelism`. These tests delete records; never point them at production or a shared database.

The mobile and web error catalogs share the same error contract; update both copies together. CI checks their contract fields while allowing platform-specific artwork. The Flutter lockfile is checked in at `apps/mobile/pubspec.lock`; CI resolves dependencies from this lockfile before analysis, tests and the unsigned APK build.
