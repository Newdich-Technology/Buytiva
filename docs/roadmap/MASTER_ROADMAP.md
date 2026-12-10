# Buytiva master roadmap

**Planning snapshot:** 2026-11-30. This is a delivery map, not a release claim. PR [#3](https://github.com/Newdich-Technology/Buytiva/pull/3) remains open against `main` on `arena/915abad2-buytiva`; its changes and test evidence are not merged into `main`. Work in this branch is explicitly stacked on that prerequisite.

## Product and architecture

Buytiva connects customers who need shopping done with approved procurers who can purchase items and arrange delivery. Customers create lists, compare eligible procurers, accept quotations, pay through an approved provider, track orders, communicate, confirm delivery, and review eligible completed work. Procurers manage applications, service areas, pricing, requests, orders, and earnings. Administrators act through granular server-side permissions and auditable workflows.

The repository's Ansofra modular-monolith remains authoritative: Fastify/TypeScript at root `src/`, Prisma/PostgreSQL at root `prisma/`, SvelteKit at `apps/web/`, and Flutter at `apps/mobile/`. Do not introduce a second backend, ORM, or database package. See `.github/copilot-instructions.md` and `.github/agents/buytiva-architecture.agent.md`.

## Delivery rules

- Work packages WP-00 through WP-22 are the complete roadmap; each has a stable ID, priority, dependencies, checks, security requirements, acceptance criteria, status, evidence, and blockers in the [implementation backlog](IMPLEMENTATION_BACKLOG.md).
- The [feature checklist](feature-checklist.json) is machine-readable. The [frontend/backend matrix](FRONTEND_BACKEND_MATRIX.md) records real consumer integration, not screen existence.
- Work against a prerequisite branch only when the code depends on it. Do not duplicate open PR work, merge, force-push, or deploy production.
- Use the release gates in [RELEASE_GATES.md](RELEASE_GATES.md). Production payment collection, transfers, and public reputation stay disabled until the specific external, policy, and security gates pass.
- Create separate reviewable issues and PRs. Record exact test commands, results, evidence, and skipped checks; never inflate status based on scaffolding, TODOs, or mocks.

## Work package map

| ID | Priority | Work package | Current status |
|---|---|---|---|
| WP-00 | P0 | Repository instructions and master delivery system | In progress on this branch |
| WP-01 | P0 | Backend foundation and database safety | Partial; readiness and deployment gates remain |
| WP-02 | P0 | Authentication and identity completion | Partial; lifecycle and recovery coverage remains |
| WP-03 | P1 | Procurer applications and account activation | Partial; end-to-end activation needs verification |
| WP-04 | P1 | Customer addresses and procurer coverage | Partial; customer address web slice is in stacked PR #26; procurer coverage consumer remains |
| WP-05 | P1 | Pricing engine and procurer discovery | Partial; policy decision and clients remain |
| WP-06 | P1 | Complete shopping-list experience | Partial; Flutter customer workflow implemented and tested; web consumer remains incomplete |
| WP-07 | P0 | Quotations and order management | Partial; read-only authenticated web order list is in [stacked PR #39](https://github.com/Newdich-Technology/Buytiva/pull/39); payment gate and broader lifecycle remain |
| WP-08 | P1 | Verified customer reviews and reputation | Partial; public visibility blocked by policy |
| WP-09 | P0 | Paystack sandbox and financial ledger | Not ready; sandbox integration and ledger evidence needed |
| WP-10 | P0 | Refunds, disputes, and cancellations | Blocked by policy and payment/reversal safeguards |
| WP-11 | P0 | Procurer earnings and payouts | Externally blocked for live transfers; ledger and approval workflow needed |
| WP-12 | P1 | Customer-procurer messaging | Partial/incomplete; end-to-end contract needs verification |
| WP-13 | P1 | Notifications and email system | Partial; delivery and consumer integration unverified |
| WP-14 | P1 | Admin and Super Admin operations | Partial; permissions and financial oversight need verification |
| WP-15 | P2 | Global SvelteKit design system | Partial; shared system and QA remain |
| WP-16 | P2 | Immersive Buytiva marketing website | Partial; original storytelling and visual verification remain |
| WP-17 | P1 | Web authentication and onboarding | Partial; real end-to-end flow and security coverage remain |
| WP-18 | P1 | Customer and procurer web applications | Partial; customer address slice is in stacked PR #26 and read-only web order list is in [stacked PR #39](https://github.com/Newdich-Technology/Buytiva/pull/39); broader workflows remain |
| WP-19 | P1 | Complete Flutter application | Partial; business screens and live API flows remain |
| WP-20 | P1 | Accessibility, design QA, and performance | Not assessed end-to-end |
| WP-21 | P0 | Automated testing, CI, and security verification | Partial; current CI passes selected suites, full matrix remains |
| WP-22 | P0 | Deployment and operational preparation | Not assessed for staging or production |

These are planning statuses. See backlog evidence before treating any capability as complete. Latest PR #3 checks observed for this snapshot passed backend/web, mobile, and CodeQL; this does not establish release readiness.

## Milestones

1. **Foundation and identity:** WP-00 to WP-03; secure startup, database operations, identity, and approved procurer activation.
2. **Procurement workflow:** WP-04 to WP-08; addresses, eligibility, pricing, lists, quotes, orders, and private review eligibility.
3. **Financial safety:** WP-09 to WP-11; sandbox collection, ledger, disputes/refunds, and payout controls before any live movement.
4. **Operations and clients:** WP-12 to WP-19; communications, notifications, administration, web/mobile workflows, and shared design.
5. **Release readiness:** WP-20 to WP-22; measured accessibility/performance, automated regression/security checks, and operational readiness.

No milestone means deployed or approved. Every milestone remains subject to its acceptance criteria and [release gates](RELEASE_GATES.md).
