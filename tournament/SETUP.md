# Star Tournament: setup guide

You will make **one Google Sheet** and **two small apps** that share it:
- **Admin app**: for you and your co-admin. It is protected by a password.
- **Public app**: read-only, for everyone else.

Allow about 20 minutes. You only do this once.

## 1. Make the data Sheet
1. Go to sheets.google.com and create a blank Sheet. Name it **Star Tournament Data**.
2. Look at the address bar. The long code between `/d/` and `/edit` is the **Sheet ID**. Copy it.

## 2. Set up the Admin app
1. In the Sheet, click **Extensions > Apps Script**.
2. Delete everything in `Code.gs`. Paste in **admin-Code.gs**.
3. Replace `PASTE_YOUR_SHEET_ID_HERE` with your Sheet ID (keep the quotes).
4. Click **+ > HTML**, name it exactly **Index**, delete what is in it, and paste in **admin-Index.html**.
5. Click the gear icon (**Project Settings**). Under **Script properties**, click **Add script property**:
   - Property: `ADMINS`
   - Value: `{"Your Name":"your-password","Co-admin Name":"their-password"}`
   Use real passwords. Each admin's name appears in the activity log.
   Add a second property so only you can start a new week, clear results or restore a backup:
   - Property: `OWNERS`
   - Value: `["Your Name"]`
   Anyone else you give an admin password to can still register teams, enter scores and set times, but not close a week.
6. Click **Save**, then **Deploy > New deployment > Web app**:
   - Execute as: **Me**
   - Who has access: **Anyone**
7. Click **Deploy** and allow access when asked. Google shows an "unverified app" warning because it is your own script. Click **Advanced**, then **Go to project**.
8. Copy the **Web app URL**. This is the **admin link**. Share it only with admins.

## 3. Set up the Public app
1. Go to script.google.com and click **New project**.
2. Delete everything in `Code.gs` and paste in **public-Code.gs**. Put your Sheet ID in the same place.
3. Add an HTML file named exactly **Index** and paste in **public-Index.html**.
4. **Deploy > New deployment > Web app**, Execute as **Me**, access **Anyone**. Allow access.
5. Copy the Web app URL. This is the **public link** for your community. A link shortener such as TinyURL makes it easier to share.

## 4. Test it
1. Open the admin link and sign in. Add a couple of teams, close registration, and enter a score.
2. Open the public link. It updates within about a minute.
3. Delete your test data before the real week: **Reset week** clears the fixtures, and you can remove teams while registration is open.

## Running a week
1. **Register teams** one at a time or paste a list (Team name | Player 1 | Player 2).
2. Choose the **format**, the number of **groups**, and how many **advance**.
3. **Close registration & draw** to publish the draw. After this you can swap teams, set match times and enter scores.
4. When the week ends, click **Start next week**. The champion is saved and shown on the public page.

## If something goes wrong
- **Automatic backups:** before a week is closed or results are cleared, the app saves a copy of the data. In the admin page, scroll to **Backups**, click **Show backups**, and tap **Restore** (twice to confirm) on the one you want. Only owners can do this. The last 30 backups are kept in the **Backups** tab.
- **Google's version history:** if the data was changed before backups existed, open the Sheet and go to **File > Version history > See version history**. Pick the last version from before the mistake, check that the **Fixtures** tab has your scores, and click **Restore this version**.
- **Do not** click **Close registration & draw** to try to rebuild a week. It creates a new random draw.
- If you shared admin passwords with someone, change them in **Script properties** (the `ADMINS` value). The change works straight away.

## Good to know
- **Backups:** use File > Make a copy on the Sheet now and then. The **State** tab is the master copy. The other tabs are readable copies that are rewritten after every change, so do not edit them by hand.
- **Updating the code later:** edit the code, then **Deploy > Manage deployments > Edit > Version: New version > Deploy**. Your link stays the same.
- **Two admins at once:** if you both save at the same moment, the second admin sees "Someone else saved changes first". Reload the page and repeat the change.
- **Wrong password too often:** after 8 wrong tries, sign-in is blocked for 10 minutes.
- **Not included yet:** captain result submission, voiding a withdrawn team's earlier results, penalty points, and viewing the full bracket of past weeks.
