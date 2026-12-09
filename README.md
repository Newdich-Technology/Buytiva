# BUYTIVA Procurement Platform


BUYTIVA is a procurement platform built with Flutter and Dart in apps/mobile, SvelteKit in apps/web, a Node.js, TypeScript, and Fastify API in root src, and PostgreSQL with Prisma in root prisma.

The Ansofra structure is preserved as the complete file map. A path being present does not mean its capability is implemented. Identity, applications, staff management and an initial procurement workflow are implemented in part. Checkout, payment collection, payouts, reviews, chat and file moderation are not complete. See `docs/implementation/PHASE_0_TO_2_MASTER_CHECKLIST.md` and `docs/implementation/RELEASE_READINESS.md` for evidence and open release gates.

The delivery plan is maintained in the [master roadmap](docs/roadmap/MASTER_ROADMAP.md), [implementation backlog](docs/roadmap/IMPLEMENTATION_BACKLOG.md), [dependency matrix](docs/roadmap/DEPENDENCY_MATRIX.md), [release gates](docs/roadmap/RELEASE_GATES.md), and [backend/frontend parity matrix](docs/roadmap/FRONTEND_BACKEND_MATRIX.md). The machine-readable work-package checklist is `docs/roadmap/feature-checklist.json`.

## Frontend testing demos (no backend required)

Backend development is on hold for this delivery. The web and Android demo
workspaces use fictional, resettable data for **Customer, Procurer, Admin and
Super Admin**. They do not authenticate with the API or modify real records.
This is a UI testing build, not a production release or a claim that every
roadmap capability is complete.

### Demo accounts

| Role | Demo email |
|---|---|
| Customer | `customer@demo.buytiva.test` |
| Procurer | `procurer@demo.buytiva.test` |
| Admin | `admin@demo.buytiva.test` |
| Super Admin | `superadmin@demo.buytiva.test` |

All four use the public, **demo-only** password `BuytivaDemo2026!`.
These are synthetic local accounts, not production credentials.

### Try the web

```sh
pnpm install --frozen-lockfile
pnpm --filter @buytiva/web demo
```

Open **http://localhost:5173/demo**. Select a role to fill the credentials and
sign in. The existing marketing website remains at `/`. With an ordinary
`dev`, `build` or `preview` invocation, `/demo` returns 404 unless the server is
explicitly started with `BUYTIVA_DEMO_MODE=true`. Do not enable it on a live
production service.

Explore shopping lists and items, procurer discovery, non-payable quotation
previews, order details/timelines, messages, support cases, notifications,
profiles/addresses, procurer coverage and availability, application reviews,
staff controls and the local audit trail. Menus differ by role. Sample edits
are in memory and reset on reload, sign-out or **Reset sample data**. Demo
sign-in is scoped to the current browser tab. Do not enter real personal data.

Financial previews never represent an actual payment, account balance,
refund, payout or verification. Checkout and withdrawals are unavailable.
Demo role menus are presentation only, not a replacement for live server
authorization.

### Download the Android demo APK

In GitHub, open **Actions → Android demo APK → a successful run → Artifacts**.
Download the demo APK artifact ZIP, extract it, and install the `.apk` on an
Android device (or use `adb install -r path/to/app-debug.apk`). It is a
debug-signed, explicitly labelled offline demo, not a Play Store release.
No payment-provider or backend credentials are needed.
If Android reports a signing conflict with an older debug build, uninstall
that demo first (this clears its local data), then install the new APK.

The workflow runs on this feature branch and relevant pull requests; after
the workflow is on the default branch it can also be started with **Run
workflow**. Artifact retention is limited, so rerun the workflow if expired.
See [mobile demo instructions](apps/mobile/README.md) for the exact build
command and device notes. No PR is automatically merged or production
deployment performed.

### Frontend demo checks

```sh
pnpm --filter @buytiva/web check
pnpm --dir apps/web exec playwright test --config playwright.demo.config.ts --workers=2
pnpm --filter @buytiva/web build
```

The browser suite checks role workflows, disabled-by-default demo access,
absence of real API authentication, escaped sample messages, public pages,
theme/large text and layout widths from 320 to 1440 pixels. GitHub's
**Frontend demo checks** workflow uploads screenshots and failure traces.
These checks do not establish production/backend readiness.

## Current verified behavior

- Fastify serves GET /api/v1/health and returns a successful status response.
- The web app renders the procurement landing page with BUYTIVA branding.
- The Flutter app renders the procurement entry screen with the existing green Material 3 theme.
- Prisma schema files define the current database contract. The db:sync package script applies schema synchronization to a configured database after it has been reviewed.
- No production database has been synchronized by this workspace.

See the migration plan at docs/architecture/marketplaceMigration.md for the compatibility audit, phase results, tests, and external blockers. The Ansofra layout remains documented in ansofra-procurement-corrected-structure.md.

## Requirements

- Node.js 22.17 or newer and pnpm 11.24.0
- PostgreSQL for database-backed features
- Flutter 3.38.9 (Dart 3.10) or newer for mobile analysis and tests

## Start the backend

```sh
cp .env.example .env
pnpm install
pnpm dev
```

The API listens on port 3000. Identity and customer shopping-list routes are registered alongside GET /api/v1/health; see the generated OpenAPI documentation at /api/v1/docs. Shopping-list submission alone does not create a quotation or order. Separate request, quotation and initial order routes exist, but no real payment verification is integrated.

## Start the web app

```sh
pnpm --filter @buytiva/web dev
```

## Start the mobile app

```sh
cd apps/mobile
flutter pub get
flutter run
```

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

Use pnpm db:sync only after reviewing the configured target database. Production financial transfers stay disabled until Paystack eligibility, funds availability, compliance, and approvals are verified.

CI runs the database-backed auth tests against a disposable PostgreSQL database. To run them locally, set `DATABASE_URL` and `AUTH_TEST_DATABASE_URL` to the same dedicated test database, then run `pnpm db:sync` and `pnpm test --no-file-parallelism`. These tests delete authentication records; never point them at production or a shared database. The empty migration directory means this test setup uses schema synchronization, not migration validation.

The mobile and web error catalogs share the same error contract; update both copies together. CI checks their contract fields while allowing platform-specific artwork. The mobile package lockfile has not yet been generated, so Flutter dependency resolution is not currently locked.
