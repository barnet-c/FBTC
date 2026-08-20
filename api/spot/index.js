'use strict';

/*
 * GET /api/spot[?symbol=BTC-USD]
 * Returns { price } for the underlying spot instrument — the exact shape the
 * dashboard's fetchBtcPrice() expects (it originally hit Coinbase's
 * /products/BTC-USD/ticker, which also returns { price }).
 */

const { fetchYahooMeta } = require('../shared/yahoo');

module.exports = async function (context, req) {
  const symbol = (req.query && req.query.symbol) || 'BTC-USD';
  try {
    const meta = await fetchYahooMeta(symbol);
    context.res = {
      status: 200,
      headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
      body: { price: Number(meta.regularMarketPrice), symbol, source: 'yahoo' },
    };
  } catch (err) {
    context.log.error(`/api/spot ${symbol} failed: ${err.message}`);
    context.res = {
      status: 502,
      headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
      body: { error: 'spot fetch failed', detail: err.message },
    };
  }
};
