'use strict';

/*
 * Minimal Yahoo Finance chart-endpoint client.
 *
 * Why this exists: the FBTC dashboard is a static site, and Yahoo's query API
 * sends no CORS headers, so the browser cannot call it directly (Coinbase, the
 * ARKB template's source, does — Yahoo does not). This tiny same-origin proxy
 * runs as an Azure SWA managed function so the browser only ever calls /api/*.
 * Yahoo is an explicit "for now" source; swap this module for a first-party
 * feed later without touching the front end.
 *
 * The v8 chart endpoint is the reliable public one (no crumb/cookie). Its
 * `meta` block carries the last price and previous close — enough to drive the
 * spot NAV and a live ETF quote. Bid/ask are not exposed here; the front end
 * derives them around `last`.
 */

const BASE = 'https://query1.finance.yahoo.com/v8/finance/chart/';

async function fetchYahooMeta(symbol) {
  const url = `${BASE}${encodeURIComponent(symbol)}?interval=1d&range=1d`;
  const res = await fetch(url, {
    // Yahoo 429s unidentified clients (incl. datacenter IPs) without a UA.
    headers: { 'User-Agent': 'Mozilla/5.0 (compatible; FBTC-dashboard/1.0)' },
  });
  if (!res.ok) throw new Error(`Yahoo ${symbol} HTTP ${res.status}`);
  const json = await res.json();
  const meta = json && json.chart && json.chart.result && json.chart.result[0]
    ? json.chart.result[0].meta
    : null;
  if (!meta || !Number.isFinite(Number(meta.regularMarketPrice))) {
    throw new Error(`Yahoo ${symbol}: no price in response`);
  }
  return meta;
}

module.exports = { fetchYahooMeta };
