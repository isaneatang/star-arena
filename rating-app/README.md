# Star Rating (1v1 ladder)

A leaderboard where every player starts at 1000 and the rating moves after each 1v1, like chess ratings.

**Formula:** expected = 1 / (1 + 10^((opponent - you) / 400)); new rating = old + K x (result - expected). K is 32 by default and can be changed in the Sheet. Beating a stronger player earns more points than beating a weaker one.

## Files
- `star-rating-ladder.xlsx`: the Sheet (Settings, Players, Matches and Leaderboard tabs, all formulas).
- `Code.gs`: the Apps Script backend (read and write the Sheet, admin PIN).
- `Index.html`: the page.

## Setup (about 10 minutes)
1. Upload `star-rating-ladder.xlsx` to Google Drive, open it, and choose **File > Save as Google Sheets**.
2. In that Sheet open **Extensions > Apps Script**. Replace the contents of `Code.gs` with the file from this folder and set your PIN on the `const PIN = ''` line.
3. Add an HTML file named exactly `Index` and paste in `Index.html`.
4. **Deploy > New deployment > Web app**: Execute as **Me**, access **Anyone**. Allow access when asked.
5. Open the web app link. Tap **Admin** at the bottom, enter the PIN, then add players and record matches.

Players and match results can only be added by someone who enters the PIN. Everyone else sees the leaderboard and recent matches.

To update later: **Deploy > Manage deployments > Edit > Version: New version > Deploy**. The link stays the same.
