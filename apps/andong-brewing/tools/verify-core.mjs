import fs from "node:fs/promises";
import path from "node:path";
import vm from "node:vm";

const root = process.cwd();
const coreSource = await fs.readFile(path.join(root, "apps", "andong-brewing", "core.js"), "utf8");
const sampleSource = await fs.readFile(path.join(root, "apps", "andong-brewing", "sample-data.js"), "utf8");
const latestImportSource = await fs.readFile(path.join(root, "apps", "andong-brewing", "imports", "latest-import.js"), "utf8");

const context = vm.createContext({
  console,
  globalThis: {},
  window: {}
});
context.globalThis = context;
context.window = context;

vm.runInContext(coreSource, context);
vm.runInContext(sampleSource, context);
vm.runInContext(latestImportSource, context);

const { AndongBrewingCore, ANDONG_BREWING_SAMPLE, ANDONG_BREWING_LATEST_IMPORT } = context;

function assert(condition, message) {
  if (!condition) {
    throw new Error(message);
  }
}

const sampleState = AndongBrewingCore.normalizeImportedState(ANDONG_BREWING_SAMPLE);
const sampleSummary = AndongBrewingCore.computeSummary(sampleState);
assert(sampleSummary.totalProducts === 9, "샘플 품목 수가 9개여야 합니다.");
assert(sampleSummary.totalRevenue > 0, "샘플 총매출은 0보다 커야 합니다.");
assert(sampleSummary.packageSummary.can > 0, "샘플 캔 생산합이 있어야 합니다.");

const latestState = AndongBrewingCore.normalizeImportedState(ANDONG_BREWING_LATEST_IMPORT.payload);
const latestSummary = AndongBrewingCore.computeSummary(latestState);
assert(ANDONG_BREWING_LATEST_IMPORT.monthLabel === "2025-09", "최신 변환본 월이 2025-09여야 합니다.");
assert(ANDONG_BREWING_LATEST_IMPORT.itemCount === latestState.items.length, "최신 변환본 itemCount가 실제 아이템 수와 일치해야 합니다.");
assert(Boolean(ANDONG_BREWING_LATEST_IMPORT.importMeta), "최신 변환본 importMeta가 있어야 합니다.");
assert(latestSummary.totalProducts === latestState.items.length, "최신 변환본 요약 품목 수가 일치해야 합니다.");

console.log(JSON.stringify({
  ok: true,
  sample: {
    totalProducts: sampleSummary.totalProducts,
    totalRevenue: sampleSummary.totalRevenue,
    totalMargin: sampleSummary.totalMargin
  },
  latest: {
    monthLabel: ANDONG_BREWING_LATEST_IMPORT.monthLabel,
    itemCount: ANDONG_BREWING_LATEST_IMPORT.itemCount,
    sourceFileName: ANDONG_BREWING_LATEST_IMPORT.sourceFileName
  }
}, null, 2));
