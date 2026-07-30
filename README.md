# PC 5 Punters Club Dashboard

One HTML file. Every time someone opens it, it pulls the latest data straight from the Google Sheet — no manual updates, no screenshots.

## Test it first (30 seconds)

Double-click `index.html` to open it in your browser. You should see the dashboard populate with live numbers from the sheet. If it shows an error, check the sheet is still shared as **Anyone with the link → Viewer**.

## Deploy to GitHub Pages (~2 minutes)

1. Go to https://github.com/new — name the repo something like `punters-club`, set it to **Public**, click **Create repository**
2. On the new repo page, click **uploading an existing file**, drag `index.html` in, click **Commit changes**
3. Go to **Settings → Pages** (left sidebar) → under "Branch" pick **main** and **/ (root)** → **Save**
4. Wait ~1 minute. Your dashboard is live at:
   `https://<your-username>.github.io/punters-club/`

Send that link to the group chat once. Done forever.

## How it stays live

The page fetches the PC 5 tab's CSV export from Google on every load. You keep updating the spreadsheet exactly as you do now — the link always shows current numbers.

**Requirements that must stay true:**
- Sheet sharing stays "Anyone with the link → Viewer"
- The PC 5 tab keeps its current layout (adding rows/weeks is fine; moving or restructuring the tables will need a dashboard tweak — just ask Claude to update it)

## Notes

- The repo is public, and so is the sheet link embedded in the page — anyone with the dashboard URL can also reach the raw sheet (view-only). Fine for a punters club, just so you know.
- Next season (PC 6): the tab's `gid` is hardcoded near the top of the script (`const GID`). Update it to the new tab's gid (the number in the sheet URL after `gid=`) and re-upload.
- Spotted in the data: there are two blocks labelled "Joker 7" and no "Joker 4" in the sheet — the dashboard shows the second as "Joker 7 (2)". Rename in the sheet if that's a typo.
