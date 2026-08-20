'use strict';

/*
 * GET /api/market-overview[?symbol=FBTC]
 * Reshapes Yahoo's FBTC quote into the same envelope the dashboard's
 * loadMarketOverview() already consumes from the shared feed:
 *   { market_data: { FBTC: { last, bid, ask, spread_bps, change_pct } },
 *     etf_nav: {}, timestamp }
 * FBTC is not carried by the shared market-overview API, so this stands in.
 * Yahoo's chart meta has no bid/ask — left null; the front end derives a tight
 * bid/ask around `last`. etf_nav is empty (no live btc_per_share feed); the
 * dashboard falls back to config.etf.btcPerShare.
 */

const { fetchYahooMeta } = require('../shared/yahoo');

module.exports = async function (context, req) {
  const symbol = ((req.query && req.query.symbol) || 'FBTC').toUpperCase();
  try {
    const meta = await fetchYahooMeta(symbol);
    const last = Number(meta.regularMarketPrice);
    const prevClose = Number(meta.chartPreviousClose);
    const changePct = Number.isFinite(prevClose) && prevClose > 0
      ? ((last - prevClose) / prevClose) * 100
      : null;
    const ts = Number.isFinite(Number(meta.regularMarketTime))
      ? new Date(Number(meta.regularMarketTime) * 1000).toISOString()
      : new Date().toISOString();

    context.res = {
      status: 200,
      headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
      body: {
        market_data: {
          [symbol]: {
            last,
            bid: null,
            ask: null,
            spread_bps: null,
            change_pct: changePct,
          },
        },
        etf_nav: {},
        timestamp: ts,
        source: 'yahoo',
      },
    };
  } catch (err) {
    context.log.error(`/api/market-overview ${symbol} failed: ${err.message}`);
    context.res = {
      status: 502,
      headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
      body: { error: 'market-overview fetch failed', detail: err.message },
    };
  }
};
