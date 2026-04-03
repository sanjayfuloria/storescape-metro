# StoreScape Metro

A self-contained browser prototype for a retail store location simulation game. It uses synthetic metro-city data and supports:

- faculty login and student login
- team mode and individual mode
- faculty-controlled leaderboard visibility
- faculty roster upload with automatic team assignment
- faculty upload of Excel, CSV, or Google Sheet roster data
- Google Sheet sync through Apps Script
- a scoring system based on revenue, efficiency, and constraint compliance
- a faculty-facing optimizer that shows the best revenue-maximizing combination
- premium and non-premium locations with tighter manpower and capital limits in non-premium zones
- static hosting readiness for Vercel

## Run

Open [index.html](/Users/sanjayfuloria/Documents/Playground/index.html) in a browser.

Demo faculty login:

- username: `faculty`
- password: `faculty123`

Seeded student logins:

- `riya` / `student123`
- `arjun` / `student123`
- `mia` / `student123`
- `kabir` / `student123`

## Google Sheets

Setup instructions are in [google-sheet-setup.md](/Users/sanjayfuloria/Documents/Playground/docs/google-sheet-setup.md), and the Apps Script bridge is in [Code.gs](/Users/sanjayfuloria/Documents/Playground/google-apps-script/Code.gs).

Paste the deployed Apps Script Web App URL into the faculty configuration screen to:

- import a roster from Google Sheets
- sync uploaded rosters back to Sheets
- append student submissions to Sheets
- refresh rankings in Sheets

To make the sheet URL shared across browsers, set it once in [config.js](/Users/sanjayfuloria/Documents/Playground/config.js) and redeploy. The app also supports a bootstrap URL parameter: `?sheetUrl=YOUR_APPS_SCRIPT_URL`.

## Deployment

GitHub and Vercel handoff steps are in [deployment.md](/Users/sanjayfuloria/Documents/Playground/docs/deployment.md).

## Faculty CSV Format

Use this header:

```csv
name,username,password,teamname
Anaya Mehta,anaya,student123,Blue Orbit
Rahul Sen,rahul,student123,Blue Orbit
```

Excel files should use the same columns in the first worksheet:

- `name`
- `username`
- `password`
- `teamname`

## Simulation Logic

Each submission chooses:

- location
- pricing variation
- manpower
- initial capital
- marketing spend

The simulator generates:

- anticipated traffic
- actual footfalls
- conversion rate
- average ticket size
- revenue
- operating cost
- profit
- penalties for non-premium manpower and capital breaches

## More Ideas

- Add multi-round play where faculty advances students from round 1 to round 2.
- Include store categories such as grocery, fashion, electronics, and pharmacy.
- Add macro events like festivals, transport disruptions, or competitor discount weeks.
- Track ROI, payback period, and customer satisfaction alongside revenue.
- Add faculty-defined deadlines and attempt limits per student or team.
- Export leaderboard results to CSV for grading.
