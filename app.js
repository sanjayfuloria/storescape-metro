const pyramid = {
  name: "Great Pyramid of Khufu",
  base: 230.34,
  originalHeight: 146.6,
  currentHeight: 138.8,
  faceAngle: 51.84,
  features: [
    {
      id: "entrance",
      name: "Original Entrance",
      type: "marker",
      summary: "Primary entrance on the north face, about 17 m above the base.",
      details: [
        "The cutaway shows the original entrance rather than later robber access routes.",
        "Its position sets up the descending passage axis that dives below ground level."
      ],
      depthHalfWidth: 2.4,
      anchor: { x: 13.4, y: 17.1 },
      label: { x: 19, y: 104 }
    },
    {
      id: "descending",
      name: "Descending Passage",
      type: "passage",
      summary: "Steep corridor dropping toward the subterranean system.",
      details: [
        "This passage descends at roughly 26.5 degrees.",
        "In the section it acts like the first spine of the internal circulation system."
      ],
      depthHalfWidth: 1.3,
      width: 1.2,
      shape: "corridor",
      points: [
        { x: 13.4, y: 17.1 },
        { x: 108.5, y: -30.2 }
      ],
      label: { x: 28, y: 224 }
    },
    {
      id: "ascending",
      name: "Ascending Passage",
      type: "passage",
      summary: "Branch rising upward from the descending route into the core.",
      details: [
        "The ascending branch carries movement away from the subterranean line and toward the main chamber system.",
        "Its slope broadly parallels the Grand Gallery."
      ],
      depthHalfWidth: 1.2,
      width: 1.2,
      shape: "corridor",
      points: [
        { x: 39, y: 4.1 },
        { x: 79.5, y: 24.4 }
      ],
      label: { x: 85, y: 255 }
    },
    {
      id: "grand-gallery",
      name: "Grand Gallery",
      type: "passage",
      summary: "Tall corbelled gallery rising dramatically through the pyramid core.",
      details: [
        "This is one of the most striking spaces in the monument, shown here as a tall sloping void.",
        "The gallery is exaggerated slightly in thickness to keep it legible on screen."
      ],
      depthHalfWidth: 2.2,
      width: 4.4,
      shape: "corridor",
      points: [
        { x: 80.5, y: 24.8 },
        { x: 111.3, y: 40.4 }
      ],
      label: { x: 122, y: 206 }
    },
    {
      id: "queens-chamber",
      name: "Queen's Chamber",
      type: "chamber",
      summary: "Gabled chamber on the central axis, lower than the King's Chamber.",
      details: [
        "Despite the modern name, its original function remains debated.",
        "This simulation places it on the centerline with a simplified gabled form."
      ],
      depthHalfWidth: 5.3,
      shape: "polygon",
      points: [
        { x: 103.4, y: 22 },
        { x: 126.8, y: 22 },
        { x: 126.8, y: 33 },
        { x: 115.1, y: 39.4 },
        { x: 103.4, y: 33 }
      ],
      label: { x: 138, y: 275 }
    },
    {
      id: "kings-chamber",
      name: "King's Chamber",
      type: "chamber",
      summary: "Granite burial chamber high inside the core masonry.",
      details: [
        "The chamber is shown as a central rectangular volume with the usual interpretive simplification.",
        "Its high placement concentrates mass above it, making the relieving chambers important."
      ],
      depthHalfWidth: 5.2,
      shape: "rect",
      x: 104.6,
      y: 41.8,
      widthRect: 21,
      heightRect: 9.8,
      label: { x: 137, y: 164 }
    },
    {
      id: "relieving-chambers",
      name: "Relieving Chambers",
      type: "chamber",
      summary: "Stacked spaces above the King's Chamber used to redirect some load.",
      details: [
        "These are drawn as a grouped zone rather than every individual slab and compartment.",
        "Their role is typically described as load management above the granite ceiling beams."
      ],
      depthHalfWidth: 5,
      shape: "rect",
      x: 104.2,
      y: 53.2,
      widthRect: 21.8,
      heightRect: 8.8,
      label: { x: 134, y: 120 }
    },
    {
      id: "subterranean",
      name: "Subterranean Chamber",
      type: "chamber",
      summary: "Rough chamber cut below the pyramid base level in the bedrock.",
      details: [
        "The low chamber is shown beneath grade so the vertical sequence is easier to read.",
        "Its plan is simplified and vertically exaggerated slightly for visibility."
      ],
      depthHalfWidth: 7.6,
      shape: "rect",
      x: 94.8,
      y: -35.2,
      widthRect: 24.6,
      heightRect: 8.2,
      label: { x: 40, y: 340 }
    }
  ]
};

const state = {
  planeOffset: 0,
  casingOpacity: 68,
  showOriginal: true,
  showCurrent: true,
  showLabels: true,
  showCourses: true,
  showStress: true,
  showGrid: false,
  activeFeatureId: "kings-chamber",
  lockedFeatureId: null,
  animationFrame: null
};

const dom = {
  visualization: document.getElementById("visualization"),
  featureCard: document.getElementById("feature-card"),
  planeOffset: document.getElementById("plane-offset"),
  planeOffsetValue: document.getElementById("plane-offset-value"),
  casingOpacity: document.getElementById("casing-opacity"),
  casingOpacityValue: document.getElementById("casing-opacity-value"),
  showOriginal: document.getElementById("show-original"),
  showCurrent: document.getElementById("show-current"),
  showLabels: document.getElementById("show-labels"),
  showCourses: document.getElementById("show-courses"),
  showStress: document.getElementById("show-stress"),
  showGrid: document.getElementById("show-grid"),
  animateCut: document.getElementById("animate-cut"),
  resetView: document.getElementById("reset-view")
};

const svgConfig = {
  width: 1180,
  height: 760,
  margin: { top: 76, right: 70, bottom: 90, left: 70 },
  minY: -40,
  maxY: 152
};

function setup() {
  bindControls();
  render();
  renderFeatureCard();
}

function bindControls() {
  dom.planeOffset.addEventListener("input", event => {
    state.planeOffset = Number(event.target.value);
    if (!state.lockedFeatureId) {
      state.activeFeatureId = mostVisibleFeature()?.id || state.activeFeatureId;
    }
    render();
    renderFeatureCard();
  });

  dom.casingOpacity.addEventListener("input", event => {
    state.casingOpacity = Number(event.target.value);
    render();
  });

  [
    ["showOriginal", dom.showOriginal],
    ["showCurrent", dom.showCurrent],
    ["showLabels", dom.showLabels],
    ["showCourses", dom.showCourses],
    ["showStress", dom.showStress],
    ["showGrid", dom.showGrid]
  ].forEach(([key, input]) => {
    input.addEventListener("change", event => {
      state[key] = event.target.checked;
      render();
    });
  });

  dom.animateCut.addEventListener("click", animateSweep);
  dom.resetView.addEventListener("click", resetView);
  dom.visualization.addEventListener("mouseleave", () => {
    if (!state.lockedFeatureId) {
      state.activeFeatureId = mostVisibleFeature()?.id || state.activeFeatureId;
      render();
      renderFeatureCard();
    }
  });

  document.addEventListener("keydown", event => {
    if (event.key === "Escape" && state.lockedFeatureId) {
      state.lockedFeatureId = null;
      state.activeFeatureId = mostVisibleFeature()?.id || state.activeFeatureId;
      render();
      renderFeatureCard();
    }
  });
}

function resetView() {
  cancelAnimationFrame(state.animationFrame);
  state.animationFrame = null;
  Object.assign(state, {
    planeOffset: 0,
    casingOpacity: 68,
    showOriginal: true,
    showCurrent: true,
    showLabels: true,
    showCourses: true,
    showStress: true,
    showGrid: false,
    activeFeatureId: "kings-chamber",
    lockedFeatureId: null
  });

  syncControls();
  render();
  renderFeatureCard();
}

function syncControls() {
  dom.planeOffset.value = String(state.planeOffset);
  dom.casingOpacity.value = String(state.casingOpacity);
  dom.showOriginal.checked = state.showOriginal;
  dom.showCurrent.checked = state.showCurrent;
  dom.showLabels.checked = state.showLabels;
  dom.showCourses.checked = state.showCourses;
  dom.showStress.checked = state.showStress;
  dom.showGrid.checked = state.showGrid;
}

function animateSweep() {
  cancelAnimationFrame(state.animationFrame);
  state.lockedFeatureId = null;
  const duration = 4400;
  const start = performance.now();

  function frame(now) {
    const elapsed = now - start;
    const progress = Math.min(elapsed / duration, 1);
    const eased = 0.5 - Math.cos(progress * Math.PI * 2) / 2;
    state.planeOffset = -20 + eased * 40;
    dom.planeOffset.value = state.planeOffset.toFixed(1);
    state.activeFeatureId = mostVisibleFeature()?.id || state.activeFeatureId;
    render();
    renderFeatureCard();

    if (progress < 1) {
      state.animationFrame = requestAnimationFrame(frame);
    } else {
      state.animationFrame = null;
    }
  }

  state.animationFrame = requestAnimationFrame(frame);
}

function render() {
  dom.planeOffsetValue.textContent = `${state.planeOffset.toFixed(1)} m`;
  dom.casingOpacityValue.textContent = `${state.casingOpacity}%`;

  const width = svgConfig.width;
  const height = svgConfig.height;
  const { left, right, top, bottom } = svgConfig.margin;
  const innerWidth = width - left - right;
  const innerHeight = height - top - bottom;
  const clipId = "pyramid-clip";

  const svg = `
    <svg viewBox="0 0 ${width} ${height}" role="img" aria-label="Interactive cross-section of the Great Pyramid of Giza">
      <defs>
        <clipPath id="${clipId}">
          <path d="${trianglePath(pyramid.originalHeight)}"></path>
        </clipPath>
        <linearGradient id="coreGradient" x1="0%" x2="0%" y1="0%" y2="100%">
          <stop offset="0%" stop-color="#d9c39b"></stop>
          <stop offset="60%" stop-color="#b6915e"></stop>
          <stop offset="100%" stop-color="#8c683a"></stop>
        </linearGradient>
        <linearGradient id="skyFade" x1="0%" x2="0%" y1="0%" y2="100%">
          <stop offset="0%" stop-color="rgba(255,252,244,0.75)"></stop>
          <stop offset="100%" stop-color="rgba(255,240,205,0)"></stop>
        </linearGradient>
        <filter id="softShadow" x="-20%" y="-20%" width="140%" height="140%">
          <feDropShadow dx="0" dy="12" stdDeviation="12" flood-color="rgba(76,48,21,0.18)"></feDropShadow>
        </filter>
      </defs>

      <rect width="${width}" height="${height}" fill="url(#skyFade)"></rect>
      ${renderGrid(width, height)}
      ${renderGroundLine(width, height)}

      <text class="diagram-title" x="${left}" y="38">${pyramid.name}</text>
      <text class="diagram-subtitle" x="${left}" y="58">Interpreted north-south section through the internal chamber system</text>

      <g filter="url(#softShadow)">
        <path d="${trianglePath(pyramid.originalHeight)}" fill="url(#coreGradient)" opacity="0.98"></path>
        ${state.showCourses ? renderCourses(clipId) : ""}
        ${state.showStress ? renderStressBands(clipId) : ""}
        ${state.showCurrent ? renderCurrentProfile() : ""}
        ${state.showOriginal ? renderOriginalCasing() : ""}
        ${renderFeatures()}
      </g>

      ${renderDimensionLines(width, height)}
      ${state.showLabels ? renderLabels() : ""}
    </svg>
  `;

  dom.visualization.innerHTML = svg;
  attachFeatureInteractions();
}

function renderGrid(width, height) {
  if (!state.showGrid) return "";

  const lines = [];
  for (let x = 0; x <= pyramid.base; x += 20) {
    const px = xScale(x);
    lines.push(`<line x1="${px}" y1="${svgConfig.margin.top - 16}" x2="${px}" y2="${height - svgConfig.margin.bottom + 24}" stroke="rgba(76,56,31,0.09)" stroke-dasharray="5 8"></line>`);
  }
  for (let y = -40; y <= 140; y += 20) {
    const py = yScale(y);
    lines.push(`<line x1="${svgConfig.margin.left - 10}" y1="${py}" x2="${width - svgConfig.margin.right + 10}" y2="${py}" stroke="rgba(76,56,31,0.09)" stroke-dasharray="5 8"></line>`);
  }
  return `<g aria-hidden="true">${lines.join("")}</g>`;
}

function renderGroundLine(width, height) {
  const y = yScale(0);
  return `
    <g aria-hidden="true">
      <line x1="${svgConfig.margin.left - 10}" y1="${y}" x2="${width - svgConfig.margin.right + 10}" y2="${y}" stroke="rgba(76,56,31,0.35)" stroke-width="2"></line>
      <text class="axis-label" x="${width - svgConfig.margin.right - 58}" y="${y - 10}">Base level</text>
      <text class="axis-label" x="${svgConfig.margin.left - 4}" y="${height - 18}">North</text>
      <text class="axis-label" x="${width - svgConfig.margin.right - 36}" y="${height - 18}">South</text>
    </g>
  `;
}

function renderCourses(clipId) {
  const lines = [];
  for (let y = 0; y <= 146; y += 5.3) {
    lines.push(`
      <line
        x1="${xScale(0)}"
        y1="${yScale(y)}"
        x2="${xScale(pyramid.base)}"
        y2="${yScale(y)}"
        stroke="rgba(86, 62, 32, 0.12)"
        stroke-width="1"
        clip-path="url(#${clipId})"
      ></line>
    `);
  }
  return `<g aria-hidden="true">${lines.join("")}</g>`;
}

function renderStressBands(clipId) {
  const bands = [22, 38, 54, 72, 92, 116];
  return `
    <g aria-hidden="true" clip-path="url(#${clipId})">
      ${bands.map((height, index) => `
        <ellipse
          cx="${xScale(pyramid.base / 2)}"
          cy="${yScale(height)}"
          rx="${220 - index * 24}"
          ry="${36 - index * 3}"
          fill="none"
          stroke="rgba(170, 67, 22, ${0.28 - index * 0.025})"
          stroke-width="${18 - index * 2}"
        ></ellipse>
      `).join("")}
    </g>
  `;
}

function renderOriginalCasing() {
  const opacity = (state.casingOpacity / 100).toFixed(2);
  return `
    <path
      d="${trianglePath(pyramid.originalHeight)}"
      fill="rgba(255,245,225,${opacity})"
      stroke="rgba(245, 236, 214, 0.96)"
      stroke-width="3"
    ></path>
  `;
}

function renderCurrentProfile() {
  const path = currentProfilePath();
  return `
    <path
      d="${path}"
      fill="rgba(123, 97, 61, 0.18)"
      stroke="rgba(99, 72, 41, 0.64)"
      stroke-width="2"
      stroke-dasharray="9 8"
    ></path>
  `;
}

function renderFeatures() {
  return pyramid.features.map(feature => {
    const visibility = featureVisibility(feature, state.planeOffset);
    const active = currentFeatureId() === feature.id;
    const fillOpacity = (0.15 + visibility * 0.85).toFixed(2);
    const strokeOpacity = (0.32 + visibility * 0.68).toFixed(2);
    const glowOpacity = (0.08 + visibility * 0.22).toFixed(2);

    const baseShape = featureSvg(feature, fillOpacity, strokeOpacity);
    const hitShape = featureSvg(feature, "0.01", "0.01", "feature-hit");

    return `
      <g data-feature-id="${feature.id}">
        ${baseShape.replace("<g", `<g style="filter: drop-shadow(0 0 16px rgba(46, 90, 135, ${glowOpacity}));"`)}
        ${active ? renderFeatureHalo(feature) : ""}
        ${hitShape}
      </g>
    `;
  }).join("");
}

function featureSvg(feature, fillOpacity, strokeOpacity, extraClass = "") {
  const classes = extraClass ? ` class="${extraClass}"` : "";
  const common = `fill="rgba(25, 53, 77, ${fillOpacity})" stroke="rgba(17, 28, 40, ${strokeOpacity})" stroke-width="2.2"${classes}`;

  if (feature.shape === "rect") {
    return `<g><rect ${common} x="${xScale(feature.x)}" y="${yScale(feature.y + feature.heightRect)}" width="${xSpan(feature.widthRect)}" height="${ySpan(feature.heightRect)}" rx="3"></rect></g>`;
  }

  if (feature.shape === "polygon") {
    const points = feature.points.map(point => `${xScale(point.x)},${yScale(point.y)}`).join(" ");
    return `<g><polygon ${common} points="${points}"></polygon></g>`;
  }

  if (feature.shape === "corridor") {
    const widthPx = Math.max(xSpan(feature.width || 1), 6);
    const points = feature.points.map(point => `${xScale(point.x)},${yScale(point.y)}`).join(" ");
    return `<g><polyline ${common} points="${points}" fill="none" stroke-width="${widthPx}" stroke-linecap="round" stroke-linejoin="round"></polyline></g>`;
  }

  const cx = xScale(feature.anchor.x);
  const cy = yScale(feature.anchor.y);
  return `<g><circle ${common} cx="${cx}" cy="${cy}" r="7"></circle></g>`;
}

function renderFeatureHalo(feature) {
  const bbox = featureBox(feature);
  return `
    <rect
      x="${bbox.x - 8}"
      y="${bbox.y - 8}"
      width="${bbox.width + 16}"
      height="${bbox.height + 16}"
      fill="none"
      stroke="rgba(235, 180, 94, 0.92)"
      stroke-width="2"
      stroke-dasharray="6 6"
      rx="10"
      pointer-events="none"
    ></rect>
  `;
}

function renderLabels() {
  return pyramid.features.map(feature => {
    const visibility = featureVisibility(feature, state.planeOffset);
    if (visibility < 0.08) return "";

    const target = labelTarget(feature);
    const opacity = (0.22 + visibility * 0.78).toFixed(2);
    return `
      <g aria-hidden="true" opacity="${opacity}">
        <line x1="${target.x}" y1="${target.y}" x2="${feature.label.x * 4.1}" y2="${feature.label.y * 2}" stroke="rgba(53, 44, 31, 0.46)" stroke-width="1.5"></line>
        <circle cx="${target.x}" cy="${target.y}" r="3.5" fill="rgba(53, 44, 31, 0.76)"></circle>
        <text class="feature-label" x="${feature.label.x * 4.1}" y="${feature.label.y * 2}">${feature.name}</text>
        <text class="feature-note" x="${feature.label.x * 4.1}" y="${feature.label.y * 2 + 16}">${feature.summary}</text>
      </g>
    `;
  }).join("");
}

function renderDimensionLines(width, height) {
  const baseY = yScale(0);
  const originalApexY = yScale(pyramid.originalHeight);
  const centerX = xScale(pyramid.base / 2);
  return `
    <g aria-hidden="true">
      <line x1="${xScale(0)}" y1="${height - 42}" x2="${xScale(pyramid.base)}" y2="${height - 42}" stroke="rgba(82, 61, 37, 0.7)" stroke-width="1.5"></line>
      <line x1="${xScale(0)}" y1="${height - 48}" x2="${xScale(0)}" y2="${height - 36}" stroke="rgba(82, 61, 37, 0.7)" stroke-width="1.5"></line>
      <line x1="${xScale(pyramid.base)}" y1="${height - 48}" x2="${xScale(pyramid.base)}" y2="${height - 36}" stroke="rgba(82, 61, 37, 0.7)" stroke-width="1.5"></line>
      <text class="scale-label" x="${centerX - 38}" y="${height - 50}">230.34 m base</text>

      <line x1="${width - 32}" y1="${baseY}" x2="${width - 32}" y2="${originalApexY}" stroke="rgba(82, 61, 37, 0.7)" stroke-width="1.5"></line>
      <line x1="${width - 38}" y1="${baseY}" x2="${width - 26}" y2="${baseY}" stroke="rgba(82, 61, 37, 0.7)" stroke-width="1.5"></line>
      <line x1="${width - 38}" y1="${originalApexY}" x2="${width - 26}" y2="${originalApexY}" stroke="rgba(82, 61, 37, 0.7)" stroke-width="1.5"></line>
      <text class="scale-label" x="${width - 94}" y="${originalApexY - 10}">146.6 m</text>
    </g>
  `;
}

function trianglePath(heightMeters) {
  const left = `${xScale(0)} ${yScale(0)}`;
  const apex = `${xScale(pyramid.base / 2)} ${yScale(heightMeters)}`;
  const right = `${xScale(pyramid.base)} ${yScale(0)}`;
  return `M ${left} L ${apex} L ${right} Z`;
}

function currentProfilePath() {
  const points = [
    [3, 0],
    [20, 18],
    [42, 51],
    [67, 82],
    [95, 114],
    [112.5, 136.4],
    [115.17, pyramid.currentHeight],
    [117.8, 136.4],
    [135, 114],
    [162, 82],
    [189, 51],
    [210.5, 18],
    [227.4, 0]
  ];
  return `M ${points.map(([x, y], index) => `${index === 0 ? "" : "L "} ${xScale(x)} ${yScale(y)}`).join(" ")} Z`;
}

function xScale(xMeters) {
  const { left } = svgConfig.margin;
  const innerWidth = svgConfig.width - svgConfig.margin.left - svgConfig.margin.right;
  return left + (xMeters / pyramid.base) * innerWidth;
}

function yScale(yMeters) {
  const innerHeight = svgConfig.height - svgConfig.margin.top - svgConfig.margin.bottom;
  return svgConfig.margin.top + ((svgConfig.maxY - yMeters) / (svgConfig.maxY - svgConfig.minY)) * innerHeight;
}

function xSpan(widthMeters) {
  const innerWidth = svgConfig.width - svgConfig.margin.left - svgConfig.margin.right;
  return (widthMeters / pyramid.base) * innerWidth;
}

function ySpan(heightMeters) {
  const innerHeight = svgConfig.height - svgConfig.margin.top - svgConfig.margin.bottom;
  return (heightMeters / (svgConfig.maxY - svgConfig.minY)) * innerHeight;
}

function featureVisibility(feature, offset) {
  const ratio = 1 - Math.abs(offset) / feature.depthHalfWidth;
  return Math.max(0, Math.min(1, ratio));
}

function currentFeatureId() {
  return state.lockedFeatureId || state.activeFeatureId;
}

function mostVisibleFeature() {
  return pyramid.features
    .map(feature => ({ feature, visibility: featureVisibility(feature, state.planeOffset) }))
    .sort((a, b) => b.visibility - a.visibility)[0]?.feature || null;
}

function renderFeatureCard() {
  const feature = pyramid.features.find(item => item.id === currentFeatureId()) || pyramid.features[0];
  const visibility = featureVisibility(feature, state.planeOffset);
  const status = visibility > 0.66
    ? "Section fully intersects this feature."
    : visibility > 0.2
      ? "Section grazes this feature; visibility is partial."
      : "Current cut sits mostly outside this feature's depth range.";

  dom.featureCard.innerHTML = `
    <h3>${feature.name}</h3>
    <p>${feature.summary}</p>
    <ul>
      ${feature.details.map(detail => `<li>${detail}</li>`).join("")}
      <li>${status}</li>
      <li>Current section offset: ${state.planeOffset.toFixed(1)} m.</li>
      <li>Approximate lateral tolerance: +/-${feature.depthHalfWidth.toFixed(1)} m from centerline.</li>
      <li>Press Escape to unlock a clicked feature and return to hover inspection.</li>
    </ul>
  `;
}

function attachFeatureInteractions() {
  dom.visualization.querySelectorAll("[data-feature-id]").forEach(group => {
    const featureId = group.getAttribute("data-feature-id");
    const hit = group.querySelector(".feature-hit");
    if (!hit) return;

    hit.setAttribute("tabindex", "0");
    hit.setAttribute("role", "button");
    hit.setAttribute("aria-label", `Inspect ${featureName(featureId)}`);

    const activate = lock => {
      state.activeFeatureId = featureId;
      state.lockedFeatureId = lock ? featureId : null;
      render();
      renderFeatureCard();
    };

    hit.addEventListener("mouseenter", () => {
      if (!state.lockedFeatureId) {
        state.activeFeatureId = featureId;
        render();
        renderFeatureCard();
      }
    });

    hit.addEventListener("click", () => activate(true));
    hit.addEventListener("keydown", event => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        activate(true);
      }
    });
  });

}

function featureName(id) {
  return pyramid.features.find(feature => feature.id === id)?.name || id;
}

function labelTarget(feature) {
  if (feature.shape === "rect") {
    return {
      x: xScale(feature.x + feature.widthRect / 2),
      y: yScale(feature.y + feature.heightRect / 2)
    };
  }

  if (feature.shape === "polygon") {
    const average = feature.points.reduce((acc, point) => {
      acc.x += point.x;
      acc.y += point.y;
      return acc;
    }, { x: 0, y: 0 });
    return {
      x: xScale(average.x / feature.points.length),
      y: yScale(average.y / feature.points.length)
    };
  }

  if (feature.shape === "corridor") {
    const mid = feature.points[Math.floor(feature.points.length / 2)];
    return { x: xScale(mid.x), y: yScale(mid.y) };
  }

  return { x: xScale(feature.anchor.x), y: yScale(feature.anchor.y) };
}

function featureBox(feature) {
  if (feature.shape === "rect") {
    return {
      x: xScale(feature.x),
      y: yScale(feature.y + feature.heightRect),
      width: xSpan(feature.widthRect),
      height: ySpan(feature.heightRect)
    };
  }

  if (feature.shape === "polygon") {
    const xs = feature.points.map(point => xScale(point.x));
    const ys = feature.points.map(point => yScale(point.y));
    return {
      x: Math.min(...xs),
      y: Math.min(...ys),
      width: Math.max(...xs) - Math.min(...xs),
      height: Math.max(...ys) - Math.min(...ys)
    };
  }

  if (feature.shape === "corridor") {
    const xs = feature.points.map(point => xScale(point.x));
    const ys = feature.points.map(point => yScale(point.y));
    const pad = Math.max(xSpan(feature.width || 1), 8);
    return {
      x: Math.min(...xs) - pad / 2,
      y: Math.min(...ys) - pad / 2,
      width: Math.max(...xs) - Math.min(...xs) + pad,
      height: Math.max(...ys) - Math.min(...ys) + pad
    };
  }

  const radius = 10;
  return {
    x: xScale(feature.anchor.x) - radius,
    y: yScale(feature.anchor.y) - radius,
    width: radius * 2,
    height: radius * 2
  };
}

setup();
