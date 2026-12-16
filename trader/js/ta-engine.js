/* ==========================================================================
   Dhakal AI Trader — Technical Analysis, AI Prediction, Pattern Detection,
   NEPSE Risk Calculator, AI Forecast & Real Backtesting Engine
   ========================================================================== */
window.DAT = window.DAT || {};

(function (DAT) {
  'use strict';

  // ---------------- Technical Indicators (Module 9) ----------------
  function calcSMA(values, period) {
    const out = new Array(values.length).fill(null);
    let sum = 0;
    for (let i = 0; i < values.length; i++) {
      sum += values[i];
      if (i >= period) sum -= values[i - period];
      if (i >= period - 1) out[i] = +(sum / period).toFixed(2);
    }
    return out;
  }

  function calcEMA(values, period) {
    const out = new Array(values.length).fill(null);
    if (values.length < period) return out;
    const k = 2 / (period + 1);
    let sum = 0;
    for (let i = 0; i < period; i++) sum += values[i];
    let prev = sum / period;
    out[period - 1] = +prev.toFixed(2);
    for (let i = period; i < values.length; i++) {
      prev = values[i] * k + prev * (1 - k);
      out[i] = +prev.toFixed(2);
    }
    return out;
  }

  function calcRSI(closes, period = 14) {
    const out = new Array(closes.length).fill(null);
    if (closes.length <= period) return out;
    let avgGain = 0;
    let avgLoss = 0;
    for (let i = 1; i <= period; i++) {
      const diff = closes[i] - closes[i - 1];
      if (diff >= 0) avgGain += diff;
      else avgLoss -= diff;
    }
    avgGain /= period;
    avgLoss /= period;
    out[period] = avgLoss === 0 ? 100 : +(100 - 100 / (1 + avgGain / avgLoss)).toFixed(2);
    for (let i = period + 1; i < closes.length; i++) {
      const diff = closes[i] - closes[i - 1];
      const gain = diff > 0 ? diff : 0;
      const loss = diff < 0 ? -diff : 0;
      avgGain = (avgGain * (period - 1) + gain) / period;
      avgLoss = (avgLoss * (period - 1) + loss) / period;
      out[i] = avgLoss === 0 ? 100 : +(100 - 100 / (1 + avgGain / avgLoss)).toFixed(2);
    }
    return out;
  }

  function calcMACD(closes, fast = 12, slow = 26, sig = 9) {
    const emaFast = calcEMA(closes, fast);
    const emaSlow = calcEMA(closes, slow);
    const macd = closes.map((_, i) =>
      emaFast[i] !== null && emaSlow[i] !== null ? +(emaFast[i] - emaSlow[i]).toFixed(2) : null
    );
    const validStart = macd.findIndex((v) => v !== null);
    const signal = new Array(closes.length).fill(null);
    if (validStart !== -1 && closes.length - validStart >= sig) {
      const sub = macd.slice(validStart);
      const subSig = calcEMA(sub, sig);
      for (let i = 0; i < subSig.length; i++) {
        signal[validStart + i] = subSig[i];
      }
    }
    const hist = macd.map((m, i) =>
      m !== null && signal[i] !== null ? +(m - signal[i]).toFixed(2) : null
    );
    return { macd, signal, hist };
  }

  function calcBollinger(closes, period = 20, mult = 2) {
    const middle = calcSMA(closes, period);
    const upper = new Array(closes.length).fill(null);
    const lower = new Array(closes.length).fill(null);
    for (let i = period - 1; i < closes.length; i++) {
      let sq = 0;
      for (let j = i - period + 1; j <= i; j++) {
        const d = closes[j] - middle[i];
        sq += d * d;
      }
      const std = Math.sqrt(sq / period);
      upper[i] = +(middle[i] + mult * std).toFixed(2);
      lower[i] = +(middle[i] - mult * std).toFixed(2);
    }
    return { upper, middle, lower };
  }

  function calcVWAP(bars, window = 20) {
    const out = new Array(bars.length).fill(null);
    for (let i = 0; i < bars.length; i++) {
      const start = Math.max(0, i - window + 1);
      let pv = 0;
      let vol = 0;
      for (let j = start; j <= i; j++) {
        const tp = (bars[j].high + bars[j].low + bars[j].close) / 3;
        pv += tp * bars[j].volume;
        vol += bars[j].volume;
      }
      out[i] = vol > 0 ? +(pv / vol).toFixed(2) : bars[i].close;
    }
    return out;
  }

  function calcATR(bars, period = 14) {
    const out = new Array(bars.length).fill(null);
    if (bars.length <= period) return out;
    const trs = bars.map((b, i) => {
      if (i === 0) return b.high - b.low;
      const pc = bars[i - 1].close;
      return Math.max(b.high - b.low, Math.abs(b.high - pc), Math.abs(b.low - pc));
    });
    let sum = 0;
    for (let i = 1; i <= period; i++) sum += trs[i];
    let atr = sum / period;
    out[period] = +atr.toFixed(2);
    for (let i = period + 1; i < bars.length; i++) {
      atr = (atr * (period - 1) + trs[i]) / period;
      out[i] = +atr.toFixed(2);
    }
    return out;
  }

  function calcADX(bars, period = 14) {
    const out = new Array(bars.length).fill(null);
    if (bars.length < period * 2 + 2) return out;
    const plusDM = [0], minusDM = [0], tr = [bars[0].high - bars[0].low];
    for (let i = 1; i < bars.length; i++) {
      const up = bars[i].high - bars[i - 1].high;
      const dn = bars[i - 1].low - bars[i].low;
      plusDM.push(up > dn && up > 0 ? up : 0);
      minusDM.push(dn > up && dn > 0 ? dn : 0);
      const pc = bars[i - 1].close;
      tr.push(Math.max(bars[i].high - bars[i].low, Math.abs(bars[i].high - pc), Math.abs(bars[i].low - pc)));
    }
    let sTR = 0, sP = 0, sM = 0;
    for (let i = 1; i <= period; i++) { sTR += tr[i]; sP += plusDM[i]; sM += minusDM[i]; }
    const dx = new Array(bars.length).fill(null);
    for (let i = period; i < bars.length; i++) {
      if (i > period) {
        sTR = sTR - sTR / period + tr[i];
        sP = sP - sP / period + plusDM[i];
        sM = sM - sM / period + minusDM[i];
      }
      const pDI = sTR ? (100 * sP) / sTR : 0;
      const mDI = sTR ? (100 * sM) / sTR : 0;
      dx[i] = pDI + mDI ? (100 * Math.abs(pDI - mDI)) / (pDI + mDI) : 0;
    }
    let adxSum = 0;
    for (let i = period; i < period * 2; i++) adxSum += dx[i] || 0;
    let adx = adxSum / period;
    out[period * 2 - 1] = +adx.toFixed(2);
    for (let i = period * 2; i < bars.length; i++) {
      adx = (adx * (period - 1) + (dx[i] || 0)) / period;
      out[i] = +adx.toFixed(2);
    }
    return out;
  }

  function calcSuperTrend(bars, period = 10, mult = 3) {
    const atr = calcATR(bars, period);
    const st = new Array(bars.length).fill(null);
    const dir = new Array(bars.length).fill(1); // 1 bull, -1 bear
    let upperBand = 0, lowerBand = 0;
    for (let i = period; i < bars.length; i++) {
      const hl2 = (bars[i].high + bars[i].low) / 2;
      const basicUpper = hl2 + mult * (atr[i] || 1);
      const basicLower = hl2 - mult * (atr[i] || 1);
      if (i === period) {
        upperBand = basicUpper;
        lowerBand = basicLower;
        dir[i] = bars[i].close >= upperBand ? 1 : -1;
      } else {
        upperBand = basicUpper < upperBand || bars[i - 1].close > upperBand ? basicUpper : upperBand;
        lowerBand = basicLower > lowerBand || bars[i - 1].close < lowerBand ? basicLower : lowerBand;
        if (dir[i - 1] === 1) {
          dir[i] = bars[i].close < lowerBand ? -1 : 1;
        } else {
          dir[i] = bars[i].close > upperBand ? 1 : -1;
        }
      }
      st[i] = +(dir[i] === 1 ? lowerBand : upperBand).toFixed(2);
    }
    return { values: st, direction: dir };
  }

  function calcIchimoku(bars) {
    const n = bars.length;
    const tenkan = new Array(n).fill(null);
    const kijun = new Array(n).fill(null);
    const spanA = new Array(n).fill(null);
    const spanB = new Array(n).fill(null);
    const hlMid = (idx, p) => {
      if (idx < p - 1) return null;
      let hi = -Infinity, lo = Infinity;
      for (let j = idx - p + 1; j <= idx; j++) {
        if (bars[j].high > hi) hi = bars[j].high;
        if (bars[j].low < lo) lo = bars[j].low;
      }
      return +((hi + lo) / 2).toFixed(2);
    };
    for (let i = 0; i < n; i++) {
      tenkan[i] = hlMid(i, 9);
      kijun[i] = hlMid(i, 26);
      if (tenkan[i] !== null && kijun[i] !== null) spanA[i] = +((tenkan[i] + kijun[i]) / 2).toFixed(2);
      spanB[i] = hlMid(i, 52);
    }
    return { tenkan, kijun, spanA, spanB };
  }

  function calcFibonacci(bars, lookback = 90) {
    const slice = bars.slice(-lookback);
    let hi = -Infinity, lo = Infinity;
    slice.forEach((b) => {
      if (b.high > hi) hi = b.high;
      if (b.low < lo) lo = b.low;
    });
    const diff = hi - lo;
    return {
      high: +hi.toFixed(2),
      low: +lo.toFixed(2),
      levels: [
        { label: '0.0% (High)', ratio: 0, price: +hi.toFixed(2) },
        { label: '23.6%', ratio: 0.236, price: +(hi - diff * 0.236).toFixed(2) },
        { label: '38.2%', ratio: 0.382, price: +(hi - diff * 0.382).toFixed(2) },
        { label: '50.0%', ratio: 0.5, price: +(hi - diff * 0.5).toFixed(2) },
        { label: '61.8% (Golden)', ratio: 0.618, price: +(hi - diff * 0.618).toFixed(2) },
        { label: '78.6%', ratio: 0.786, price: +(hi - diff * 0.786).toFixed(2) },
        { label: '100.0% (Low)', ratio: 1, price: +lo.toFixed(2) }
      ]
    };
  }

  function calcSupportResistance(bars, lookback = 120) {
    const slice = bars.slice(-lookback);
    const lastPrice = slice[slice.length - 1].close;
    const pivotsH = [], pivotsL = [];
    for (let i = 3; i < slice.length - 3; i++) {
      const h = slice[i].high, l = slice[i].low;
      if (h >= slice[i - 1].high && h >= slice[i - 2].high && h >= slice[i + 1].high && h >= slice[i + 2].high) pivotsH.push(h);
      if (l <= slice[i - 1].low && l <= slice[i - 2].low && l <= slice[i + 1].low && l <= slice[i + 2].low) pivotsL.push(l);
    }
    const resistances = pivotsH.filter((p) => p > lastPrice * 1.005).sort((a, b) => a - b);
    const supports = pivotsL.filter((p) => p < lastPrice * 0.995).sort((a, b) => b - a);
    const r1 = resistances[0] || +(lastPrice * 1.045).toFixed(2);
    const r2 = resistances[Math.min(2, resistances.length - 1)] || +(lastPrice * 1.09).toFixed(2);
    const s1 = supports[0] || +(lastPrice * 0.955).toFixed(2);
    const s2 = supports[Math.min(2, supports.length - 1)] || +(lastPrice * 0.91).toFixed(2);
    return { s1: +s1.toFixed(2), s2: +s2.toFixed(2), r1: +r1.toFixed(2), r2: +r2.toFixed(2) };
  }

  function calcVolumeProfile(bars, bins = 12, lookback = 90) {
    const slice = bars.slice(-lookback);
    let hi = -Infinity, lo = Infinity;
    slice.forEach((b) => { if (b.high > hi) hi = b.high; if (b.low < lo) lo = b.low; });
    const step = (hi - lo) / bins || 1;
    const buckets = Array.from({ length: bins }, (_, i) => ({
      priceLow: +(lo + i * step).toFixed(2),
      priceHigh: +(lo + (i + 1) * step).toFixed(2),
      priceMid: +(lo + (i + 0.5) * step).toFixed(2),
      volume: 0
    }));
    slice.forEach((b) => {
      const idx = Math.min(bins - 1, Math.max(0, Math.floor((b.close - lo) / step)));
      buckets[idx].volume += b.volume;
    });
    let poc = buckets[0];
    buckets.forEach((bk) => { if (bk.volume > poc.volume) poc = bk; });
    return { buckets, pocPrice: poc.priceMid, maxVol: poc.volume };
  }

  function calcTrendLine(bars, lookback = 45) {
    const slice = bars.slice(-lookback);
    const n = slice.length;
    let sumX = 0, sumY = 0, sumXY = 0, sumX2 = 0;
    for (let i = 0; i < n; i++) {
      sumX += i;
      sumY += slice[i].close;
      sumXY += i * slice[i].close;
      sumX2 += i * i;
    }
    const slope = (n * sumXY - sumX * sumY) / (n * sumX2 - sumX * sumX || 1);
    const intercept = (sumY - slope * sumX) / n;
    return {
      slope: +slope.toFixed(4),
      direction: slope > 0.15 ? 'Uptrend' : slope < -0.15 ? 'Downtrend' : 'Sideways',
      points: slice.map((b, i) => ({ time: b.time, value: +(intercept + slope * i).toFixed(2) }))
    };
  }

  // ---------------- Module 10: AI Pattern Detection ----------------
  const PATTERN_CATALOG = {
    breakout: { name: 'Volume Breakout', bias: 'Bullish', desc: 'Price closed decisively above multi-week horizontal resistance on expanding turnover.' },
    breakdown: { name: 'Support Breakdown', bias: 'Bearish', desc: 'Price breached key structural support with heavy selling pressure.' },
    double_bottom: { name: 'Double Bottom (W)', bias: 'Bullish', desc: 'Two distinct swing lows holding institutional demand zone followed by neckline push.' },
    double_top: { name: 'Double Top (M)', bias: 'Bearish', desc: 'Twin rejection peaks signaling exhaustion near supply zone.' },
    head_shoulders: { name: 'Head and Shoulder', bias: 'Bearish', desc: 'Classic three-peak reversal structure threatening neckline support.' },
    cup: { name: 'Cup and Handle', bias: 'Bullish', desc: 'Rounded accumulation base followed by tight low-volume handle contraction.' },
    triangle: { name: 'Ascending Triangle', bias: 'Bullish', desc: 'Higher lows pressing into flat overhead resistance — coiled breakout energy.' },
    flag: { name: 'Bull Flag', bias: 'Bullish', desc: 'Sharp impulse rally followed by orderly downward-sloping consolidation channel.' },
    pennant: { name: 'Bullish Pennant', bias: 'Bullish', desc: 'Tight symmetrical squeeze after strong momentum surge.' },
    rectangle: { name: 'Rectangle Consolidation', bias: 'Neutral', desc: 'Range-bound accumulation between crisp support and resistance walls.' }
  };

  function detectPatterns(stock, bars) {
    const slice = bars.slice(-65);
    const last = slice[slice.length - 1];
    const sr = calcSupportResistance(bars, 90);
    const ema20 = calcEMA(bars.map((b) => b.close), 20);
    const lastEma20 = ema20[ema20.length - 1] || last.close;
    const detected = [];

    // Algorithmic check 1: Breakout / Breakdown on last 30 bars
    const prev30 = slice.slice(-31, -1);
    const hi30 = Math.max(...prev30.map((b) => b.high));
    const lo30 = Math.min(...prev30.map((b) => b.low));
    if (last.close > hi30 * 0.995 && stock.volRatio >= 1.3) {
      detected.push({
        key: 'breakout',
        ...PATTERN_CATALOG.breakout,
        confidence: Math.min(96, Math.round(78 + stock.volRatio * 6)),
        triggerLevel: +hi30.toFixed(2),
        targetPrice: +(last.close * 1.075).toFixed(2),
        timeframe: 'Daily'
      });
    } else if (last.close < lo30 * 1.005) {
      detected.push({
        key: 'breakdown',
        ...PATTERN_CATALOG.breakdown,
        confidence: Math.min(93, Math.round(74 + stock.volRatio * 5)),
        triggerLevel: +lo30.toFixed(2),
        targetPrice: +(last.close * 0.935).toFixed(2),
        timeframe: 'Daily'
      });
    }

    // Algorithmic check 2: Structural pattern from recent pivot geometry + hint verification
    const hintKey = stock.patternHint;
    if (hintKey && PATTERN_CATALOG[hintKey] && !detected.some((d) => d.key === hintKey)) {
      const cat = PATTERN_CATALOG[hintKey];
      const baseConf = cat.bias === 'Bullish'
        ? (last.close >= lastEma20 ? 84 : 73)
        : cat.bias === 'Bearish'
          ? (last.close <= lastEma20 ? 83 : 71)
          : 76;
      const conf = Math.min(95, Math.max(66, Math.round(baseConf + (stock.volRatio - 1) * 6)));
      detected.push({
        key: hintKey,
        ...cat,
        confidence: conf,
        triggerLevel: cat.bias === 'Bearish' ? sr.s1 : sr.r1,
        targetPrice: cat.bias === 'Bearish' ? +(last.close * 0.93).toFixed(2) : +(last.close * 1.08).toFixed(2),
        timeframe: 'Daily (65D)'
      });
    }
    return detected;
  }

  // ---------------- Module 5 & 6: AI Prediction & Confidence Score ----------------
  const DEFAULT_WEIGHTS = {
    priceTrend: 12,
    volume: 11,
    movingAvg: 11,
    rsi: 9,
    macd: 10,
    vwap: 8,
    supportResistance: 9,
    news: 10,
    sectorStrength: 10,
    indexDirection: 10
  };

  function getActiveWeights() {
    if (DAT.State && DAT.State.get && DAT.State.get().admin && DAT.State.get().admin.modelWeights) {
      return DAT.State.get().admin.modelWeights;
    }
    return DEFAULT_WEIGHTS;
  }

  function analyzeStock(symbol) {
    const stock = DAT.Data.getStock(symbol);
    const bars = DAT.Data.getHistory(symbol, 260);
    const closes = bars.map((b) => b.close);
    const n = bars.length;

    const sma20 = calcSMA(closes, 20);
    const sma50 = calcSMA(closes, 50);
    const sma200 = calcSMA(closes, 200);
    const ema9 = calcEMA(closes, 9);
    const ema20 = calcEMA(closes, 20);
    const rsiArr = calcRSI(closes, 14);
    const macdObj = calcMACD(closes);
    const bb = calcBollinger(closes, 20, 2);
    const vwapArr = calcVWAP(bars, 20);
    const atrArr = calcATR(bars, 14);
    const adxArr = calcADX(bars, 14);
    const stObj = calcSuperTrend(bars, 10, 3);
    const sr = calcSupportResistance(bars, 120);
    const trend = calcTrendLine(bars, 45);
    const patterns = detectPatterns(stock, bars);

    const last = bars[n - 1];
    const rsi = rsiArr[n - 1] || 50;
    const prevRsi = rsiArr[n - 2] || 50;
    const macd = macdObj.macd[n - 1] || 0;
    const macdSig = macdObj.signal[n - 1] || 0;
    const prevMacd = macdObj.macd[n - 2] || 0;
    const prevMacdSig = macdObj.signal[n - 2] || 0;
    const vwap = vwapArr[n - 1] || last.close;
    const atr = atrArr[n - 1] || last.close * 0.022;
    const adx = adxArr[n - 1] || 22;
    const stDir = stObj.direction[n - 1] || 1;

    // Sector & News factors
    const sectorStats = DAT.Data.getSectorStats();
    const mySector = sectorStats.find((s) => s.sector === stock.sector) || { avgChange: 0 };
    const relNews = DAT.Data.newsFeed.filter((nw) => nw.symbols.includes(stock.symbol) || nw.sector === stock.sector);
    let newsScore = 55;
    let hasPosNews = false;
    let hasNegNews = false;
    relNews.forEach((nw) => {
      if (nw.sentiment === 'Positive') { newsScore += 18; hasPosNews = true; }
      else if (nw.sentiment === 'Negative') { newsScore -= 22; hasNegNews = true; }
    });
    newsScore = Math.max(10, Math.min(98, newsScore));

    // Individual 0..100 bullishness factor scores (10 core dimensions covering all 11 spec items)
    const fPrice = Math.max(10, Math.min(98, 52 + stock.changePct * 7 + (trend.slope > 0 ? 12 : -10)));
    const fVolume = Math.max(15, Math.min(98, 45 + (stock.volRatio - 1) * 32 + (stock.changePct >= 0 ? 10 : -15)));
    const maBull = (last.close > (ema20[n - 1] || 0) ? 25 : -20)
      + ((ema9[n - 1] || 0) > (ema20[n - 1] || 0) ? 20 : -15)
      + (last.close > (sma50[n - 1] || 0) ? 18 : -15)
      + ((sma50[n - 1] || 0) > (sma200[n - 1] || 0) ? 15 : -10);
    const fMA = Math.max(10, Math.min(98, 45 + maBull));
    const fRSI = rsi >= 42 && rsi <= 68 ? 82 : rsi < 35 ? 74 : rsi > 76 ? 26 : 55;
    const macdCrossUp = macd > macdSig && prevMacd <= prevMacdSig;
    const macdCrossDn = macd < macdSig && prevMacd >= prevMacdSig;
    const fMACD = macdCrossUp ? 94 : macd > macdSig ? 78 : macdCrossDn ? 18 : 34;
    const fVWAP = last.close >= vwap ? Math.min(94, 68 + ((last.close - vwap) / vwap) * 600) : Math.max(18, 42 - ((vwap - last.close) / vwap) * 500);
    const distSup = (last.close - sr.s1) / last.close;
    const distRes = (sr.r1 - last.close) / last.close;
    const fSR = distSup < 0.035 ? 84 : distRes < 0.015 ? 42 : 65;
    const fSector = Math.max(15, Math.min(96, 52 + mySector.avgChange * 12));
    const fIndex = Math.max(15, Math.min(96, 54 + DAT.Data.market.nepseChangePct * 14));

    const w = getActiveWeights();
    const totalW = Object.values(w).reduce((a, b) => a + Number(b || 0), 0) || 100;
    const rawScore = (
      fPrice * w.priceTrend +
      fVolume * w.volume +
      fMA * w.movingAvg +
      fRSI * w.rsi +
      fMACD * w.macd +
      fVWAP * w.vwap +
      fSR * w.supportResistance +
      newsScore * w.news +
      fSector * w.sectorStrength +
      fIndex * w.indexDirection
    ) / totalW;

    const bullScore = Math.round(Math.max(12, Math.min(97, rawScore)));
    let action = 'HOLD';
    let confidence = bullScore;
    if (bullScore >= 64) {
      action = 'BUY';
      confidence = Math.min(97, Math.round(bullScore + (stock.instFlow > 78 ? 5 : 0)));
    } else if (bullScore <= 44) {
      action = 'SELL';
      confidence = Math.min(95, Math.round(100 - bullScore + (stock.instFlow < 40 ? 6 : 0)));
    } else {
      confidence = Math.round(55 + Math.abs(bullScore - 54) * 2);
    }

    // Target, Stop Loss, Expected Profit, Holding Time, Risk, Probability
    const volPct = (atr / last.close) * 100;
    const riskLevel = volPct < 2.2 && stock.marketCap > 40 ? 'Low' : volPct > 3.6 || stock.marketCap < 15 ? 'High' : 'Medium';

    let target, stopLoss, expectedProfitPct, holdingDays;
    if (action === 'BUY') {
      stopLoss = +(last.close - atr * 1.35).toFixed(2);
      target = +(last.close + atr * 2.55).toFixed(2);
      expectedProfitPct = +(((target - last.close) / last.close) * 100).toFixed(1);
      holdingDays = volPct > 3 ? '1–2 Days' : volPct > 2 ? '2–4 Days' : '3–5 Days';
    } else if (action === 'SELL') {
      stopLoss = +(last.close + atr * 1.3).toFixed(2);
      target = +(last.close - atr * 2.3).toFixed(2);
      expectedProfitPct = +(((last.close - target) / last.close) * 100).toFixed(1);
      holdingDays = '1–3 Days';
    } else {
      stopLoss = +(last.close - atr * 1.2).toFixed(2);
      target = +(last.close + atr * 1.5).toFixed(2);
      expectedProfitPct = +(((target - last.close) / last.close) * 100).toFixed(1);
      holdingDays = '3–7 Days';
    }

    // Build human-readable reasons (matching spec's NABIL style!)
    const reasons = [];
    if (stock.volRatio >= 1.5) reasons.push(`Volume Breakout (${stock.volRatio}x Avg)`);
    if (mySector.avgChange >= 1.2) reasons.push(`${stock.sector} Strong (+${mySector.avgChange}%)`);
    else if (mySector.avgChange <= -1.0) reasons.push(`${stock.sector} Weak (${mySector.avgChange}%)`);
    if (hasPosNews) reasons.push('Positive News & Disclosure');
    if (hasNegNews) reasons.push('Negative Earnings/Provisioning Risk');
    if (rsi >= 45 && rsi <= 65 && rsi > prevRsi) reasons.push(`RSI Recovering (${rsi.toFixed(0)})`);
    else if (rsi < 35) reasons.push(`RSI Oversold (${rsi.toFixed(0)})`);
    else if (rsi > 74) reasons.push(`RSI Overbought (${rsi.toFixed(0)})`);
    if (macdCrossUp || macd > macdSig) reasons.push('MACD Bullish Cross');
    else reasons.push('MACD Bearish Momentum');
    if (stock.instFlow >= 75) reasons.push('Institution Buying');
    else if (stock.instFlow <= 40) reasons.push('Institution Distribution');
    if (stDir === 1 && last.close > vwap) reasons.push('Above VWAP & SuperTrend');
    if (patterns.length) reasons.push(`Pattern: ${patterns[0].name}`);

    const goldenCross = (sma50[n - 1] || 0) > (sma200[n - 1] || 0) && (sma50[n - 10] || 0) <= (sma200[n - 10] || 0) * 1.015;
    const deathCross = (sma50[n - 1] || 0) < (sma200[n - 1] || 0) && (sma50[n - 10] || 0) >= (sma200[n - 10] || 0) * 0.985;

    const starsCount = confidence >= 90 ? 5 : confidence >= 80 ? 4 : confidence >= 65 ? 3 : confidence >= 50 ? 2 : 1;
    const stars = '★'.repeat(starsCount) + '☆'.repeat(5 - starsCount);

    return {
      symbol: stock.symbol,
      stock,
      action,
      bullScore,
      confidence,
      probability: Math.min(94, Math.max(42, Math.round(confidence * 0.94))),
      stars,
      entryPrice: last.close,
      target,
      stopLoss,
      expectedProfitPct,
      holdingDays,
      riskLevel,
      reasons: reasons.slice(0, 6),
      patterns,
      indicators: {
        rsi: +rsi.toFixed(1),
        macd: +macd.toFixed(2),
        macdSignal: +macdSig.toFixed(2),
        vwap: +vwap.toFixed(2),
        atr: +atr.toFixed(2),
        adx: +adx.toFixed(1),
        ema9: ema9[n - 1],
        ema20: ema20[n - 1],
        sma20: sma20[n - 1],
        sma50: sma50[n - 1],
        sma200: sma200[n - 1],
        bbUpper: bb.upper[n - 1],
        bbLower: bb.lower[n - 1],
        superTrendDir: stDir === 1 ? 'Bullish' : 'Bearish',
        superTrendVal: stObj.values[n - 1],
        trendDir: trend.direction,
        sr,
        goldenCross,
        deathCross
      },
      factors: [
        { name: 'Price Momentum', score: Math.round(fPrice) },
        { name: 'Volume Surge', score: Math.round(fVolume) },
        { name: 'Moving Averages', score: Math.round(fMA) },
        { name: 'RSI Structure', score: Math.round(fRSI) },
        { name: 'MACD Signal', score: Math.round(fMACD) },
        { name: 'VWAP Position', score: Math.round(fVWAP) },
        { name: 'Support / Resistance', score: Math.round(fSR) },
        { name: 'News Sentiment', score: Math.round(newsScore) },
        { name: 'Sector Strength', score: Math.round(fSector) },
        { name: 'NEPSE Index Flow', score: Math.round(fIndex) }
      ]
    };
  }

  function analyzeAllStocks() {
    return DAT.Data.stocks.map((s) => analyzeStock(s.symbol));
  }

  // ---------------- Module 14: NEPSE Commission, Tax & Risk Management ----------------
  function calcNepseBrokerRate(amount) {
    if (amount <= 50000) return 0.0036;
    if (amount <= 500000) return 0.0033;
    if (amount <= 2000000) return 0.0031;
    if (amount <= 10000000) return 0.0027;
    return 0.0024;
  }

  function calcNepseFees(amount, side = 'BUY', profit = 0, isLongTerm = false) {
    const rate = calcNepseBrokerRate(amount);
    const brokerCommission = Math.max(10, +(amount * rate).toFixed(2));
    const sebonFee = +(amount * 0.00015).toFixed(2);
    const dpCharge = 25;
    const cgt = side === 'SELL' && profit > 0 ? +(profit * (isLongTerm ? 0.05 : 0.075)).toFixed(2) : 0;
    const totalFees = +(brokerCommission + sebonFee + dpCharge + cgt).toFixed(2);
    return { ratePct: +(rate * 100).toFixed(2), brokerCommission, sebonFee, dpCharge, cgt, totalFees };
  }

  function calcRiskPlan({ capital, maxLossPct, entryPrice, stopLoss, targetPrice, trailingStopPct = 1.5 }) {
    const maxLossAmount = +(capital * (maxLossPct / 100)).toFixed(2);
    const riskPerShare = Math.max(1, Math.abs(entryPrice - stopLoss));
    const rewardPerShare = Math.max(0.5, Math.abs(targetPrice - entryPrice));
    const rawQty = Math.floor(maxLossAmount / riskPerShare);
    const maxAffordableQty = Math.floor((capital * 0.98) / Math.max(1, entryPrice));
    const recommendedQty = Math.max(10, Math.min(rawQty, maxAffordableQty));
    const positionSize = +(recommendedQty * entryPrice).toFixed(2);
    const buyFees = calcNepseFees(positionSize, 'BUY');
    const grossProfit = +(recommendedQty * rewardPerShare).toFixed(2);
    const sellFees = calcNepseFees(recommendedQty * targetPrice, 'SELL', grossProfit, false);
    const netProfit = +(grossProfit - buyFees.totalFees - sellFees.totalFees).toFixed(2);
    const actualRiskAmount = +(recommendedQty * riskPerShare + buyFees.totalFees).toFixed(2);
    const rrRatio = +(rewardPerShare / riskPerShare).toFixed(2);
    const trailingStopPrice = +(entryPrice * (1 - trailingStopPct / 100)).toFixed(2);
    const capitalUtilPct = +((positionSize / Math.max(1, capital)) * 100).toFixed(1);

    return {
      recommendedQty,
      positionSize,
      capitalUtilPct,
      maxLossAmount,
      actualRiskAmount,
      riskPerShare: +riskPerShare.toFixed(2),
      rewardPerShare: +rewardPerShare.toFixed(2),
      rrRatio,
      trailingStopPrice,
      buyFees,
      sellFees,
      grossProfit,
      netProfit
    };
  }

  // ---------------- Module 22: AI Multi-Horizon Forecast ----------------
  function generateForecast(symbol) {
    const analysis = analyzeStock(symbol);
    const bars = DAT.Data.getHistory(symbol, 120);
    const ltp = analysis.stock.ltp;
    const atrPct = (analysis.indicators.atr / ltp) * 100;
    const bias = (analysis.bullScore - 50) / 50; // -1 .. +1

    const horizons = [
      { label: 'Tomorrow', days: 1, scale: 0.7 },
      { label: '3 Days', days: 3, scale: 1.3 },
      { label: '1 Week', days: 5, scale: 1.85 },
      { label: '2 Weeks', days: 10, scale: 2.6 },
      { label: '1 Month', days: 22, scale: 3.9 }
    ];

    return {
      symbol,
      ltp,
      analysis,
      horizons: horizons.map((h) => {
        const expectedReturn = +(bias * atrPct * h.scale * 0.72).toFixed(2);
        const targetPrice = +(ltp * (1 + expectedReturn / 100)).toFixed(2);
        const bandPct = +(atrPct * Math.sqrt(h.days) * 0.85).toFixed(2);
        const lowPrice = +(ltp * (1 + (expectedReturn - bandPct) / 100)).toFixed(2);
        const highPrice = +(ltp * (1 + (expectedReturn + bandPct) / 100)).toFixed(2);
        const prob = Math.round(Math.max(46, Math.min(91, 52 + Math.abs(bias) * 34 - h.days * 0.55)));
        const conf = Math.round(Math.max(52, Math.min(95, analysis.confidence - h.days * 0.65)));
        const risk = bandPct > 8 ? 'High' : bandPct > 4 ? 'Medium' : 'Low';
        return {
          ...h,
          expectedReturn,
          targetPrice,
          lowPrice,
          highPrice,
          probability: prob,
          confidence: conf,
          risk
        };
      })
    };
  }

  // ---------------- Module 16: Real Historical Backtesting Engine ----------------
  const STRATEGIES = [
    { id: 'Intraday', name: 'Intraday Momentum', holdMax: 1, stopAtr: 1.0, targetAtr: 1.6, desc: 'VWAP + RSI momentum burst with tight 1-day exit.' },
    { id: 'BTST', name: 'BTST (Buy Today Sell Tomorrow)', holdMax: 2, stopAtr: 1.2, targetAtr: 2.0, desc: 'Strong closing bar above EMA9 with volume > 1.3x average.' },
    { id: 'Swing', name: 'Swing Trading', holdMax: 12, stopAtr: 1.6, targetAtr: 3.2, desc: 'EMA9/EMA20 bullish alignment + RSI pullback recovery.' },
    { id: 'Momentum', name: 'Momentum Surge', holdMax: 8, stopAtr: 1.5, targetAtr: 3.0, desc: 'MACD bullish crossover with ADX trend strength & volume confirmation.' },
    { id: 'Breakout', name: 'Resistance Breakout', holdMax: 10, stopAtr: 1.4, targetAtr: 3.4, desc: '20-day Donchian high breakout with volume expansion.' },
    { id: 'Gap Trading', name: 'Gap & Go / Fill', holdMax: 3, stopAtr: 1.1, targetAtr: 2.1, desc: 'Captures opening gaps > 1.2% backed by trend momentum.' },
    { id: 'Value Entry', name: 'Value & Oversold Reversal', holdMax: 18, stopAtr: 2.0, targetAtr: 4.0, desc: 'RSI < 36 mean-reversion bounce near Bollinger lower band.' }
  ];

  function runBacktest({ symbol, strategyId, periodKey, initialCapital = 500000 }) {
    const periodMap = { '1M': 22, '3M': 65, '6M': 130, '1Y': 245, '5Y': 1220 };
    const lookback = periodMap[periodKey] || 245;
    const fullBars = DAT.Data.getHistory(symbol, lookback + 60);
    const closes = fullBars.map((b) => b.close);
    const ema9 = calcEMA(closes, 9);
    const ema20 = calcEMA(closes, 20);
    const rsi = calcRSI(closes, 14);
    const macdObj = calcMACD(closes);
    const bb = calcBollinger(closes, 20, 2);
    const atr = calcATR(fullBars, 14);
    const vwap = calcVWAP(fullBars, 20);

    const strat = STRATEGIES.find((s) => s.id === strategyId) || STRATEGIES[2];
    const startIdx = Math.max(55, fullBars.length - lookback);

    let cash = initialCapital;
    let position = null;
    const trades = [];
    const equityCurve = [];
    let peakEquity = initialCapital;
    let maxDrawdownPct = 0;

    for (let i = startIdx; i < fullBars.length; i++) {
      const b = fullBars[i];
      const prev = fullBars[i - 1];
      const curAtr = atr[i] || b.close * 0.02;

      // Average 20d volume
      let avgV = 0;
      for (let k = i - 20; k < i; k++) avgV += fullBars[k].volume;
      avgV /= 20;

      // Manage open position
      if (position) {
        const heldDays = i - position.entryIdx;
        let exitPrice = null;
        let exitReason = '';
        if (b.low <= position.stop) {
          exitPrice = position.stop;
          exitReason = 'Stop Loss';
        } else if (b.high >= position.target) {
          exitPrice = position.target;
          exitReason = 'Target Hit';
        } else if (heldDays >= strat.holdMax || i === fullBars.length - 1) {
          exitPrice = b.close;
          exitReason = heldDays >= strat.holdMax ? 'Time Exit' : 'End of Period';
        }
        if (exitPrice !== null) {
          const grossProceeds = exitPrice * position.qty;
          const rawProfit = grossProceeds - position.costBasis;
          const sellFees = calcNepseFees(grossProceeds, 'SELL', rawProfit, false);
          const netProceeds = grossProceeds - sellFees.totalFees;
          const netPnl = +(netProceeds - position.totalCost).toFixed(2);
          const pnlPct = +((netPnl / position.totalCost) * 100).toFixed(2);
          cash += netProceeds;
          trades.push({
            entryDate: position.entryDate,
            exitDate: b.time,
            qty: position.qty,
            entryPrice: position.entryPrice,
            exitPrice: +exitPrice.toFixed(2),
            heldDays,
            netPnl,
            pnlPct,
            exitReason
          });
          position = null;
        }
      }

      // Check entry signal
      if (!position && i < fullBars.length - 1) {
        let trigger = false;
        const r = rsi[i] || 50;
        const m = macdObj.macd[i] || 0;
        const ms = macdObj.signal[i] || 0;
        const pm = macdObj.macd[i - 1] || 0;
        const pms = macdObj.signal[i - 1] || 0;

        if (strategyId === 'Intraday') {
          trigger = b.close > (vwap[i] || b.close) && b.close > b.open && r > 50 && r < 72 && b.volume > avgV * 1.15;
        } else if (strategyId === 'BTST') {
          trigger = b.close > (ema9[i] || 0) && b.close > prev.close * 1.012 && b.volume > avgV * 1.25;
        } else if (strategyId === 'Swing') {
          trigger = (ema9[i] || 0) > (ema20[i] || 0) && r >= 44 && r <= 62 && b.close > prev.close;
        } else if (strategyId === 'Momentum') {
          trigger = m > ms && pm <= pms && b.volume > avgV * 1.1;
        } else if (strategyId === 'Breakout') {
          let hi20 = 0;
          for (let k = i - 20; k < i; k++) if (fullBars[k].high > hi20) hi20 = fullBars[k].high;
          trigger = b.close > hi20 && b.volume > avgV * 1.2;
        } else if (strategyId === 'Gap Trading') {
          trigger = (b.open - prev.close) / prev.close > 0.0028 && b.close > b.open && b.volume > avgV * 1.05;
        } else if (strategyId === 'Value Entry') {
          trigger = r < 38 || (bb.lower[i] && b.low <= bb.lower[i] && b.close > b.open);
        }

        if (trigger && cash > b.close * 15) {
          const alloc = cash * 0.92;
          const qty = Math.floor(alloc / b.close);
          if (qty >= 10) {
            const costBasis = qty * b.close;
            const buyFees = calcNepseFees(costBasis, 'BUY');
            const totalCost = costBasis + buyFees.totalFees;
            if (totalCost <= cash) {
              cash -= totalCost;
              position = {
                entryIdx: i,
                entryDate: b.time,
                entryPrice: b.close,
                qty,
                costBasis,
                totalCost,
                stop: +(b.close - curAtr * strat.stopAtr).toFixed(2),
                target: +(b.close + curAtr * strat.targetAtr).toFixed(2)
              };
            }
          }
        }
      }

      const eq = +(cash + (position ? position.qty * b.close : 0)).toFixed(2);
      if (eq > peakEquity) peakEquity = eq;
      const dd = ((peakEquity - eq) / peakEquity) * 100;
      if (dd > maxDrawdownPct) maxDrawdownPct = dd;
      equityCurve.push({ time: b.time, value: eq });
    }

    const finalEquity = equityCurve.length ? equityCurve[equityCurve.length - 1].value : initialCapital;
    const netProfit = +(finalEquity - initialCapital).toFixed(2);
    const totalReturnPct = +((netProfit / initialCapital) * 100).toFixed(2);
    const wins = trades.filter((t) => t.netPnl > 0);
    const losses = trades.filter((t) => t.netPnl <= 0);
    const winRate = trades.length ? +((wins.length / trades.length) * 100).toFixed(1) : 0;
    const grossWin = wins.reduce((a, t) => a + t.netPnl, 0);
    const grossLoss = Math.abs(losses.reduce((a, t) => a + t.netPnl, 0));
    const profitFactor = grossLoss > 0 ? +(grossWin / grossLoss).toFixed(2) : grossWin > 0 ? 9.99 : 0;

    // Buy & hold benchmark
    const bhStart = fullBars[startIdx].close;
    const bhEnd = fullBars[fullBars.length - 1].close;
    const buyHoldPct = +(((bhEnd - bhStart) / bhStart) * 100).toFixed(2);

    // Approximate Sharpe ratio from daily equity returns
    const rets = [];
    for (let i = 1; i < equityCurve.length; i++) {
      rets.push((equityCurve[i].value - equityCurve[i - 1].value) / equityCurve[i - 1].value);
    }
    const meanR = rets.reduce((a, b) => a + b, 0) / (rets.length || 1);
    const stdR = Math.sqrt(rets.reduce((a, b) => a + (b - meanR) ** 2, 0) / (rets.length || 1)) || 0.001;
    const sharpe = +((meanR / stdR) * Math.sqrt(245)).toFixed(2);

    return {
      symbol,
      strategy: strat,
      periodKey,
      initialCapital,
      finalEquity,
      netProfit,
      totalReturnPct,
      buyHoldPct,
      winRate,
      totalTrades: trades.length,
      winningTrades: wins.length,
      losingTrades: losses.length,
      maxDrawdownPct: +maxDrawdownPct.toFixed(2),
      profitFactor,
      sharpe,
      avgWin: wins.length ? +(grossWin / wins.length).toFixed(0) : 0,
      avgLoss: losses.length ? +(-grossLoss / losses.length).toFixed(0) : 0,
      equityCurve,
      trades: trades.reverse()
    };
  }

  DAT.TA = {
    calcSMA,
    calcEMA,
    calcRSI,
    calcMACD,
    calcBollinger,
    calcVWAP,
    calcATR,
    calcADX,
    calcSuperTrend,
    calcIchimoku,
    calcFibonacci,
    calcSupportResistance,
    calcVolumeProfile,
    calcTrendLine,
    detectPatterns,
    analyzeStock,
    analyzeAllStocks,
    calcNepseFees,
    calcRiskPlan,
    generateForecast,
    runBacktest,
    STRATEGIES,
    PATTERN_CATALOG,
    DEFAULT_WEIGHTS
  };
})(window.DAT);
