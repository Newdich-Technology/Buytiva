# BUYTIVA Mobile

Flutter application by Oluwayemi Oyinlola.

## Offline demo (explicit opt-in)

Run `flutter pub get` and `flutter run --dart-define=DEMO_MODE=true` from
`apps/mobile`. Ordinary builds without this define use the existing app and
authentication. Demo mode is a separate, offline, in-memory simulation: it
does not use production accounts, make network requests, send messages, place
orders or process payments. All people and data are fictional. Changes disappear
when the app process ends; use **Reset demo data** to restore the seed data.
Signing out retains local changes until reset or process exit.

| Role | Demo email |
| --- | --- |
| Customer | `customer@demo.buytiva.test` |
| Procurer | `procurer@demo.buytiva.test` |
| Admin | `admin@demo.buytiva.test` |
| Super admin | `superadmin@demo.buytiva.test` |

The password for each fictitious demo account is `BuytivaDemo2026!`. These are
not production credentials. Role controls and status changes are simulated
only; pricing, payments, refunds and payouts are unavailable. The login role
selector fills these fictional credentials for convenience. Each role has a
local profile; the customer can edit a sample delivery address. Customer,
procurer and admin have sample notifications; procurers can edit sample
coverage and availability. None of these changes affect real accounts or
service availability.

## Download and install the debug APK

In GitHub, open **Actions → Android demo APK**, select a successful run for
the desired commit, and download **buytiva-offline-demo-debug-apk** under
Artifacts (available for 14 days). Extract the ZIP and install `app-debug.apk`
on an Android device, for example with `adb install -r app-debug.apk`. Android
may require permission to install from the chosen source. The debug APK is a
demo, not a production release; demo builds have a separate application ID
(`com.newdichtechnology.buytiva.demo`) and the launcher label **Buytiva Demo**,
so they can be installed alongside the regular application.
Android may reject an update over a demo signed with a different debug key.
Do not remove an existing app unless you understand that its local data may be
lost.

The workflow uses Flutter 3.50.1 and Java 17 with Gradle 9.3.1,
Android Gradle Plugin 9.1.1 and Kotlin 2.4.10 in the Android scaffold.
The app uses pinned Phosphor Flutter 2.1.0 fonts with local `IconData` constants
because that package's icon classes are incompatible with Flutter 3.44 and later.
To build locally with that toolchain:
`flutter build apk --debug --dart-define=DEMO_MODE=true`.
To validate: `flutter analyze --no-fatal-infos`, `flutter test`, and
`flutter test --dart-define=DEMO_MODE=true test/demo_test.dart test/demo_navigation_test.dart test/demo_account_test.dart`.
