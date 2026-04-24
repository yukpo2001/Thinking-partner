import http from "node:http";
import fs from "node:fs/promises";
import { existsSync } from "node:fs";
import path from "node:path";
import { chromium } from "playwright";

const root = process.cwd();
const appDir = path.join(root, "apps", "andong-brewing");
const sampleWorkbookPath = path.join(root, ".tmp", "2025-brew-summary-09.xlsx");
const host = "127.0.0.1";
const port = 41731;

function contentType(filePath) {
  if (filePath.endsWith(".html")) return "text/html; charset=utf-8";
  if (filePath.endsWith(".js")) return "application/javascript; charset=utf-8";
  if (filePath.endsWith(".css")) return "text/css; charset=utf-8";
  if (filePath.endsWith(".json")) return "application/json; charset=utf-8";
  return "text/plain; charset=utf-8";
}

function resolveBrowserExecutable() {
  const candidates = [
    "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
    "C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe",
    "C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe",
    "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe"
  ];
  return candidates.find((candidate) => existsSync(candidate));
}

const server = http.createServer(async (req, res) => {
  try {
    const rawPath = req.url === "/" ? "/index.html" : req.url;
    const safePath = path.normalize(decodeURIComponent(rawPath)).replace(/^(\.\.[/\\])+/, "");
    const targetPath = path.join(appDir, safePath);
    const body = await fs.readFile(targetPath);
    res.writeHead(200, { "Content-Type": contentType(targetPath) });
    res.end(body);
  } catch {
    res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
    res.end("Not found");
  }
});

await new Promise((resolve) => server.listen(port, host, resolve));

const executablePath = resolveBrowserExecutable();
if (!executablePath) {
  throw new Error("No local Chrome or Edge executable found.");
}

const browser = await chromium.launch({
  headless: true,
  executablePath
});
const page = await browser.newPage({ viewport: { width: 1600, height: 1200 } });

try {
  await page.goto(`http://${host}:${port}/index.html`, { waitUntil: "networkidle" });

  await page.locator("h1").waitFor();
  await page.locator("#monthLabel").waitFor();
  await page.locator("#latestImportPanel").waitFor();
  await page.locator("#historySummaryPanel").waitFor();
  await page.locator("#historyComparePanel").waitFor();
  await page.locator("#comparisonCurrentMonth").waitFor();
  await page.locator("#comparisonPreviousMonth").waitFor();
  await page.locator("#xlsxImportInput").waitFor();
  await page.locator("#productRevenueDeltaPanel").waitFor();
  await page.locator("#productMarginDeltaPanel").waitFor();
  await page.locator("#productCompareDetailPanel").waitFor();
  await page.locator("#saveBrowserBackupButton").waitFor();
  await page.locator("#exportCurrentReportButton").waitFor();
  await page.locator("#printCurrentReportButton").waitFor();
  await page.locator("#exportComparisonReportButton").waitFor();
  await page.locator("#printComparisonReportButton").waitFor();
  await page.locator("#togglePinnedHistoryFilterButton").waitFor();
  await page.locator("#clearBrowserHistoryButton").waitFor();

  await page.locator("#clientName").fill("테스트 거래처");
  await page.locator("#monthLabel").fill("2024-01");
  await page.locator("#xlsxImportInput").setInputFiles(sampleWorkbookPath);
  await page.waitForTimeout(600);

  const latestPanelAfterUpload = await page.locator("#latestImportPanel").innerText();
  if (!latestPanelAfterUpload.includes("Browser XLSX import")) {
    throw new Error("Latest import panel did not switch to the browser XLSX import entry.");
  }

  const importHistoryText = await page.locator("#importHistoryPanel").innerText();
  if (!importHistoryText.includes("Browser XLSX import")) {
    throw new Error("Import history panel does not include the browser XLSX import entry.");
  }

  const latestPanelText = await page.locator("#latestImportPanel").innerText();
  if (!latestPanelText.includes("2025-09")) {
    throw new Error("Latest import panel does not include 2025-09.");
  }

  const historySummaryText = await page.locator("#historySummaryPanel").innerText();
  if (!historySummaryText.includes("2025-09")) {
    throw new Error("History summary panel does not include 2025-09.");
  }

  const historyCompareText = await page.locator("#historyComparePanel").innerText();
  if (!historyCompareText.includes("2025-09") || !historyCompareText.includes("2025-08")) {
    throw new Error("History compare panel does not include both 2025-09 and 2025-08.");
  }

  const comparisonCurrentValue = await page.locator("#comparisonCurrentMonth").inputValue();
  const comparisonPreviousValue = await page.locator("#comparisonPreviousMonth").inputValue();
  if (!comparisonCurrentValue.includes("2025-09") || !comparisonPreviousValue.includes("2025-08")) {
    throw new Error("Comparison selectors did not initialize with expected months.");
  }

  const productRevenueDeltaText = await page.locator("#productRevenueDeltaPanel").innerText();
  if (!productRevenueDeltaText.includes("극야")) {
    throw new Error("Product revenue delta panel does not include expected product names.");
  }

  const productMarginDeltaText = await page.locator("#productMarginDeltaPanel").innerText();
  if (!productMarginDeltaText.includes("극야")) {
    throw new Error("Product margin delta panel does not include expected product names.");
  }

  await page.locator("[data-compare-product]").first().click();
  await page.waitForTimeout(200);

  const productCompareDetailText = await page.locator("#productCompareDetailPanel").innerText();
  if (!productCompareDetailText.includes("2025-09") || !productCompareDetailText.includes("2025-08")) {
    throw new Error("Product compare detail panel does not include both months.");
  }
  if (!productCompareDetailText.includes("Wholesale") || !productCompareDetailText.includes("Direct")) {
    throw new Error("Product compare detail panel does not include channel breakdown.");
  }
  if (!productCompareDetailText.includes("Keg") || !productCompareDetailText.includes("Bottle") || !productCompareDetailText.includes("Can")) {
    throw new Error("Product compare detail panel does not include package breakdown.");
  }
  if (!productCompareDetailText.includes("Unit price")) {
    throw new Error("Product compare detail panel does not include unit price comparison.");
  }
  if (!productCompareDetailText.includes("Qty effect") || !productCompareDetailText.includes("Price effect")) {
    throw new Error("Product compare detail panel does not include revenue decomposition.");
  }
  if (!productCompareDetailText.includes("Unit cost") || !productCompareDetailText.includes("Margin cost effect")) {
    throw new Error("Product compare detail panel does not include margin decomposition.");
  }

  await page.locator("#exportComparisonReportButton").click();
  await page.waitForTimeout(200);

  await page.locator("#comparisonCurrentMonth").selectOption({ index: 1 });
  await page.locator("#comparisonPreviousMonth").selectOption({ index: 0 });
  await page.waitForTimeout(200);

  const swappedHistoryCompareText = await page.locator("#historyComparePanel").innerText();
  if (!swappedHistoryCompareText.includes("2025-08") || !swappedHistoryCompareText.includes("2025-09")) {
    throw new Error("History compare panel did not update after changing comparison months.");
  }

  const loadLatestButton = page.locator("#latestImportPanel button").first();
  await loadLatestButton.click();
  await page.waitForTimeout(300);

  const monthValue = await page.locator("#monthLabel").inputValue();
  if (monthValue !== "2025-09") {
    throw new Error(`Unexpected month value: ${monthValue}`);
  }

  const clientValue = await page.locator("#clientName").inputValue();
  if (clientValue !== "안동맥주") {
    throw new Error(`Unexpected client value: ${clientValue}`);
  }

  const rowCount = await page.locator("#itemsBody tr").count();
  if (rowCount !== 9) {
    throw new Error(`Unexpected rendered row count: ${rowCount}`);
  }

  const backupDownload = page.waitForEvent("download");
  await page.locator("#saveBrowserBackupButton").click();
  const backupFile = await backupDownload;
  const backupPath = path.join(root, ".tmp", "andong-brewing-browser-backup.json");
  await backupFile.saveAs(backupPath);

  const currentReportDownload = page.waitForEvent("download");
  await page.locator("#exportCurrentReportButton").click();
  const currentReportFile = await currentReportDownload;

  await page.locator("#pin-history-0").click();
  await page.waitForTimeout(150);
  const importHistoryPinnedText = await page.locator("#importHistoryPanel").innerText();
  if (!importHistoryPinnedText.includes("Pinned")) {
    throw new Error("Pinned status was not shown after pinning the browser history entry.");
  }

  await page.locator("#togglePinnedHistoryFilterButton").click();
  await page.waitForTimeout(150);
  const importHistoryPinnedOnlyText = await page.locator("#importHistoryPanel").innerText();
  if (!importHistoryPinnedOnlyText.includes("Browser XLSX import") || importHistoryPinnedOnlyText.includes("2025 양조 정리합 8월")) {
    throw new Error("Pinned-only history filter did not isolate the pinned browser item.");
  }

  await page.locator("#togglePinnedHistoryFilterButton").click();
  await page.waitForTimeout(150);
  const importHistoryAfterFilterReset = await page.locator("#importHistoryPanel").innerText();
  if (!importHistoryAfterFilterReset.includes("2025 양조 정리합 8월")) {
    throw new Error("History filter reset did not restore the full history list.");
  }

  await page.locator("#clearBrowserHistoryButton").click();
  await page.waitForTimeout(200);
  const importHistoryAfterClear = await page.locator("#importHistoryPanel").innerText();
  if (!importHistoryAfterClear.includes("Browser XLSX import")) {
    throw new Error("Pinned browser history entry should remain after clearing unpinned history.");
  }
  if (!importHistoryAfterClear.includes("Pinned")) {
    throw new Error("Pinned browser history entry lost its pinned state after clearing.");
  }

  await page.locator("#pin-history-0").click();
  await page.waitForTimeout(150);
  await page.locator("#delete-history-0").click();
  await page.waitForTimeout(150);
  const importHistoryAfterDelete = await page.locator("#importHistoryPanel").innerText();
  if (importHistoryAfterDelete.includes("Browser XLSX import")) {
    throw new Error("Unpinned browser history entry was not deleted.");
  }

  await page.locator("#importInput").setInputFiles(backupPath);
  await page.waitForTimeout(400);

  const importHistoryAfterRestore = await page.locator("#importHistoryPanel").innerText();
  if (!importHistoryAfterRestore.includes("Browser backup restore")) {
    throw new Error("Backup restore entry was not added after importing the backup JSON.");
  }
  if (!importHistoryAfterRestore.includes("2025-brew-summary-09.xlsx")) {
    throw new Error("Browser import history was not restored from backup.");
  }

  const screenshotPath = path.join(root, ".tmp", "andong-brewing-smoke.png");
  await page.screenshot({ path: screenshotPath, fullPage: true });

  console.log(JSON.stringify({
    ok: true,
    browser: executablePath,
    monthValue,
    clientValue,
    rowCount,
    comparisonCurrentValue,
    comparisonPreviousValue,
    latestPanelAfterUpload,
    importHistoryText,
    importHistoryPinnedText,
    importHistoryPinnedOnlyText,
    importHistoryAfterFilterReset,
    importHistoryAfterClear,
    importHistoryAfterDelete,
    importHistoryAfterRestore,
    backupDownloadName: await backupFile.suggestedFilename(),
    currentReportDownloadName: await currentReportFile.suggestedFilename(),
    historySummaryText,
    historyCompareText,
    swappedHistoryCompareText,
    productRevenueDeltaText,
    productMarginDeltaText,
    productCompareDetailText,
    screenshotPath
  }, null, 2));
} finally {
  await browser.close();
  await new Promise((resolve) => server.close(resolve));
}
