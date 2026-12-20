# Star Arena possible feats

Two small web features for the Stack Arena community. Both run on **Google Apps Script** for nowband keep their data in a **Google Sheet**, so there is no server to pay for. However it may be integrated into the star site in the feature.

This can also be used for any gaming community to rate their players and organize a cycle or tournament.

This Readme is written considering the user is utilizing a google sheet plus script, for professional devs, you can just take the idea and implement on your site. 

| Folder | What it is |
|---|---|
| [`rating-app/`](rating-app) | **Star Rating**: a 1v1 rating ladder (Elo-style) with a leaderboard, match history and an admin PIN. |
| [`tournament/`](tournament) | **Star Tournament**: a weekly tournament site with a public page and a separate admin panel (groups, tables, knockout, walkovers, tiebreakers, withdrawals, backups). |
| [`tests/`](tests) | Automated checks for the tournament apps. |

## Quick start
- Rating app: see [`rating-app/README.md`](rating-app/README.md).
- Tournament: see [`tournament/SETUP.md`](tournament/SETUP.md). It is written for people who do not code.

## Working on the code
- The tournament pages are generated from one template: edit `tournament/src/template.html`, then run `python3 tournament/src/build.py`. Do not edit `tournament/public/Index.html` or `tournament/admin/Index.html` by hand, because the build overwrites them.
- Run the checks with `node tests/run.js` (Node 18 or newer, no packages needed). They run the real code against a fake Google Sheet.
- Apps Script has no automatic link to this repository. After a change, paste the files into the matching Apps Script project and use **Deploy > Manage deployments > Edit > New version**. (The `clasp` tool can automate this later.)

## Keep these out of the repository
- Admin passwords. They live in the Apps Script **Script properties** (`ADMINS`, `OWNERS`), never in the code.
- Your real Sheet ID. The code files contain `PASTE_YOUR_SHEET_ID_HERE`. Put the real ID in only inside Apps Script.
- Deployment links you want to keep private (especially the admin link).

`tournament/demo/` holds the clickable design demos. Their passwords (`star`, `arena`) are fake and only for the demos.

## Known limits
- Captain result submission, voiding a withdrawn team's earlier results, penalty points and full past-week brackets are not built yet.
- Chrome profiles signed in to several Google accounts can fail to open Apps Script links. Incognito or a single-account profile avoids it.
