# Paystack collection safety

The order collection integration is test-mode only. Configure `PAYSTACK_SECRET_KEY` with a Paystack `sk_test_` key and set `PAYSTACK_ENVIRONMENT=test`; live keys and live mode are rejected at startup. When no key is configured, checkout fails closed. No provider credentials belong in source control or frontend code.

Checkout references are generated and persisted by the backend before Paystack initialization. The expected NGN amount is taken from the accepted quotation and kept as integer kobo. A redirect or browser callback is not proof of payment.

Webhook requests are authenticated using Paystack's timestamped `Paystack-Signature` and `PAYSTACK_WEBHOOK_SECRET` when configured. Verification signs the exact raw body with its timestamp and checks freshness. The legacy `x-paystack-signature` HMAC-SHA512 form is accepted only when the current signing secret is not configured. Valid supported events are durably deduplicated in the PostgreSQL outbox before returning HTTP 200; provider verification runs asynchronously.

Only a server-side provider verification with `status=success`, the exact stored reference, integer amount, and currency matching both the payment attempt and immutable quotation can create `VerifiedOrderPayment`. This existing record is the order payment gate. Replayed events are idempotent. Wallets, stored value, payouts, transfers, DVA funding, and live payment activation are out of scope and remain unavailable.

The repository has no checked-in baseline Prisma migration; `db:sync` uses `prisma db push`. Production schema rollout is not ready: create and review an additive migration and rehearse it against a dedicated disposable PostgreSQL database before deployment. Never run `db:sync` against production.
