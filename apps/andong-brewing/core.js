(function attachCore(globalScope) {
  const PACKAGE_KEYS = ["keg", "bottle", "can"];
  const CHANNEL_KEYS = ["wholesale", "direct"];

  function createEmptyItem(name = "") {
    return {
      id: `item-${Math.random().toString(36).slice(2, 10)}`,
      name,
      batchSize: "",
      costs: { keg: 0, bottle: 0, can: 0 },
      prices: {
        wholesale: { keg: 0, bottle: 0, can: 0 },
        direct: { keg: 0, bottle: 0, can: 0 }
      },
      orders: {
        wholesale: { keg: 0, bottle: 0, can: 0 },
        direct: { keg: 0, bottle: 0, can: 0 }
      },
      note: ""
    };
  }

  function normalizeImportedState(nextState = {}) {
    const safeState = {
      clientName: nextState.clientName || "안동맥주",
      monthLabel: nextState.monthLabel || "",
      items: Array.isArray(nextState.items) ? nextState.items : []
    };

    safeState.items = safeState.items.map((item) => ({
      ...createEmptyItem(item.name || ""),
      ...item,
      id: item.id || `item-${Math.random().toString(36).slice(2, 10)}`
    }));

    return safeState;
  }

  function computeItem(item) {
    const production = {
      keg: item.orders.wholesale.keg + item.orders.direct.keg,
      bottle: item.orders.wholesale.bottle + item.orders.direct.bottle,
      can: item.orders.wholesale.can + item.orders.direct.can
    };

    const totalCost =
      production.keg * item.costs.keg +
      production.bottle * item.costs.bottle +
      production.can * item.costs.can;

    let orderRevenue = 0;
    let packageMargin = 0;
    for (const channel of CHANNEL_KEYS) {
      for (const pkg of PACKAGE_KEYS) {
        const qty = item.orders[channel][pkg];
        const price = item.prices[channel][pkg];
        const cost = item.costs[pkg];
        orderRevenue += qty * price;
        packageMargin += qty * Math.max(0, price - cost);
      }
    }

    return {
      production,
      totalCost,
      orderRevenue,
      packageMargin,
      finalMargin: orderRevenue - totalCost
    };
  }

  function computeSummary(state) {
    const computedItems = state.items.map((item) => ({
      item,
      metrics: computeItem(item)
    }));

    const packageSummary = computedItems.reduce(
      (accumulator, entry) => {
        accumulator.keg += entry.metrics.production.keg;
        accumulator.bottle += entry.metrics.production.bottle;
        accumulator.can += entry.metrics.production.can;
        return accumulator;
      },
      { keg: 0, bottle: 0, can: 0 }
    );

    const revenueByChannel = { wholesale: 0, direct: 0 };
    const revenueByPackage = { keg: 0, bottle: 0, can: 0 };

    for (const { item } of computedItems) {
      for (const channel of CHANNEL_KEYS) {
        for (const pkg of PACKAGE_KEYS) {
          const revenue = item.orders[channel][pkg] * item.prices[channel][pkg];
          revenueByChannel[channel] += revenue;
          revenueByPackage[pkg] += revenue;
        }
      }
    }

    return {
      computedItems,
      totalProducts: computedItems.filter((entry) => entry.item.name.trim()).length,
      totalRevenue: computedItems.reduce((sum, entry) => sum + entry.metrics.orderRevenue, 0),
      totalCost: computedItems.reduce((sum, entry) => sum + entry.metrics.totalCost, 0),
      totalMargin: computedItems.reduce((sum, entry) => sum + entry.metrics.finalMargin, 0),
      packageSummary,
      revenueByChannel,
      revenueByPackage
    };
  }

  globalScope.AndongBrewingCore = {
    PACKAGE_KEYS,
    CHANNEL_KEYS,
    createEmptyItem,
    normalizeImportedState,
    computeItem,
    computeSummary
  };
})(typeof window !== "undefined" ? window : globalThis);
