import {useEffect, useMemo, useRef, useState} from 'react';
import {useParams} from '@remix-run/react';
import {
  backtestSmaStrategy,
  createPaperAccount,
  getSmaSignal,
  PAPER_FEE_RATE,
  PAPER_MAX_ALLOCATION,
  PAPER_MAX_DRAWDOWN,
  PAPER_STARTING_BALANCE,
  runPaperCycle,
} from '~/lib/bitcoinTrading';

const ACCOUNT_STORAGE_KEY = 'bitcoin-lab-paper-account-v1';
const REFRESH_INTERVAL_MS = 60_000;
const EMPTY_CANDLES = [];

function formatCurrency(value, digits = 2) {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  }).format(value);
}

function formatPercent(value) {
  return `${value >= 0 ? '+' : ''}${value.toFixed(2)}%`;
}

export function meta() {
  return [
    {title: 'Bitcoin Strategy Lab'},
    {
      name: 'description',
      content:
        'Explore Bitcoin market data, a moving-average backtest, and simulated paper trading.',
    },
  ];
}

export default function BitcoinLab() {
  const {lang} = useParams();
  const marketPath = lang
    ? `/${lang}/api/bitcoin-market`
    : '/api/bitcoin-market';
  const [market, setMarket] = useState(null);
  const [marketError, setMarketError] = useState('');
  const [account, setAccount] = useState(null);
  const processedUpdate = useRef(null);

  useEffect(() => {
    let active = true;
    let requestInProgress = false;

    async function refreshMarket() {
      if (requestInProgress) return;
      requestInProgress = true;
      try {
        const response = await fetch(marketPath);
        const data = await response.json();
        if (!response.ok) {
          throw new Error(data.error || 'Market data request failed.');
        }
        if (active) {
          setMarket(data);
          setMarketError(data.error || '');
        }
      } catch {
        if (active) {
          setMarketError(
            'Live market data is unavailable. Check your connection and try again.',
          );
        }
      } finally {
        requestInProgress = false;
      }
    }

    refreshMarket();
    const timer = window.setInterval(refreshMarket, REFRESH_INTERVAL_MS);
    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, [marketPath]);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(ACCOUNT_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (
          Number.isFinite(parsed.cash) &&
          Number.isFinite(parsed.bitcoin) &&
          Array.isArray(parsed.trades)
        ) {
          setAccount({...createPaperAccount(), ...parsed});
          return;
        }
      }
    } catch (error) {
      console.error('Could not restore the paper-trading account:', error);
    }
    setAccount(createPaperAccount());
  }, []);

  useEffect(() => {
    if (account) {
      window.localStorage.setItem(ACCOUNT_STORAGE_KEY, JSON.stringify(account));
    }
  }, [account]);

  const candles = market?.candles ?? EMPTY_CANDLES;
  const price = candles.length ? candles[candles.length - 1].close : null;
  const signal = useMemo(() => getSmaSignal(candles), [candles]);
  const backtest = useMemo(() => backtestSmaStrategy(candles), [candles]);
  const equity = account && price ? account.cash + account.bitcoin * price : 0;
  const drawdown =
    account?.peakBalance > 0
      ? ((account.peakBalance - equity) / account.peakBalance) * 100
      : 0;

  useEffect(() => {
    if (
      !account?.running ||
      !market?.fetchedAt ||
      processedUpdate.current === market.fetchedAt
    ) {
      return;
    }

    processedUpdate.current = market.fetchedAt;
    setAccount((current) =>
      runPaperCycle(current, signal, price, market.fetchedAt),
    );
  }, [account?.running, market, price, signal]);

  function toggleAgent() {
    setAccount((current) => ({
      ...current,
      running: !current.running && !current.stoppedForRisk,
    }));
  }

  function resetAccount() {
    processedUpdate.current = null;
    setAccount(createPaperAccount());
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <header className="mb-8">
        <p className="mb-2 text-sm font-semibold uppercase tracking-widest text-primary/60">
          Bitcoin · BTC/USDT · Read-only market feed
        </p>
        <h1 className="mb-3 text-4xl font-bold sm:text-5xl">
          Bitcoin Strategy Lab
        </h1>
        <p className="max-w-3xl text-lg text-primary/70">
          Study hourly market data, compare a simple moving-average strategy
          with buy-and-hold, and let a rule-based agent trade a simulated
          account.
        </p>
      </header>

      <div
        role="note"
        className="mb-8 rounded border border-amber-500/40 bg-amber-500/10 p-4 text-sm"
      >
        <strong>Paper trading only.</strong> Prices are fetched from Binance
        public market data. The agent cannot connect to an exchange account or
        place real orders. Backtests and indicators do not predict future
        results, and trading can lose money.
      </div>

      <section aria-labelledby="market-heading" className="mb-8">
        <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 id="market-heading" className="text-2xl font-semibold">
              Market snapshot
            </h2>
            <p className="text-sm text-primary/60">
              1-hour candles · latest 500 candles · refreshes every minute
            </p>
          </div>
          {market?.fetchedAt && (
            <p className="text-sm text-primary/60">
              Updated {new Date(market.fetchedAt).toLocaleTimeString()}
            </p>
          )}
        </div>
        {marketError && (
          <p role="status" className="mb-4 rounded bg-red-500/10 p-3 text-sm">
            {marketError}
          </p>
        )}
        <div className="grid gap-4 sm:grid-cols-3">
          <MetricCard
            label="BTC/USDT price"
            value={price ? formatCurrency(price) : '—'}
          />
          <MetricCard
            label="20 / 50-hour SMA signal"
            value={
              signal === 'warming-up'
                ? 'Warming up'
                : signal === 'buy'
                ? 'Bullish'
                : 'Neutral / cash'
            }
          />
          <MetricCard label="Market data source" value="Binance · public API" />
        </div>
      </section>

      <section
        aria-labelledby="agent-heading"
        className="mb-8 rounded border border-primary/15 p-5 sm:p-6"
      >
        <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
          <div>
            <h2 id="agent-heading" className="text-2xl font-semibold">
              Autonomous paper agent
            </h2>
            <p className="mt-1 text-sm text-primary/60">
              Buys on a bullish 20/50-hour SMA signal and sells when it turns
              neutral. No leverage; each entry is capped at{' '}
              {PAPER_MAX_ALLOCATION * 100}% of simulated equity.
            </p>
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={toggleAgent}
              disabled={!account || signal === 'warming-up' || !price}
              className="rounded bg-primary px-4 py-2 font-semibold text-contrast disabled:cursor-not-allowed disabled:opacity-40"
            >
              {account?.running ? 'Pause agent' : 'Start paper agent'}
            </button>
            <button
              type="button"
              onClick={resetAccount}
              disabled={!account}
              className="rounded border border-primary/20 px-4 py-2 font-semibold disabled:opacity-40"
            >
              Reset
            </button>
          </div>
        </div>

        <p className="mb-4 text-sm" role="status">
          {!account
            ? 'Loading paper account…'
            : account.stoppedForRisk
            ? `Paused automatically: the ${
                PAPER_MAX_DRAWDOWN * 100
              }% maximum drawdown limit was reached. Reset the account to start again.`
            : account.running
            ? 'Agent running in simulation. It checks for a signal after each market refresh.'
            : 'Agent paused. Start it to simulate trades.'}
        </p>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <MetricCard label="Paper equity" value={formatCurrency(equity)} />
          <MetricCard
            label="Available cash"
            value={formatCurrency(account?.cash ?? PAPER_STARTING_BALANCE)}
          />
          <MetricCard
            label="BTC held"
            value={`${(account?.bitcoin ?? 0).toFixed(6)} BTC`}
          />
          <MetricCard
            label="Current drawdown"
            value={`${drawdown.toFixed(2)}%`}
          />
        </div>
        <p className="mt-3 text-xs text-primary/60">
          Virtual balance starts at {formatCurrency(PAPER_STARTING_BALANCE)}.
          Simulated fee: {(PAPER_FEE_RATE * 100).toFixed(2)}% per trade. The
          agent pauses after a {PAPER_MAX_DRAWDOWN * 100}% drawdown. These
          limits do not guarantee against losses.
        </p>
      </section>

      <section aria-labelledby="backtest-heading" className="mb-8">
        <h2 id="backtest-heading" className="mb-1 text-2xl font-semibold">
          SMA strategy backtest
        </h2>
        <p className="mb-4 text-sm text-primary/60">
          Uses the available hourly candles, a 20/50-hour simple moving-average
          rule, next-candle-open execution, a 25% entry cap, and simulated fees.
        </p>
        {backtest ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <MetricCard
              label="Strategy return"
              value={formatPercent(backtest.returnPercent)}
            />
            <MetricCard
              label="Buy-and-hold return"
              value={formatPercent(backtest.buyAndHoldReturnPercent)}
            />
            <MetricCard
              label="Ending simulated balance"
              value={formatCurrency(backtest.endingBalance)}
            />
            <MetricCard
              label="Completed trades"
              value={String(backtest.trades)}
            />
          </div>
        ) : (
          <p className="rounded border border-primary/15 p-4 text-sm text-primary/60">
            Backtest metrics will appear when enough market candles are
            available.
          </p>
        )}
        <p className="mt-3 text-xs text-primary/60">
          Historical results exclude slippage and may be affected by limited
          sample size. They are illustrative, not a forecast.
        </p>
      </section>

      <section aria-labelledby="activity-heading">
        <h2 id="activity-heading" className="mb-4 text-2xl font-semibold">
          Paper trade activity
        </h2>
        {account?.trades.length ? (
          <div className="overflow-x-auto rounded border border-primary/15">
            <table className="w-full min-w-[36rem] text-left text-sm">
              <thead className="bg-primary/5">
                <tr>
                  <th className="p-3 font-semibold">Time</th>
                  <th className="p-3 font-semibold">Action</th>
                  <th className="p-3 font-semibold">BTC</th>
                  <th className="p-3 font-semibold">Price</th>
                  <th className="p-3 font-semibold">Reason</th>
                </tr>
              </thead>
              <tbody>
                {account.trades.map((trade) => (
                  <tr
                    key={`${trade.timestamp}-${trade.side}-${trade.reason}`}
                    className="border-t border-primary/10"
                  >
                    <td className="p-3">
                      {new Date(trade.timestamp).toLocaleString()}
                    </td>
                    <td className="p-3 capitalize">{trade.side}</td>
                    <td className="p-3">{trade.quantity.toFixed(6)}</td>
                    <td className="p-3">{formatCurrency(trade.price)}</td>
                    <td className="p-3">{trade.reason}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="rounded border border-primary/15 p-4 text-sm text-primary/60">
            No simulated trades yet. Start the agent to record paper trades
            here.
          </p>
        )}
      </section>
    </div>
  );
}

function MetricCard({label, value}) {
  return (
    <div className="rounded border border-primary/15 p-4">
      <p className="text-sm text-primary/60">{label}</p>
      <p className="mt-1 text-xl font-semibold">{value}</p>
    </div>
  );
}
