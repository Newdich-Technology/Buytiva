# Release gates

Passing a CI job or creating a route is not a release approval. A gate is complete only with evidence from the target environment and the applicable owner/provider approvals. This document does not authorize merge, deployment, live money movement, or public reputation.

## Code and architecture

- [ ] Changes are focused, use the Ansofra layers, and preserve the root Fastify/Prisma layout.
- [ ] API contracts, permissions, ownership, validation, state transitions, and error behavior are documented and tested.
- [ ] Source file-length check passes; generated files are excluded appropriately.
- [ ] Exact changed-scope backend, web, Flutter, database, and security checks pass; skipped checks are stated.
- [ ] No secrets, production endpoints, fabricated data, or unauthorized production actions are included.

## Data and database

- [ ] Prisma schema is valid and generated client matches it.
- [ ] Migration SQL, forward deployment, backup/restore, and rollback are reviewed and exercised in a disposable/non-production environment.
- [ ] Constraints and transactions enforce ownership, uniqueness, concurrency, and financial invariants.
- [ ] Retention, privacy requests, sensitive logging, and access controls are reviewed.

## Identity and authorization

- [ ] Registration, verification, session rotation/revocation, recovery, suspension, and privileged MFA journeys are tested.
- [ ] Admin permissions are checked server-side and every privileged decision is audited.
- [ ] BOLA/IDOR, escalation, replay, CSRF where applicable, XSS, and session edge cases are tested.
- [ ] No test bypass or public unauthenticated privileged path exists.

## Procurement workflow

- [ ] Customer address, procurer approval/coverage, pricing, list, quotation, and order states are backed by persisted records.
- [ ] Web and Flutter consumers use real contracts and handle loading, empty, failure, and unauthorized results.
- [ ] A procurer cannot unilaterally confirm final order completion.
- [ ] Duplicate requests, expired quotes, concurrent transitions, unsupported destinations, and unverified payment failures are tested.

## Financial and reputation controls

- [ ] Provider sandbox behavior is verified through signed callbacks and server-side provider verification; event replay is idempotent.
- [ ] Ledger balances reconcile by goods, delivery, service fee, commission, pending/available earnings, refunds/reversals, and transfer liabilities.
- [ ] No customer total, balance, transfer, or payment status is trusted from a client or mocked into success.
- [ ] Refund, dispute, settlement, and payout policies have explicit owner and provider/legal approval.
- [ ] Live collection/transfers remain disabled until legal, provider, operational, and security approval is recorded.
- [ ] Public review visibility remains disabled until reversal/dispute eligibility and moderation policy are approved.

## Client quality and operations

- [ ] Web and mobile routes are visually, functionally, and accessibly checked at the specified viewport/device classes.
- [ ] Keyboard, screen-reader semantics, contrast, reduced motion, and focus behavior are verified.
- [ ] Performance statements include measured evidence, not estimates.
- [ ] Staging isolation, TLS, secret management, health checks, alerts, logs, backups, restore, rollback, incident response, and cost monitoring are documented and verified.
- [ ] Privacy/support operations and external integrations are operationally owned.

## Delivery decision

All required gates must be evidenced before staging or production approval. A missing credential, unresolved policy, unavailable device, or untested provider path is recorded as blocked; it is never replaced with an assumed success. A human reviewer owns merge and production authorization.
