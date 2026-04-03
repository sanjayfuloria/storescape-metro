const STORAGE_KEY = "metro-retail-sim-v1";
const URL_PARAM_SHEET = "sheetUrl";

const metroLocations = [
  { id: "cbd", name: "Central Business District", premium: true, anticipatedTraffic: 960, rentIndex: 1.45, competition: 0.88, conversionBase: 0.34, avgBasket: 92, manpowerCap: 22, capitalCap: 320000 },
  { id: "mall", name: "Lifestyle Mall Corridor", premium: true, anticipatedTraffic: 880, rentIndex: 1.37, competition: 0.82, conversionBase: 0.31, avgBasket: 86, manpowerCap: 20, capitalCap: 280000 },
  { id: "airport", name: "Airport Connector", premium: true, anticipatedTraffic: 790, rentIndex: 1.52, competition: 0.75, conversionBase: 0.29, avgBasket: 104, manpowerCap: 18, capitalCap: 340000 },
  { id: "university", name: "University Belt", premium: false, anticipatedTraffic: 620, rentIndex: 0.92, competition: 0.63, conversionBase: 0.27, avgBasket: 55, manpowerCap: 10, capitalCap: 120000 },
  { id: "residential", name: "Dense Residential Hub", premium: false, anticipatedTraffic: 540, rentIndex: 0.81, competition: 0.48, conversionBase: 0.25, avgBasket: 62, manpowerCap: 8, capitalCap: 95000 },
  { id: "transit", name: "Transit Interchange", premium: false, anticipatedTraffic: 690, rentIndex: 0.96, competition: 0.71, conversionBase: 0.23, avgBasket: 52, manpowerCap: 9, capitalCap: 110000 },
  { id: "industrial", name: "Industrial Periphery", premium: false, anticipatedTraffic: 410, rentIndex: 0.64, competition: 0.32, conversionBase: 0.21, avgBasket: 58, manpowerCap: 7, capitalCap: 85000 }
];

const seededIdeas = [
  "Add weather shocks or festival weeks that increase traffic in select zones.",
  "Introduce competitor launches that temporarily compress conversion or pricing power.",
  "Let faculty unlock multiple rounds so teams can learn and iterate between semesters.",
  "Add category strategy choices such as convenience, fashion, grocery, or electronics.",
  "Reward balanced strategy by scoring revenue, ROI, and manpower efficiency together.",
  "Allow faculty to publish rankings publicly or keep them hidden until the deadline."
];

function seededRng(seed) {
  let value = seed % 2147483647;
  if (value <= 0) value += 2147483646;
  return () => {
    value = (value * 16807) % 2147483647;
    return (value - 1) / 2147483646;
  };
}

function buildDefaultState() {
  return {
    faculty: [{ username: "faculty", password: "faculty123", name: "Faculty Admin" }],
    students: [
      { username: "riya", password: "student123", name: "Riya Sharma", teamName: "North Star" },
      { username: "arjun", password: "student123", name: "Arjun Patel", teamName: "North Star" },
      { username: "mia", password: "student123", name: "Mia Joseph", teamName: "Market Minds" },
      { username: "kabir", password: "student123", name: "Kabir Shah", teamName: "Market Minds" }
    ],
    config: {
      gameMode: "team",
      dashboardVisibility: true,
      roundName: "StoreScape Metro",
      scoringWeights: { revenue: 0.5, efficiency: 0.25, constraint: 0.25 }
    },
    integrations: {
      googleAppsScriptUrl: ""
    },
    submissions: [],
    ideas: seededIdeas.slice()
  };
}

function loadState() {
  const saved = localStorage.getItem(STORAGE_KEY);
  if (!saved) {
    const initial = buildDefaultState();
    saveState(initial);
    return initial;
  }
  return JSON.parse(saved);
}

function saveState(state) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

let state = loadState();
let session = null;

if (!state.integrations) {
  state.integrations = { googleAppsScriptUrl: "" };
  saveState(state);
}

ensureIntegrationDefaults();

function currency(value) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0
  }).format(value);
}

function number(value) {
  return new Intl.NumberFormat("en-IN", { maximumFractionDigits: 0 }).format(value);
}

function percent(value) {
  return `${(value * 100).toFixed(1)}%`;
}

function parseCsv(text) {
  const lines = text
    .trim()
    .split(/\r?\n/)
    .map(line => line.trim())
    .filter(Boolean);
  if (lines.length < 2) return [];
  const [header, ...rows] = lines;
  const headers = header.split(",").map(item => item.trim().toLowerCase());
  return rows.map(row => {
    const values = row.split(",").map(item => item.trim());
    const entry = {};
    headers.forEach((key, index) => {
      entry[key] = values[index] || "";
    });
    return entry;
  });
}

function parseWorksheetRows(rows) {
  if (!rows.length) return [];
  const headers = rows[0].map(cell => String(cell || "").trim().toLowerCase());
  return rows.slice(1)
    .filter(row => row.some(cell => String(cell || "").trim() !== ""))
    .map(row => {
      const entry = {};
      headers.forEach((key, index) => {
        entry[key] = String(row[index] || "").trim();
      });
      return entry;
    });
}

async function parseRosterFile(file) {
  const fileName = file.name.toLowerCase();

  if (fileName.endsWith(".csv")) {
    const text = await file.text();
    return parseCsv(text);
  }

  if ((fileName.endsWith(".xlsx") || fileName.endsWith(".xls")) && window.XLSX) {
    const buffer = await file.arrayBuffer();
    const workbook = window.XLSX.read(buffer, { type: "array" });
    const firstSheet = workbook.Sheets[workbook.SheetNames[0]];
    const rows = window.XLSX.utils.sheet_to_json(firstSheet, { header: 1, blankrows: false });
    return parseWorksheetRows(rows);
  }

  throw new Error("Unsupported file format. Upload a .xlsx, .xls, or .csv file.");
}

function buildStudentsFromRecords(records) {
  return records.map(record => ({
    name: record.name || record.studentname || record.student || "Unnamed Student",
    username: (record.username || record.email || `student${Math.floor(Math.random() * 9999)}`).toLowerCase(),
    password: record.password || "student123",
    teamName: record.teamname || record.team || ""
  }));
}

function applyRosterStudents(students) {
  const index = new Map(state.students.map(student => [student.username, student]));
  students.forEach(student => index.set(student.username, student));
  state.students = Array.from(index.values());
  saveState(state);
}

function normalizeAppScriptUrl(url) {
  return (url || "").trim().replace(/\/$/, "");
}

function getConfigSheetUrl() {
  const fromWindow = window.STORESCAPE_CONFIG && window.STORESCAPE_CONFIG.googleAppsScriptUrl;
  return normalizeAppScriptUrl(fromWindow);
}

function getQueryParamSheetUrl() {
  const value = new URLSearchParams(window.location.search).get(URL_PARAM_SHEET);
  return normalizeAppScriptUrl(value);
}

function getEffectiveSheetUrl() {
  return normalizeAppScriptUrl(
    state.integrations.googleAppsScriptUrl ||
    getQueryParamSheetUrl() ||
    getConfigSheetUrl()
  );
}

function ensureIntegrationDefaults() {
  const effectiveUrl = getEffectiveSheetUrl();
  if (effectiveUrl && state.integrations.googleAppsScriptUrl !== effectiveUrl) {
    state.integrations.googleAppsScriptUrl = effectiveUrl;
    saveState(state);
  }
}

function toSheetSubmission(submission) {
  return {
    submittedAt: submission.submittedAt,
    username: submission.username,
    studentName: submission.studentName,
    teamName: submission.teamName,
    location: submission.result.location.name,
    locationType: submission.result.location.premium ? "Premium" : "Non-premium",
    pricingDelta: submission.result.pricingDelta,
    manpower: submission.result.manpower,
    capital: submission.result.capital,
    marketingSpend: submission.result.marketingSpend,
    anticipatedTraffic: submission.result.anticipatedTraffic,
    actualFootfall: submission.result.actualFootfall,
    conversionRate: submission.result.conversionRate,
    averageTicket: submission.result.averageTicket,
    revenue: submission.result.revenue,
    operatingCost: submission.result.operatingCost,
    profit: submission.result.profit,
    constraintBreaches: submission.result.constraintBreaches.join("; "),
    efficiencyScore: submission.result.efficiencyScore,
    constraintScore: submission.result.constraintScore,
    score: submission.score || 0
  };
}

async function callSheet(action, payload = {}, method = "POST") {
  const baseUrl = getEffectiveSheetUrl();
  if (!baseUrl) {
    throw new Error("Set the Google Apps Script Web App URL first.");
  }

  if (method === "GET") {
    const url = new URL(baseUrl);
    url.searchParams.set("action", action);
    Object.entries(payload).forEach(([key, value]) => {
      url.searchParams.set(key, value);
    });
    const response = await fetch(url.toString());
    if (!response.ok) {
      throw new Error(`Sheet request failed with status ${response.status}`);
    }
    return response.json();
  }

  const response = await fetch(baseUrl, {
    method: "POST",
    headers: { "Content-Type": "text/plain;charset=utf-8" },
    body: JSON.stringify({ action, ...payload })
  });

  if (!response.ok) {
    throw new Error(`Sheet request failed with status ${response.status}`);
  }

  return response.json();
}

function simulateSubmission({ locationId, pricingDelta, manpower, capital, marketingSpend }) {
  const location = metroLocations.find(item => item.id === locationId);
  const rng = seededRng(
    location.anticipatedTraffic +
    Math.round(pricingDelta * 1000) +
    manpower * 11 +
    Math.round(capital / 1000) * 17 +
    Math.round(marketingSpend / 1000) * 13
  );

  const premiumBoost = location.premium ? 0.09 : -0.02;
  const pricingPenalty = pricingDelta > 0.12 ? (pricingDelta - 0.12) * 1.1 : 0;
  const discountBoost = pricingDelta < 0 ? Math.abs(pricingDelta) * 0.22 : 0;
  const staffingSupport = Math.min(manpower / location.manpowerCap, 1.1) * 0.08;
  const marketingSupport = Math.min(marketingSpend / 35000, 1.1) * 0.06;
  const capitalReadiness = Math.min(capital / location.capitalCap, 1.05) * 0.09;
  const randomness = (rng() - 0.5) * 0.12;

  const footfallRatio = 0.7 + premiumBoost + staffingSupport + marketingSupport + discountBoost - pricingPenalty - location.competition * 0.08 + randomness;
  const actualFootfall = Math.max(120, Math.round(location.anticipatedTraffic * footfallRatio));

  const conversionRate = Math.max(
    0.08,
    location.conversionBase + capitalReadiness + staffingSupport + discountBoost * 0.4 - pricingPenalty * 0.7 + (rng() - 0.5) * 0.04
  );

  const averageTicket = location.avgBasket * (1 + pricingDelta) * (location.premium ? 1.08 : 1);
  const revenue = actualFootfall * conversionRate * averageTicket;
  const rentCost = location.rentIndex * 42000;
  const staffingCost = manpower * 18000;
  const operatingCost = rentCost + staffingCost + marketingSpend + capital * 0.12;
  const profit = revenue - operatingCost;

  const constraintBreaches = [];
  if (!location.premium && manpower > location.manpowerCap) {
    constraintBreaches.push("Exceeded manpower cap for non-premium location");
  }
  if (!location.premium && capital > location.capitalCap) {
    constraintBreaches.push("Exceeded capital cap for non-premium location");
  }

  const efficiencyScore = Math.max(0, Math.min(100, (profit / Math.max(capital, 1)) * 100 + 50));
  const constraintScore = Math.max(0, 100 - constraintBreaches.length * 40);

  return {
    location,
    pricingDelta,
    manpower,
    capital,
    marketingSpend,
    anticipatedTraffic: location.anticipatedTraffic,
    actualFootfall,
    conversionRate,
    averageTicket,
    revenue,
    operatingCost,
    profit,
    constraintBreaches,
    efficiencyScore,
    constraintScore
  };
}

function findOptimalStrategy() {
  let best = null;
  const pricingOptions = [-0.1, -0.05, 0, 0.05, 0.1, 0.15];
  const manpowerOptions = [6, 8, 10, 12, 16, 20];
  const capitalOptions = [80000, 100000, 120000, 160000, 220000, 300000];
  const marketingOptions = [10000, 20000, 30000, 40000];

  metroLocations.forEach(location => {
    pricingOptions.forEach(pricingDelta => {
      manpowerOptions.forEach(manpower => {
        capitalOptions.forEach(capital => {
          marketingOptions.forEach(marketingSpend => {
            const result = simulateSubmission({
              locationId: location.id,
              pricingDelta,
              manpower,
              capital,
              marketingSpend
            });

            if (!best || result.revenue > best.result.revenue) {
              best = {
                locationName: location.name,
                pricingDelta,
                manpower,
                capital,
                marketingSpend,
                result
              };
            }
          });
        });
      });
    });
  });

  return best;
}

function withScores(submissions) {
  if (!submissions.length) return [];
  const maxRevenue = Math.max(...submissions.map(item => item.result.revenue), 1);
  return submissions.map(item => {
    const { revenue, efficiencyScore, constraintScore, profit } = item.result;
    const score =
      (revenue / maxRevenue) * 100 * state.config.scoringWeights.revenue +
      efficiencyScore * state.config.scoringWeights.efficiency +
      constraintScore * state.config.scoringWeights.constraint;
    return {
      ...item,
      score,
      profit
    };
  }).sort((a, b) => b.score - a.score);
}

function aggregateRankings(scoredSubmissions) {
  if (state.config.gameMode === "individual") {
    return scoredSubmissions.map((item, index) => ({
      rank: index + 1,
      label: item.studentName,
      teamName: item.teamName || "Independent",
      location: item.result.location.name,
      revenue: item.result.revenue,
      profit: item.result.profit,
      score: item.score
    }));
  }

  const grouped = scoredSubmissions.reduce((acc, item) => {
    const key = item.teamName || item.studentName;
    if (!acc[key]) {
      acc[key] = {
        label: key,
        entries: [],
        revenue: 0,
        profit: 0,
        score: 0
      };
    }
    acc[key].entries.push(item);
    acc[key].revenue += item.result.revenue;
    acc[key].profit += item.result.profit;
    acc[key].score += item.score;
    return acc;
  }, {});

  return Object.values(grouped)
    .map(group => ({
      rank: 0,
      label: group.label,
      teamName: group.label,
      location: group.entries.map(entry => entry.result.location.name).join(", "),
      revenue: group.revenue,
      profit: group.profit,
      score: group.score / group.entries.length
    }))
    .sort((a, b) => b.score - a.score)
    .map((item, index) => ({ ...item, rank: index + 1 }));
}

function login(role, username, password) {
  const list = role === "faculty" ? state.faculty : state.students;
  const user = list.find(entry => entry.username === username && entry.password === password);
  if (!user) return null;
  return { role, ...user };
}

function goHome() {
  session = null;
  render();
}

function resetDemo() {
  state = buildDefaultState();
  saveState(state);
  session = null;
  render();
}

function handleLoginSubmit(event) {
  event.preventDefault();
  const data = new FormData(event.target);
  const role = data.get("role");
  const username = data.get("username").trim().toLowerCase();
  const password = data.get("password").trim();
  const user = login(role, username, password);
  const message = document.getElementById("login-message");

  if (!user) {
    message.className = "notice bad";
    message.textContent = "Invalid credentials. Use the demo faculty account or a seeded student account.";
    return;
  }

  session = user;
  render();
}

function renderLogin() {
  const app = document.getElementById("app");
  const template = document.getElementById("login-template");
  app.innerHTML = "";
  app.appendChild(template.content.cloneNode(true));
  document.getElementById("login-form").addEventListener("submit", handleLoginSubmit);
}

function facultySummary() {
  const scored = withScores(state.submissions);
  const rankings = aggregateRankings(scored);
  const totalStudents = state.students.length;
  const totalTeams = new Set(state.students.map(item => item.teamName).filter(Boolean)).size;
  const best = rankings[0];

  return `
    <section class="panel">
      <div class="panel-header">
        <h2>Faculty Control Room</h2>
        <p>Configure the round, upload team assignments, and publish rankings.</p>
      </div>
      <div class="stats-grid">
        <div class="stat-card">
          <div class="stat-label">Students</div>
          <div class="stat-value">${number(totalStudents)}</div>
        </div>
        <div class="stat-card">
          <div class="stat-label">Teams</div>
          <div class="stat-value">${number(totalTeams)}</div>
        </div>
        <div class="stat-card">
          <div class="stat-label">Submissions</div>
          <div class="stat-value">${number(state.submissions.length)}</div>
        </div>
        <div class="stat-card">
          <div class="stat-label">Top Score</div>
          <div class="stat-value">${best ? best.score.toFixed(1) : "--"}</div>
        </div>
      </div>
    </section>
  `;
}

function renderFaculty() {
  const app = document.getElementById("app");
  const scored = withScores(state.submissions);
  const rankings = aggregateRankings(scored);
  const optimal = findOptimalStrategy();

  app.innerHTML = `
    ${facultySummary()}
    <section class="dashboard-grid">
      <div class="panel">
        <div class="panel-header">
          <h2>Round Configuration</h2>
          <p>Faculty can switch between team and individual mode and control visibility.</p>
        </div>
        <form id="config-form" class="form-grid">
          <label>
            Round name
            <input type="text" name="roundName" value="${state.config.roundName}">
          </label>
          <label>
            Google Apps Script URL
            <input type="url" name="googleAppsScriptUrl" value="${state.integrations.googleAppsScriptUrl || ""}" placeholder="https://script.google.com/macros/s/.../exec">
          </label>
          <p class="subtle">Shared defaults can also come from <code>config.js</code> or a <code>?sheetUrl=...</code> URL parameter.</p>
          <label>
            Game mode
            <select name="gameMode">
              <option value="team" ${state.config.gameMode === "team" ? "selected" : ""}>Team</option>
              <option value="individual" ${state.config.gameMode === "individual" ? "selected" : ""}>Individual</option>
            </select>
          </label>
          <label>
            Dashboard visibility
            <select name="dashboardVisibility">
              <option value="true" ${state.config.dashboardVisibility ? "selected" : ""}>Visible to students</option>
              <option value="false" ${!state.config.dashboardVisibility ? "selected" : ""}>Faculty only</option>
            </select>
          </label>
          <div class="two-col">
            <label>
              Revenue weight
              <input type="number" step="0.05" min="0" max="1" name="weightRevenue" value="${state.config.scoringWeights.revenue}">
            </label>
            <label>
              Efficiency weight
              <input type="number" step="0.05" min="0" max="1" name="weightEfficiency" value="${state.config.scoringWeights.efficiency}">
            </label>
          </div>
          <label>
            Constraint weight
            <input type="number" step="0.05" min="0" max="1" name="weightConstraint" value="${state.config.scoringWeights.constraint}">
          </label>
          <div class="button-row">
            <button type="submit" class="primary">Save settings</button>
            <button type="button" id="faculty-home-button" class="secondary">Home</button>
            <button type="button" id="logout-button" class="ghost">Logout</button>
            <button type="button" id="reset-button" class="secondary">Reset demo data</button>
          </div>
        </form>
        <div id="config-message" class="notice">Current mode: ${state.config.gameMode}. Rankings are ${state.config.dashboardVisibility ? "visible" : "hidden"} to students.</div>
      </div>

      <div class="panel">
        <div class="panel-header">
          <h2>Roster Upload</h2>
          <p>Upload Excel or CSV, or paste CSV directly. Students are auto-mapped to teams.</p>
        </div>
        <form id="roster-form" class="form-grid">
          <label>
            Excel or CSV file
            <input type="file" id="roster-file" accept=".xlsx,.xls,.csv">
          </label>
          <div class="button-row">
            <button type="button" id="upload-roster-file" class="primary">Upload file</button>
          </div>
          <label>
            Team list CSV
            <textarea name="csv" placeholder="name,username,password,teamname&#10;Anaya Mehta,anaya,student123,Blue Orbit"></textarea>
          </label>
          <div class="button-row">
            <button type="submit" class="primary">Upload roster</button>
            <button type="button" id="import-sheet-roster" class="secondary">Import roster from Google Sheet</button>
            <button type="button" id="export-sheet-submissions" class="ghost">Export submissions to Google Sheet</button>
          </div>
        </form>
        <div class="card format-card">
          <h3>Excel Format</h3>
          <p class="subtle">Use the first worksheet and keep the header row exactly like this.</p>
          <div class="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Username</th>
                  <th>Password</th>
                  <th>TeamName</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td>Riya Sharma</td>
                  <td>riya</td>
                  <td>student123</td>
                  <td>North Star</td>
                </tr>
                <tr>
                  <td>Arjun Patel</td>
                  <td>arjun</td>
                  <td>student123</td>
                  <td>North Star</td>
                </tr>
              </tbody>
            </table>
          </div>
          <p class="subtle">Supported columns: <code>name</code>, <code>username</code>, <code>password</code>, <code>teamname</code>. If password is blank, the app uses <code>student123</code>.</p>
        </div>
        <div id="roster-message" class="notice">Uploaded students are automatically assigned to their listed team.</div>
      </div>
    </section>

    <section class="cards-grid">
      <article class="card">
        <h3>Scenario Variables</h3>
        <div class="chip-row">
          <span class="chip">Anticipated traffic</span>
          <span class="chip">Actual footfalls</span>
          <span class="chip">Pricing variation</span>
          <span class="chip">Premium vs non-premium</span>
          <span class="chip">Capital and manpower caps</span>
        </div>
        <p class="subtle">Non-premium locations enforce tighter manpower and capital limits, which directly affect score.</p>
      </article>
      <article class="card">
        <h3>Best Revenue Combination</h3>
        <p><strong>Location:</strong> ${optimal.locationName}</p>
        <p><strong>Pricing variation:</strong> ${percent(optimal.pricingDelta)}</p>
        <p><strong>Manpower:</strong> ${number(optimal.manpower)}</p>
        <p><strong>Capital:</strong> ${currency(optimal.capital)}</p>
        <p><strong>Marketing:</strong> ${currency(optimal.marketingSpend)}</p>
        <p><strong>Expected revenue:</strong> ${currency(optimal.result.revenue)}</p>
      </article>
      <article class="card">
        <h3>Expansion Ideas</h3>
        <ul>
          ${state.ideas.map(idea => `<li>${idea}</li>`).join("")}
        </ul>
      </article>
    </section>

    <section class="panel">
      <div class="panel-header">
        <h2>Student Directory</h2>
        <p>Each student account is automatically attached to a team if one is provided.</p>
      </div>
      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Name</th>
              <th>Username</th>
              <th>Team</th>
            </tr>
          </thead>
          <tbody>
            ${state.students.map(student => `
              <tr>
                <td>${student.name}</td>
                <td>${student.username}</td>
                <td>${student.teamName || "Independent"}</td>
              </tr>
            `).join("")}
          </tbody>
        </table>
      </div>
    </section>

    <section class="panel">
      <div class="panel-header">
        <h2>Rankings Dashboard</h2>
        <p>Scores combine revenue, efficiency, and adherence to non-premium constraints.</p>
      </div>
      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Rank</th>
              <th>${state.config.gameMode === "team" ? "Team" : "Student"}</th>
              <th>Revenue</th>
              <th>Profit</th>
              <th>Score</th>
            </tr>
          </thead>
          <tbody>
            ${rankings.length ? rankings.map(item => `
              <tr>
                <td>${item.rank}</td>
                <td>${item.label}</td>
                <td>${currency(item.revenue)}</td>
                <td class="${item.profit >= 0 ? "kpi-good" : "kpi-bad"}">${currency(item.profit)}</td>
                <td>${item.score.toFixed(1)}</td>
              </tr>
            `).join("") : `
              <tr><td colspan="5">No submissions yet.</td></tr>
            `}
          </tbody>
        </table>
      </div>
    </section>
  `;

  document.getElementById("faculty-home-button").addEventListener("click", goHome);
  document.getElementById("logout-button").addEventListener("click", () => {
    session = null;
    render();
  });
  document.getElementById("reset-button").addEventListener("click", resetDemo);
  document.getElementById("config-form").addEventListener("submit", event => {
    event.preventDefault();
    const data = new FormData(event.target);
    const revenue = Number(data.get("weightRevenue"));
    const efficiency = Number(data.get("weightEfficiency"));
    const constraint = Number(data.get("weightConstraint"));
    const total = revenue + efficiency + constraint;
    const message = document.getElementById("config-message");

    if (Math.abs(total - 1) > 0.001) {
      message.className = "notice bad";
      message.textContent = "Scoring weights must add up to 1.0.";
      return;
    }

    state.config = {
      roundName: data.get("roundName").trim() || "Metro Store Challenge",
      gameMode: data.get("gameMode"),
      dashboardVisibility: data.get("dashboardVisibility") === "true",
      scoringWeights: {
        revenue,
        efficiency,
        constraint
      }
    };
    state.integrations.googleAppsScriptUrl = normalizeAppScriptUrl(data.get("googleAppsScriptUrl"));
    saveState(state);
    const refreshed = withScores(state.submissions);
    state.submissions = refreshed;
    saveState(state);
    renderFaculty();
  });

  async function syncRosterMessage(students) {
    const message = document.getElementById("roster-message");
    applyRosterStudents(students);

    message.className = "notice good";
    message.textContent = `Roster updated. ${students.length} student accounts processed and team assignments applied.`;
    if (state.integrations.googleAppsScriptUrl) {
      try {
        await callSheet("replaceRoster", { roster: state.students });
        message.textContent += " Google Sheet roster synced.";
      } catch (error) {
        message.className = "notice bad";
        message.textContent = `Roster updated locally, but sheet sync failed: ${error.message}`;
      }
    }
    renderFaculty();
  }

  document.getElementById("roster-form").addEventListener("submit", async event => {
    event.preventDefault();
    const data = new FormData(event.target);
    const csv = data.get("csv").trim();
    const records = parseCsv(csv);
    const message = document.getElementById("roster-message");

    if (!records.length) {
      message.className = "notice bad";
      message.textContent = "Add at least one valid CSV row after the header.";
      return;
    }

    await syncRosterMessage(buildStudentsFromRecords(records));
  });

  document.getElementById("upload-roster-file").addEventListener("click", async () => {
    const input = document.getElementById("roster-file");
    const message = document.getElementById("roster-message");
    const file = input.files && input.files[0];

    if (!file) {
      message.className = "notice bad";
      message.textContent = "Choose an Excel or CSV file first.";
      return;
    }

    message.className = "notice";
    message.textContent = `Reading ${file.name}...`;

    try {
      const records = await parseRosterFile(file);
      if (!records.length) {
        throw new Error("No student rows were found in the uploaded file.");
      }
      await syncRosterMessage(buildStudentsFromRecords(records));
    } catch (error) {
      message.className = "notice bad";
      message.textContent = error.message;
    }
  });

  document.getElementById("import-sheet-roster").addEventListener("click", async () => {
    const message = document.getElementById("roster-message");
    message.className = "notice";
    message.textContent = "Importing roster from Google Sheet...";

    try {
      const response = await callSheet("getRoster", {}, "GET");
      const roster = Array.isArray(response.roster) ? response.roster : [];
      if (!roster.length) {
        throw new Error("No roster rows found in the connected Google Sheet.");
      }
      state.students = roster.map(row => ({
        name: row.name || row.studentName || "Unnamed Student",
        username: (row.username || "").toLowerCase(),
        password: row.password || "student123",
        teamName: row.teamname || row.teamName || ""
      })).filter(row => row.username);
      saveState(state);
      message.className = "notice good";
      message.textContent = `Imported ${state.students.length} students from Google Sheet.`;
      renderFaculty();
    } catch (error) {
      message.className = "notice bad";
      message.textContent = error.message;
    }
  });

  document.getElementById("export-sheet-submissions").addEventListener("click", async () => {
    const message = document.getElementById("roster-message");
    message.className = "notice";
    message.textContent = "Exporting submissions to Google Sheet...";

    try {
      await callSheet("replaceSubmissions", {
        submissions: state.submissions.map(toSheetSubmission),
        rankings: aggregateRankings(withScores(state.submissions))
      });
      message.className = "notice good";
      message.textContent = `Exported ${state.submissions.length} submissions and latest rankings to Google Sheet.`;
    } catch (error) {
      message.className = "notice bad";
      message.textContent = error.message;
    }
  });
}

function studentPanel() {
  const studentSubmissions = state.submissions.filter(item => item.username === session.username);
  const latest = studentSubmissions[studentSubmissions.length - 1];
  const scored = withScores(state.submissions);
  const rankings = aggregateRankings(scored);

  return `
    <section class="panel">
      <div class="panel-header">
        <h2>${state.config.roundName}</h2>
        <p>Welcome ${session.name}. You are ${state.config.gameMode === "team" ? `playing with team ${session.teamName || "Independent"}` : "playing in individual mode"}.</p>
      </div>
      <div class="stats-grid">
        <div class="stat-card">
          <div class="stat-label">Assigned team</div>
          <div class="stat-value">${session.teamName || "Independent"}</div>
        </div>
        <div class="stat-card">
          <div class="stat-label">Locations available</div>
          <div class="stat-value">${metroLocations.length}</div>
        </div>
        <div class="stat-card">
          <div class="stat-label">Latest revenue</div>
          <div class="stat-value">${latest ? currency(latest.result.revenue) : "--"}</div>
        </div>
        <div class="stat-card">
          <div class="stat-label">Latest score</div>
          <div class="stat-value">${latest ? latest.score.toFixed(1) : "--"}</div>
        </div>
      </div>
    </section>

    <section class="dashboard-grid">
      <div class="panel">
        <div class="panel-header">
          <h2>Make a Store Decision</h2>
          <p>Choose a zone, price position, and resource allocation. Premium areas allow more scale, while non-premium areas are resource constrained.</p>
        </div>
        <form id="student-form" class="form-grid">
          <label>
            Location
            <select name="locationId">
              ${metroLocations.map(location => `
                <option value="${location.id}">
                  ${location.name} ${location.premium ? "(Premium)" : "(Non-premium)"}
                </option>
              `).join("")}
            </select>
          </label>
          <div class="two-col">
            <label>
              Pricing variation
              <input type="number" name="pricingDelta" min="-0.2" max="0.25" step="0.01" value="0.05">
            </label>
            <label>
              Store manpower
              <input type="number" name="manpower" min="4" max="22" step="1" value="8">
            </label>
          </div>
          <div class="two-col">
            <label>
              Initial capital (INR)
              <input type="number" name="capital" min="50000" max="350000" step="5000" value="100000">
            </label>
            <label>
              Marketing spend (INR)
              <input type="number" name="marketingSpend" min="10000" max="60000" step="5000" value="20000">
            </label>
          </div>
          <div class="button-row">
            <button type="submit" class="primary">Run simulation</button>
            <button type="button" id="student-home-button" class="secondary">Home</button>
            <button type="button" id="student-logout" class="ghost">Logout</button>
          </div>
        </form>
        <div id="student-message" class="notice">Tip: high price lifts average ticket, but too much price inflation reduces footfall and conversion.</div>
      </div>

      <div class="panel">
        <div class="panel-header">
          <h2>Metro Locations</h2>
          <p>Synthetic city zones with differentiated traffic, basket size, competition, and operating headroom.</p>
        </div>
        <div class="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Zone</th>
                <th>Type</th>
                <th>Traffic</th>
                <th>Capital cap</th>
                <th>Manpower cap</th>
              </tr>
            </thead>
            <tbody>
              ${metroLocations.map(location => `
                <tr>
                  <td>${location.name}</td>
                  <td>${location.premium ? "Premium" : "Non-premium"}</td>
                  <td>${number(location.anticipatedTraffic)}</td>
                  <td>${currency(location.capitalCap)}</td>
                  <td>${number(location.manpowerCap)}</td>
                </tr>
              `).join("")}
            </tbody>
          </table>
        </div>
      </div>
    </section>

    ${latest ? `
      <section class="cards-grid">
        <article class="card">
          <h3>Latest Simulation Result</h3>
          <p><strong>Location:</strong> ${latest.result.location.name}</p>
          <p><strong>Anticipated traffic:</strong> ${number(latest.result.anticipatedTraffic)}</p>
          <p><strong>Actual footfalls:</strong> ${number(latest.result.actualFootfall)}</p>
          <p><strong>Conversion rate:</strong> ${percent(latest.result.conversionRate)}</p>
          <p><strong>Average ticket:</strong> ${currency(latest.result.averageTicket)}</p>
        </article>
        <article class="card">
          <h3>Financial Outcome</h3>
          <p><strong>Revenue:</strong> ${currency(latest.result.revenue)}</p>
          <p><strong>Operating cost:</strong> ${currency(latest.result.operatingCost)}</p>
          <p><strong>Profit:</strong> <span class="${latest.result.profit >= 0 ? "kpi-good" : "kpi-bad"}">${currency(latest.result.profit)}</span></p>
          <p><strong>Constraint breaches:</strong> ${latest.result.constraintBreaches.length ? latest.result.constraintBreaches.join("; ") : "None"}</p>
        </article>
      </section>
    ` : ""}

    ${state.config.dashboardVisibility ? `
      <section class="panel">
        <div class="panel-header">
          <h2>Leaderboard</h2>
          <p>Published by faculty. Rankings reflect the active scoring formula.</p>
        </div>
        <div class="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Rank</th>
                <th>${state.config.gameMode === "team" ? "Team" : "Student"}</th>
                <th>Revenue</th>
                <th>Profit</th>
                <th>Score</th>
              </tr>
            </thead>
            <tbody>
              ${rankings.length ? rankings.map(item => `
                <tr>
                  <td>${item.rank}</td>
                  <td>${item.label}</td>
                  <td>${currency(item.revenue)}</td>
                  <td class="${item.profit >= 0 ? "kpi-good" : "kpi-bad"}">${currency(item.profit)}</td>
                  <td>${item.score.toFixed(1)}</td>
                </tr>
              `).join("") : `
                <tr><td colspan="5">The leaderboard will appear after the first submission.</td></tr>
              `}
            </tbody>
          </table>
        </div>
      </section>
    ` : `
      <section class="panel">
        <div class="panel-header">
          <h2>Leaderboard Hidden</h2>
          <p>Faculty has turned off ranking visibility for students in this round.</p>
        </div>
      </section>
    `}
  `;
}

function renderStudent() {
  const app = document.getElementById("app");
  app.innerHTML = studentPanel();

  document.getElementById("student-home-button").addEventListener("click", goHome);
  document.getElementById("student-logout").addEventListener("click", () => {
    session = null;
    render();
  });

  document.getElementById("student-form").addEventListener("submit", async event => {
    event.preventDefault();
    const data = new FormData(event.target);
    const result = simulateSubmission({
      locationId: data.get("locationId"),
      pricingDelta: Number(data.get("pricingDelta")),
      manpower: Number(data.get("manpower")),
      capital: Number(data.get("capital")),
      marketingSpend: Number(data.get("marketingSpend"))
    });

    const submission = {
      username: session.username,
      studentName: session.name,
      teamName: session.teamName || "",
      submittedAt: new Date().toISOString(),
      result
    };

    state.submissions = state.submissions.filter(item => item.username !== session.username);
    state.submissions.push(submission);
    const scored = withScores(state.submissions);
    state.submissions = scored;
    saveState(state);

    const message = document.getElementById("student-message");
    message.className = `notice ${result.constraintBreaches.length ? "bad" : "good"}`;
    message.textContent = result.constraintBreaches.length
      ? `Simulation complete. Revenue ${currency(result.revenue)} with penalties: ${result.constraintBreaches.join("; ")}`
      : `Simulation complete. Revenue ${currency(result.revenue)} and profit ${currency(result.profit)}.`;

    if (state.integrations.googleAppsScriptUrl) {
      try {
        const latestSubmission = state.submissions.find(item => item.username === session.username);
        await callSheet("appendSubmission", {
          submission: toSheetSubmission(latestSubmission),
          rankings: aggregateRankings(withScores(state.submissions))
        });
        message.textContent += " Synced to Google Sheet.";
      } catch (error) {
        message.className = "notice bad";
        message.textContent += ` Sheet sync failed: ${error.message}`;
      }
    }

    renderStudent();
  });
}

function render() {
  if (!session) {
    renderLogin();
    return;
  }
  if (session.role === "faculty") {
    renderFaculty();
    return;
  }
  renderStudent();
}

render();
