# Buytiva implementation backlog

This backlog is the source of truth for scope, dependencies, evidence, and blockers for all 23 roadmap work packages. Status is a conservative planning snapshot dated 2026-11-30. PR #3 is open and unmerged; its reported work is marked in progress, never as merged or release-ready. WP-01 through WP-22 have corresponding GitHub issues linked below.

## Frontend-only demo delivery — 2026-12-09

Backend development is paused at the owner's request. This delivery advances
WP-18, WP-19, WP-20 and WP-21 with explicitly opt-in, offline role demos and an
Android demo APK artifact workflow, without changing API or database behavior.
See the root README for demo credentials and startup/download instructions.

The web `/demo` workspace has customer list/item editing, sample discovery and
non-payable quotes, order detail/timeline views, local messages and support,
notifications, profiles/addresses, procurer coverage/availability, operations
application reviews, and Super Admin staff/audit previews. Responsive browser
checks cover role screens and public pages; no live payment or balance is
fabricated. Flutter's `DEMO_MODE` build is likewise isolated from live login.

Production integration and the broader work packages below remain **partial**.
Mock activity is not evidence that backend authorization, financial policies,
provider verification, device distribution or all production workflows are done.
No merge or production deployment is part of this delivery.

## WP-00 — Repository instructions and master delivery system

- **Priority / dependencies:** P0 / none.
- **Scope:** Repository guidance, architecture alignment, complete WP-00–22 roadmap, machine-readable checklist, feature/API parity matrix, dependency and release gates, PR/issue templates, and backlog tracking.
- **Implementation checklist:** Add `.github/copilot-instructions.md`; align it with the Buytiva architecture agent; add `docs/roadmap/{MASTER_ROADMAP,IMPLEMENTATION_BACKLOG,DEPENDENCY_MATRIX,RELEASE_GATES,FRONTEND_BACKEND_MATRIX}.md`; add `feature-checklist.json`; make templates actionable; validate roadmap metadata and backlog links in CI.
- **Tests and security:** Validate JSON/YAML syntax, links/paths, stable IDs, dependency references, statuses, and template headings. Instructions must retain financial, permission, privacy, migration, and deployment safeguards.
- **Acceptance:** All work packages are actionable and traceable; no existing work or architecture is overwritten; current PR state and unverified evidence are explicit.
- **Status / evidence:** In progress on this branch. Existing PR #3 is open, its latest visible CI and CodeQL checks passed, and its own description lists substantial remaining release gaps.
- **PR / blockers:** PR reference to be recorded after opening; no external blocker.

## WP-01 — Backend foundation and database safety · [#4](https://github.com/Newdich-Technology/Buytiva/issues/4)

- **Priority / dependencies:** P0 / none.
- **Scope:** Startup/shutdown, readiness, validated configuration, secrets, logging, headers/CORS/CSRF as applicable, request IDs, errors, API versioning, OpenAPI, constraints, safe migrations, retry safety, jobs, CI.
- **Implementation checklist:** Verify each boot/health/error path; validate environment and secret requirements; document migration/rollback and job recovery; add non-destructive database checks.
- **Tests and security:** Startup/shutdown and signal tests, missing config, DB outage, liveness/readiness distinction, invalid requests, migrations and file-length checks; no sensitive values in logs.
- **Acceptance:** Backend fails safely on invalid configuration, reports dependency health accurately, and has a reviewed migration/rollback path.
- **Status / evidence:** Partial. The startup/configuration slice is under review in [PR #27](https://github.com/Newdich-Technology/Buytiva/pull/27): validates `HOST`, `PORT`, and `NODE_ENV`; defers Prisma initialization until after validation; waits for in-flight startup before shutdown cleanup; and aligns the production start script with the compiler output. Focused tests (17), backend unit tests (116 passed, 1 skipped, 1 todo), typecheck, build, file-length, and invalid-configuration smoke tests passed. The unfiltered unit run still fails five frontend suites because `$app/tsconfig` cannot be resolved. Readiness, full secrets validation, migrations, and operational controls remain.
- **PR / blockers:** PR #27 is stacked on PR #3. A dedicated disposable PostgreSQL database is still required for database-backed integration validation; deployment evidence is unavailable.

## WP-02 — Authentication and identity completion · [#5](https://github.com/Newdich-Technology/Buytiva/issues/5)

- **Priority / dependencies:** P0 / WP-01.
- **Scope:** Registration, OTP, password login/recovery/change, sessions and refresh rotation, replay prevention, logout/revocation, privileged MFA/recovery, suspension, granular permissions, admin onboarding, audit.
- **Implementation checklist:** Complete customer and privileged flows; fence concurrency and replay; define MFA recovery safely; audit privileged actions; integrate supported web/mobile flows.
- **Tests and security:** OTP/reset replay and enumeration, token/session fixation, concurrent refresh/password/MFA operations, suspended accounts, authorization boundaries, device revocation, and HTTP-level regressions.
- **Acceptance:** Full supported customer/staff lifecycle works over real APIs; stale or replayed credentials cannot regain access; privileged actions are authorized and audited.
- **Status / evidence:** Partial. PR #3 reports selected OTP, session, password, MFA, and concurrency fixes. This change serializes staff invitation issuance and retries only Prisma `P2034` or the PostgreSQL adapter's `DriverAdapterError` transaction-write-conflict cause (SQLSTATE `40001` / `40P01`) so overlapping invitations cannot leave multiple usable tokens. `pnpm typecheck`, `pnpm check:file-length`, and `git diff --check` passed. After initializing an ephemeral PostgreSQL 16 `buytiva_test`, `pnpm db:sync` and `DATABASE_URL=postgresql://ci:ci@127.0.0.1:55436/buytiva_test AUTH_TEST_DATABASE_URL=postgresql://ci:ci@127.0.0.1:55436/buytiva_test BUYTIVA_DISPOSABLE_TEST_DB=1 pnpm exec vitest run tests/integration/security/staffConcurrency.test.ts` passed (1 file, 2 tests). MFA recovery, bootstrap, full lifecycle, and deployed-provider validation remain outstanding.
- **PR / blockers:** Depends on WP-01; this focused staff invitation concurrency follow-up is in [PR #36](https://github.com/Newdich-Technology/Buytiva/pull/36), stacked on PR #3. Disposable PostgreSQL and live email/provider evidence remain outstanding.

## WP-03 — Procurer applications and account activation · [#6](https://github.com/Newdich-Technology/Buytiva/issues/6)

- **Priority / dependencies:** P1 / WP-01, WP-02.
- **Scope:** Applications, verification, tracking, review, approval/rejection/information requests, secure expiring invitations, one-time acceptance, setup, activation, audit history.
- **Implementation checklist:** Verify transitions and token invalidation; enforce staff permissions and recent MFA; implement real application, tracking, review, and setup consumers.
- **Tests and security:** Ownership, duplicate/replay/expired invitations, unauthorized decisions, concurrent review and acceptance, account state, and audit history.
- **Acceptance:** Only an authorized review can activate a procurer; invitation acceptance is one-time, time-bounded, and audited.
- **Status / evidence:** Partial. PR #3 reports application/invitation endpoints and web screens but reports admin/mobile integration as partial.
- **PR / blockers:** Depends on WP-02; no external blocker identified.

## WP-04 — Customer addresses and procurer coverage · [#7](https://github.com/Newdich-Technology/Buytiva/issues/7)

- **Priority / dependencies:** P1 / WP-01, WP-02, WP-03.
- **Scope:** Customer address CRUD/preference and validated location data; procurer service zones, availability, and delivery fees.
- **Implementation checklist:** Enforce owner access; expose eligible coverage; connect customer address and procurer coverage consumers to real APIs.
- **Tests and security:** Cross-customer object access, invalid locations, preferred-address consistency, disabled/unsupported zones, and fee changes.
- **Acceptance:** Customers manage only their own addresses, and discovery excludes procurers who do not serve the selected destination.
- **Status / evidence:** Partial. PR #3 contains the authenticated address API and Flutter screens. This branch adds a server-rendered SvelteKit customer address workflow using that API contract, with browser coverage for create/edit/prefer/delete, validation, API failure, and role redirection against a local mock API. The Svelte check passed with zero errors and one pre-existing CSS warning; the production build passed. `CI=true pnpm --dir apps/web exec playwright test --repeat-each=2 --workers=4` passed 20/20 after allowing streamed address data to settle and narrowing an existing animated-SVG test locator. These tests use a local mock API; real backend/device integration remains unverified.
- **PR / blockers:** Depends on WP-02 and procurer approval. The web slice is in [PR #26](https://github.com/Newdich-Technology/Buytiva/pull/26), stacked on PR #3; procurer service-zone management and coverage-based discovery remain unimplemented.

## WP-05 — Pricing engine and procurer discovery · [#8](https://github.com/Newdich-Technology/Buytiva/issues/8)

- **Priority / dependencies:** P1 / WP-03, WP-04.
- **Scope:** Configurable fees, delivery, platform commission, pricing versions/snapshots, eligible procurer search, availability, sorting, filtering, pagination.
- **Implementation checklist:** Confirm policy semantics with owner; calculate server-side with exact arithmetic; expose explainable breakdowns and stable snapshots.
- **Tests and security:** Threshold boundaries, rounding, overflow, client-total tampering, duplicate commission, policy history, and eligibility.
- **Acceptance:** Only eligible procurers are returned with server-calculated, reproducible totals and no unapproved pricing behavior.
- **Status / evidence:** Partial. PR #3 reports pricing/discovery APIs; its description says threshold and commission semantics still need product approval and frontend consumers are missing.
- **PR / blockers:** Depends on WP-03 and WP-04; threshold meaning is a product blocker.

## WP-06 — Complete shopping-list experience · [#9](https://github.com/Newdich-Technology/Buytiva/issues/9)

- **Priority / dependencies:** P1 / WP-02, WP-04.
- **Scope:** Create/rename/edit/delete lists and items, quantities/units/prices/notes, drafts/submission, snapshots/history.
- **Implementation checklist:** Verify backend state transitions and ownership; build real web and Flutter list creation and editing flows.
- **Tests and security:** Invalid quantities/prices, cross-owner access, concurrent edits, immutable submitted snapshots, retries and duplicate submission.
- **Acceptance:** Customers can manage and submit persisted lists on web and mobile without mock success.
- **Status / evidence:** Partial. Flutter now connects customer list creation, paging, rename/delete, item add/edit/remove, and submission to the authenticated API; the full Flutter suite passes locally, including exact NGN minor-unit conversion. The SvelteKit consumer remains unverified.
- **PR / blockers:** Depends on WP-02 and address context from WP-04.

## WP-07 — Quotations and order management · [#10](https://github.com/Newdich-Technology/Buytiva/issues/10)

- **Priority / dependencies:** P0 / WP-02, WP-03, WP-04, WP-05, WP-06.
- **Scope:** Requests, procurer selection, quotation issue/revision/expiry/acceptance, order assignment, timeline, progress, delivery and customer confirmation, cancellations.
- **Implementation checklist:** Verify transaction boundaries and allowed transitions; add integrated web/mobile order actions and timeline; keep payment-dependent transitions blocked until verified.
- **Tests and security:** Quote expiry/staleness, duplicate submission, owner/assignee checks, concurrent acceptance/completion, cancellations, unverified payment and disputes.
- **Acceptance:** The lifecycle is transaction-safe; procurers cannot unilaterally confirm final completion; no order proceeds on unverified payment.
- **Status / evidence:** Partial. PR #3 reports selected quotation/order APIs and PostgreSQL journey tests. This branch adds an authenticated, role-specific, read-only web order list using the customer/procurer list contracts; `CI=true npm exec --yes --package=pnpm@11.24.0 -- pnpm --dir apps/web exec playwright test tests/orders.spec.ts tests/customerAddresses.spec.ts --workers=1` passed 13/13 against the local API mock. Payment, transition, detail/timeline actions, and real-backend integration are not included or verified.
- **PR / blockers:** This web list is in focused [PR #39](https://github.com/Newdich-Technology/Buytiva/pull/39), stacked on [PR #3](https://github.com/Newdich-Technology/Buytiva/pull/3). Depends on WP-03 through WP-06 and WP-09 before payment-gated transitions.

## WP-08 — Verified customer reviews and reputation · [#11](https://github.com/Newdich-Technology/Buytiva/issues/11)

- **Priority / dependencies:** P1 / WP-07, WP-10 for public reputation.
- **Scope:** One eligible review per completed order, rating/comment, edit rules, moderation/reporting, responses, history, aggregate summaries.
- **Implementation checklist:** Keep customer review private until policy and reversal safety are approved; implement abuse/moderation controls and clients; recalculate eligibility after reversals.
- **Tests and security:** Fake/self/cross-customer/duplicate reviews, stored XSS, concurrent moderation/reporting, permission boundaries, refunds/reversals and aggregate exclusion.
- **Acceptance:** Only verified eligible orders admit reviews; public visibility remains disabled until WP-10 and owner policy approval.
- **Status / evidence:** Partial. PR #3 reports private versioned review/report/moderation flows; its readiness report explicitly keeps public reputation disabled.
- **PR / blockers:** Depends on WP-07; public launch blocked on WP-10 and approved review/refund policy.

## WP-09 — Paystack sandbox and financial ledger · [#12](https://github.com/Newdich-Technology/Buytiva/issues/12)

- **Priority / dependencies:** P0 / WP-01, WP-07.
- **Scope:** Provider adapter, sandbox initialization/verification, signed webhook, event deduplication/reconciliation, payment history, double-entry ledger and financial allocation.
- **Implementation checklist:** Separate goods, delivery, service fee, commission, pending/available earnings, refund/reversal and transfer liabilities; keep live operations disabled.
- **Tests and security:** Signature failures, replay/idempotency, amount/reference mismatch, duplicate callbacks, reconciliation, ledger balancing, atomicity and concurrency.
- **Acceptance:** Sandbox states derive only from provider verification; ledger is balanced and auditable; live collection/transfers remain disabled without approval.
- **Status / evidence:** Not ready. PR #3 states live-money operations are disabled; no sandbox/ledger evidence establishes completion.
- **PR / blockers:** Depends on WP-01 and quote/order contract; provider credentials and operational/legal approval are external blockers for live use.

## WP-10 — Refunds, disputes and cancellations · [#13](https://github.com/Newdich-Technology/Buytiva/issues/13)

- **Priority / dependencies:** P0 / WP-07, WP-09.
- **Scope:** Dispute evidence/review, authorized full/partial refunds, reversals, ledger/order reconciliation, review eligibility, notifications and audit.
- **Implementation checklist:** Obtain approved entitlement and decision policy; implement idempotent refund/reversal commands; reconcile order, payment, ledger, and reputation state.
- **Tests and security:** Double refund, partial amounts, replay, unauthorized decisions, concurrent requests, reversals, failed provider response, and review eligibility recalculation.
- **Acceptance:** No refund or dispute creates double credit, unbalanced ledger, unauthorized transition, or incorrect public rating.
- **Status / evidence:** Blocked. PR #3 identifies refund/dispute safety and policy as outstanding.
- **PR / blockers:** Depends on WP-09; refund and dispute entitlements require owner approval.

## WP-11 — Procurer earnings and payouts · [#14](https://github.com/Newdich-Technology/Buytiva/issues/14)

- **Priority / dependencies:** P0 / WP-07, WP-09, WP-10.
- **Scope:** Earnings ledger, pending/available balances, commission/purchase allocations, withdrawal requests, destination controls, approvals, transfers, reconciliation.
- **Implementation checklist:** Implement eligibility and approvals; make transfers idempotent; keep live transfer feature flags off until approvals are evidenced.
- **Tests and security:** Double withdrawal, overdraft, stale/changed bank details, disputed/reversed funds, unauthorized transfer, provider failure, and ledger reconciliation.
- **Acceptance:** No withdrawal exceeds eligible funds; failed transfers reconcile; live payouts remain disabled until legal, provider, operational, and security approval.
- **Status / evidence:** Externally blocked for live money. PR #3 says live payouts are disabled; there is no verified ledger/payout evidence.
- **PR / blockers:** Depends on WP-09 and WP-10; legal/provider/operational approval required for live transfers.

## WP-12 — Customer-procurer messaging · [#15](https://github.com/Newdich-Technology/Buytiva/issues/15)

- **Priority / dependencies:** P1 / WP-02, WP-03, WP-07.
- **Scope:** Authorized order-linked conversations, persisted/paginated messages, read/delivery status, safe attachments, support threads and abuse reports.
- **Implementation checklist:** Use existing backend architecture; connect real web and mobile consumers; add real-time updates only where justified.
- **Tests and security:** Participant access, cross-order access, unsafe upload/rendering, pagination, replay and attachment policy.
- **Acceptance:** Only conversation participants and explicitly authorized support staff can read or send; all message content is rendered safely.
- **Status / evidence:** Partial/incomplete. Repository screens and endpoints exist, but no end-to-end consumer verification is established by PR #3 evidence.
- **PR / blockers:** Depends on authenticated identity and order assignment.

## WP-13 — Notifications and email system · [#16](https://github.com/Newdich-Technology/Buytiva/issues/16)

- **Priority / dependencies:** P1 / WP-01, WP-02, WP-03, WP-07, WP-12.
- **Scope:** In-app/email events, templates, retries, deduplication, preferences, read state, and recipient-safe delivery.
- **Implementation checklist:** Map domain events to recipients; use outbox/background workers; expose real web/mobile notification flows.
- **Tests and security:** Correct recipient, duplicate/retry behavior, dead-letter/recovery, preference enforcement, template escaping, and no account-data leakage.
- **Acceptance:** Required business events produce auditable, deduplicated notifications and safe failure/retry behavior.
- **Status / evidence:** Partial. Infrastructure exists in the repository; delivered workflows, preferences, and cross-platform integration are unverified.
- **PR / blockers:** Depends on event-producing workflows; deployed SMTP credentials are external.

## WP-14 — Admin and Super Admin operations · [#17](https://github.com/Newdich-Technology/Buytiva/issues/17)

- **Priority / dependencies:** P1 / WP-02, WP-03, WP-07, WP-09, WP-10, WP-11, WP-13.
- **Scope:** Application review, users, orders, support/disputes/refunds, moderation, fraud, settings, staff invitations/permissions, financial oversight, audit.
- **Implementation checklist:** Implement exact server-side permissions and recent MFA where required; connect screens to actual records; audit every privileged change.
- **Tests and security:** Role/permission matrix, privilege escalation, staff suspension, cross-tenant/object access, MFA freshness, audit completeness and concurrent decisions.
- **Acceptance:** Every privileged action is server-authorized, appropriately audited, and backed by real persisted data.
- **Status / evidence:** Partial. The Super Admin audit log now has a server-loaded, role-gated web view that displays only action/resource/actor identifiers and timestamps; recent-MFA/API failures remain explicit. Mobile staff permission editing also uses the catalog and PATCH endpoint, with reason validation, successful staff-list reload, and recent-MFA rejection tests. Broader admin/security integration and the full role, MFA, audit-completeness, and concurrency matrices remain unverified.
- **PR / blockers:** Depends on identity, procurement, financial, and notification workflows; product policies remain blockers for some decisions.

## WP-15 — Global SvelteKit design system · [#18](https://github.com/Newdich-Technology/Buytiva/issues/18)

- **Priority / dependencies:** P2 / none.
- **Scope:** Shared tokens/components, responsive and role-adaptive header, distinctive footer, themes, error/loading/empty states, accessibility and motion conventions.
- **Implementation checklist:** Audit existing tokens/components; consolidate without replacing the established Buytiva design; apply shared components to supported routes.
- **Tests and security:** Component/a11y checks, keyboard/focus, contrast, reduced motion, route coverage, and responsive snapshots.
- **Acceptance:** Supported web routes share accessible, responsive components without regressions or generic replacement of the existing footer.
- **Status / evidence:** Partial. Design tokens and shared components exist; complete route consistency and visual QA are not established.
- **PR / blockers:** Independent of backend workflows; may proceed in parallel.

## WP-16 — Immersive Buytiva marketing website · [#19](https://github.com/Newdich-Technology/Buytiva/issues/19)

- **Priority / dependencies:** P2 / WP-15.
- **Scope:** Original illustrated landing page, scroll storytelling, public marketing/policy pages, cookie controls, responsive motion, accessibility and SEO.
- **Implementation checklist:** Create original Buytiva art; ensure actual navigation and consent behavior; verify mobile composition and reduced-motion behavior.
- **Tests and security:** Broken-route checks, keyboard/contrast/reduced motion, cookie persistence, SEO metadata, responsive visual checks, and asset loading.
- **Acceptance:** Original, accessible, responsive marketing experience works without copied source/art, fake app screenshots, broken links, or unverified visual claims.
- **Status / evidence:** Partial. Public pages and branded assets exist; the full scroll-story and visual QA criteria are not evidenced.
- **PR / blockers:** Depends on WP-15 for shared system; external visual reference inspection must be honestly reported.

## WP-17 — Web authentication and onboarding · [#20](https://github.com/Newdich-Technology/Buytiva/issues/20)

- **Priority / dependencies:** P1 / WP-02, WP-03.
- **Scope:** Customer/staff login, registration, verification, OTP, recovery, invitation, application tracking, MFA, session and denied states.
- **Implementation checklist:** Connect real API actions; ensure errors do not claim fake success; protect SSR/session boundaries and privileged paths.
- **Tests and security:** Browser journeys, CSRF/session security where applicable, OTP failures/expiry, recovery, role gates, session rotation and error states.
- **Acceptance:** Supported browser authentication/onboarding workflows complete against backend contracts and enforce server-side authorization.
- **Status / evidence:** Partial. Web auth routes/actions exist; PR #3 reports additional hardening, with broader lifecycle and deployed-provider evidence outstanding.
- **PR / blockers:** Depends on WP-02 and WP-03; deployed email service is external.

## WP-18 — Customer and procurer web applications · [#21](https://github.com/Newdich-Technology/Buytiva/issues/21)

- **Priority / dependencies:** P1 / WP-04, WP-05, WP-06, WP-07, WP-12, WP-13.
- **Scope:** Customer dashboard, profile/address/list/discovery/quote/checkout/order/chat/reviews/support; procurer profile/coverage/pricing/requests/quotes/orders/chat/earnings.
- **Implementation checklist:** Ship a vertically complete slice at a time; use real API data; expose explicit unavailable states for unsupported finance/reviews.
- **Tests and security:** Browser workflows, owner/staff access boundaries, validation, stale state, API errors, no fabricated balances or payments.
- **Acceptance:** Every visible supported action persists through a real backend contract and reports loading, success, failure, and authorization states accurately.
- **Status / evidence:** Partial. The customer address screen remains in [PR #26](https://github.com/Newdich-Technology/Buytiva/pull/26). This branch adds the authenticated read-only customer/procurer order list at `/dashboard/orders`, with `/orders` redirecting to it; `CI=true npm exec --yes --package=pnpm@11.24.0 -- pnpm --dir apps/web exec playwright test tests/orders.spec.ts tests/customerAddresses.spec.ts --workers=1` passed 13/13 against the local API mock. `npm exec --yes --package=pnpm@11.24.0 -- pnpm --dir apps/web check` passed with zero errors and one existing CSS warning; the web production build passed. Broader workflows and real API integration remain unverified.
- **PR / blockers:** The order-list slice is in focused [PR #39](https://github.com/Newdich-Technology/Buytiva/pull/39), stacked on [PR #3](https://github.com/Newdich-Technology/Buytiva/pull/3). Other capabilities depend on API prerequisites listed above; policy-dependent financial/reputation screens remain gated.

## WP-19 — Complete Flutter application · [#22](https://github.com/Newdich-Technology/Buytiva/issues/22)

- **Priority / dependencies:** P1 / WP-02 through WP-13 as relevant.
- **Scope:** Customer and approved-procurer onboarding, lists, addresses, discovery, quotes, checkout, orders, chat, notifications, reviews, support, earnings, settings.
- **Implementation checklist:** Reuse navigation/state patterns; connect every supported screen to real authenticated repositories; preserve secure storage and offline/error handling.
- **Tests and security:** Widget/repository/integration tests, secure session storage, route guard, authorization, reconnect/retry, accessibility and small-screen layouts.
- **Acceptance:** Supported customer/procurer workflows use real APIs and show real states; no fake payments or balances.
- **Status / evidence:** Partial. Flutter auth and address/list repositories/screens exist; PR #3 parity report identifies empty list screens and other unintegrated providers.
- **PR / blockers:** Depends on corresponding backend workflows; real device-to-API checks require available device/runtime.

## WP-20 — Accessibility, design QA, and performance · [#23](https://github.com/Newdich-Technology/Buytiva/issues/23)

- **Priority / dependencies:** P1 / WP-15 through WP-19.
- **Scope:** Web/mobile accessibility and responsive QA; measured API, query, startup, asset, animation, and memory performance.
- **Implementation checklist:** Test specified viewport classes and themes; address keyboard/screen-reader/reduced-motion issues; record reproducible measurements.
- **Tests and security:** Automated accessibility checks plus manual focus/assistive-tech review; profile real workflows; avoid invented scores.
- **Acceptance:** Critical usability/accessibility/performance defects are fixed and supported by reproducible, measured evidence.
- **Status / evidence:** Not assessed end-to-end. Existing screenshot/test artifacts do not establish full viewport or assistive-technology coverage.
- **PR / blockers:** Depends on the client surfaces being implemented; device/browser availability may constrain evidence.

## WP-21 — Automated testing, CI, and security verification · [#24](https://github.com/Newdich-Technology/Buytiva/issues/24)

- **Priority / dependencies:** P0 / all changed workflows; begin early and continue continuously.
- **Scope:** Backend unit/PostgreSQL/contract/concurrency suites, browser and Flutter journeys, security regressions, CI and CodeQL.
- **Implementation checklist:** Map tests to acceptance criteria; test authorization and financial boundaries; maintain separate backend/web/mobile/security checks; report omissions.
- **Tests and security:** BOLA, privilege escalation, OTP/session replay, CSRF/XSS, payment replay/double spending, unsafe uploads, review manipulation and message access.
- **Acceptance:** Applicable CI passes with credible coverage for changed behavior; skipped/unavailable checks and external dependencies are explicitly disclosed.
- **Status / evidence:** Partial. PR #3 latest visible CI and CodeQL checks pass selected suites, but its own reports call out incomplete security/lifecycle/integration matrices. One inline CodeQL review annotation points to an older test commit; the current test handler returns a constant and the latest CodeQL check passes. The PR review decision remains unset for human triage.
- **PR / blockers:** Runs alongside all packages; PostgreSQL, browser, Flutter, or CodeQL availability may constrain local validation.

## WP-22 — Deployment and operational preparation · [#25](https://github.com/Newdich-Technology/Buytiva/issues/25)

- **Priority / dependencies:** P0 / WP-01, WP-09 through WP-14, WP-21.
- **Scope:** Reproducible staging/production configuration, managed PostgreSQL, backups/restore, secret handling, TLS, hosting, workers, storage, monitoring, alerts, rollback, incident/data-retention/privacy/cost plans.
- **Implementation checklist:** Follow existing infrastructure decisions; document each operational dependency; verify restore and rollback in non-production; do not deploy production.
- **Tests and security:** Configuration isolation, secret scans, backup restore, migration dry-run/rollback, health/alert verification, access and retention controls.
- **Acceptance:** Staging/operations runbooks are reproducible and reviewed; production remains untouched absent explicit authorization.
- **Status / evidence:** Not assessed. PR #3 readiness report identifies SMTP, ingress/CSRF, monitoring, retention, migrations, and operational review as open.
- **PR / blockers:** Depends on foundation and release test evidence; hosting credentials and approvals are external.
