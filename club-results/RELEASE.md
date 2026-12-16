Production release
==================

The existing homepage redirects to the Google Apps Script production web app. The original dashboard design is retained by the app. Backend code runs in a separate version and deployment in the already-authorised project. Settings, organiser keys, audit records and rotation state are isolated from staging.

Verified live in a fresh anonymous browser on 16 December 2026. A temporary one-cent Joker profit increased the named member by one cent. A temporary one-cent Quaddie loss changed the club total only. Both test entries were removed. The club total returned to $1,524.90 and Leo's total to $412.53.

The Monday scheduler connection was verified and returned paused. The owner must confirm the order and next member before enabling automatic rotation in Manage rounds. It opens one person's week on Mondays around 8am Sydney time and keeps earlier pending results available. GitHub scheduled jobs can run late.

Production workflow validation includes server, owner access, accounting and weekly idempotency tests, plus anonymous browser loading and the signed scheduler connection. New production changes on main are deployed through GitHub Actions. Existing staging automation remains separate.

To roll back, point the production deployment to its previous Apps Script version using Manage deployments, and restore the previous homepage from commit fab2324ca6f869b2a7b64d64bc645dda1ec65716. A spreadsheet backup was created before release.

Push notifications remain disabled. Physical iPhone and Android testing still relies on the user's device checks.

The weekly rotation now reads a complete cycle from the named future rows in PC 5. With Leo funded for week 37, the entered cycle is Leo, Declan, Roo, Bailey, Brady, Joel, Smithy, then Leo again. This complete cycle enables the default Sydney Monday schedule without asking the owner to re-enter it. Each opening uses the next planned row and replaces legacy paired week numbers with the next sequential week number. Existing funded results and stakes are retained. Previously saved explicit schedule settings continue to take precedence.
