import http from "node:http";
import fs from "node:fs/promises";
import { existsSync } from "node:fs";
import path from "node:path";
import { chromium } from "playwright";

const root = process.cwd();
const appDir = path.join(root, "apps", "andong-brewing");
const host = "127.0.0.1";
const port = 41732;
const outputPath = process.argv[2]
  ? path.resolve(process.argv[2])
  : path.join(root, ".tmp", "andong-brewing-comparison-report.pdf");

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
  await page.locator("#historyComparePanel").waitFor();
  await page.locator("#productRevenueDeltaPanel").waitFor();
  await page.locator("#exportComparisonReportButton").waitFor();
  await page.locator("#comparisonCurrentMonth").waitFor();
  await page.locator("#comparisonPreviousMonth").waitFor();

  const comparisonOptionCount = await page.locator("#comparisonCurrentMonth option").count();
  if (comparisonOptionCount >= 2) {
    await page.locator("#comparisonCurrentMonth").selectOption({ index: 0 });
    await page.locator("#comparisonPreviousMonth").selectOption({ index: 1 });
    await page.waitForTimeout(200);
  }

  if (await page.locator("[data-compare-product]").count()) {
    await page.locator("[data-compare-product]").first().click();
    await page.waitForTimeout(200);
  }

  const report = await page.evaluate(() => {
    const result = window.getComparisonReportDocument ? window.getComparisonReportDocument() : null;
    if (!result) return null;
    return {
      html: result.html,
      currentMonth: result.comparison?.current?.monthLabel || "current",
      previousMonth: result.comparison?.previous?.monthLabel || "previous",
      selectedProduct: window.selectedComparedProduct || ""
    };
  });

  if (!report?.html) {
    throw new Error("Comparison report HTML was not generated.");
  }

  const reportPage = await browser.newPage();
  await reportPage.setContent(report.html, { waitUntil: "load" });
  await reportPage.pdf({
    path: outputPath,
    format: "A4",
    printBackground: true,
    margin: { top: "10mm", right: "10mm", bottom: "10mm", left: "10mm" }
  });
  await reportPage.close();

  console.log(JSON.stringify({
    ok: true,
    browser: executablePath,
    outputPath,
    currentMonth: report.currentMonth,
    previousMonth: report.previousMonth,
    selectedProduct: report.selectedProduct
  }, null, 2));
} finally {
  await browser.close();
  await new Promise((resolve) => server.close(resolve));
}
