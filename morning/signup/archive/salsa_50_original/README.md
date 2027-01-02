# Bailalo signup form

- `index.html`: the page, hosted on Vercel
- `Code.gs`: the script in your Google Sheet that saves signups and sends emails

## 1. Google Sheet

1. Create a Google Sheet with the Google account that should send the emails.
2. Open **Extensions > Apps Script**, delete what is there and paste in all of `Code.gs`.
3. Save, then choose `setup` in the function menu, press **Run** and allow the permissions. Google may warn that the app is unverified, because it is your own script.
4. Press **Deploy > New deployment > Web app**. Set **Execute as: Me** and **Who has access: Anyone**, then deploy.
5. Copy the Web app URL, which ends in `/exec`.

## 2. The page

1. In `index.html`, paste that URL into `SCRIPT_URL`.
2. Save your poster as `salsa_50_poster.jpg` next to `index.html`. Without it, the page simply shows no poster.

## 3. Vercel

Put `index.html` and `salsa_50_poster.jpg` in a folder, then either run `npx vercel --prod` in it, or push it to GitHub and import the repository in Vercel. Choose the framework preset **Other**. There is no build step.

Then send one test signup and check the Sheet and the confirmation email.

## Changing things later

- **Skip a Wednesday:** add it to `SKIP_DATES` in `index.html`, such as `["2027-02-10"]`, and redeploy to Vercel.
- **Change prices or the address:** edit both `index.html` and the email text in `Code.gs`.
- **After editing `Code.gs`:** use **Deploy > Manage deployments > Edit > New version**. This keeps the same URL.
