# Google Sheet Setup

StoreScape Metro can sync roster data, submissions, and rankings with a Google Sheet through a Google Apps Script Web App.

## What to create

1. Create a new Google Sheet.
2. Open `Extensions -> Apps Script`.
3. Paste the contents of [Code.gs](/Users/sanjayfuloria/Documents/Playground/google-apps-script/Code.gs).
4. Deploy it as a Web App.

Recommended deployment settings:

- Execute as: `Me`
- Who has access: `Anyone`

After deployment, copy the Web App URL and either paste it into the faculty configuration field inside StoreScape Metro or save it centrally in [config.js](/Users/sanjayfuloria/Documents/Playground/config.js).

Example shared config:

```js
window.STORESCAPE_CONFIG = {
  googleAppsScriptUrl: "https://script.google.com/macros/s/YOUR_DEPLOYMENT_ID/exec"
};
```

## Sheets used

The script will automatically create and maintain these tabs:

- `Roster`
- `Submissions`
- `Rankings`

## Supported actions

- `getRoster`: imports students and team assignments into the app
- `replaceRoster`: overwrites the `Roster` tab from the faculty roster
- `appendSubmission`: appends a latest student submission and refreshes rankings
- `replaceSubmissions`: rewrites both `Submissions` and `Rankings`

## Expected roster columns

These column names are supported:

- `name`
- `username`
- `password`
- `teamname`
