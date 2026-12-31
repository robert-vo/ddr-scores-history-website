const LEVEL_COLORS = {
  "14": "#00a8e8",
  "15": "#00b368",
  "16": "#f5a400",
  "17": "#ff5a3c",
  "18": "#7b2ff7",
  "19": "#e6007e",
  all: "#101736",
};

const MODE_META = {
  singles: { label: "Singles", color: "#0090ff", fill: "rgba(0, 144, 255, 0.16)" },
  doubles: { label: "Doubles", color: "#e6007e", fill: "rgba(230, 0, 126, 0.14)" },
};

const chartInk = () =>
  document.documentElement.dataset.theme === "dark"
    ? { tick: "#9aa7c7", grid: "rgba(0, 194, 255, 0.14)", legend: "#eef2ff" }
    : { tick: "#5a6480", grid: "rgba(36, 86, 230, 0.10)", legend: "#101736" };

const formatInt = (v) => Math.round(v).toLocaleString();
const formatPct = (v) => `${Number(v.toFixed(1))}%`;
const formatPctDetail = (v) => `${v.toFixed(1)}%`;

const PCT_NUMERATORS = {
  playedPct: (_o, played) => played,
  mfcPct: (o) => Math.max(0, o.mfcs ?? 0),
  pfcPlusPct: (o) => Math.max(0, o.mfcs ?? 0) + Math.max(0, o.pfcs ?? 0),
  aaaPlusPct: (o) =>
    Math.max(0, o.mfcs ?? 0) + Math.max(0, o.pfcs ?? 0) + Math.max(0, o.aaas ?? 0),
  aaPlusPct: (o) =>
    Math.max(0, o.mfcs ?? 0) +
    Math.max(0, o.pfcs ?? 0) +
    Math.max(0, o.aaas ?? 0) +
    Math.max(0, o.aas ?? 0),
  clearPlusPct: (o) =>
    Math.max(0, o.mfcs ?? 0) +
    Math.max(0, o.pfcs ?? 0) +
    Math.max(0, o.aaas ?? 0) +
    Math.max(0, o.aas ?? 0) +
    Math.max(0, o.clears ?? 0),
  failPct: (o) => Math.max(0, o.fails ?? 0),
  noScorePct: (o) => Math.max(0, o.noScores ?? 0),
};

const COUNT_EXTRACTORS = {
  mfcs: (o) => Math.max(0, o.mfcs ?? 0),
  pfcs: (o) => Math.max(0, o.mfcs ?? 0) + Math.max(0, o.pfcs ?? 0),
  aaas: (o) =>
    Math.max(0, o.mfcs ?? 0) + Math.max(0, o.pfcs ?? 0) + Math.max(0, o.aaas ?? 0),
  aas: (o) =>
    Math.max(0, o.mfcs ?? 0) +
    Math.max(0, o.pfcs ?? 0) +
    Math.max(0, o.aaas ?? 0) +
    Math.max(0, o.aas ?? 0),
  clears: (o) =>
    Math.max(0, o.mfcs ?? 0) +
    Math.max(0, o.pfcs ?? 0) +
    Math.max(0, o.aaas ?? 0) +
    Math.max(0, o.aas ?? 0) +
    Math.max(0, o.clears ?? 0),
  fails: (o) => Math.max(0, o.fails ?? 0),
  noScores: (o) => Math.max(0, o.noScores ?? 0),
};

const METRIC_META = {
  meanScore: { label: "Mean Score", chartType: "line", format: formatInt },
  medianScore: { label: "Median Score", chartType: "line", format: formatInt },
  stdDev: { label: "Std Dev", chartType: "line", format: formatInt },
  playedPct: { label: "Played %", chartType: "bar", format: formatPct, formatTooltip: formatPctDetail },
  mfcPct: { label: "MFC %", chartType: "bar", format: formatPct, formatTooltip: formatPctDetail },
  pfcPlusPct: { label: "PFC+ %", chartType: "bar", format: formatPct, formatTooltip: formatPctDetail },
  aaaPlusPct: { label: "AAA+ %", chartType: "bar", format: formatPct, formatTooltip: formatPctDetail },
  aaPlusPct: { label: "AA+ %", chartType: "bar", format: formatPct, formatTooltip: formatPctDetail },
  clearPlusPct: { label: "Clear+ %", chartType: "bar", format: formatPct, formatTooltip: formatPctDetail },
  failPct: { label: "Fail %", chartType: "bar", format: formatPct, formatTooltip: formatPctDetail },
  noScorePct: { label: "No Score %", chartType: "bar", format: formatPct, formatTooltip: formatPctDetail },
  mfcs: { label: "MFCs", chartType: "line", format: formatInt },
  pfcs: { label: "PFCs", chartType: "line", format: formatInt },
  aaas: { label: "AAAs", chartType: "line", format: formatInt },
  aas: { label: "AAs", chartType: "line", format: formatInt },
  clears: { label: "Clears", chartType: "line", format: formatInt },
  fails: { label: "Fails", chartType: "line", format: formatInt },
  noScores: { label: "No Scores", chartType: "line", format: formatInt },
};

const state = {
  data: null,
  dates: [],
  flareMode: "singles",
  scoresMode: "singles",
  levelFilter: "all-levels",
  metric: "meanScore",
  zoomY: true,
  flareZoomY: true,
  flareChart: null,
  scoresChart: null,
};

function parseLocalDate(dateStr) {
  const [y, m, d] = dateStr.split("-").map(Number);
  return new Date(y, m - 1, d);
}

function formatDelta(current, first) {
  if (current == null || first == null) return "";
  const diff = current - first;
  if (diff === 0) return "0";
  return `${diff > 0 ? "+" : ""}${diff.toLocaleString()}`;
}

function parseSongsPlayed(levelObj) {
  const raw = levelObj?.songsPlayed || "";
  const ratio = raw.match(/(\d+)\s*\/\s*(\d+)/);
  if (ratio) {
    return { played: Number(ratio[1]), total: Number(ratio[2]) };
  }
  const played =
    Math.max(0, levelObj?.mfcs ?? 0) +
    Math.max(0, levelObj?.pfcs ?? 0) +
    Math.max(0, levelObj?.aaas ?? 0) +
    Math.max(0, levelObj?.aas ?? 0) +
    Math.max(0, levelObj?.clears ?? 0) +
    Math.max(0, levelObj?.fails ?? 0);
  const total = played + Math.max(0, levelObj?.noScores ?? 0);
  return { played, total };
}

function getMetricDetail(levelObj, metric) {
  if (!levelObj) return { value: null, context: null };
  const { played, total } = parseSongsPlayed(levelObj);

  const pctFn = PCT_NUMERATORS[metric];
  if (pctFn) {
    if (total > 0) {
      const num = pctFn(levelObj, played);
      return {
        value: (num / total) * 100,
        context: `${num}/${total}`,
      };
    }
    if (metric === "playedPct") {
      const pct = (levelObj.songsPlayed || "").match(/\(([\d.]+)%\)/);
      return {
        value: pct ? Number(pct[1]) : null,
        context: levelObj.songsPlayed ?? null,
      };
    }
    return { value: null, context: null };
  }

  const countFn = COUNT_EXTRACTORS[metric];
  if (countFn) {
    const count = countFn(levelObj);
    const context =
      total > 0
        ? `${count}/${total} • ${((count / total) * 100).toFixed(1)}%`
        : levelObj.songsPlayed ?? null;
    return { value: count, context, total: total > 0 ? total : null };
  }

  const val = levelObj[metric];
  return {
    value: typeof val === "number" && !Number.isNaN(val) ? val : null,
    context: levelObj.songsPlayed ?? null,
  };
}

function collectLevels(mode) {
  const numeric = new Set();
  let hasOverall = false;

  for (const date of state.dates) {
    const modeData = state.data[date]?.[mode];
    if (!modeData) continue;
    for (const key of Object.keys(modeData)) {
      if (key === "all") {
        hasOverall = true;
      } else {
        numeric.add(key);
      }
    }
  }

  return {
    numeric: [...numeric].sort((a, b) => Number(a) - Number(b)),
    hasOverall,
  };
}

function updateHeaderStats() {
  const metaEl = document.getElementById("meta-summary");
  if (!state.dates.length) {
    metaEl.textContent = "No score entries found.";
    return;
  }

  const firstDate = state.dates[0];
  const lastDate = state.dates[state.dates.length - 1];
  metaEl.textContent = `${state.dates.length} tracked day(s) • ${firstDate} → ${lastDate}`;

  for (const mode of ["singles", "doubles"]) {
    const values = state.dates
      .map((d) => state.data[d]?.flare?.[mode]?.totalFlareSkill)
      .filter((v) => typeof v === "number" && !Number.isNaN(v) && v > 0);
    const lastVal = values[values.length - 1] ?? null;
    // Just the latest value here: the gain since the first day is in the Flare Skill card.
    const el = document.getElementById(`stat-flare-${mode}`);
    el.textContent = lastVal == null ? "—" : lastVal.toLocaleString();
    if (lastVal != null && lastVal >= WORLD_FLARE) el.prepend(worldBadge());
  }
}

// TODO: badges for the lower Flare Skill classes (needs their thresholds and icon URLs).
// Flare Skill 90,000 and up is the WORLD class. The badge loads from e-amusement; if it ever
// stops loading, it is removed rather than shown broken.
const WORLD_FLARE = 90000;
const WORLD_BADGE_URL = "https://p.eagate.573.jp/game/ddr/ddrworld/images/playdata/flareskill/icon/icon_10.png";

function worldBadge() {
  const img = document.createElement("img");
  img.src = WORLD_BADGE_URL;
  img.alt = "WORLD";
  img.title = "Flare Skill class: WORLD (90,000+)";
  img.className = "flare-badge";
  img.width = 48;
  img.height = 40;
  img.addEventListener("error", () => img.remove());
  return img;
}

function renderFlareChart() {
  const mode = state.flareMode;
  const meta = MODE_META[mode];
  const points = state.dates.map((date) => {
    const raw = state.data[date]?.flare?.[mode]?.totalFlareSkill;
    return {
      x: parseLocalDate(date),
      y: typeof raw === "number" && !Number.isNaN(raw) && raw > 0 ? raw : null,
      date,
    };
  });

  const valid = points.filter((p) => p.y != null);
  const first = valid[0];
  const last = valid[valid.length - 1];
  const minFlare = valid.length ? Math.min(...valid.map((p) => p.y)) : null;
  const maxFlare = valid.length ? Math.max(...valid.map((p) => p.y)) : null;
  // Flare maxes at 94,000 and gains are ~20 points at a time (~200/year), so zoomed is a
  // 500-tall window ending just above the latest max (headroom to grow into), ticks every 50.
  // Unzoomed: 0 to the 94,000 cap, not Chart.js's rounded 100,000.
  const FLARE_MAX = 94000;
  let yMin, yMax;
  if (maxFlare != null) {
    yMax = Math.min(FLARE_MAX, Math.ceil((maxFlare + 100) / 50) * 50);
    yMin = Math.max(0, yMax - 500);
  }
  const summaryEl = document.getElementById("flare-summary");

  if (last) {
    const delta = first ? formatDelta(last.y, first.y) : "";
    const deltaSuffix = delta ? ` (${delta} since ${first.date})` : "";
    summaryEl.textContent = `${meta.label} Total Flare Skill — Latest: ${last.y.toLocaleString()}${deltaSuffix}`;
  } else {
    summaryEl.textContent = `${meta.label} Total Flare Skill — No data`;
  }

  const ctx = document.getElementById("flare-chart");
  if (state.flareChart) {
    state.flareChart.destroy();
  }

  state.flareChart = new Chart(ctx, {
    type: "line",
    data: {
      datasets: [
        {
          label: `${meta.label} Total Flare Skill`,
          data: points,
          borderColor: meta.color,
          backgroundColor: meta.fill,
          fill: true,
          borderWidth: 2.5,
          pointRadius: 2,
          pointHoverRadius: 5,
          tension: 0.15,
          spanGaps: true,
          segment: {
            borderDash: (ctx) =>
              ctx.p1DataIndex - ctx.p0DataIndex > 1 ? [5, 5] : undefined,
          },
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      interaction: { mode: "index", intersect: false },
      plugins: {
        legend: { display: false },
        tooltip: {
          callbacks: {
            title: (items) => items[0]?.raw?.date ?? "",
            label: (item) => {
              if (item.raw?.y == null) return `${meta.label} Flare: No data`;
              const lines = [`${meta.label} Flare: ${item.parsed.y.toLocaleString()}`];
              const prev = points.slice(0, item.dataIndex).reverse().find((p) => p.y != null);
              const gain = prev ? item.raw.y - prev.y : 0;
              if (gain > 0) lines.push(`+${gain.toLocaleString()} since ${prev.date}`);
              return lines;
            },
          },
        },
      },
      scales: {
        x: {
          type: "time",
          time: { unit: "month", tooltipFormat: "yyyy-MM-dd" },
          grid: { color: chartInk().grid },
          ticks: { color: chartInk().tick },
        },
        y: {
          ...(state.flareZoomY ? { min: yMin, max: yMax } : { min: 0, max: 94000 }),
          grid: { color: chartInk().grid },
          ticks: {
            color: chartInk().tick,
            ...(state.flareZoomY ? { stepSize: 50 } : {}),
            callback: (value) => Number(value).toLocaleString(),
          },
        },
      },
    },
  });
}

function renderLevelFilters() {
  const { numeric } = collectLevels(state.scoresMode);
  const options = [
    ...(numeric.length
      ? [{ id: "all-levels", label: `All (${numeric[0]}–${numeric[numeric.length - 1]})` }]
      : []),
    ...numeric.map((lvl) => ({ id: lvl, label: `Lv. ${lvl}` })),
  ];

  if (!options.some((o) => o.id === state.levelFilter)) {
    state.levelFilter = options[0]?.id ?? "all-levels";
  }

  const container = document.getElementById("level-filters");
  container.textContent = "";

  for (const opt of options) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = `pill-btn${state.levelFilter === opt.id ? " active" : ""}`;
    btn.textContent = opt.label;
    btn.addEventListener("click", () => {
      state.levelFilter = opt.id;
      renderLevelFilters();
      renderScoresChart();
    });
    container.append(btn);
  }
}

// Axis ranges use "nice" steps (1, 2, 5 times a power of ten, plus 25 for percentages), picked
// to give about 5–6 ticks, with both ends rounded to that step: Lv. 14 PFCs read
// 280 / 290 / 300 / 310, not 286 / 297 / 308. Zoomed, the range fits the lowest and highest
// values with 15% room on each side, so Lv. 14 at 96–100% played shows 95–100%, not 0–100%.
// A big spread (all levels at once) still shows the full range, because that is the data.
function niceStep(span, { minStep = 0, maxTicks = 6, whole = false } = {}) {
  for (let power = 10 ** Math.floor(Math.log10(Math.max(span, 1e-9)) - 1); ; power *= 10) {
    for (const m of [1, 2, 2.5, 5]) {
      const step = m * power;
      if (step >= minStep && (!whole || Number.isInteger(step)) && span / step <= maxTicks) return step;
    }
  }
}

// Nice steps below `step`, largest first, down to `minStep`.
function smallerSteps(step, minStep, whole) {
  const out = [];
  for (let power = 10 ** Math.floor(Math.log10(step)); power >= minStep / 10 && power > 1e-9; power /= 10) {
    for (const m of [5, 2.5, 2, 1]) {
      const s = Number((m * power).toPrecision(6));
      if (s < step && s >= minStep && (!whole || Number.isInteger(s)) && !out.includes(s)) out.push(s);
    }
  }
  return out;
}

function niceRange(min, max, { floor = 0, ceiling = Infinity, minSpan = 1, minStep = 0, zoom = true } = {}) {
  const span = Math.max(max - min, minSpan);
  const pad = span * 0.15;
  const from = zoom ? min - pad : floor;
  // Headroom never reaches past the ceiling (a level's song total, or 100%).
  const top = Math.min(max + pad, Math.max(ceiling, max));
  const whole = minStep >= 1;
  let step = niceStep(Math.max(top, from + minSpan) - from, { minStep, whole });
  let lo = Math.max(floor, Math.floor(from / step) * step);
  let hi = Math.max(Math.ceil(top / step) * step, lo + step);
  if (hi > ceiling) {
    // Rounding up would pass the ceiling. End on the last round tick under it, using a finer
    // step if that gets closer: SP 15 PFCs at 251–298 of 311 songs read 240–310 in 10s, not
    // 240–320 or 240–300 in 20s. Keep some headroom over the data if a step allows it.
    const fits = (s, need) => {
      const l = Math.max(floor, Math.floor(from / s) * s);
      const h = Math.floor(ceiling / s) * s;
      return h >= need && h > l && (h - l) / s <= 10 ? { s, l, h } : null;
    };
    const steps = [step, ...smallerSteps(step, minStep, whole)];
    const pick =
      steps.map((s) => fits(s, max + pad / 2)).find(Boolean) ??
      steps.map((s) => fits(s, max)).find(Boolean);
    if (pick) ({ s: step, l: lo, h: hi } = pick);
  }
  const round = (v) => Number(v.toFixed(2));
  return { lo: round(lo), hi: round(hi), step };
}

// Y-axis per metric kind: % bars zoom to the data (toggleable back to 0–100), counts are
// whole numbers starting at 0 — never negative, never the same tick label twice.
function yAxis(metric, metricMeta, datasets, allZero) {
  const values = datasets.flatMap((d) => d.data.map((p) => p.y)).filter((v) => v != null);
  const max = values.length ? Math.max(...values) : 0;
  const base = {
    grid: { color: chartInk().grid },
    ticks: { color: chartInk().tick, callback: (value) => metricMeta.format(Number(value)) },
  };
  // 0 on every day: nothing to zoom to, so a plain 0–10 axis under the note, zoomed or not.
  if (allZero) return { ...base, min: 0, max: 10, ticks: { ...base.ticks, precision: 0, stepSize: 2 } };
  if (metricMeta.chartType === "bar") {
    if (!state.zoomY) return { ...base, min: 0, max: 100 };
    const min = values.length ? Math.min(...values) : 0;
    const { lo, hi, step } = niceRange(min, max, { ceiling: 100, minStep: 0.1 });
    return { ...base, min: lo, max: hi, ticks: { ...base.ticks, stepSize: step } };
  }
  if (COUNT_EXTRACTORS[metric]) {
    const min = values.length ? Math.min(...values) : 0;
    // A count can't pass the level's song total, so the axis ends on a round tick at or under
    // it: SP 15 with 311 songs ends at 310, not 320. With several levels, the largest total
    // is the cap.
    const totals = datasets.flatMap((d) => d.data.map((p) => p.total)).filter((v) => v != null);
    const ceiling = totals.length ? Math.max(max, ...totals) : Infinity;
    // Whole-number steps only (1, 2, 5, 10, 20, 25, 50…), so no tick label repeats.
    const { lo, hi, step } = niceRange(min, max, { ceiling, minSpan: 2, minStep: 1, zoom: state.zoomY });
    return { ...base, min: lo, max: hi, ticks: { ...base.ticks, precision: 0, stepSize: step } };
  }
  return base;
}

function renderScoresChart() {
  const mode = state.scoresMode;
  const metric = METRIC_META[state.metric] ? state.metric : "meanScore";
  const metricMeta = METRIC_META[metric];
  const { numeric } = collectLevels(mode);

  const selectedLevels =
    state.levelFilter === "all-levels" ? numeric : [state.levelFilter];

  const isBar = metricMeta.chartType === "bar";
  document.getElementById("zoom-y-btn").hidden = !(isBar || COUNT_EXTRACTORS[metric]);
  const formatTooltip = metricMeta.formatTooltip ?? metricMeta.format;

  const datasets = selectedLevels.map((lvl, idx) => {
    const color = LEVEL_COLORS[lvl] || `hsl(${(idx * 55) % 360} 75% 65%)`;
    const points = state.dates.map((date) => {
      const levelObj = state.data[date]?.[mode]?.[lvl];
      const { value, context, total } = getMetricDetail(levelObj, metric);
      return {
        x: isBar ? date : parseLocalDate(date),
        y: value,
        date,
        context,
        total,
      };
    });

    if (isBar) {
      return {
        label: lvl === "all" ? "Overall" : `Lv. ${lvl}`,
        data: points,
        backgroundColor: color,
        borderWidth: 0,
        borderRadius: selectedLevels.length === 1 ? 3 : 0,
        categoryPercentage: 0.88,
        barPercentage: 0.9,
      };
    }

    return {
      label: lvl === "all" ? "Overall" : `Lv. ${lvl}`,
      data: points,
      borderColor: color,
      backgroundColor: color,
      borderWidth: 2,
      pointRadius: selectedLevels.length === 1 ? 2.5 : 1.5,
      pointHoverRadius: 5,
      tension: 0.15,
      spanGaps: true,
    };
  });

  // % and count metrics that are 0 on every tracked day draw no bars at all, which looks like
  // a broken chart. Say so on the chart, and in the legend for each such level.
  const zeroable = isBar || Boolean(COUNT_EXTRACTORS[metric]);
  const alwaysZero = (d) => {
    const ys = d.data.map((p) => p.y).filter((v) => v != null);
    return ys.length > 0 && ys.every((v) => v === 0);
  };
  const zeroText = isBar ? "0%" : "0";
  const allZero = zeroable && datasets.length > 0 && datasets.every(alwaysZero);
  if (zeroable && !allZero) {
    for (const d of datasets) if (alwaysZero(d)) d.label += ` — ${zeroText} all days`;
  }
  const noteEl = document.getElementById("scores-empty");
  noteEl.hidden = !allZero;
  if (allZero) {
    const days = new Set(datasets.flatMap((d) => d.data.filter((p) => p.y != null).map((p) => p.date))).size;
    const who = selectedLevels.length === 1 ? `${datasets[0].label}: ` : "";
    noteEl.textContent = `${who}${metricMeta.label} has been ${zeroText} on all ${days} tracked day${days === 1 ? "" : "s"}.`;
  }

  const summaryEl = document.getElementById("scores-summary");
  const modeLabel = MODE_META[mode].label;
  if (selectedLevels.length === 1) {
    const lvlLabel = selectedLevels[0] === "all" ? "Overall" : `Lv. ${selectedLevels[0]}`;
    const valid = datasets[0].data.filter((p) => p.y != null);
    const last = valid[valid.length - 1];
    summaryEl.textContent = last
      ? `${modeLabel} • ${lvlLabel} ${metricMeta.label} — Latest: ${formatTooltip(last.y)}`
      : `${modeLabel} • ${lvlLabel} ${metricMeta.label} — No data`;
  } else if (numeric.length) {
    summaryEl.textContent = `${modeLabel} • ${metricMeta.label} across levels ${numeric[0]}–${numeric[numeric.length - 1]}`;
  } else {
    summaryEl.textContent = `${modeLabel} • ${metricMeta.label} — No data`;
  }

  const ctx = document.getElementById("scores-chart");
  if (state.scoresChart) {
    state.scoresChart.destroy();
  }

  state.scoresChart = new Chart(ctx, {
    type: isBar ? "bar" : "line",
    data: isBar ? { labels: state.dates, datasets } : { datasets },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      interaction: { mode: "index", intersect: false },
      plugins: {
        legend: {
          display: datasets.length > 1,
          labels: { color: chartInk().legend, boxWidth: 12, usePointStyle: true },
        },
        tooltip: {
          callbacks: {
            title: (items) => items[0]?.raw?.date ?? items[0]?.label ?? "",
            label: (item) => {
              const val = item.parsed.y;
              if (val == null) return `${item.dataset.label}: —`;
              const ctxText = item.raw?.context ? ` (${item.raw.context})` : "";
              return `${item.dataset.label}: ${formatTooltip(val)}${ctxText}`;
            },
          },
        },
      },
      scales: {
        x: isBar
          ? {
              type: "category",
              grid: { color: chartInk().grid },
              ticks: {
                color: chartInk().tick,
                autoSkip: true,
                maxTicksLimit: 10,
                maxRotation: 0,
              },
            }
          : {
              type: "time",
              time: { unit: "month", tooltipFormat: "yyyy-MM-dd" },
              grid: { color: chartInk().grid },
              ticks: { color: chartInk().tick },
            },
        y: yAxis(metric, metricMeta, datasets, allZero),
      },
    },
  });
}

function wireControls() {
  const themeBtn = document.getElementById("theme-btn");
  const syncThemeBtn = () => {
    const dark = document.documentElement.dataset.theme === "dark";
    // A lightbulb: lit in light mode, dimmed in dark mode. Clicking flips it like a light switch.
    const label = dark ? "Switch to light mode" : "Switch to dark mode";
    themeBtn.setAttribute("aria-label", label);
    themeBtn.title = label;
    themeBtn.setAttribute("aria-pressed", String(dark));
  };
  syncThemeBtn();
  themeBtn.addEventListener("click", () => {
    const next = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
    document.documentElement.dataset.theme = next;
    localStorage.setItem("theme", next);
    syncThemeBtn();
    if (state.data) {
      renderFlareChart();
      renderScoresChart();
    }
  });
  document.querySelectorAll(".seg-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      const { chart, mode } = btn.dataset;
      document
        .querySelectorAll(`.seg-btn[data-chart="${chart}"]`)
        .forEach((b) => b.classList.toggle("active", b === btn));

      if (chart === "flare") {
        state.flareMode = mode;
        renderFlareChart();
      } else if (chart === "scores") {
        state.scoresMode = mode;
        renderLevelFilters();
        renderScoresChart();
      }
    });
  });

  document.getElementById("metric-select").addEventListener("change", (e) => {
    state.metric = e.target.value;
    renderScoresChart();
  });

  const flareZoomBtn = document.getElementById("flare-zoom-y-btn");
  flareZoomBtn.addEventListener("click", () => {
    state.flareZoomY = !state.flareZoomY;
    flareZoomBtn.classList.toggle("active", state.flareZoomY);
    flareZoomBtn.setAttribute("aria-pressed", String(state.flareZoomY));
    renderFlareChart();
  });

  const zoomBtn = document.getElementById("zoom-y-btn");
  zoomBtn.addEventListener("click", () => {
    state.zoomY = !state.zoomY;
    zoomBtn.classList.toggle("active", state.zoomY);
    zoomBtn.setAttribute("aria-pressed", String(state.zoomY));
    renderScoresChart();
  });
}

async function init() {
  wireControls();
  const errorEl = document.getElementById("error-banner");

  try {
    const res = await fetch("./scores.json");
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();

    state.data = data;
    state.dates = Object.keys(data).sort();

    updateHeaderStats();
    renderFlareChart();
    renderLevelFilters();
    renderScoresChart();
  } catch (err) {
    errorEl.hidden = false;
    errorEl.textContent = `Failed to load scores.json: ${err.message}`;
    document.getElementById("meta-summary").textContent = "Unable to load score history.";
  }
}

init();
