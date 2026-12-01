# Frontend to backend parity

The current API inventory is defined by active Fastify composition in `src/apis/v1/registerRoutes.ts` and `src/apis/v1/auth.api.ts`, including shopping-list and conversation/message routes when their repositories are configured.

The operation-by-operation contract, access policy, request and response schemas, user interface coverage, and automated test references are documented in [endpointInventory.md](./endpointInventory.md).

## Current implementation boundary

Web and Flutter provide registration, email verification, login, login challenge/MFA enrollment, password recovery, procurer application/email/status workflows, invitation acceptance, and a subset of staff administration. Web and Flutter now provide active session listing/revocation, logout-all, and TOTP status/disable in Security settings. Registration OTP resend is wired in both clients. Web Super Admin has staff invitation, permission editing, suspension, revocation, and audit views; Flutter has staff invitation/suspension/revocation, but not permission editing or audit views. Both customer clients provide persisted shopping-list and item management. Both customer/procurer clients provide messaging for existing shopping requests, including text replies, timestamps, Socket.IO updates and image attachments; message history is cached for 30 seconds (web localStorage, mobile secure storage), while writes require the authenticated API.

Automated tests do not directly cover resend OTP, session listing/revocation/logout-all, MFA status/disable, procurer own-application read, admin list/detail, or several staff list/catalog/audit/permission routes. Shopping-list browser tests cover role denial, API failure, CRUD, submission, mobile-width layout and input boundaries; mobile tests cover monetary and quantity boundaries. A PostgreSQL integration test covers conversation persistence, replies, idempotent retry, participant authorization, local image storage and expiry cleanup when `AUTH_TEST_DATABASE_URL` is configured. No live deployed API/device test is claimed.

Customer profile updates, procurer discovery/profile/pricing, orders, quotes, checkout/payment verification, notifications, refunds and file moderation remain unavailable or partial. Messaging is tied only to existing shopping requests; it does not create procurer assignments or enable payment behavior. Its local image store requires a persistent private volume; Cloudflare Workers require a durable object-store adapter before uploads can be enabled.

Dashboards must continue to show capability unavailability instead of fabricated totals or pretend controls until these routes are implemented and tested. Payment and money-release operations remain unavailable.
