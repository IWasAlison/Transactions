# Toman — Simple Money Tracker

A tiny dark-mode, curvy-styled expense/income tracker in plain HTML/CSS/JS,
using a Google Sheet as its database. Built to run for free on GitHub Pages.

## Files

- `index.html` — the page
- `style.css` — dark mode, rounded/curvy styling
- `app.js` — all logic (categories, chips, saving, syncing)
- `google-apps-script.gs` — backend code you paste into Google Apps Script
- `README.md` — this file

## 1. Set up the Google Sheet

1. Create a new Google Sheet.
2. Rename the first tab (bottom-left) to exactly: `Transactions`
3. In row 1, add these column headers, in order:
   `Date | Type | Amount | Category | Subcategory | Person | Description`
4. In the Sheet menu, go to **Extensions → Apps Script**.
5. Delete the placeholder `myFunction() {}` code, and paste in the full
   contents of `google-apps-script.gs`.
6. Click **Deploy → New deployment**.
   - Select type: **Web app**
   - Execute as: **Me**
   - Who has access: **Anyone**
7. Click **Deploy**, authorize the permissions it asks for, then copy the
   **Web app URL** it gives you (ends in `/exec`).

## 2. Connect the website

1. Open the site (locally or once it's live on GitHub Pages).
2. Tap the ⚙️ gear icon in the top right.
3. Paste the Web app URL from step 1 and save.
4. The app will now save every entry to your Sheet and load past entries
   from it.

## 3. Put it on GitHub Pages

1. Push these files (`index.html`, `style.css`, `app.js`) to a GitHub repo.
2. In the repo, go to **Settings → Pages**, set the source to your main
   branch (root), and save.
3. Your site will be live at `https://<username>.github.io/<repo>/`.

## Notes

- All amounts are treated as whole Toman (no decimals).
- Each entry can have an optional free-text description, saved to the
  `Description` column in the Sheet.
- Categories, subcategories and people can be extended any time with the
  **+ Add** buttons — each new one gets its own emoji and color, which you
  pick from a small picker.
- Category/subcategory/person lists are stored in the browser
  (`localStorage`), so they're per-device. Transaction data itself lives in
  the Google Sheet and is shared across every device that uses the same
  Sheet URL.
- If the Sheet URL isn't set yet, the app will tell you to add it in
  Settings before it can save or load anything.
