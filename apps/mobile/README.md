# BUYTIVA Mobile

**Author:** Oluwayemi Oyinlola

Flutter app for BUYTIVA customers and protected administration. Flutter and Dart must be installed to generate platform runner files and run this app. Feature screens belong under lib/features/.

## Support cases

The protected `/admin/support-cases` workflow uses the authenticated support-case API and persists all case changes on the server. Staff permissions are reloaded from `/me`; the backend remains authoritative for every operation. Internal notes use a separate endpoint, card style, and staff-only label, and the detail screen filters them again before rendering.

The case list searches and filters only cases already loaded from the paginated API; the backend currently has no search/filter query contract. Mobile assignment is limited to the signed-in administrator because no staff roster is exposed to support staff. Case activity shows records returned by the API, including recorded status/escalation events. Attachments, transaction references, and push delivery are not exposed by the API. Customer-facing support screens are not implemented in this mobile client. SvelteKit support-case UI is not integrated on the target branch, so cross-client UI synchronization remains unverified. This focused support workflow is not the complete Admin Workspace. Live API/device validation has not been performed.
