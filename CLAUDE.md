# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this is

Toman — a tiny dark-mode expense/income tracker, plain HTML/CSS/JS with no build step, no framework, no package manager. It's meant to run for free as a static site (e.g. GitHub Pages) and uses a Google Sheet (via an Apps Script Web App) as its only backend/database.

## Running / testing

There is no build, lint, or test tooling in this repo (no `package.json`). To work on it:

- Open `index.html` directly in a browser, or serve the directory with any static file server.
- To exercise sync features (save/load transactions), Settings (⚙️ in the top right) needs a deployed Apps Script Web App URL — see the "Set up the Google Sheet" section of `README.md` for the full deploy steps (create Sheet with a `Transactions` tab, headers `Date | Type | Amount | Category | Subcategory | Person`, paste `google-apps-script.gs` into Extensions → Apps Script, deploy as Web App with "Execute as: Me" / "Who has access: Anyone").
- There are no automated tests. Verify changes manually in a browser, including the sync round-trip against a real (or scratch) Sheet if touching `loadTransactions`/submit logic.

## Architecture

Four files carry all the logic; there is no module system — everything is global script/state loaded via `<script src="app.js">`.

- **`index.html`** — static structure only: the balance card, the entry form (amount, type toggle, category/subcategory/person chip containers), the transaction history list, and two modal overlays (add-item modal, settings modal). All dynamic content is injected into these containers by `app.js` via element IDs.
- **`app.js`** — all client logic, organized into clearly-commented sections:
  - **Defaults / state**: `DEFAULTS` seeds expense categories, income categories, subcategories, and people (each an `{name, emoji, color}` triple). `state` (categories/subcategories/people) persists to `localStorage` under `toman_tracker_state_v1`; `settings` (just `sheetUrl`) persists under `toman_tracker_settings_v1`. Transaction data itself is *not* persisted locally — it's fetched fresh from the Sheet.
  - **Chip rendering**: category/subcategory/person pickers are all "chip" buttons built by `renderChipGroup`/custom renderers (`renderCategories`, `renderSubcategories`, `renderPeople`), driven by the `selected` object (`{category, subcategory, people[]}`, people is multi-select).
  - **Splitting**: when multiple people are selected, `splitAmount(total, n)` divides the amount as evenly as possible (remainder distributed to the first entries) — each person gets their own transaction row with their split amount, all sharing the same timestamp/category/subcategory.
  - **Add-new modal**: a single generic modal (`openModal`/`modalSave`) handles adding a new category, subcategory, or person, distinguished by `modalTarget`. New items get a picked-or-random emoji/color from `EMOJI_POOL`/`COLOR_POOL` and are pushed into `state`, then saved to `localStorage`.
  - **Settings modal**: edits `settings.sheetUrl`, saves to `localStorage`, and triggers a reload from the Sheet.
  - **Submit flow**: validates the form, splits the amount across selected people, `POST`s one request per person sequentially to `settings.sheetUrl`, then prepends the new transactions to the in-memory `transactions` list and re-renders.
  - **Load flow**: `loadTransactions()` `GET`s all rows from the Sheet, normalizes the (capitalized) column names from the sheet into lowercase JS fields, and reverses so newest-first.
  - **Rendering**: `renderTransactions()` shows the most recent 30 (filtered by `balanceFilter`, which can be "all" or a specific person); `updateTotals()` sums income/expense/balance for the same filtered set.
- **`style.css`** — dark mode, rounded/"curvy" visual styling; chip colors are set per-element via the `--chip-color`/`--filter-color`/`--tx-color` CSS custom properties set inline from each item's `color`.
- **`google-apps-script.gs`** — the entire backend. Pasted directly into a Google Apps Script project bound to the Sheet. `doGet` returns all rows as JSON (column headers become object keys); `doPost` appends one row per request from a JSON body (`date, type, amount, category, subcategory, person`). This is the only server-side code; there's no other API layer.

## Key conventions

- All money amounts are integers (whole Toman, no decimals) — see `formatNumber`, `getRawAmount`, `splitAmount`.
- Categories/subcategories/people are per-device (`localStorage`); transactions are shared across devices via the Sheet.
- The "expense" flow requires a subcategory; "income" does not (`updateSubcategoryVisibility`, form validation in the submit handler).
- Multi-person selection always splits the amount into one transaction row per person rather than storing a single multi-person row — there is no concept of an unsplit shared transaction in the data model.
