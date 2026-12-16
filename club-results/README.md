# The Soldiers | Clubhouse

Open Portal.html in Chrome. Select Submit result beside Weekly Bets. Choose Weekly, Joker or Quaddie. Select Manage rounds beside Submit result to create Joker or Quaddie rounds. Both roles are enabled in the preview. The deployed organiser link alone reveals Manage rounds. Special tabs only appear while entries are open. The dashboard displays a synthetic sample. Demo entries update the outstanding counts while the underlying PC 5 charts stay fixed. Keep this package private. Use sample.png to try a two-bet image. Expect $100 staked, $85 back and a $15 loss. The demo resets on reload. OCR needs internet for the Tesseract.js engine and English model. Images stay in browser memory. Review the gross amounts and missing bets. Only totals, file fingerprints and an audit record persist in the connected version.

## Connect Google Sheets

1. Make a private test copy of PC Spreadsheet first. Create a **standalone private project** at https://script.google.com/home and replace Code.gs with the supplied Code.gs. Set BOOK to the copy's spreadsheet ID before testing. The spreadsheet ID is a placeholder. Set it only in a private Apps Script project. Only the owner should edit this project.
2. Run initialise_ from the editor and authorise access. It creates Club events if absent and an organiser secret in Project Settings → Script properties. Use a separate project for production so test hashes, settings and credentials stay separate.
3. Set rotation in Script properties to a JSON array of active players in order, starting with the next pair. For example ["Leo","Roo","Joel","Smithy"]. Set bank to the approved dollar amount. The default is 100. Confirm the real order before enabling it. No automatic schedule runs by default.
4. Deploy → New deployment → Web app. Execute as owner and allow Anyone if your account permits it. Treat the /exec URL as a private group link. Anyone who obtains it can see history and submit any open result. No identity verification is performed. Keep the sheet itself view-only for members.
5. Append #ceo= followed by the organiser property value to the /exec link. Send that version privately to the CEO only. Replace the property with a fresh long random secret to revoke access. Never paste secrets into GitHub or the shared sheet.
6. Test with the sample on the copy. Verify F and G on PC 5 and refresh the original-style dashboard against the copy if needed. For production use a fresh standalone project with your production spreadsheet ID. Share only after checking access. No GitHub deployment is required. Existing GitHub Pages continues reading PC 5 and will not show new Club events. The web app uses the original PC 5 dashboard and opens other seasons and special rounds via Submit result.

## Operating the club

- The CEO can open the next two slots after earlier results settle. For automatic rotation create a weekly time trigger on nextWeek_ after confirming roster and timing. A missed run because results were outstanding requires a manual retry. Weekly rows use B through G and the first unfinished week opens. A locked unfinished week must be unlocked or corrected before advancing.
- A member chooses an open entry, adds up to 20 images or enters amounts, checks the total stake and confirms. Pending detection uses keywords. Use clear English labels such as Stake, Return, Payout or Lost. Enter any missing amounts by hand. A repeated identical file is blocked. Recrops and manual duplicates cannot be identified reliably. Cancel and reopen to discard screenshots. No bet placement or account access.
- To correct a result, lock the round, edit gross in column F of PC 5 or Club events, check G and unlock if needed. For a full reset clear F and G together. A previously used image remains blocked so use manual entry. Submission history is in private log_ properties. Monitor script property storage over multiple seasons.
- For a fresh season set newSeason to an unused name such as PC6 and run newSeason_ in the editor. This creates a weekly tab for the new portal. The old site remains on PC 5. Weekly standings use recorded net values only. Legacy Joker and Quaddie totals stay on the old site. New special rounds show net by entry on their own cards; no automatic allocation into individual weekly rankings.
- For phone alerts run enableAlerts_ in the private project. Members refresh, expand Phone alerts and subscribe to the displayed topic in the ntfy app on ntfy.sh. Enable device permissions. This is an external service. Anyone with the random topic can read or post notifications. Messages contain a generic announcement and the member link. No results or organiser secrets are sent. Delete the topic property to disable delivery. New CEO rounds and manual weekly opening alert all subscribers. Reminders go to everyone, not individual members. Triggered rotation alone does not send a message.

## CEO examples

Paste the following as one announcement, wait for the fields to fill automatically, check the fields and publish.

    Joker 11
    $25 each
    Players: Leo, Roo, Joel, Smithy
    Highest net return wins. Submit by Sunday night.

    Saturday Quaddie
    $100 total
    Teams: North, South
    One team representative submits each result.

The first line is the title. Joker uses a stake per player. For Quaddie choose One entry for one shared stake and return, or Teams for a single total split between teams. Names are optional in One entry. Use comma-separated names for Teams. Ambiguous amounts are left blank. Check the draft for other wording. Only paste details suitable for all sheet viewers. Free-text rules and deadlines are displayed, not enforced. The first teams receive any spare cents. Editing the total or team list resets the split. Check each share before publishing.

## Source and tests

original.html, Server.js and controls.html are the editable source. Run python build.py to regenerate Code.gs. Run node checks.js for mock spreadsheet tests. The browser test uses Playwright, Chromium and Pillow. Set CHROME to your browser path. The demo needs network access to jsDelivr. No production credentials are included.
