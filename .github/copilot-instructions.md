# Buytiva repository instructions

## Architecture

- Preserve the Ansofra layered modular-monolith. Keep Fastify/TypeScript source in the root `src/` layers (`apis`, `configs`, `controllers`, `dtos`, `interfaces`, `repositories`, `routes`, `services`, and the existing shared layers).
- Keep Prisma schema and migrations in root `prisma/`, web in `apps/web/`, and Flutter in `apps/mobile/`. Do not add `apps/api`, `packages/database`, `src/modules`, a second ORM, or another backend architecture.
- Put use cases in `src/services/<domain>/commands/` and `queries/`. Keep Prisma access in repositories, not routes, controllers, or commands.
- Follow neighboring naming, DTO, validation, error, permission, and testing patterns. Use descriptive camelCase names and cohesive files; handwritten source files must stay within 250 physical lines.
- Read the existing implementation and tests before editing. Make the smallest change at the layer that owns the behavior and update directly related callers and docs.

## Security and business invariants

- Enforce authentication, ownership, and granular permissions on the server. Frontend role checks are presentation only.
- Validate all client input and calculate authoritative prices, fees, commissions, and totals on the server using exact monetary arithmetic. Never trust client totals or charge platform commission twice.
- Do not invent pricing-threshold semantics, custody/escrow behavior, refund or dispute entitlements, payout arrangements, or public-review eligibility. Keep affected financial actions and public reputation disabled until approved policies and safeguards exist.
- Verify payment events and make financial operations idempotent. Never represent a payment, balance, refund, or transfer as successful without persisted provider-verified state.
- Do not add production credentials, bypass security controls, apply destructive production database changes, merge PRs, or deploy production.
- Do not use handwritten raw SQL for application queries. Preserve Prisma as the database access layer.

## Validation

Run the narrowest relevant checks, then report exact commands and results. Root scripts include:

- `pnpm test`
- `pnpm typecheck`
- `pnpm build`
- `pnpm check:file-length`
- `pnpm db:validate`
- `pnpm --filter @buytiva/web check`
- `pnpm --filter @buytiva/web build`
- In `apps/mobile/`: `flutter analyze` and `flutter test`
- Roadmap metadata: `python3 scripts/ci/checkRoadmap.py`

Database-backed tests require a dedicated disposable PostgreSQL database. Never point test cleanup or schema synchronization at production or a shared database. Do not report skipped or unavailable checks as passing.

## Delivery

- Keep changes focused and reviewable. Update `docs/roadmap/` status and evidence when a roadmap capability changes.
- Preserve the repository PR template and include actual validation evidence, security impact, limitations, and external blockers.
- Do not duplicate work in an open PR. For dependent work, use the correct base and state the dependency explicitly.
