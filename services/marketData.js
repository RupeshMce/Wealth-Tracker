(function () {
  function normalizeSymbol(stock) {
    const raw = String(stock.symbol || "").trim().toUpperCase();
    if (!raw) return "";
    if (raw.endsWith(".NS") || raw.endsWith(".BO")) return raw;
    return stock.exchange === "BSE" ? `${raw}.BO` : raw;
  }

  async function refreshIndianStockPrices(stocks) {
    const settings = WealthOS.format.getSettings();
    if (settings.priceSource === "manual") {
      return { updated: 0, failed: stocks.length, message: "Price source is manual. Enable API price refresh in Settings." };
    }
    if (!navigator.onLine) {
      return { updated: 0, failed: stocks.length, message: "Offline mode: keeping manual or last fetched prices." };
    }

    const candidates = stocks.filter(stock => normalizeSymbol(stock));
    if (!candidates.length) return { updated: 0, failed: 0, message: "No stock symbols available to refresh." };

    try {
      const baseUrl = String(settings.marketApiUrl || "https://nse-api-ruby.vercel.app").replace(/\/$/, "");
      const symbols = candidates.map(normalizeSymbol).join(",");
      const response = await fetch(`${baseUrl}/stock/list?symbols=${encodeURIComponent(symbols)}&res=num`, { cache: "no-store" });
      if (!response.ok) throw new Error(`Price API returned ${response.status}`);
      const payload = await response.json();
      const apiRows = Array.isArray(payload.stocks) ? payload.stocks : payload.data ? [payload] : [];
      const bySymbol = {};
      apiRows.forEach(row => {
        const symbol = String(row.symbol || row.ticker || "").replace(/\.(NS|BO)$/i, "").toUpperCase();
        if (symbol) bySymbol[symbol] = row.data || row;
      });

      let updated = 0;
      const failedSymbols = [];
      for (const stock of candidates) {
        const plain = String(stock.symbol || "").replace(/\.(NS|BO)$/i, "").toUpperCase();
        const quote = bySymbol[plain];
        const price = Number(quote?.last_price ?? quote?.lastPrice ?? quote?.regularMarketPrice ?? quote?.price);
        if (!Number.isFinite(price) || price <= 0) {
          failedSymbols.push(stock.symbol);
          continue;
        }
        await WealthOS.db.update("stocks", stock.id, {
          currentPrice: price,
          priceSource: settings.priceSource,
          lastPriceFetchedAt: new Date().toISOString(),
          lastPriceChange: Number(quote.change || 0),
          lastPriceChangePct: Number(quote.percent_change || quote.percentChange || 0)
        });
        updated++;
      }
      return {
        updated,
        failed: failedSymbols.length,
        message: updated ? `Updated ${updated} stock price${updated === 1 ? "" : "s"}.` : "No prices were available from the API."
      };
    } catch (error) {
      console.error(error);
      return { updated: 0, failed: candidates.length, message: "Price refresh failed. Manual and last fetched prices are unchanged." };
    }
  }

  window.WealthOS = window.WealthOS || {};
  window.WealthOS.marketData = { refreshIndianStockPrices };
})();
