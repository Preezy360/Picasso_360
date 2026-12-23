export const PAPER_STARTING_BALANCE = 10000;
export const PAPER_FEE_RATE = 0.001;
export const PAPER_MAX_ALLOCATION = 0.25;
export const PAPER_MAX_DRAWDOWN = 0.1;
export const FAST_SMA_PERIOD = 20;
export const SLOW_SMA_PERIOD = 50;

function averageClose(candles, endIndex, period) {
  const startIndex = endIndex - period + 1;
  if (startIndex < 0) return null;

  let total = 0;
  for (let index = startIndex; index <= endIndex; index += 1) {
    total += candles[index].close;
  }
  return total / period;
}

export function getSmaSignal(candles) {
  if (!candles || candles.length < SLOW_SMA_PERIOD) return 'warming-up';

  const lastIndex = candles.length - 1;
  const fast = averageClose(candles, lastIndex, FAST_SMA_PERIOD);
  const slow = averageClose(candles, lastIndex, SLOW_SMA_PERIOD);
  return fast > slow ? 'buy' : 'hold';
}

export function backtestSmaStrategy(candles) {
  if (!candles || candles.length <= SLOW_SMA_PERIOD) return null;

  let cash = PAPER_STARTING_BALANCE;
  let bitcoin = 0;
  let trades = 0;

  for (
    let index = SLOW_SMA_PERIOD - 1;
    index < candles.length - 1;
    index += 1
  ) {
    const fast = averageClose(candles, index, FAST_SMA_PERIOD);
    const slow = averageClose(candles, index, SLOW_SMA_PERIOD);
    const executionPrice = candles[index + 1].open;

    if (fast > slow && bitcoin === 0) {
      const equity = cash + bitcoin * executionPrice;
      const spend = Math.min(
        cash / (1 + PAPER_FEE_RATE),
        equity * PAPER_MAX_ALLOCATION,
      );
      bitcoin = spend / executionPrice;
      cash -= spend * (1 + PAPER_FEE_RATE);
      trades += 1;
    } else if (fast <= slow && bitcoin > 0) {
      cash = bitcoin * executionPrice * (1 - PAPER_FEE_RATE);
      bitcoin = 0;
      trades += 1;
    }
  }

  const lastPrice = candles[candles.length - 1].close;
  const endingBalance = cash + bitcoin * lastPrice;
  const firstPrice = candles[SLOW_SMA_PERIOD - 1].close;
  const buyAndHoldBalance =
    (PAPER_STARTING_BALANCE / (firstPrice * (1 + PAPER_FEE_RATE))) * lastPrice;

  return {
    endingBalance,
    returnPercent: (endingBalance / PAPER_STARTING_BALANCE - 1) * 100,
    buyAndHoldReturnPercent:
      (buyAndHoldBalance / PAPER_STARTING_BALANCE - 1) * 100,
    trades,
  };
}

export function createPaperAccount() {
  return {
    cash: PAPER_STARTING_BALANCE,
    bitcoin: 0,
    peakBalance: PAPER_STARTING_BALANCE,
    running: false,
    stoppedForRisk: false,
    trades: [],
  };
}

export function runPaperCycle(account, signal, price, timestamp = Date.now()) {
  if (
    !account?.running ||
    account.stoppedForRisk ||
    !Number.isFinite(price) ||
    price <= 0
  ) {
    return account;
  }

  let {cash, bitcoin} = account;
  const trades = [...account.trades];
  const addTrade = (side, quantity, reason) => {
    trades.unshift({side, quantity, price, reason, timestamp});
    trades.splice(50);
  };

  if (signal === 'buy' && bitcoin === 0) {
    const equity = cash + bitcoin * price;
    const spend = Math.min(
      cash / (1 + PAPER_FEE_RATE),
      equity * PAPER_MAX_ALLOCATION,
    );
    if (spend > 0) {
      bitcoin = spend / price;
      cash -= spend * (1 + PAPER_FEE_RATE);
      addTrade('buy', bitcoin, 'SMA trend');
    }
  } else if (signal === 'hold' && bitcoin > 0) {
    cash += bitcoin * price * (1 - PAPER_FEE_RATE);
    addTrade('sell', bitcoin, 'SMA trend');
    bitcoin = 0;
  }

  let equity = cash + bitcoin * price;
  const peakBalance = Math.max(account.peakBalance, equity);
  const drawdown = peakBalance > 0 ? (peakBalance - equity) / peakBalance : 0;
  let stoppedForRisk = account.stoppedForRisk;

  if (drawdown >= PAPER_MAX_DRAWDOWN) {
    if (bitcoin > 0) {
      cash += bitcoin * price * (1 - PAPER_FEE_RATE);
      addTrade('sell', bitcoin, 'Maximum drawdown limit');
      bitcoin = 0;
    }
    equity = cash;
    stoppedForRisk = true;
  }

  return {
    ...account,
    cash,
    bitcoin,
    peakBalance,
    running: stoppedForRisk ? false : account.running,
    stoppedForRisk,
    trades,
  };
}
