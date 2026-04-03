# Deployment Guide

This project is static, so Vercel can host it directly from the repository with no build step.

## Suggested repository name

`storescape-metro`

## GitHub publish flow

1. Re-authenticate GitHub CLI on this machine:

```bash
gh auth login -h github.com
```

2. Set a local git identity if needed:

```bash
git config user.name "Your Name"
git config user.email "your-email@example.com"
```

3. Create the GitHub repository:

```bash
gh repo create storescape-metro --public --source=. --remote=origin --push
```

If you prefer a private repo, replace `--public` with `--private`.

## Vercel publish flow

Option 1: Import from GitHub in the Vercel UI.

1. Open [vercel.com/new](https://vercel.com/new)
2. Import `storescape-metro`
3. Keep the framework preset as `Other`
4. Leave build command empty
5. Leave output directory empty
6. Deploy

Option 2: Use the Vercel CLI after installing it.

```bash
npm install -g vercel
vercel login
vercel --prod
```

## Google Sheet connection after deploy

1. Deploy the Apps Script from [Code.gs](/Users/sanjayfuloria/Documents/Playground/google-apps-script/Code.gs)
2. Copy the Web App URL
3. Log in as faculty in the deployed app
4. Paste the Apps Script URL into the faculty configuration form
5. Save settings
6. Use `Import roster from Google Sheet` or `Export submissions to Google Sheet`
