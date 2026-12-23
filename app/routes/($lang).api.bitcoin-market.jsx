import {json} from '@shopify/remix-oxygen';

const BINANCE_KLINES_URL =
  'https://data-api.binance.vision/api/v3/klines?symbol=BTCUSDT&interval=1h&limit=500';

export async function loader() {
  try {
    const response = await fetch(BINANCE_KLINES_URL);
    if (!response.ok) {
      throw new Error(
        `Market data request failed with status ${response.status}`,
      );
    }

    const rows = await response.json();
    if (!Array.isArray(rows) || rows.length === 0) {
      throw new Error('Market data response did not contain candles');
    }

    const candles = rows.map((row) => ({
      openTime: Number(row[0]),
      open: Number(row[1]),
      high: Number(row[2]),
      low: Number(row[3]),
      close: Number(row[4]),
      volume: Number(row[5]),
    }));

    if (
      candles.some(
        ({openTime, open, high, low, close, volume}) =>
          ![openTime, open, high, low, close, volume].every(Number.isFinite),
      )
    ) {
      throw new Error('Market data response contained invalid candle values');
    }

    return json(
      {candles, fetchedAt: Date.now(), error: null},
      {headers: {'Cache-Control': 'no-store'}},
    );
  } catch (error) {
    console.error('Bitcoin market data unavailable:', error);
    return json(
      {
        candles: [],
        fetchedAt: null,
        error: 'Live market data is unavailable. Try refreshing in a moment.',
      },
      {headers: {'Cache-Control': 'no-store'}},
    );
  }
}

export default function BitcoinMarketApiRoute() {
  return null;
}
