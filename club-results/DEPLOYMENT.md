# Staging deployment

Changes pushed to staging/club-results run the build, server tests, owner permission checks and five deployment tests. GitHub then updates the existing private Apps Script web app and preserves its URL. The job uses the club-staging environment. Production has no deployment job.

## One-time connection on the owner's Mac

Install Node.js 22 or later and GitHub CLI if needed. If Homebrew is already installed, use brew install node gh. Review connect-staging.command before running it. It downloads Google's clasp 3.4.1 from npm, opens Google authorisation locally and stores a refresh credential as the CLUB_STAGING environment secret in GitHub. The permission can edit Apps Script projects and deployments across the connected Google account. Trust every repository writer who can edit the staging workflow.

1. Enable Google Apps Script API at https://script.google.com/home/usersettings.
2. Download connect-staging.command from this branch. Open Terminal and run bash followed by the downloaded file's path.
3. Sign in through the Google and GitHub browser prompts. Paste the Apps Script editor URL when asked. Do not use the web app URL.
4. Confirm the secret upload. The helper identifies the private deployment and reruns its failed job. It removes its temporary local credential files when finished.

Never paste credentials into chat, issues or source files. This helper has passed shell and embedded JavaScript syntax checks. Real Google authorisation remains untested.

## What a successful deployment checks

The target must already have exactly one Code file and the appsscript manifest. It must contain the Soldiers staging setup function and test spreadsheet name. The deployment and manifest must use MYSELF access and USER_DEPLOYING execution. Unpublished editor changes cause the job to stop.

The job preserves the existing spreadsheet ID and manifest, updates Code, creates a version and points the same deployment to it. It does not change access permissions or run setupTest. Script properties remain intact. Staging notifications are disabled.

The first run passed verification and stopped at the missing CLUB_STAGING secret before contacting Google. Backend updates cannot proceed until the owner authorises Google.

## Recovery and revocation

The job prints the previous version number before writing. If the update fails, inspect Manage deployments before retrying. If Code was updated but deployment was not, review the unpublished editor state. Redeploy the earlier version in Apps Script to roll back. The job will not overwrite unpublished changes.

To disable automation, delete CLUB_STAGING in the club-staging environment and revoke clasp access in the connected Google account. Deleting the GitHub secret alone does not revoke Google authorisation.

## Remaining release work

This workflow deploys staging only. Verify owner identification in the live private test web app, special-round accounting, phone browsers and the final production connection before release.

## Production release

The production/club-release branch publishes a separate production version and deployment in the same authorised Apps Script project. Staging remains pinned to its own version. The release job restores the staging editor after it finishes. A shared GitHub concurrency group serializes release jobs.

Production settings, organiser keys, rotation state and screenshot hashes use a prefix containing the production spreadsheet ID. Staging retains its original settings. Production code uses the live spreadsheet and the Club events and Club totals tables. Joker results affect named members and the club. Quaddie results affect only the club.

The production API preserves the authorised project's manifest scopes, selects anonymous member access and uses owner execution. The job prints the production URL and version. The existing GitHub Pages homepage redirects to this URL after deployment is verified. Deleting the redirect restores the prior homepage using its saved commit.

The Monday rotation workflow runs hourly at 15 minutes past the hour. It signs a request to the production deployment. The app checks Sydney Monday and the saved hour, and creates one member's week at most once on a date. GitHub may delay scheduled jobs. The owner enables rotation and confirms the order and next member in Manage rounds. Existing pending entries remain open.
