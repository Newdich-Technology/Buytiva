# Work package dependency matrix

Dependencies mean the named capability must have an agreed contract and safe implementation before dependent business behavior is released. They do not imply automatic merging. WP-00 is the delivery system and can proceed independently.

| Work package | Required work packages | Reason / release boundary |
|---|---|---|
| WP-00 | None | Establishes instructions, backlog, and release tracking. |
| WP-01 | None | Foundation, configuration, database and operational safety. |
| WP-02 | WP-01 | Identity depends on reliable validated startup, storage, and error handling. |
| WP-03 | WP-01, WP-02 | Applications and privileged decisions require identity and permissions. |
| WP-04 | WP-01, WP-02, WP-03 | Addresses are owned; coverage applies to activated procurers. |
| WP-05 | WP-03, WP-04 | Discovery/pricing requires approved procurers and valid service coverage. |
| WP-06 | WP-02, WP-04 | Lists require authenticated ownership and delivery context. |
| WP-07 | WP-02, WP-03, WP-04, WP-05, WP-06 | Requests and orders consume customer lists, coverage, pricing, and procurer eligibility. |
| WP-08 | WP-07; WP-10 for public visibility | Review admission depends on eligible completion; public reputation waits for reversal/refund safety and policy. |
| WP-09 | WP-01, WP-07 | Checkout and ledger need safe foundation and an accepted quote/order. |
| WP-10 | WP-07, WP-09 | Refunds/disputes must reconcile the order and verified payment/ledger. |
| WP-11 | WP-07, WP-09, WP-10 | Payouts need completed orders, eligible ledger funds, and reversal/dispute handling. |
| WP-12 | WP-02, WP-03, WP-07 | Conversations require identity, authorized procurers, and participant/order context. |
| WP-13 | WP-01, WP-02, WP-03, WP-07, WP-12 | Notifications consume persisted events and recipient identities. |
| WP-14 | WP-02, WP-03, WP-07, WP-09, WP-10, WP-11, WP-13 | Admin screens depend on granular identity, operational data, and finance decisions. |
| WP-15 | None | Design-system work can proceed independently, preserving current design direction. |
| WP-16 | WP-15 | Public marketing pages consume shared design primitives. |
| WP-17 | WP-02, WP-03 | Browser onboarding must match backend identity and procurer activation contracts. |
| WP-18 | WP-04, WP-05, WP-06, WP-07, WP-12, WP-13 | Customer/procurer web workflows require their backend contracts. |
| WP-19 | WP-02 through WP-13 as consumed | Mobile workflows require the corresponding real API capabilities. |
| WP-20 | WP-15 through WP-19 | Final surface-level QA follows implementation; ongoing accessibility checks remain continuous. |
| WP-21 | All changed work packages | Tests and security verification run continuously and gate release. |
| WP-22 | WP-01, WP-09 through WP-14, WP-21 | Operations require safe infrastructure, financial controls, admin paths, and release evidence. |

## Suggested order

1. WP-00 and WP-01 in parallel.
2. WP-02, then WP-03 and WP-04.
3. WP-05 and WP-06 after their prerequisites; then WP-07.
4. WP-09 before payment-dependent transitions; WP-10 before public reputation or payouts; WP-11 only after reconciled eligible earnings.
5. WP-08 remains private until WP-10 and owner policy approval.
6. WP-12, WP-13, WP-14 and client packages can proceed once their contracts exist.
7. WP-15/WP-16 can proceed independently; WP-20 and WP-22 require their documented evidence.
8. WP-21 is continuous and blocks release, not implementation progress.

If work depends on open PR #3, stack on its branch only when necessary and set that branch as the explicit PR base. Do not duplicate or silently copy its changes into a `main`-based branch.
