const { PACKAGE_KEYS, createEmptyItem, normalizeImportedState, computeItem, computeSummary } = window.AndongBrewingCore;

const STORAGE_KEY = "andong-brewing-planner-state-v1";
const SNAPSHOT_KEY = "andong-brewing-planner-snapshots-v1";
const IMPORT_HISTORY_STORAGE_KEY = "andong-brewing-browser-import-history-v1";
const LATEST_IMPORT_STORAGE_KEY = "andong-brewing-browser-latest-import-v1";
const PACKAGE_LABELS = { keg: "Keg", bottle: "Bottle", can: "Can" };
const CHANNEL_LABELS = { wholesale: "Wholesale", direct: "Direct" };
const SEED_NAMES = ["극야", "AA", "AA 화이트 에일", "AA 체리", "배럴 극야", "고제", "필스", "보리울", "오미자(러버스락)"];

const monthLabelInput = document.querySelector("#monthLabel");
const clientNameInput = document.querySelector("#clientName");
const searchInput = document.querySelector("#searchInput");
const itemsBody = document.querySelector("#itemsBody");
const summaryGrid = document.querySelector("#summaryGrid");
const topItems = document.querySelector("#topItems");
const riskItems = document.querySelector("#riskItems");
const packageTotals = document.querySelector("#packageTotals");
const snapshotList = document.querySelector("#snapshotList");
const channelBreakdown = document.querySelector("#channelBreakdown");
const packageRevenueBreakdown = document.querySelector("#packageRevenueBreakdown");
const latestImportPanel = document.querySelector("#latestImportPanel");
const importHistoryPanel = document.querySelector("#importHistoryPanel");
const historySummaryPanel = document.querySelector("#historySummaryPanel");
const historyComparePanel = document.querySelector("#historyComparePanel");
const productRevenueDeltaPanel = document.querySelector("#productRevenueDeltaPanel");
const productMarginDeltaPanel = document.querySelector("#productMarginDeltaPanel");
const productCompareDetailPanel = document.querySelector("#productCompareDetailPanel");
const comparisonCurrentMonthInput = document.querySelector("#comparisonCurrentMonth");
const comparisonPreviousMonthInput = document.querySelector("#comparisonPreviousMonth");
const saveBrowserBackupButton = document.querySelector("#saveBrowserBackupButton");
const exportCurrentReportButton = document.querySelector("#exportCurrentReportButton");
const printCurrentReportButton = document.querySelector("#printCurrentReportButton");
const exportComparisonReportButton = document.querySelector("#exportComparisonReportButton");
const printComparisonReportButton = document.querySelector("#printComparisonReportButton");
const xlsxImportInput = document.querySelector("#xlsxImportInput");

let state = loadState();
let searchQuery = "";
let selectedComparedProduct = "";
let selectedComparisonCurrentKey = "";
let selectedComparisonPreviousKey = "";
let showPinnedHistoryOnly = false;

window.getComparisonReportDocument = getComparisonReportDocument;
window.getCurrentMonthReportDocument = getCurrentMonthReportDocument;

document.querySelector("#addRowButton").addEventListener("click", () => {
  state.items.push(createEmptyItem());
  render();
});

document.querySelector("#loadSampleButton").addEventListener("click", () => {
  state = normalizeImportedState(window.ANDONG_BREWING_SAMPLE || createInitialState());
  render();
});

document.querySelector("#resetButton").addEventListener("click", () => {
  state = createInitialState();
  searchQuery = "";
  render();
});

document.querySelector("#saveButton").addEventListener("click", () => {
  persistState();
  window.alert("Current state saved to local storage.");
});

document.querySelector("#saveSnapshotButton").addEventListener("click", saveSnapshot);
document.querySelector("#sortMarginButton").addEventListener("click", sortByMargin);
document.querySelector("#downloadButton").addEventListener("click", downloadJson);
document.querySelector("#importInput").addEventListener("change", importJson);
xlsxImportInput?.addEventListener("change", importXlsx);
saveBrowserBackupButton?.addEventListener("click", saveBrowserBackup);
exportCurrentReportButton?.addEventListener("click", downloadCurrentMonthReport);
printCurrentReportButton?.addEventListener("click", openCurrentMonthPrintView);
exportComparisonReportButton?.addEventListener("click", downloadComparisonReport);
printComparisonReportButton?.addEventListener("click", openComparisonPrintView);

monthLabelInput.addEventListener("input", (event) => {
  state.monthLabel = event.target.value;
  render();
});

clientNameInput.addEventListener("input", (event) => {
  state.clientName = event.target.value;
  render();
});

searchInput.addEventListener("input", (event) => {
  searchQuery = event.target.value.trim().toLowerCase();
  render();
});

comparisonCurrentMonthInput?.addEventListener("change", (event) => {
  selectedComparisonCurrentKey = event.target.value;
  syncComparisonSelection();
  render();
});

comparisonPreviousMonthInput?.addEventListener("change", (event) => {
  selectedComparisonPreviousKey = event.target.value;
  syncComparisonSelection();
  render();
});

render();

function createInitialState() {
  return {
    clientName: "안동맥주",
    monthLabel: new Date().toISOString().slice(0, 7),
    items: SEED_NAMES.map((name) => createEmptyItem(name))
  };
}

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? normalizeImportedState(JSON.parse(raw)) : createInitialState();
  } catch {
    return createInitialState();
  }
}

function persistState() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state, null, 2));
}

function loadSnapshots() {
  try {
    const raw = localStorage.getItem(SNAPSHOT_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function persistSnapshots(snapshots) {
  localStorage.setItem(SNAPSHOT_KEY, JSON.stringify(snapshots, null, 2));
}

function normalizeNumber(value) {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
}

function render() {
  monthLabelInput.value = state.monthLabel || "";
  clientNameInput.value = state.clientName || "";
  searchInput.value = searchQuery;
  window.selectedComparedProduct = selectedComparedProduct;

  const summary = computeSummary(state);
  syncComparisonSelection();

  renderSummary(summary);
  renderTable(summary.computedItems);
  renderHighlights(summary.computedItems);
  renderPackageTotals(summary.packageSummary);
  renderSnapshots();
  renderRevenueBars(channelBreakdown, summary.revenueByChannel, CHANNEL_LABELS);
  renderRevenueBars(packageRevenueBreakdown, summary.revenueByPackage, PACKAGE_LABELS);
  renderLatestImportPanel();
  renderImportHistoryPanel();
  renderHistorySummaryPanel();
  renderComparisonControls();
  renderHistoryComparePanel();
  renderProductDeltaPanels();
  renderProductCompareDetailPanel();
  persistState();
  window.selectedComparedProduct = selectedComparedProduct;
}

function renderSummary(summary) {
  const cards = [
    ["Month", state.monthLabel || "-", "Current planning month"],
    ["Products", formatInteger(summary.totalProducts), "Named items in this sheet"],
    ["Revenue", formatCurrency(summary.totalRevenue), "Order price x quantity total"],
    ["Cost", formatCurrency(summary.totalCost), "Production cost total"],
    ["Margin", formatCurrency(summary.totalMargin), "Revenue minus cost"]
  ];

  summaryGrid.innerHTML = cards.map(([label, value, detail]) => `
    <article class="summary-card">
      <span>${label}</span>
      <strong>${value}</strong>
      <span>${detail}</span>
    </article>
  `).join("");
}

function renderTable(computedItems) {
  const filteredItems = computedItems.filter(({ item }) => {
    if (!searchQuery) return true;
    return item.name.toLowerCase().includes(searchQuery) || item.note.toLowerCase().includes(searchQuery);
  });

  itemsBody.innerHTML = filteredItems.map(({ item, metrics }) => {
    const productionText = `${metrics.production.keg}/${metrics.production.bottle}/${metrics.production.can}`;
    const riskClass = metrics.finalMargin <= 0 && item.name.trim() ? "is-risk" : "";
    return `
      <tr data-id="${item.id}" class="${riskClass}">
        <td>${renderTextInput(item.id, "name", item.name, "Product")}</td>
        <td>${renderTextInput(item.id, "batchSize", item.batchSize, "Batch")}</td>
        <td>${renderNumberInput(item.id, "costs.keg", item.costs.keg)}</td>
        <td>${renderNumberInput(item.id, "costs.bottle", item.costs.bottle)}</td>
        <td>${renderNumberInput(item.id, "costs.can", item.costs.can)}</td>
        <td>${renderNumberInput(item.id, "prices.wholesale.keg", item.prices.wholesale.keg)}</td>
        <td>${renderNumberInput(item.id, "prices.wholesale.bottle", item.prices.wholesale.bottle)}</td>
        <td>${renderNumberInput(item.id, "prices.wholesale.can", item.prices.wholesale.can)}</td>
        <td>${renderNumberInput(item.id, "prices.direct.keg", item.prices.direct.keg)}</td>
        <td>${renderNumberInput(item.id, "prices.direct.bottle", item.prices.direct.bottle)}</td>
        <td>${renderNumberInput(item.id, "prices.direct.can", item.prices.direct.can)}</td>
        <td>${renderNumberInput(item.id, "orders.wholesale.keg", item.orders.wholesale.keg)}</td>
        <td>${renderNumberInput(item.id, "orders.wholesale.bottle", item.orders.wholesale.bottle)}</td>
        <td>${renderNumberInput(item.id, "orders.wholesale.can", item.orders.wholesale.can)}</td>
        <td>${renderNumberInput(item.id, "orders.direct.keg", item.orders.direct.keg)}</td>
        <td>${renderNumberInput(item.id, "orders.direct.bottle", item.orders.direct.bottle)}</td>
        <td>${renderNumberInput(item.id, "orders.direct.can", item.orders.direct.can)}</td>
        <td class="metric">${productionText}</td>
        <td class="metric">${formatCurrency(metrics.totalCost)}</td>
        <td class="metric">${formatCurrency(metrics.orderRevenue)}</td>
        <td class="metric">${formatCurrency(metrics.packageMargin)}<div class="submetric">unit margin x order qty</div></td>
        <td class="metric ${metrics.finalMargin < 0 ? "negative" : ""}">${formatCurrency(metrics.finalMargin)}</td>
        <td>${renderTextInput(item.id, "note", item.note, "Note")}</td>
        <td><button type="button" class="ghost-button" data-duplicate-id="${item.id}">Copy</button></td>
        <td><button type="button" class="delete-button" data-delete-id="${item.id}">Delete</button></td>
      </tr>
    `;
  }).join("");

  for (const input of itemsBody.querySelectorAll("input")) input.addEventListener("input", handleItemInput);
  for (const button of itemsBody.querySelectorAll("[data-delete-id]")) button.addEventListener("click", handleDeleteRow);
  for (const button of itemsBody.querySelectorAll("[data-duplicate-id]")) button.addEventListener("click", handleDuplicateRow);
}

function renderHighlights(computedItems) {
  const ranked = computedItems
    .filter((entry) => entry.item.name.trim())
    .sort((left, right) => right.metrics.finalMargin - left.metrics.finalMargin);
  const top = ranked.slice(0, 5);
  const risks = ranked.filter((entry) => entry.metrics.finalMargin <= 0).slice(0, 5);

  topItems.innerHTML = top.length
    ? top.map(({ item, metrics }) => `
      <article class="list-card">
        <strong>${escapeHtml(item.name)}</strong>
        <p>Margin ${formatCurrency(metrics.finalMargin)} / Package margin ${formatCurrency(metrics.packageMargin)}</p>
      </article>
    `).join("")
    : `<article class="list-card"><p>No ranked products yet.</p></article>`;

  riskItems.innerHTML = risks.length
    ? risks.map(({ item, metrics }) => `
      <article class="list-card warning">
        <strong>${escapeHtml(item.name)}</strong>
        <p>Margin ${formatCurrency(metrics.finalMargin)} / Cost ${formatCurrency(metrics.totalCost)}</p>
      </article>
    `).join("")
    : `<article class="list-card"><p>No loss-making products right now.</p></article>`;
}

function renderPackageTotals(packageSummary) {
  packageTotals.innerHTML = PACKAGE_KEYS.map((pkg) => `
    <div class="pill-total">
      <strong>${PACKAGE_LABELS[pkg]}</strong>
      <span>${formatInteger(packageSummary[pkg])}</span>
    </div>
  `).join("");
}

function renderSnapshots() {
  const snapshots = loadSnapshots();
  snapshotList.innerHTML = snapshots.length
    ? snapshots.map((snapshot) => `
      <article class="list-card">
        <strong>${escapeHtml(snapshot.label)}</strong>
        <p>${escapeHtml(snapshot.savedAt)} / Items ${formatInteger(snapshot.itemCount)}</p>
        <div class="action-row">
          <button type="button" class="secondary" data-restore-snapshot="${snapshot.id}">Restore</button>
          <button type="button" class="delete-button" data-remove-snapshot="${snapshot.id}">Delete</button>
        </div>
      </article>
    `).join("")
    : `<article class="list-card"><p>No saved snapshots yet.</p></article>`;

  for (const button of snapshotList.querySelectorAll("[data-restore-snapshot]")) button.addEventListener("click", restoreSnapshot);
  for (const button of snapshotList.querySelectorAll("[data-remove-snapshot]")) button.addEventListener("click", removeSnapshot);
}

function renderRevenueBars(container, values, labels) {
  const entries = Object.entries(values);
  const max = Math.max(...entries.map(([, value]) => value), 0);
  container.innerHTML = entries.map(([key, value]) => `
    <article class="bar-card">
      <div class="bar-card-header">
        <strong>${escapeHtml(labels[key] || key)}</strong>
        <span>${formatCurrency(value)}</span>
      </div>
      <div class="bar-track">
        <div class="bar-fill" style="width: ${max > 0 ? (value / max) * 100 : 0}%"></div>
      </div>
    </article>
  `).join("");
}

function renderLatestImportPanel() {
  const latestImport = getLatestImportEntry();
  if (!latestImport || !latestImport.payload) {
    latestImportPanel.innerHTML = `<article class="list-card"><p>No latest import bundle found yet.</p></article>`;
    return;
  }

  latestImportPanel.innerHTML = renderImportCard(latestImport, "load-latest-import", "Load latest import");
  document.querySelector("#load-latest-import")?.addEventListener("click", () => {
    state = normalizeImportedState(latestImport.payload);
    render();
  });
}

function renderImportHistoryPanel() {
  const history = getVisibleImportHistory();
  importHistoryPanel.innerHTML = history.length
    ? history.map((entry, index) => renderImportCard(entry, `load-history-${index}`, "Load month")).join("")
    : `<article class="list-card"><p>${showPinnedHistoryOnly ? "No pinned import history found." : "No import history found."}</p></article>`;

  history.forEach((entry, index) => {
    document.querySelector(`#load-history-${index}`)?.addEventListener("click", () => {
      state = normalizeImportedState(entry.payload);
      render();
    });
    document.querySelector(`#pin-history-${index}`)?.addEventListener("click", () => {
      toggleBrowserHistoryPin(entry);
    });
    document.querySelector(`#delete-history-${index}`)?.addEventListener("click", () => {
      removeBrowserHistoryEntry(entry);
    });
  });
}

function renderHistorySummaryPanel() {
  const history = getImportHistory();
  const pinnedHistoryCount = loadBrowserImportHistory().filter((entry) => entry.importMeta?.pinned).length;
  if (!history.length) {
    historySummaryPanel.innerHTML = `<article class="list-card"><p>No import history found.</p></article>`;
    return;
  }

  const latest = history[0];
  const distinctMonths = [...new Set(history.map((entry) => entry.monthLabel).filter(Boolean))];
  historySummaryPanel.innerHTML = `
    <article class="list-card">
      <strong>Imported datasets</strong>
      <p>${formatInteger(history.length)} items</p>
    </article>
    <article class="list-card">
      <strong>Most recent month</strong>
      <p>${escapeHtml(latest.monthLabel || "-")} / ${escapeHtml(latest.clientName || "-")}</p>
    </article>
    <article class="list-card">
      <strong>Month list</strong>
      <p>${escapeHtml(distinctMonths.join(", ") || "-")}</p>
    </article>
    <article class="list-card">
      <strong>Browser history</strong>
      <p>${formatInteger(loadBrowserImportHistory().length)} browser-managed items / ${formatInteger(pinnedHistoryCount)} pinned</p>
      <div class="action-row">
        <button type="button" id="togglePinnedHistoryFilterButton" class="secondary">${showPinnedHistoryOnly ? "Show all history" : "Show pinned only"}</button>
        <button type="button" id="clearBrowserHistoryButton" class="secondary">Clear unpinned browser history</button>
      </div>
    </article>
  `;

  document.querySelector("#togglePinnedHistoryFilterButton")?.addEventListener("click", togglePinnedHistoryFilter);
  document.querySelector("#clearBrowserHistoryButton")?.addEventListener("click", clearBrowserImportHistory);
}

function renderComparisonControls() {
  const history = getComparisonHistory();
  if (!comparisonCurrentMonthInput || !comparisonPreviousMonthInput) return;

  if (history.length < 2) {
    comparisonCurrentMonthInput.innerHTML = `<option value="">-</option>`;
    comparisonPreviousMonthInput.innerHTML = `<option value="">-</option>`;
    comparisonCurrentMonthInput.disabled = true;
    comparisonPreviousMonthInput.disabled = true;
    return;
  }

  comparisonCurrentMonthInput.innerHTML = history.map((entry) => renderComparisonOption(entry, selectedComparisonCurrentKey)).join("");
  comparisonPreviousMonthInput.innerHTML = history.map((entry) => renderComparisonOption(entry, selectedComparisonPreviousKey)).join("");
  comparisonCurrentMonthInput.disabled = false;
  comparisonPreviousMonthInput.disabled = false;
}

function renderComparisonOption(entry, selectedKey) {
  const key = getHistoryEntryKey(entry);
  const selected = key === selectedKey ? " selected" : "";
  return `<option value="${escapeAttribute(key)}"${selected}>${escapeHtml(formatHistoryOptionLabel(entry))}</option>`;
}

function renderHistoryComparePanel() {
  const comparison = getSelectedComparisonEntries();
  if (!comparison) {
    historyComparePanel.innerHTML = `<article class="list-card"><p>Select two monthly datasets to compare.</p></article>`;
    return;
  }

  const { current, previous } = comparison;
  const currentSummary = computeSummary(normalizeImportedState(current.payload));
  const previousSummary = computeSummary(normalizeImportedState(previous.payload));

  historyComparePanel.innerHTML = `
    <article class="list-card">
      <strong>${escapeHtml(current.monthLabel || "Current")} vs ${escapeHtml(previous.monthLabel || "Previous")}</strong>
      <p>Revenue diff ${formatSignedCurrency(currentSummary.totalRevenue - previousSummary.totalRevenue)}</p>
      <p>Cost diff ${formatSignedCurrency(currentSummary.totalCost - previousSummary.totalCost)}</p>
      <p>Margin diff ${formatSignedCurrency(currentSummary.totalMargin - previousSummary.totalMargin)}</p>
    </article>
  `;
}

function renderProductDeltaPanels() {
  const comparison = getSelectedComparisonEntries();
  if (!comparison) {
    productRevenueDeltaPanel.innerHTML = `<article class="list-card"><p>Select two monthly datasets to compare.</p></article>`;
    productMarginDeltaPanel.innerHTML = `<article class="list-card"><p>Select two monthly datasets to compare.</p></article>`;
    selectedComparedProduct = "";
    return;
  }

  const current = normalizeImportedState(comparison.current.payload);
  const previous = normalizeImportedState(comparison.previous.payload);
  const deltas = buildProductDeltas(current, previous);

  const revenueLeaders = [...deltas]
    .sort((left, right) => Math.abs(right.revenueDiff) - Math.abs(left.revenueDiff))
    .slice(0, 5);
  const marginLeaders = [...deltas]
    .sort((left, right) => Math.abs(right.marginDiff) - Math.abs(left.marginDiff))
    .slice(0, 5);

  const compareableNames = [...new Set([...revenueLeaders, ...marginLeaders].map((entry) => entry.name))];
  if (!compareableNames.includes(selectedComparedProduct)) {
    selectedComparedProduct = compareableNames[0] || "";
  }

  productRevenueDeltaPanel.innerHTML = revenueLeaders.length
    ? revenueLeaders.map((entry) => renderDeltaCard(entry.name, "Revenue", entry.revenueDiff)).join("")
    : `<article class="list-card"><p>No comparable products found.</p></article>`;

  productMarginDeltaPanel.innerHTML = marginLeaders.length
    ? marginLeaders.map((entry) => renderDeltaCard(entry.name, "Margin", entry.marginDiff)).join("")
    : `<article class="list-card"><p>No comparable products found.</p></article>`;

  for (const button of document.querySelectorAll("[data-compare-product]")) {
    button.addEventListener("click", (event) => {
      selectedComparedProduct = event.currentTarget.dataset.compareProduct || "";
      render();
    });
  }
}

function buildProductDeltas(currentState, previousState) {
  const currentMap = buildMetricsMap(currentState);
  const previousMap = buildMetricsMap(previousState);
  const names = [...new Set([...currentMap.keys(), ...previousMap.keys()])].filter(Boolean);

  return names.map((name) => {
    const current = currentMap.get(name) || { revenue: 0, margin: 0 };
    const previous = previousMap.get(name) || { revenue: 0, margin: 0 };
    return {
      name,
      revenueDiff: current.revenue - previous.revenue,
      marginDiff: current.margin - previous.margin
    };
  });
}

function buildMetricsMap(stateLike) {
  const map = new Map();
  for (const item of stateLike.items) {
    if (!item.name?.trim()) continue;
    const metrics = computeItem(item);
    map.set(item.name.trim(), {
      revenue: metrics.orderRevenue,
      margin: metrics.finalMargin
    });
  }
  return map;
}

function renderDeltaCard(name, metricLabel, diffValue) {
  const toneClass = diffValue < 0 ? "warning" : "";
  const selectedClass = selectedComparedProduct === name ? " warning" : "";
  return `
    <article class="list-card ${toneClass}${selectedClass}">
      <strong>${escapeHtml(name)}</strong>
      <p>${metricLabel} ${formatSignedCurrency(diffValue)}</p>
      <div class="action-row">
        <button type="button" class="secondary" data-compare-product="${escapeAttribute(name)}">Detail compare</button>
      </div>
    </article>
  `;
}

function renderProductCompareDetailPanel() {
  const comparison = getSelectedComparisonEntries();
  if (!comparison || !selectedComparedProduct) {
    productCompareDetailPanel.innerHTML = `<article class="list-card"><p>Select a product from the delta cards to see month detail.</p></article>`;
    return;
  }

  const { current: currentEntry, previous: previousEntry } = comparison;
  const currentItem = normalizeImportedState(currentEntry.payload).items.find((item) => item.name === selectedComparedProduct);
  const previousItem = normalizeImportedState(previousEntry.payload).items.find((item) => item.name === selectedComparedProduct);
  const currentMetrics = currentItem ? computeItem(currentItem) : emptyMetrics();
  const previousMetrics = previousItem ? computeItem(previousItem) : emptyMetrics();
  const currentBreakdown = buildProductBreakdown(currentItem);
  const previousBreakdown = buildProductBreakdown(previousItem);

  productCompareDetailPanel.innerHTML = `
    <article class="list-card">
      <strong>${escapeHtml(selectedComparedProduct)}</strong>
      <p>${escapeHtml(currentEntry.monthLabel || "Current")} vs ${escapeHtml(previousEntry.monthLabel || "Previous")}</p>
      <div class="detail-grid">
        ${renderDetailMetricCard(currentEntry.monthLabel || "Current", currentMetrics)}
        ${renderDetailMetricCard(previousEntry.monthLabel || "Previous", previousMetrics)}
        ${renderDetailDiffCard(currentMetrics, previousMetrics)}
      </div>
      <div class="detail-section">
        <strong>Channel breakdown</strong>
        <div class="detail-mini-grid">
          ${renderBreakdownCard("Wholesale", currentBreakdown.channels.wholesale, previousBreakdown.channels.wholesale)}
          ${renderBreakdownCard("Direct", currentBreakdown.channels.direct, previousBreakdown.channels.direct)}
        </div>
      </div>
      <div class="detail-section">
        <strong>Package breakdown</strong>
        <div class="detail-mini-grid detail-mini-grid-wide">
          ${renderBreakdownCard("Keg", currentBreakdown.packages.keg, previousBreakdown.packages.keg)}
          ${renderBreakdownCard("Bottle", currentBreakdown.packages.bottle, previousBreakdown.packages.bottle)}
          ${renderBreakdownCard("Can", currentBreakdown.packages.can, previousBreakdown.packages.can)}
        </div>
      </div>
    </article>
  `;
}

function renderDetailMetricCard(label, metrics) {
  return `
    <div class="list-card">
      <strong>${escapeHtml(label)}</strong>
      <p>Qty ${metrics.production.keg}/${metrics.production.bottle}/${metrics.production.can}</p>
      <p>Revenue ${formatCurrency(metrics.orderRevenue)}</p>
      <p>Cost ${formatCurrency(metrics.totalCost)}</p>
      <p>Margin ${formatCurrency(metrics.finalMargin)}</p>
    </div>
  `;
}

function renderDetailDiffCard(currentMetrics, previousMetrics) {
  return `
    <div class="list-card warning">
      <strong>Diff</strong>
      <p>Qty ${formatSignedInteger(currentMetrics.production.keg - previousMetrics.production.keg)}/${formatSignedInteger(currentMetrics.production.bottle - previousMetrics.production.bottle)}/${formatSignedInteger(currentMetrics.production.can - previousMetrics.production.can)}</p>
      <p>Revenue ${formatSignedCurrency(currentMetrics.orderRevenue - previousMetrics.orderRevenue)}</p>
      <p>Cost ${formatSignedCurrency(currentMetrics.totalCost - previousMetrics.totalCost)}</p>
      <p>Margin ${formatSignedCurrency(currentMetrics.finalMargin - previousMetrics.finalMargin)}</p>
    </div>
  `;
}

function buildProductBreakdown(item) {
  const base = {
    channels: {
      wholesale: { qty: 0, revenue: 0, cost: 0, margin: 0 },
      direct: { qty: 0, revenue: 0, cost: 0, margin: 0 }
    },
    packages: {
      keg: { qty: 0, revenue: 0, cost: 0, margin: 0 },
      bottle: { qty: 0, revenue: 0, cost: 0, margin: 0 },
      can: { qty: 0, revenue: 0, cost: 0, margin: 0 }
    }
  };

  if (!item) return base;

  for (const channel of Object.keys(CHANNEL_LABELS)) {
    for (const pkg of PACKAGE_KEYS) {
      const qty = normalizeNumber(item.orders[channel][pkg]);
      const price = normalizeNumber(item.prices[channel][pkg]);
      const cost = normalizeNumber(item.costs[pkg]);
      const revenue = qty * price;
      const totalCost = qty * cost;
      const margin = revenue - totalCost;

      base.channels[channel].qty += qty;
      base.channels[channel].revenue += revenue;
      base.channels[channel].cost += totalCost;
      base.channels[channel].margin += margin;

      base.packages[pkg].qty += qty;
      base.packages[pkg].revenue += revenue;
      base.packages[pkg].cost += totalCost;
      base.packages[pkg].margin += margin;
    }
  }

  return base;
}

function renderBreakdownCard(label, current, previous) {
  const currentPrice = current.qty > 0 ? current.revenue / current.qty : 0;
  const previousPrice = previous.qty > 0 ? previous.revenue / previous.qty : 0;
  const currentUnitCost = current.qty > 0 ? current.cost / current.qty : 0;
  const previousUnitCost = previous.qty > 0 ? previous.cost / previous.qty : 0;
  const quantityEffect = (current.qty - previous.qty) * previousPrice;
  const priceEffect = (currentPrice - previousPrice) * current.qty;
  const marginQtyEffect = (current.qty - previous.qty) * (previousPrice - previousUnitCost);
  const marginPriceEffect = (currentPrice - previousPrice) * current.qty;
  const marginCostEffect = (previousUnitCost - currentUnitCost) * current.qty;
  return `
    <div class="list-card">
      <strong>${escapeHtml(label)}</strong>
      <p>Qty ${formatInteger(current.qty)} vs ${formatInteger(previous.qty)} (${formatSignedInteger(current.qty - previous.qty)})</p>
      <p>Unit price ${formatCurrency(currentPrice)} vs ${formatCurrency(previousPrice)} (${formatSignedCurrency(currentPrice - previousPrice)})</p>
      <p>Unit cost ${formatCurrency(currentUnitCost)} vs ${formatCurrency(previousUnitCost)} (${formatSignedCurrency(currentUnitCost - previousUnitCost)})</p>
      <p>Qty effect ${formatSignedCurrency(quantityEffect)}</p>
      <p>Price effect ${formatSignedCurrency(priceEffect)}</p>
      <p>Margin qty effect ${formatSignedCurrency(marginQtyEffect)}</p>
      <p>Margin price effect ${formatSignedCurrency(marginPriceEffect)}</p>
      <p>Margin cost effect ${formatSignedCurrency(marginCostEffect)}</p>
      <p>Revenue ${formatCurrency(current.revenue)} vs ${formatCurrency(previous.revenue)} (${formatSignedCurrency(current.revenue - previous.revenue)})</p>
      <p>Cost ${formatCurrency(current.cost)} vs ${formatCurrency(previous.cost)} (${formatSignedCurrency(current.cost - previous.cost)})</p>
      <p>Margin ${formatCurrency(current.margin)} vs ${formatCurrency(previous.margin)} (${formatSignedCurrency(current.margin - previous.margin)})</p>
    </div>
  `;
}

function emptyMetrics() {
  return {
    production: { keg: 0, bottle: 0, can: 0 },
    orderRevenue: 0,
    totalCost: 0,
    finalMargin: 0
  };
}

function renderImportCard(entry, buttonId, buttonLabel) {
  const importMeta = entry.importMeta || entry.payload?.importMeta || {};
  const itemCount = entry.itemCount || (Array.isArray(entry.payload?.items) ? entry.payload.items.length : 0);
  const metaBits = [entry.clientName || "", entry.monthLabel || "", `Items ${formatInteger(itemCount)}`].filter(Boolean);
  const isBrowserEntry = isBrowserManagedEntry(entry);
  const isPinned = Boolean(importMeta.pinned);

  return `
    <article class="list-card">
      <strong>${escapeHtml(entry.label || "Import bundle")}${isPinned ? ` <span class="status-chip">Pinned</span>` : ""}</strong>
      <p>${escapeHtml(metaBits.join(" / "))}</p>
      <p class="mono-note">${escapeHtml(entry.sourceFileName || importMeta.sourceFileName || "")}</p>
      <p>Generated ${escapeHtml(formatTimestamp(entry.generatedAt || importMeta.generatedAt || ""))}</p>
      <div class="action-row">
        <button type="button" id="${buttonId}" class="secondary">${buttonLabel}</button>
        ${isBrowserEntry ? `<button type="button" id="${buttonId.replace("load-", "pin-")}" class="secondary">${isPinned ? "Unpin" : "Pin"}</button>` : ""}
        ${isBrowserEntry ? `<button type="button" id="${buttonId.replace("load-", "delete-")}" class="secondary">Delete</button>` : ""}
      </div>
    </article>
  `;
}

function getLatestImportEntry() {
  const browserLatest = loadBrowserLatestImport();
  if (browserLatest?.payload) return browserLatest;
  return window.ANDONG_BREWING_LATEST_IMPORT || null;
}

function loadBrowserLatestImport() {
  try {
    const raw = localStorage.getItem(LATEST_IMPORT_STORAGE_KEY);
    return raw ? sanitizeImportEntry(JSON.parse(raw)) : null;
  } catch {
    return null;
  }
}

function persistBrowserLatestImport(entry) {
  localStorage.setItem(LATEST_IMPORT_STORAGE_KEY, JSON.stringify(entry, null, 2));
}

function loadBrowserImportHistory() {
  try {
    const raw = localStorage.getItem(IMPORT_HISTORY_STORAGE_KEY);
    return raw
      ? JSON.parse(raw).map((entry) => sanitizeImportEntry(entry)).filter(Boolean)
      : [];
  } catch {
    return [];
  }
}

function persistBrowserImportHistory(history) {
  localStorage.setItem(IMPORT_HISTORY_STORAGE_KEY, JSON.stringify(history, null, 2));
}

function saveImportedDataset(payload, options = {}) {
  const existingHistory = loadBrowserImportHistory();
  const entry = createImportedDatasetEntry(payload, options);
  const matchingEntry = existingHistory.find((historyEntry) => getImportEntrySourceKey(historyEntry) === getImportEntrySourceKey(entry));
  if (matchingEntry?.importMeta?.pinned) {
    entry.importMeta.pinned = true;
    entry.payload.importMeta.pinned = true;
  }
  persistBrowserLatestImport(entry);

  const nextHistory = [entry, ...existingHistory]
    .filter((historyEntry, index, entries) => {
      const key = getImportEntryIdentity(historyEntry);
      return index === entries.findIndex((candidate) => getImportEntryIdentity(candidate) === key);
    })
    .slice(0, 24);

  persistBrowserImportHistory(nextHistory);
  return entry;
}

function sanitizeImportEntry(entry) {
  if (!entry || !entry.payload) return null;
  const normalizedPayload = normalizeImportedState(entry.payload);
  const importMeta = entry.importMeta || entry.payload.importMeta || {};
  const generatedAt = entry.generatedAt || importMeta.generatedAt || importMeta.importedAt || "";
  const sourceFileName = entry.sourceFileName || importMeta.sourceFileName || "";

  return {
    label: entry.label || "Import bundle",
    clientName: entry.clientName || normalizedPayload.clientName || "",
    monthLabel: entry.monthLabel || normalizedPayload.monthLabel || "",
    itemCount: entry.itemCount || normalizedPayload.items.length,
    sourceFileName,
    generatedAt,
    payload: {
      ...normalizedPayload,
      importMeta: {
        ...importMeta,
        sourceFileName,
        generatedAt,
        pinned: Boolean(importMeta.pinned)
      }
    },
    importMeta: {
      ...importMeta,
      sourceFileName,
      generatedAt,
      pinned: Boolean(importMeta.pinned)
    }
  };
}

function createImportedDatasetEntry(payload, options = {}) {
  const normalizedPayload = normalizeImportedState(payload);
  const importMeta = payload.importMeta || {};
  const generatedAt = options.generatedAt || importMeta.generatedAt || importMeta.importedAt || new Date().toISOString();
  const sourceFileName = options.sourceFileName || importMeta.sourceFileName || payload.sourceFileName || `${normalizedPayload.monthLabel || "manual-import"}.xlsx`;
  const sourcePath = options.sourcePath || importMeta.sourceWorkbookPath || "";
  const sourceKind = options.sourceKind || importMeta.importSource || "browser-import";
  const label = options.label || (sourceKind === "browser-xlsx" ? "Browser XLSX import" : "Browser import");

  return {
    label,
    clientName: normalizedPayload.clientName || "",
    monthLabel: normalizedPayload.monthLabel || "",
    itemCount: normalizedPayload.items.length,
    sourceFileName,
    generatedAt,
    payload: {
      ...normalizedPayload,
      importMeta: {
        ...importMeta,
        sourceFileName,
        sourceWorkbookPath: sourcePath,
        generatedAt,
        importSource: sourceKind
      }
    },
    importMeta: {
      ...importMeta,
      sourceFileName,
      sourceWorkbookPath: sourcePath,
      generatedAt,
      importSource: sourceKind
    }
  };
}

function isBrowserManagedEntry(entry) {
  const source = entry.importMeta?.importSource || entry.payload?.importMeta?.importSource || "";
  return source.startsWith("browser-");
}

function getImportEntryIdentity(entry) {
  return [
    entry.monthLabel || "",
    entry.sourceFileName || entry.importMeta?.sourceFileName || "",
    entry.generatedAt || entry.importMeta?.generatedAt || ""
  ].join("::");
}

function getImportEntrySourceKey(entry) {
  return [
    entry.monthLabel || "",
    entry.sourceFileName || entry.importMeta?.sourceFileName || "",
    entry.importMeta?.importSource || entry.payload?.importMeta?.importSource || ""
  ].join("::");
}

function removeBrowserHistoryEntry(entryToRemove) {
  if (entryToRemove.importMeta?.pinned) {
    window.alert("Pinned browser history entries must be unpinned before deletion.");
    return;
  }
  const nextHistory = loadBrowserImportHistory().filter((entry) => getImportEntryIdentity(entry) !== getImportEntryIdentity(entryToRemove));
  persistBrowserImportHistory(nextHistory);

  const latest = loadBrowserLatestImport();
  if (latest && getImportEntryIdentity(latest) === getImportEntryIdentity(entryToRemove)) {
    const fallbackLatest = nextHistory[0] || null;
    if (fallbackLatest) {
      persistBrowserLatestImport(fallbackLatest);
    } else {
      localStorage.removeItem(LATEST_IMPORT_STORAGE_KEY);
    }
  }

  syncComparisonSelection();
  render();
}

function clearBrowserImportHistory() {
  const retainedHistory = loadBrowserImportHistory().filter((entry) => entry.importMeta?.pinned);
  if (retainedHistory.length) {
    persistBrowserImportHistory(retainedHistory);
    const latestPinned = retainedHistory[0] || null;
    if (latestPinned) {
      persistBrowserLatestImport(latestPinned);
    }
  } else {
    localStorage.removeItem(IMPORT_HISTORY_STORAGE_KEY);
    localStorage.removeItem(LATEST_IMPORT_STORAGE_KEY);
  }
  syncComparisonSelection();
  render();
}

function toggleBrowserHistoryPin(targetEntry) {
  const nextHistory = loadBrowserImportHistory().map((entry) => {
    if (getImportEntryIdentity(entry) !== getImportEntryIdentity(targetEntry)) return entry;
    const nextPinned = !Boolean(entry.importMeta?.pinned);
    return {
      ...entry,
      importMeta: {
        ...entry.importMeta,
        pinned: nextPinned
      },
      payload: {
        ...entry.payload,
        importMeta: {
          ...entry.payload.importMeta,
          pinned: nextPinned
        }
      }
    };
  });

  persistBrowserImportHistory(nextHistory);

  const latest = loadBrowserLatestImport();
  if (latest && getImportEntryIdentity(latest) === getImportEntryIdentity(targetEntry)) {
    const nextLatest = nextHistory.find((entry) => getImportEntryIdentity(entry) === getImportEntryIdentity(targetEntry));
    if (nextLatest) persistBrowserLatestImport(nextLatest);
  }

  render();
}

function togglePinnedHistoryFilter() {
  showPinnedHistoryOnly = !showPinnedHistoryOnly;
  render();
}

function getImportHistory() {
  const browserHistory = loadBrowserImportHistory();
  const runtimeHistory = Array.isArray(window.ANDONG_BREWING_IMPORT_HISTORY) ? window.ANDONG_BREWING_IMPORT_HISTORY : [];
  const sampleHistory = Array.isArray(window.ANDONG_BREWING_SAMPLE_HISTORY) ? window.ANDONG_BREWING_SAMPLE_HISTORY : [];
  const combined = [...browserHistory, ...runtimeHistory, ...sampleHistory];
  const unique = [];
  const seen = new Set();

  for (const entry of combined) {
    const key = `${entry.monthLabel || ""}::${entry.sourceFileName || ""}`;
    if (seen.has(key)) continue;
    seen.add(key);
    unique.push(entry);
  }

  return unique.sort((left, right) => String(right.monthLabel || "").localeCompare(String(left.monthLabel || "")));
}

function getVisibleImportHistory() {
  const history = getImportHistory();
  return showPinnedHistoryOnly
    ? history.filter((entry) => entry.importMeta?.pinned)
    : history;
}

function getComparisonHistory() {
  const history = getImportHistory();
  const monthMap = new Map();

  for (const entry of history) {
    const monthKey = entry.monthLabel || "";
    if (!monthKey || monthMap.has(monthKey)) continue;
    monthMap.set(monthKey, entry);
  }

  return [...monthMap.values()];
}

function getHistoryEntryKey(entry) {
  return [entry.monthLabel || "", entry.sourceFileName || "", entry.generatedAt || ""].join("::");
}

function formatHistoryOptionLabel(entry) {
  const parts = [entry.monthLabel || "-", entry.clientName || ""];
  if (entry.sourceFileName) parts.push(entry.sourceFileName);
  return parts.filter(Boolean).join(" / ");
}

function syncComparisonSelection() {
  const history = getComparisonHistory();
  if (history.length < 2) {
    selectedComparisonCurrentKey = "";
    selectedComparisonPreviousKey = "";
    selectedComparedProduct = "";
    return;
  }

  const keys = history.map((entry) => getHistoryEntryKey(entry));
  if (!keys.includes(selectedComparisonCurrentKey)) {
    selectedComparisonCurrentKey = keys[0];
  }
  if (!keys.includes(selectedComparisonPreviousKey) || selectedComparisonPreviousKey === selectedComparisonCurrentKey) {
    selectedComparisonPreviousKey = keys.find((key) => key !== selectedComparisonCurrentKey) || "";
  }
  if (selectedComparisonPreviousKey === selectedComparisonCurrentKey) {
    selectedComparisonCurrentKey = keys.find((key) => key !== selectedComparisonPreviousKey) || selectedComparisonCurrentKey;
  }
}

function getSelectedComparisonEntries() {
  const history = getComparisonHistory();
  if (history.length < 2) return null;
  syncComparisonSelection();

  let current = history.find((entry) => getHistoryEntryKey(entry) === selectedComparisonCurrentKey);
  let previous = history.find((entry) => getHistoryEntryKey(entry) === selectedComparisonPreviousKey);

  if (!current) current = history[0];
  if (!previous || previous === current) {
    previous = history.find((entry) => getHistoryEntryKey(entry) !== getHistoryEntryKey(current)) || null;
  }

  if (!current || !previous || current === previous) return null;

  selectedComparisonCurrentKey = getHistoryEntryKey(current);
  selectedComparisonPreviousKey = getHistoryEntryKey(previous);
  return { current, previous };
}

function renderNumberInput(id, path, value) {
  return `<input type="number" data-id="${id}" data-path="${path}" value="${value || 0}" min="0">`;
}

function renderTextInput(id, path, value, placeholder) {
  return `<input type="text" data-id="${id}" data-path="${path}" value="${escapeAttribute(value || "")}" placeholder="${placeholder}">`;
}

function handleItemInput(event) {
  const { id, path } = event.target.dataset;
  const item = state.items.find((entry) => entry.id === id);
  if (!item) return;

  const keys = path.split(".");
  let target = item;
  for (let index = 0; index < keys.length - 1; index += 1) target = target[keys[index]];
  const leafKey = keys[keys.length - 1];
  target[leafKey] = event.target.type === "number" ? normalizeNumber(event.target.value) : event.target.value;
  render();
}

function handleDeleteRow(event) {
  const { deleteId } = event.target.dataset;
  state.items = state.items.filter((item) => item.id !== deleteId);
  render();
}

function handleDuplicateRow(event) {
  const { duplicateId } = event.target.dataset;
  const source = state.items.find((item) => item.id === duplicateId);
  if (!source) return;
  state.items.push({ ...structuredClone(source), id: `item-${crypto.randomUUID()}`, name: source.name ? `${source.name} copy` : "" });
  render();
}

function saveSnapshot() {
  const snapshots = loadSnapshots();
  snapshots.unshift({
    id: `snapshot-${crypto.randomUUID()}`,
    label: `${state.clientName || "Client"} ${state.monthLabel || "Month"} snapshot`,
    savedAt: new Date().toLocaleString("ko-KR"),
    itemCount: state.items.filter((item) => item.name.trim()).length,
    state: structuredClone(state)
  });
  persistSnapshots(snapshots.slice(0, 12));
  render();
}

function restoreSnapshot(event) {
  const { restoreSnapshot: snapshotId } = event.target.dataset;
  const snapshot = loadSnapshots().find((entry) => entry.id === snapshotId);
  if (!snapshot) return;
  state = normalizeImportedState(snapshot.state);
  render();
}

function removeSnapshot(event) {
  const { removeSnapshot: snapshotId } = event.target.dataset;
  persistSnapshots(loadSnapshots().filter((entry) => entry.id !== snapshotId));
  render();
}

function sortByMargin() {
  state.items = state.items
    .map((item) => ({ item, margin: computeItem(item).finalMargin }))
    .sort((left, right) => right.margin - left.margin)
    .map((entry) => entry.item);
  render();
}

function downloadJson() {
  const payload = JSON.stringify(state, null, 2);
  const blob = new Blob([payload], { type: "application/json" });
  triggerDownload(blob, `${state.clientName || "brew"}-${state.monthLabel || "month"}.json`);
}

function saveBrowserBackup() {
  const backupEntry = createImportedDatasetEntry(state, {
    label: "Browser backup",
    sourceFileName: buildDownloadBaseName("backup", "json"),
    sourceKind: "browser-backup"
  });
  const payload = JSON.stringify({
    kind: "andong-brewing-browser-backup",
    version: 1,
    exportedAt: new Date().toISOString(),
    currentState: backupEntry.payload,
    browserLatestImport: loadBrowserLatestImport(),
    browserImportHistory: loadBrowserImportHistory()
  }, null, 2);
  const blob = new Blob([payload], { type: "application/json;charset=utf-8" });
  triggerDownload(blob, backupEntry.sourceFileName);
}

function downloadCurrentMonthReport() {
  const report = getCurrentMonthReportDocument();
  if (!report) return;
  const blob = new Blob([report.html], { type: "text/html;charset=utf-8" });
  triggerDownload(blob, report.fileName);
}

function openCurrentMonthPrintView() {
  const report = getCurrentMonthReportDocument();
  if (!report) return;

  const popup = window.open("", "_blank", "noopener,noreferrer");
  if (!popup) {
    window.alert("Unable to open the current month print view window.");
    return;
  }

  popup.document.open();
  popup.document.write(report.html);
  popup.document.close();
  popup.focus();
  popup.addEventListener("load", () => {
    popup.print();
  }, { once: true });
}

function downloadComparisonReport() {
  const comparisonReport = getComparisonReportDocument();
  if (!comparisonReport) return;

  const { comparison, html } = comparisonReport;
  const monthBits = [comparison.current.monthLabel || "current", comparison.previous.monthLabel || "previous"].join("-vs-");
  const blob = new Blob([html], { type: "text/html;charset=utf-8" });
  triggerDownload(blob, `comparison-report-${monthBits}.html`);
}

function openComparisonPrintView() {
  const comparisonReport = getComparisonReportDocument();
  if (!comparisonReport) return;

  const popup = window.open("", "_blank", "noopener,noreferrer");
  if (!popup) {
    window.alert("Unable to open the print view window.");
    return;
  }

  popup.document.open();
  popup.document.write(comparisonReport.html);
  popup.document.close();
  popup.focus();
  popup.addEventListener("load", () => {
    popup.print();
  }, { once: true });
}

function getComparisonReportDocument() {
  const comparison = getSelectedComparisonEntries();
  if (!comparison) {
    window.alert("Select two monthly datasets to export a comparison report.");
    return null;
  }

  return {
    comparison,
    html: buildComparisonReportHtml(comparison)
  };
}

function getCurrentMonthReportDocument() {
  const normalizedState = normalizeImportedState(state);
  if (!normalizedState.items.length) {
    window.alert("현재 월 데이터가 비어 있어 리포트를 만들 수 없습니다.");
    return null;
  }

  return {
    fileName: buildDownloadBaseName("current-report", "html"),
    html: buildCurrentMonthReportHtml(normalizedState)
  };
}

function buildComparisonReportHtml(comparison) {
  const { current, previous } = comparison;
  const currentState = normalizeImportedState(current.payload);
  const previousState = normalizeImportedState(previous.payload);
  const currentSummary = computeSummary(currentState);
  const previousSummary = computeSummary(previousState);
  const deltas = buildProductDeltas(currentState, previousState);
  const revenueLeaders = [...deltas].sort((left, right) => Math.abs(right.revenueDiff) - Math.abs(left.revenueDiff)).slice(0, 5);
  const marginLeaders = [...deltas].sort((left, right) => Math.abs(right.marginDiff) - Math.abs(left.marginDiff)).slice(0, 5);

  const selectedName = selectedComparedProduct || revenueLeaders[0]?.name || marginLeaders[0]?.name || "";
  const currentItem = currentState.items.find((item) => item.name === selectedName);
  const previousItem = previousState.items.find((item) => item.name === selectedName);
  const currentMetrics = currentItem ? computeItem(currentItem) : emptyMetrics();
  const previousMetrics = previousItem ? computeItem(previousItem) : emptyMetrics();
  const currentBreakdown = buildProductBreakdown(currentItem);
  const previousBreakdown = buildProductBreakdown(previousItem);
  const generatedAt = new Date().toLocaleString("ko-KR");
  const clientName = current.clientName || previous.clientName || "";

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Comparison Report ${escapeHtml(current.monthLabel || "Current")} vs ${escapeHtml(previous.monthLabel || "Previous")}</title>
  <style>
    :root { color-scheme: light; }
    * { box-sizing: border-box; }
    body {
      font-family: "Segoe UI", sans-serif;
      margin: 0;
      color: #1d2a22;
      background:
        radial-gradient(circle at top left, rgba(47, 111, 94, 0.14), transparent 24%),
        linear-gradient(180deg, #f7f3ea 0%, #efe7da 100%);
    }
    h1, h2, h3, p { margin-top: 0; }
    .page { width: min(1180px, calc(100% - 40px)); margin: 24px auto 40px; }
    .hero {
      background: linear-gradient(135deg, #214f43 0%, #356f60 100%);
      color: #fffdf8;
      border-radius: 24px;
      padding: 28px;
      margin-bottom: 20px;
      box-shadow: 0 18px 40px rgba(33, 79, 67, 0.18);
    }
    .eyebrow {
      display: inline-block;
      margin-bottom: 10px;
      font-size: 12px;
      letter-spacing: 0.18em;
      text-transform: uppercase;
      color: rgba(255, 253, 248, 0.72);
    }
    .hero h1 { margin-bottom: 10px; font-size: 34px; line-height: 1.05; }
    .hero p { margin-bottom: 0; line-height: 1.6; }
    .meta-row {
      display: flex;
      flex-wrap: wrap;
      gap: 10px;
      margin-top: 16px;
    }
    .meta-pill {
      background: rgba(255, 253, 248, 0.12);
      border: 1px solid rgba(255, 253, 248, 0.16);
      border-radius: 999px;
      padding: 8px 12px;
      font-size: 13px;
    }
    .section {
      margin-bottom: 22px;
      page-break-inside: avoid;
    }
    .section.page-break-before {
      page-break-before: always;
      break-before: page;
    }
    .section.page-break-after {
      page-break-after: always;
      break-after: page;
    }
    .section-header {
      display: flex;
      justify-content: space-between;
      gap: 12px;
      align-items: end;
      margin-bottom: 12px;
    }
    .section-header h2 { margin-bottom: 0; }
    .section-note { color: #68776d; font-size: 13px; }
    .grid { display: grid; gap: 16px; }
    .summary { grid-template-columns: repeat(3, minmax(0, 1fr)); }
    .cards { grid-template-columns: repeat(2, minmax(0, 1fr)); }
    .wide { grid-template-columns: repeat(3, minmax(0, 1fr)); }
    .card {
      background: #fffdf8;
      border: 1px solid #d8cfbf;
      border-radius: 18px;
      padding: 16px;
      box-shadow: 0 10px 22px rgba(53, 58, 43, 0.06);
      page-break-inside: avoid;
    }
    .card h3 { margin-bottom: 8px; }
    .chart-card { padding: 18px; }
    .chart-stack { display: grid; gap: 14px; }
    .chart-row { display: grid; gap: 8px; }
    .chart-head {
      display: flex;
      justify-content: space-between;
      gap: 12px;
      align-items: baseline;
      font-size: 14px;
    }
    .chart-legend {
      display: inline-flex;
      gap: 12px;
      flex-wrap: wrap;
      color: #68776d;
      font-size: 12px;
    }
    .legend-dot {
      display: inline-block;
      width: 10px;
      height: 10px;
      border-radius: 999px;
      margin-right: 6px;
    }
    .chart-track {
      display: grid;
      gap: 6px;
    }
    .chart-bar {
      height: 14px;
      border-radius: 999px;
      min-width: 2px;
    }
    .chart-bar.current { background: linear-gradient(90deg, #2f6f5e 0%, #6ba38e 100%); }
    .chart-bar.previous { background: linear-gradient(90deg, #d0c3af 0%, #af9f89 100%); }
    .metric {
      display: block;
      font-size: 28px;
      font-weight: 700;
      margin-bottom: 6px;
    }
    .muted { color: #68776d; }
    .list-lines p { margin-bottom: 8px; }
    .footer {
      margin-top: 28px;
      padding-top: 12px;
      border-top: 1px solid #d8cfbf;
      color: #68776d;
      font-size: 13px;
    }
    .print-meta {
      display: none;
      margin-bottom: 16px;
      padding-bottom: 10px;
      border-bottom: 1px solid #d8cfbf;
      color: #68776d;
      font-size: 12px;
    }
    @page { margin: 14mm; }
    @media print {
      body { background: #fff; }
      .page { width: 100%; margin: 0; }
      .hero, .card { box-shadow: none; }
      .hero {
        padding: 0 0 14px;
        margin-bottom: 14px;
        color: #1d2a22;
        background: none;
        border-radius: 0;
        border-bottom: 2px solid #d8cfbf;
      }
      .eyebrow { color: #68776d; }
      .meta-pill {
        color: #1d2a22;
        background: #fff;
        border-color: #d8cfbf;
      }
      .print-meta { display: block; }
      .section {
        break-inside: avoid;
        page-break-inside: avoid;
        margin-bottom: 18px;
      }
      .chart-bar.current,
      .chart-bar.previous {
        print-color-adjust: exact;
        -webkit-print-color-adjust: exact;
      }
      .footer {
        margin-top: 18px;
        font-size: 11px;
      }
    }
    @media (max-width: 900px) {
      .summary, .cards, .wide { grid-template-columns: 1fr; }
      .section-header { display: block; }
    }
  </style>
</head>
<body>
  <div class="page">
    <section class="hero">
      <span class="eyebrow">Monthly Comparison Report</span>
      <h1>Andong Brewing Comparison Report</h1>
      <p>${escapeHtml(current.monthLabel || "Current")} vs ${escapeHtml(previous.monthLabel || "Previous")} monthly operations snapshot</p>
      <div class="meta-row">
        <span class="meta-pill">Client: ${escapeHtml(clientName || "-")}</span>
        <span class="meta-pill">Current month: ${escapeHtml(current.monthLabel || "-")}</span>
        <span class="meta-pill">Previous month: ${escapeHtml(previous.monthLabel || "-")}</span>
        <span class="meta-pill">Selected product: ${escapeHtml(selectedName || "-")}</span>
        <span class="meta-pill">Generated: ${escapeHtml(generatedAt)}</span>
      </div>
    </section>

    <div class="print-meta">
      <strong>Print note:</strong> This report is optimized for PDF export and print review. Current month ${escapeHtml(current.monthLabel || "-")} / Previous month ${escapeHtml(previous.monthLabel || "-")} / Client ${escapeHtml(clientName || "-")}.
    </div>

    <section class="section">
      <div class="section-header">
        <h2>Executive Summary</h2>
        <span class="section-note">High-level month-over-month deltas</span>
      </div>
      <div class="grid summary">
        <div class="card">
          <h3>Revenue diff</h3>
          <span class="metric">${formatSignedCurrency(currentSummary.totalRevenue - previousSummary.totalRevenue)}</span>
          <p class="muted">Current month total revenue minus previous month total revenue</p>
        </div>
        <div class="card">
          <h3>Cost diff</h3>
          <span class="metric">${formatSignedCurrency(currentSummary.totalCost - previousSummary.totalCost)}</span>
          <p class="muted">Total production cost variance across all products</p>
        </div>
        <div class="card">
          <h3>Margin diff</h3>
          <span class="metric">${formatSignedCurrency(currentSummary.totalMargin - previousSummary.totalMargin)}</span>
          <p class="muted">Net margin improvement or decline for the selected comparison</p>
        </div>
      </div>
      <div class="card chart-card" style="margin-top: 16px;">
        <h3>Monthly totals chart</h3>
        <div class="chart-legend">
          <span><span class="legend-dot" style="background:#2f6f5e;"></span>${escapeHtml(current.monthLabel || "Current")}</span>
          <span><span class="legend-dot" style="background:#af9f89;"></span>${escapeHtml(previous.monthLabel || "Previous")}</span>
        </div>
        ${buildMetricComparisonChartHtml(current, previous, currentSummary, previousSummary)}
      </div>
    </section>

    <section class="section">
      <div class="section-header">
        <h2>Top Revenue Delta</h2>
        <span class="section-note">Largest movers by absolute revenue change</span>
      </div>
      <div class="grid cards">
        ${revenueLeaders.map((entry) => `<div class="card"><h3>${escapeHtml(entry.name)}</h3><span class="metric">${formatSignedCurrency(entry.revenueDiff)}</span><p class="muted">Revenue movement versus previous month</p></div>`).join("")}
      </div>
    </section>

    <section class="section">
      <div class="section-header">
        <h2>Top Margin Delta</h2>
        <span class="section-note">Largest movers by absolute margin change</span>
      </div>
      <div class="grid cards">
        ${marginLeaders.map((entry) => `<div class="card"><h3>${escapeHtml(entry.name)}</h3><span class="metric">${formatSignedCurrency(entry.marginDiff)}</span><p class="muted">Margin movement versus previous month</p></div>`).join("")}
      </div>
    </section>

    <section class="section page-break-before">
      <div class="section-header">
        <h2>Selected Product Detail</h2>
        <span class="section-note">Focused detail for the active comparison target</span>
      </div>
      <div class="grid summary">
        <div class="card list-lines">
          <h3>${escapeHtml(current.monthLabel || "Current")}</h3>
          <p>Qty ${currentMetrics.production.keg}/${currentMetrics.production.bottle}/${currentMetrics.production.can}</p>
          <p>Revenue ${formatCurrency(currentMetrics.orderRevenue)}</p>
          <p>Cost ${formatCurrency(currentMetrics.totalCost)}</p>
          <p>Margin ${formatCurrency(currentMetrics.finalMargin)}</p>
        </div>
        <div class="card list-lines">
          <h3>${escapeHtml(previous.monthLabel || "Previous")}</h3>
          <p>Qty ${previousMetrics.production.keg}/${previousMetrics.production.bottle}/${previousMetrics.production.can}</p>
          <p>Revenue ${formatCurrency(previousMetrics.orderRevenue)}</p>
          <p>Cost ${formatCurrency(previousMetrics.totalCost)}</p>
          <p>Margin ${formatCurrency(previousMetrics.finalMargin)}</p>
        </div>
        <div class="card list-lines">
          <h3>${escapeHtml(selectedName || "No product selected")}</h3>
          <p>Revenue diff ${formatSignedCurrency(currentMetrics.orderRevenue - previousMetrics.orderRevenue)}</p>
          <p>Cost diff ${formatSignedCurrency(currentMetrics.totalCost - previousMetrics.totalCost)}</p>
          <p>Margin diff ${formatSignedCurrency(currentMetrics.finalMargin - previousMetrics.finalMargin)}</p>
        </div>
      </div>
      <div class="grid cards" style="margin-top: 16px;">
        <div class="card chart-card">
          <h3>Channel comparison chart</h3>
          <div class="chart-legend">
            <span><span class="legend-dot" style="background:#2f6f5e;"></span>${escapeHtml(current.monthLabel || "Current")}</span>
            <span><span class="legend-dot" style="background:#af9f89;"></span>${escapeHtml(previous.monthLabel || "Previous")}</span>
          </div>
          ${buildBreakdownChartHtml([
            { label: "Wholesale", current: currentBreakdown.channels.wholesale, previous: previousBreakdown.channels.wholesale },
            { label: "Direct", current: currentBreakdown.channels.direct, previous: previousBreakdown.channels.direct }
          ])}
        </div>
        <div class="card chart-card">
          <h3>Package comparison chart</h3>
          <div class="chart-legend">
            <span><span class="legend-dot" style="background:#2f6f5e;"></span>${escapeHtml(current.monthLabel || "Current")}</span>
            <span><span class="legend-dot" style="background:#af9f89;"></span>${escapeHtml(previous.monthLabel || "Previous")}</span>
          </div>
          ${buildBreakdownChartHtml([
            { label: "Keg", current: currentBreakdown.packages.keg, previous: previousBreakdown.packages.keg },
            { label: "Bottle", current: currentBreakdown.packages.bottle, previous: previousBreakdown.packages.bottle },
            { label: "Can", current: currentBreakdown.packages.can, previous: previousBreakdown.packages.can }
          ])}
        </div>
      </div>
    </section>

    <section class="section">
      <div class="section-header">
        <h2>Channel Breakdown</h2>
        <span class="section-note">Revenue and margin bridge by channel</span>
      </div>
      <div class="grid cards">
        ${buildReportBreakdownHtml("Wholesale", currentBreakdown.channels.wholesale, previousBreakdown.channels.wholesale)}
        ${buildReportBreakdownHtml("Direct", currentBreakdown.channels.direct, previousBreakdown.channels.direct)}
      </div>
    </section>

    <section class="section page-break-before">
      <div class="section-header">
        <h2>Package Breakdown</h2>
        <span class="section-note">Revenue and margin bridge by package type</span>
      </div>
      <div class="grid wide">
        ${buildReportBreakdownHtml("Keg", currentBreakdown.packages.keg, previousBreakdown.packages.keg)}
        ${buildReportBreakdownHtml("Bottle", currentBreakdown.packages.bottle, previousBreakdown.packages.bottle)}
        ${buildReportBreakdownHtml("Can", currentBreakdown.packages.can, previousBreakdown.packages.can)}
      </div>
    </section>

    <div class="footer">
      Generated from the Andong Brewing Planner comparison view for review, printing, and internal sharing.
    </div>
  </div>
</body>
</html>`;
}

function buildCurrentMonthReportHtml(currentState) {
  const summary = computeSummary(currentState);
  const top = [...summary.computedItems]
    .filter((entry) => entry.item.name.trim())
    .sort((left, right) => right.metrics.finalMargin - left.metrics.finalMargin)
    .slice(0, 5);
  const risks = [...summary.computedItems]
    .filter((entry) => entry.item.name.trim() && entry.metrics.finalMargin <= 0)
    .sort((left, right) => left.metrics.finalMargin - right.metrics.finalMargin)
    .slice(0, 5);
  const rankedProducts = [...summary.computedItems]
    .filter((entry) => entry.item.name.trim())
    .sort((left, right) => right.metrics.orderRevenue - left.metrics.orderRevenue)
    .slice(0, 10);
  const generatedAt = new Date().toLocaleString("ko-KR");

  return `<!DOCTYPE html>
<html lang="ko">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${escapeHtml(currentState.monthLabel || "current-month")} Current Report</title>
  <style>
    :root { color-scheme: light; }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      font-family: "Segoe UI", Arial, sans-serif;
      background:
        radial-gradient(circle at top left, rgba(47, 111, 94, 0.12), transparent 24%),
        linear-gradient(180deg, #f7f3ea 0%, #efe7da 100%);
      color: #1f1c16;
    }
    .page {
      width: min(1180px, calc(100% - 40px));
      margin: 24px auto 40px;
    }
    .hero {
      background: linear-gradient(135deg, #173026, #9b5b2e);
      color: #fff8ef;
      border-radius: 28px;
      padding: 28px;
      margin-bottom: 20px;
      box-shadow: 0 18px 40px rgba(33, 79, 67, 0.18);
    }
    .hero h1 { margin: 0 0 8px; font-size: 34px; }
    .hero p { margin: 6px 0; }
    .meta {
      display: flex;
      flex-wrap: wrap;
      gap: 10px;
      margin-top: 16px;
    }
    .pill {
      background: rgba(255,255,255,0.14);
      border: 1px solid rgba(255,255,255,0.18);
      border-radius: 999px;
      padding: 8px 14px;
      font-size: 13px;
    }
    .print-meta {
      display: none;
      margin-bottom: 16px;
      padding-bottom: 10px;
      border-bottom: 1px solid #d8cfbf;
      color: #68776d;
      font-size: 12px;
    }
    .section {
      margin-bottom: 22px;
      page-break-inside: avoid;
    }
    .section.page-break-before {
      page-break-before: always;
      break-before: page;
    }
    .section-header {
      display: flex;
      justify-content: space-between;
      gap: 12px;
      align-items: end;
      margin-bottom: 12px;
    }
    .section-header h2 {
      margin: 0;
      font-size: 22px;
    }
    .section-note {
      color: #68776d;
      font-size: 13px;
    }
    .grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
      gap: 14px;
      margin-bottom: 20px;
    }
    .card {
      background: #fffdf8;
      border: 1px solid #e6d9c7;
      border-radius: 22px;
      padding: 18px;
      box-shadow: 0 12px 28px rgba(59, 38, 18, 0.08);
      page-break-inside: avoid;
    }
    .card h2, .card h3 {
      margin: 0 0 10px;
      font-size: 18px;
    }
    .metric-label {
      display: block;
      font-size: 12px;
      color: #7a634b;
      margin-bottom: 8px;
      text-transform: uppercase;
      letter-spacing: 0.06em;
    }
    .metric-value {
      font-size: 28px;
      font-weight: 700;
    }
    .stack { display: grid; gap: 12px; }
    .list-row {
      padding: 14px 16px;
      border-radius: 16px;
      background: #fbf7ef;
      border: 1px solid #eadfce;
    }
    .list-row strong { display: block; margin-bottom: 6px; }
    .bar-track {
      width: 100%;
      height: 10px;
      background: #eadfce;
      border-radius: 999px;
      overflow: hidden;
      margin-top: 8px;
    }
    .bar-fill {
      height: 100%;
      border-radius: 999px;
      background: linear-gradient(90deg, #c46d2d, #2d6a4f);
    }
    .table-card {
      overflow: hidden;
      padding: 0;
    }
    table {
      width: 100%;
      border-collapse: collapse;
      font-size: 14px;
    }
    th, td {
      padding: 12px 14px;
      border-bottom: 1px solid #eadfce;
      text-align: left;
      vertical-align: top;
    }
    th {
      background: #f7f1e7;
      font-size: 12px;
      letter-spacing: 0.04em;
      text-transform: uppercase;
      color: #6f5a46;
    }
    tr:last-child td { border-bottom: none; }
    .muted {
      color: #68776d;
      font-size: 13px;
    }
    .footer {
      margin-top: 28px;
      padding-top: 12px;
      border-top: 1px solid #d8cfbf;
      color: #68776d;
      font-size: 13px;
    }
    @page { margin: 14mm; }
    @media print {
      body { background: #fff; }
      .page { width: 100%; margin: 0; }
      .hero, .card { box-shadow: none; }
      .hero {
        padding: 0 0 14px;
        margin-bottom: 14px;
        color: #1d2a22;
        background: none;
        border-radius: 0;
        border-bottom: 2px solid #d8cfbf;
      }
      .pill {
        color: #1d2a22;
        background: #fff;
        border-color: #d8cfbf;
      }
      .print-meta { display: block; }
      .section {
        break-inside: avoid;
        page-break-inside: avoid;
        margin-bottom: 18px;
      }
      .section.page-break-before {
        break-before: page;
        page-break-before: always;
      }
      .bar-fill {
        print-color-adjust: exact;
        -webkit-print-color-adjust: exact;
      }
      .footer {
        margin-top: 18px;
        font-size: 11px;
      }
    }
    @media (max-width: 900px) {
      .section-header { display: block; }
      table, thead, tbody, tr, th, td { display: block; }
      thead { display: none; }
      td {
        padding: 10px 14px;
        border-bottom: 1px solid #eadfce;
      }
    }
  </style>
</head>
<body>
  <div class="page">
    <section class="hero">
      <p>Andong Brewing Planner</p>
      <h1>${escapeHtml(currentState.monthLabel || "-")} 현재 월 운영 리포트</h1>
      <p>${escapeHtml(currentState.clientName || "안동맥주")} 기준으로 브라우저에서 저장한 현재 월 리포트입니다.</p>
      <div class="meta">
        <span class="pill">월: ${escapeHtml(currentState.monthLabel || "-")}</span>
        <span class="pill">거래처: ${escapeHtml(currentState.clientName || "-")}</span>
        <span class="pill">품목 수: ${formatInteger(summary.totalProducts)}</span>
        <span class="pill">생성 시각: ${escapeHtml(generatedAt)}</span>
      </div>
    </section>

    <div class="print-meta">
      <strong>Print note:</strong> 이 리포트는 현재 월 운영 결과를 PDF 저장과 인쇄 검토에 맞게 정리한 문서입니다. 월 ${escapeHtml(currentState.monthLabel || "-")} / 거래처 ${escapeHtml(currentState.clientName || "-")}.
    </div>

    <section class="section">
      <div class="section-header">
        <h2>Executive Summary</h2>
        <span class="section-note">현재 월 핵심 수치 요약</span>
      </div>
      <div class="grid">
      <article class="card"><span class="metric-label">Revenue</span><div class="metric-value">${formatCurrency(summary.totalRevenue)}</div></article>
      <article class="card"><span class="metric-label">Cost</span><div class="metric-value">${formatCurrency(summary.totalCost)}</div></article>
      <article class="card"><span class="metric-label">Margin</span><div class="metric-value">${formatCurrency(summary.totalMargin)}</div></article>
      <article class="card"><span class="metric-label">Products</span><div class="metric-value">${formatInteger(summary.totalProducts)}</div></article>
      </div>
    </section>

    <section class="section">
      <div class="section-header">
        <h2>Top And Risk Items</h2>
        <span class="section-note">성과와 주의 대상을 한 번에 확인</span>
      </div>
      <div class="grid">
      <article class="card">
        <h2>상위 마진 품목</h2>
        <div class="stack">
          ${top.length ? top.map(({ item, metrics }) => `<div class="list-row"><strong>${escapeHtml(item.name)}</strong><span>마진 ${formatCurrency(metrics.finalMargin)} / 매출 ${formatCurrency(metrics.orderRevenue)}</span></div>`).join("") : "<div class=\"list-row\">표시할 품목이 없습니다.</div>"}
        </div>
      </article>

      <article class="card">
        <h2>주의 품목</h2>
        <div class="stack">
          ${risks.length ? risks.map(({ item, metrics }) => `<div class="list-row"><strong>${escapeHtml(item.name)}</strong><span>마진 ${formatCurrency(metrics.finalMargin)} / 원가 ${formatCurrency(metrics.totalCost)}</span></div>`).join("") : "<div class=\"list-row\">손실 품목이 없습니다.</div>"}
        </div>
      </article>
      </div>
    </section>

    <section class="section">
      <div class="section-header">
        <h2>Mix Analysis</h2>
        <span class="section-note">채널 및 패키지별 매출 비중</span>
      </div>
      <div class="grid">
      <article class="card">
        <h3>채널별 매출 비중</h3>
        ${renderStandaloneBars(summary.revenueByChannel, CHANNEL_LABELS)}
      </article>
      <article class="card">
        <h3>패키지별 매출 비중</h3>
        ${renderStandaloneBars(summary.revenueByPackage, PACKAGE_LABELS)}
      </article>
      </div>
    </section>

    <section class="section page-break-before">
      <div class="section-header">
        <h2>Revenue Leaderboard</h2>
        <span class="section-note">현재 월 기준 매출 상위 품목</span>
      </div>
      <article class="card table-card">
        <table>
          <thead>
            <tr>
              <th>품목</th>
              <th>생산량</th>
              <th>매출</th>
              <th>원가</th>
              <th>마진</th>
              <th>비고</th>
            </tr>
          </thead>
          <tbody>
            ${rankedProducts.map(({ item, metrics }) => `
              <tr>
                <td><strong>${escapeHtml(item.name)}</strong></td>
                <td>${formatInteger(metrics.production.keg)}/${formatInteger(metrics.production.bottle)}/${formatInteger(metrics.production.can)}</td>
                <td>${formatCurrency(metrics.orderRevenue)}</td>
                <td>${formatCurrency(metrics.totalCost)}</td>
                <td>${formatCurrency(metrics.finalMargin)}</td>
                <td class="muted">${escapeHtml(item.note || "-")}</td>
              </tr>
            `).join("")}
          </tbody>
        </table>
      </article>
    </section>

    <div class="footer">
      Generated from the Andong Brewing Planner current-month view for review, printing, and internal sharing.
    </div>
  </div>
</body>
</html>`;
}

function buildReportBreakdownHtml(label, current, previous) {
  const currentPrice = current.qty > 0 ? current.revenue / current.qty : 0;
  const previousPrice = previous.qty > 0 ? previous.revenue / previous.qty : 0;
  const currentUnitCost = current.qty > 0 ? current.cost / current.qty : 0;
  const previousUnitCost = previous.qty > 0 ? previous.cost / previous.qty : 0;
  const quantityEffect = (current.qty - previous.qty) * previousPrice;
  const priceEffect = (currentPrice - previousPrice) * current.qty;
  const marginQtyEffect = (current.qty - previous.qty) * (previousPrice - previousUnitCost);
  const marginPriceEffect = (currentPrice - previousPrice) * current.qty;
  const marginCostEffect = (previousUnitCost - currentUnitCost) * current.qty;

  return `<div class="card">
    <h3>${escapeHtml(label)}</h3>
    <p>Qty ${formatInteger(current.qty)} vs ${formatInteger(previous.qty)} (${formatSignedInteger(current.qty - previous.qty)})</p>
    <p>Unit price ${formatCurrency(currentPrice)} vs ${formatCurrency(previousPrice)} (${formatSignedCurrency(currentPrice - previousPrice)})</p>
    <p>Unit cost ${formatCurrency(currentUnitCost)} vs ${formatCurrency(previousUnitCost)} (${formatSignedCurrency(currentUnitCost - previousUnitCost)})</p>
    <p>Qty effect ${formatSignedCurrency(quantityEffect)}</p>
    <p>Price effect ${formatSignedCurrency(priceEffect)}</p>
    <p>Margin qty effect ${formatSignedCurrency(marginQtyEffect)}</p>
    <p>Margin price effect ${formatSignedCurrency(marginPriceEffect)}</p>
    <p>Margin cost effect ${formatSignedCurrency(marginCostEffect)}</p>
    <p>Revenue ${formatCurrency(current.revenue)} vs ${formatCurrency(previous.revenue)} (${formatSignedCurrency(current.revenue - previous.revenue)})</p>
    <p>Cost ${formatCurrency(current.cost)} vs ${formatCurrency(previous.cost)} (${formatSignedCurrency(current.cost - previous.cost)})</p>
    <p>Margin ${formatCurrency(current.margin)} vs ${formatCurrency(previous.margin)} (${formatSignedCurrency(current.margin - previous.margin)})</p>
  </div>`;
}

function buildMetricComparisonChartHtml(currentEntry, previousEntry, currentSummary, previousSummary) {
  const rows = [
    {
      label: "Revenue",
      currentValue: currentSummary.totalRevenue,
      previousValue: previousSummary.totalRevenue
    },
    {
      label: "Cost",
      currentValue: currentSummary.totalCost,
      previousValue: previousSummary.totalCost
    },
    {
      label: "Margin",
      currentValue: currentSummary.totalMargin,
      previousValue: previousSummary.totalMargin
    }
  ];
  const max = Math.max(...rows.flatMap((row) => [Math.abs(row.currentValue), Math.abs(row.previousValue)]), 1);

  return `<div class="chart-stack">
    ${rows.map((row) => renderComparisonChartRow(row.label, row.currentValue, row.previousValue, max, currentEntry.monthLabel || "Current", previousEntry.monthLabel || "Previous")).join("")}
  </div>`;
}

function buildBreakdownChartHtml(rows) {
  const max = Math.max(...rows.flatMap((row) => [Math.abs(row.current.revenue), Math.abs(row.previous.revenue)]), 1);
  return `<div class="chart-stack">
    ${rows.map((row) => renderComparisonChartRow(row.label, row.current.revenue, row.previous.revenue, max, "Current revenue", "Previous revenue")).join("")}
  </div>`;
}

function renderComparisonChartRow(label, currentValue, previousValue, maxValue, currentLabel, previousLabel) {
  const currentWidth = Math.max(2, (Math.abs(currentValue) / maxValue) * 100);
  const previousWidth = Math.max(2, (Math.abs(previousValue) / maxValue) * 100);
  return `<div class="chart-row">
    <div class="chart-head">
      <strong>${escapeHtml(label)}</strong>
      <span class="muted">${escapeHtml(currentLabel)} ${formatCurrency(currentValue)} / ${escapeHtml(previousLabel)} ${formatCurrency(previousValue)}</span>
    </div>
    <div class="chart-track">
      <div class="chart-bar current" style="width:${currentWidth}%"></div>
      <div class="chart-bar previous" style="width:${previousWidth}%"></div>
    </div>
  </div>`;
}

function renderStandaloneBars(values, labels) {
  const entries = Object.entries(values);
  const maxValue = Math.max(...entries.map(([, value]) => Math.abs(value)), 1);
  return entries.map(([key, value]) => `
    <div class="list-row">
      <strong>${escapeHtml(labels[key] || key)}</strong>
      <span>${formatCurrency(value)}</span>
      <div class="bar-track">
        <div class="bar-fill" style="width:${(Math.abs(value) / maxValue) * 100}%"></div>
      </div>
    </div>
  `).join("");
}

function buildDownloadBaseName(suffix, extension) {
  const month = (state.monthLabel || "month").replace(/[^0-9A-Za-z_-]+/g, "-");
  const client = (state.clientName || "brew").replace(/[^0-9A-Za-z가-힣_-]+/g, "-");
  const safeSuffix = suffix.replace(/[^0-9A-Za-z_-]+/g, "-");
  return `${client}-${month}-${safeSuffix}.${extension}`;
}

function triggerDownload(blob, filename) {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  URL.revokeObjectURL(url);
}

function importJson(event) {
  const [file] = event.target.files;
  if (!file) return;

  const reader = new FileReader();
  reader.onload = () => {
    try {
      const parsed = JSON.parse(reader.result);
      if (parsed?.kind === "andong-brewing-browser-backup") {
        restoreBrowserBackup(parsed, file.name);
      } else {
        state = normalizeImportedState(parsed);
        saveImportedDataset(parsed, {
          label: "Browser JSON import",
          sourceFileName: file.name,
          sourceKind: "browser-json"
        });
      }
      render();
    } catch {
      window.alert("Failed to read the JSON file.");
    }
  };
  reader.readAsText(file, "utf-8");
  event.target.value = "";
}

function restoreBrowserBackup(backupPackage, sourceFileName) {
  const restoredHistory = Array.isArray(backupPackage.browserImportHistory)
    ? backupPackage.browserImportHistory.map((entry) => sanitizeImportEntry(entry)).filter(Boolean)
    : [];
  const restoredLatest = backupPackage.browserLatestImport ? sanitizeImportEntry(backupPackage.browserLatestImport) : null;
  const restoredState = backupPackage.currentState || backupPackage.payload || {};

  if (!restoredState || !Array.isArray(restoredState.items)) {
    throw new Error("Backup package does not include a valid state.");
  }

  persistBrowserImportHistory(restoredHistory);
  if (restoredLatest) {
    persistBrowserLatestImport(restoredLatest);
  } else {
    localStorage.removeItem(LATEST_IMPORT_STORAGE_KEY);
  }

  state = normalizeImportedState(restoredState);
  saveImportedDataset(restoredState, {
    label: "Browser backup restore",
    sourceFileName,
    sourceKind: "browser-restore"
  });
}

async function importXlsx(event) {
  const [file] = event.target.files;
  if (!file) return;

  try {
    if (!window.AndongBrewingXlsxImport?.importWorkbookFile) {
      throw new Error("XLSX import helper is not available.");
    }

    const importedState = await window.AndongBrewingXlsxImport.importWorkbookFile(file);
    state = normalizeImportedState(importedState);
    saveImportedDataset(importedState, {
      label: "Browser XLSX import",
      sourceFileName: file.name,
      sourceKind: "browser-xlsx"
    });
    searchQuery = "";
    render();
  } catch (error) {
    window.alert(`Failed to import XLSX: ${error.message}`);
  } finally {
    event.target.value = "";
  }
}

function formatCurrency(value) {
  return new Intl.NumberFormat("ko-KR", {
    style: "currency",
    currency: "KRW",
    maximumFractionDigits: 0
  }).format(value);
}

function formatSignedCurrency(value) {
  const prefix = value > 0 ? "+" : value < 0 ? "-" : "";
  return `${prefix}${formatCurrency(Math.abs(value))}`;
}

function formatSignedInteger(value) {
  const prefix = value > 0 ? "+" : value < 0 ? "-" : "";
  return `${prefix}${formatInteger(Math.abs(value))}`;
}

function formatInteger(value) {
  return new Intl.NumberFormat("ko-KR", { maximumFractionDigits: 0 }).format(value);
}

function formatTimestamp(value) {
  if (!value) return "-";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : date.toLocaleString("ko-KR");
}

function escapeAttribute(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll('"', "&quot;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
}

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
}
