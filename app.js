const LEVEL_COLORS = {
  "14": "#38bdf8",
  "15": "#34d399",
  "16": "#fbbf24",
  "17": "#fb7185",
  "18": "#a78bfa",
  "19": "#f97316",
  all: "#e2e8f0",
};

const MODE_META = {
  singles: { label: "Singles", color: "#38bdf8", fill: "rgba(56, 189, 248, 0.14)" },
  doubles: { label: "Doubles", color: "#a78bfa", fill: "rgba(167, 139, 250, 0.14)" },
};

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
    return { value: count, context };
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
    const firstVal = values[0] ?? null;
    const lastVal = values[values.length - 1] ?? null;
    const el = document.getElementById(`stat-flare-${mode}`);

    el.textContent = "";
    if (lastVal == null) {
      el.textContent = "—";
      continue;
    }

    el.append(document.createTextNode(lastVal.toLocaleString()));
    const diff = firstVal != null ? lastVal - firstVal : 0;
    if (diff !== 0) {
      const span = document.createElement("span");
      span.className = "delta-pos";
      span.textContent = `(${formatDelta(lastVal, firstVal)})`;
      el.append(span);
    }
  }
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
  const yMin =
    minFlare != null ? Math.floor((minFlare - 100) / 500) * 500 : undefined;
  const yMax =
    maxFlare != null && yMin != null
      ? Math.max(yMin + 1000, Math.ceil((maxFlare + 100) / 500) * 500)
      : undefined;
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
            label: (item) =>
              `${meta.label} Flare: ${item.raw?.y != null ? item.parsed.y.toLocaleString() : "No data"}`,
          },
        },
      },
      scales: {
        x: {
          type: "time",
          time: { unit: "month", tooltipFormat: "yyyy-MM-dd" },
          grid: { color: "rgba(147, 161, 186, 0.1)" },
          ticks: { color: "#93a1ba" },
        },
        y: {
          suggestedMin: yMin,
          suggestedMax: yMax,
          grid: { color: "rgba(147, 161, 186, 0.1)" },
          ticks: {
            color: "#93a1ba",
            callback: (value) => Number(value).toLocaleString(),
          },
        },
      },
    },
  });
}

function renderLevelFilters() {
  const { numeric, hasOverall } = collectLevels(state.scoresMode);
  const options = [
    ...(numeric.length
      ? [{ id: "all-levels", label: `All (${numeric[0]}–${numeric[numeric.length - 1]})` }]
      : []),
    ...numeric.map((lvl) => ({ id: lvl, label: `Lv. ${lvl}` })),
    ...(hasOverall ? [{ id: "all", label: "Overall" }] : []),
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

function renderScoresChart() {
  const mode = state.scoresMode;
  const metric = METRIC_META[state.metric] ? state.metric : "meanScore";
  const metricMeta = METRIC_META[metric];
  const { numeric } = collectLevels(mode);

  const selectedLevels =
    state.levelFilter === "all-levels" ? numeric : [state.levelFilter];

  const isBar = metricMeta.chartType === "bar";
  const formatTooltip = metricMeta.formatTooltip ?? metricMeta.format;

  const datasets = selectedLevels.map((lvl, idx) => {
    const color = LEVEL_COLORS[lvl] || `hsl(${(idx * 55) % 360} 75% 65%)`;
    const points = state.dates.map((date) => {
      const levelObj = state.data[date]?.[mode]?.[lvl];
      const { value, context } = getMetricDetail(levelObj, metric);
      return {
        x: isBar ? date : parseLocalDate(date),
        y: value,
        date,
        context,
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
          labels: { color: "#cbd5e1", boxWidth: 12, usePointStyle: true },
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
              grid: { color: "rgba(147, 161, 186, 0.1)" },
              ticks: {
                color: "#93a1ba",
                autoSkip: true,
                maxTicksLimit: 10,
                maxRotation: 0,
              },
            }
          : {
              type: "time",
              time: { unit: "month", tooltipFormat: "yyyy-MM-dd" },
              grid: { color: "rgba(147, 161, 186, 0.1)" },
              ticks: { color: "#93a1ba" },
            },
        y: {
          ...(isBar ? { min: 0, max: 100 } : {}),
          grid: { color: "rgba(147, 161, 186, 0.1)" },
          ticks: {
            color: "#93a1ba",
            callback: (value) => metricMeta.format(Number(value)),
          },
        },
      },
    },
  });
}

function wireControls() {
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
