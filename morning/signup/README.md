# MoveLAB signup form

- `index.html`: the form
- `success.html`: the page people see after signing up
- `Code.gs`: goes in your Google Sheet; saves signups and sends the emails
- `archive/`: the original Salsa 50+ form (not published)

`Code.gs`, this file and `archive/` are listed in `.vercelignore`, so they are not published.

## Connect it (once)

1. Create a **new** Google Sheet with the Google account that should send the emails. Do not reuse the Salsa sheet.
2. Open **Extensions > Apps Script**, delete what is there and paste in all of `Code.gs`.
3. Save, choose `setup` in the function menu, press **Run** and allow the permissions.
4. Press **Deploy > New deployment > Web app**. Set **Execute as: Me** and **Who has access: Anyone**, then deploy.
5. Copy the Web app URL, which ends in `/exec`, and paste it into `SCRIPT_URL` in `index.html`.
6. Send one test signup. Check the Sheet and the email.

## Changing things later

- **Skip a Monday:** add it to `SKIP_DATES` in `index.html`.
- **Prices, time or address:** change `index.html`, `success.html` and the email text in `Code.gs`.
- **After editing `Code.gs`:** use **Deploy > Manage deployments > Edit > New version**. This keeps the same URL.
