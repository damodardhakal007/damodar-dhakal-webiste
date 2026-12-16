/* ==========================================================================
   Dhakal AI Trader — NEPSE Market Universe, OHLCV Engine & Data Sources (M25)
   ========================================================================== */
window.DAT = window.DAT || {};

(function (DAT) {
  'use strict';

  // Seeded deterministic PRNG (Mulberry32)
  function mulberry32(seed) {
    let a = seed >>> 0;
    return function () {
      a |= 0;
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function hashStr(str) {
    let h = 2166136261;
    for (let i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }

  const SECTORS = [
    'Commercial Banks',
    'Hydropower',
    'Life Insurance',
    'Non-Life Insurance',
    'Microfinance',
    'Development Banks',
    'Finance',
    'Manufacturing',
    'Hotels & Tourism',
    'Investment',
    'Trading',
    'Others'
  ];

  // 36 real NEPSE scrips with realistic fundamental & market profiles
  const RAW_STOCKS = [
    { symbol: 'NABIL', name: 'Nabil Bank Limited', sector: 'Commercial Banks', basePrice: 548, changePct: 3.12, vol: 284500, avgVol: 145000, pe: 19.4, eps: 28.25, div: 11.0, bonus: 10.0, rightShare: 0, mcap: 148.2, delivery: 74, instFlow: 88, trendBias: 0.0007, patternHint: 'breakout', agmDate: '2026-12-28' },
    { symbol: 'EBL', name: 'Everest Bank Limited', sector: 'Commercial Banks', basePrice: 618, changePct: 1.85, vol: 142300, avgVol: 95000, pe: 18.1, eps: 34.14, div: 15.5, bonus: 10.0, rightShare: 0, mcap: 72.8, delivery: 78, instFlow: 81, trendBias: 0.0005, patternHint: 'cup', agmDate: '2027-01-05' },
    { symbol: 'NICA', name: 'NIC Asia Bank Ltd.', sector: 'Commercial Banks', basePrice: 432, changePct: -1.42, vol: 196200, avgVol: 162000, pe: 24.8, eps: 17.42, div: 5.0, bonus: 14.0, rightShare: 0, mcap: 64.4, delivery: 58, instFlow: 42, trendBias: -0.0003, patternHint: 'double_bottom', agmDate: '2027-01-12' },
    { symbol: 'NIMB', name: 'Nepal Investment Mega Bank', sector: 'Commercial Banks', basePrice: 226, changePct: 2.26, vol: 312000, avgVol: 188000, pe: 15.6, eps: 14.48, div: 4.0, bonus: 6.0, rightShare: 0, mcap: 77.1, delivery: 69, instFlow: 76, trendBias: 0.0004, patternHint: 'triangle', agmDate: '2027-01-18' },
    { symbol: 'SCB', name: 'Standard Chartered Bank Nepal', sector: 'Commercial Banks', basePrice: 642, changePct: 0.94, vol: 64200, avgVol: 52000, pe: 17.2, eps: 37.33, div: 19.0, bonus: 6.5, rightShare: 0, mcap: 60.5, delivery: 84, instFlow: 79, trendBias: 0.0004, patternHint: 'rectangle', agmDate: '2026-12-22' },
    { symbol: 'GBIME', name: 'Global IME Bank Limited', sector: 'Commercial Banks', basePrice: 242, changePct: 2.54, vol: 398400, avgVol: 215000, pe: 14.3, eps: 16.92, div: 5.5, bonus: 5.5, rightShare: 0, mcap: 87.4, delivery: 72, instFlow: 84, trendBias: 0.0005, patternHint: 'flag', agmDate: '2026-12-29' },
    { symbol: 'HBL', name: 'Himalayan Bank Limited', sector: 'Commercial Banks', basePrice: 238, changePct: -0.83, vol: 121000, avgVol: 118000, pe: 21.5, eps: 11.07, div: 0.0, bonus: 5.0, rightShare: 0, mcap: 51.6, delivery: 61, instFlow: 48, trendBias: -0.0002, patternHint: 'rectangle', agmDate: '2027-01-20' },
    { symbol: 'PRVU', name: 'Prabhu Bank Limited', sector: 'Commercial Banks', basePrice: 219, changePct: 1.39, vol: 245000, avgVol: 175000, pe: 16.2, eps: 13.52, div: 3.1, bonus: 4.5, rightShare: 0, mcap: 51.5, delivery: 66, instFlow: 68, trendBias: 0.0003, patternHint: 'triangle', agmDate: '2027-01-14' },

    { symbol: 'SHPC', name: 'Sanima Mai Hydropower Ltd.', sector: 'Hydropower', basePrice: 512, changePct: 4.49, vol: 342800, avgVol: 132000, pe: 26.4, eps: 19.39, div: 10.5, bonus: 10.0, rightShare: 0, mcap: 17.4, delivery: 68, instFlow: 86, trendBias: 0.0008, patternHint: 'breakout', agmDate: '2026-12-26' },
    { symbol: 'CHCL', name: 'Chilime Hydropower Co. Ltd.', sector: 'Hydropower', basePrice: 564, changePct: 2.92, vol: 198400, avgVol: 114000, pe: 31.2, eps: 18.08, div: 10.0, bonus: 10.0, rightShare: 0, mcap: 45.0, delivery: 73, instFlow: 82, trendBias: 0.0006, patternHint: 'flag', agmDate: '2026-12-30' },
    { symbol: 'UPPER', name: 'Upper Tamakoshi Hydropower', sector: 'Hydropower', basePrice: 214, changePct: -2.73, vol: 412000, avgVol: 290000, pe: 48.0, eps: 4.46, div: 0.0, bonus: 0.0, rightShare: 100, mcap: 45.3, delivery: 49, instFlow: 34, trendBias: -0.0004, patternHint: 'head_shoulders', agmDate: '2027-02-04' },
    { symbol: 'AKPL', name: 'Arun Kabeli Power Ltd.', sector: 'Hydropower', basePrice: 298, changePct: 5.67, vol: 468000, avgVol: 165000, pe: 29.5, eps: 10.10, div: 0.0, bonus: 8.0, rightShare: 50, mcap: 11.6, delivery: 62, instFlow: 77, trendBias: 0.0008, patternHint: 'pennant', agmDate: '2027-01-09' },
    { symbol: 'API', name: 'Api Power Company Ltd.', sector: 'Hydropower', basePrice: 274, changePct: 3.79, vol: 378200, avgVol: 174000, pe: 27.8, eps: 9.86, div: 5.0, bonus: 5.0, rightShare: 40, mcap: 15.8, delivery: 64, instFlow: 75, trendBias: 0.0006, patternHint: 'double_bottom', agmDate: '2027-01-16' },
    { symbol: 'BPCL', name: 'Butwal Power Company Ltd.', sector: 'Hydropower', basePrice: 438, changePct: 1.62, vol: 118500, avgVol: 82000, pe: 28.1, eps: 15.58, div: 12.5, bonus: 5.0, rightShare: 0, mcap: 14.9, delivery: 75, instFlow: 71, trendBias: 0.0004, patternHint: 'cup', agmDate: '2027-01-11' },
    { symbol: 'NGPL', name: 'Ngadi Group Power Ltd.', sector: 'Hydropower', basePrice: 366, changePct: 9.91, vol: 592000, avgVol: 148000, pe: 33.4, eps: 10.96, div: 4.5, bonus: 5.0, rightShare: 100, mcap: 6.8, delivery: 54, instFlow: 89, trendBias: 0.0009, patternHint: 'breakout', agmDate: '2027-01-22' },
    { symbol: 'RADHI', name: 'Radhi Bidyut Company Ltd.', sector: 'Hydropower', basePrice: 446, changePct: -3.46, vol: 234000, avgVol: 155000, pe: 34.8, eps: 12.82, div: 4.75, bonus: 4.75, rightShare: 0, mcap: 8.2, delivery: 47, instFlow: 31, trendBias: -0.0005, patternHint: 'double_top', agmDate: '2027-01-27' },

    { symbol: 'NLIC', name: 'Nepal Life Insurance Co.', sector: 'Life Insurance', basePrice: 742, changePct: 2.49, vol: 156400, avgVol: 98000, pe: 36.2, eps: 20.50, div: 11.0, bonus: 10.0, rightShare: 0, mcap: 60.9, delivery: 76, instFlow: 83, trendBias: 0.0006, patternHint: 'cup', agmDate: '2027-01-08' },
    { symbol: 'LICN', name: 'Life Insurance Corp. Nepal', sector: 'Life Insurance', basePrice: 1245, changePct: 1.38, vol: 42100, avgVol: 34000, pe: 42.1, eps: 29.57, div: 10.0, bonus: 10.0, rightShare: 88.45, mcap: 33.0, delivery: 81, instFlow: 74, trendBias: 0.0004, patternHint: 'rectangle', agmDate: '2027-01-19' },
    { symbol: 'SJLIC', name: 'SuryaJyoti Life Insurance', sector: 'Life Insurance', basePrice: 536, changePct: -1.65, vol: 98400, avgVol: 88000, pe: 32.8, eps: 16.34, div: 10.26, bonus: 10.0, rightShare: 0, mcap: 24.4, delivery: 63, instFlow: 46, trendBias: -0.0002, patternHint: 'triangle', agmDate: '2027-01-25' },

    { symbol: 'NLG', name: 'NLG Insurance Company Ltd.', sector: 'Non-Life Insurance', basePrice: 882, changePct: 3.28, vol: 84200, avgVol: 48000, pe: 28.4, eps: 31.05, div: 5.5, bonus: 5.0, rightShare: 62.56, mcap: 13.6, delivery: 72, instFlow: 79, trendBias: 0.0006, patternHint: 'flag', agmDate: '2027-01-15' },
    { symbol: 'SICL', name: 'Shikhar Insurance Co. Ltd.', sector: 'Non-Life Insurance', basePrice: 816, changePct: 0.86, vol: 52600, avgVol: 45000, pe: 26.9, eps: 30.33, div: 10.0, bonus: 10.0, rightShare: 0, mcap: 21.7, delivery: 77, instFlow: 70, trendBias: 0.0003, patternHint: 'rectangle', agmDate: '2027-01-21' },
    { symbol: 'IGI', name: 'IGI Prudential Insurance', sector: 'Non-Life Insurance', basePrice: 584, changePct: -2.18, vol: 76500, avgVol: 61000, pe: 29.1, eps: 20.07, div: 9.73, bonus: 0.0, rightShare: 0, mcap: 17.7, delivery: 55, instFlow: 39, trendBias: -0.0003, patternHint: 'breakdown', agmDate: '2027-02-02' },

    { symbol: 'CBBL', name: 'Chhimek Laghubitta Bittiya', sector: 'Microfinance', basePrice: 1068, changePct: 2.10, vol: 68400, avgVol: 44000, pe: 22.8, eps: 46.84, div: 8.0, bonus: 7.0, rightShare: 0, mcap: 31.8, delivery: 79, instFlow: 80, trendBias: 0.0005, patternHint: 'breakout', agmDate: '2026-12-27' },
    { symbol: 'DDBL', name: 'Deprosc Laghubitta Bittiya', sector: 'Microfinance', basePrice: 912, changePct: 1.56, vol: 51200, avgVol: 39000, pe: 24.2, eps: 37.68, div: 10.0, bonus: 9.5, rightShare: 0, mcap: 15.6, delivery: 74, instFlow: 72, trendBias: 0.0004, patternHint: 'triangle', agmDate: '2027-01-07' },
    { symbol: 'FOWAD', name: 'Forward Microfinance', sector: 'Microfinance', basePrice: 1418, changePct: -4.19, vol: 48600, avgVol: 29000, pe: 35.6, eps: 39.83, div: 13.3, bonus: 13.3, rightShare: 0, mcap: 14.9, delivery: 48, instFlow: 28, trendBias: -0.0005, patternHint: 'double_top', agmDate: '2027-01-13' },

    { symbol: 'MNBBL', name: 'Muktinath Bikas Bank Ltd.', sector: 'Development Banks', basePrice: 416, changePct: 3.48, vol: 186400, avgVol: 102000, pe: 21.2, eps: 19.62, div: 0.0, bonus: 10.0, rightShare: 0, mcap: 29.3, delivery: 71, instFlow: 78, trendBias: 0.0006, patternHint: 'pennant', agmDate: '2026-12-31' },
    { symbol: 'GBBL', name: 'Garima Bikas Bank Limited', sector: 'Development Banks', basePrice: 404, changePct: 2.02, vol: 144000, avgVol: 96000, pe: 20.5, eps: 19.71, div: 10.5, bonus: 9.5, rightShare: 0, mcap: 22.9, delivery: 73, instFlow: 75, trendBias: 0.0004, patternHint: 'flag', agmDate: '2027-01-04' },
    { symbol: 'JBBL', name: 'Jyoti Bikas Bank Limited', sector: 'Development Banks', basePrice: 332, changePct: -1.19, vol: 112000, avgVol: 99000, pe: 26.7, eps: 12.43, div: 0.0, bonus: 5.0, rightShare: 0, mcap: 14.6, delivery: 59, instFlow: 44, trendBias: -0.0002, patternHint: 'rectangle', agmDate: '2027-01-23' },

    { symbol: 'ICFC', name: 'ICFC Finance Limited', sector: 'Finance', basePrice: 694, changePct: 6.12, vol: 264000, avgVol: 112000, pe: 34.9, eps: 19.89, div: 6.5, bonus: 6.5, rightShare: 0, mcap: 8.2, delivery: 56, instFlow: 82, trendBias: 0.0008, patternHint: 'breakout', agmDate: '2027-01-06' },
    { symbol: 'GFCL', name: 'Goodwill Finance Limited', sector: 'Finance', basePrice: 748, changePct: -5.32, vol: 194000, avgVol: 108000, pe: 41.2, eps: 18.15, div: 0.0, bonus: 0.0, rightShare: 0, mcap: 7.1, delivery: 43, instFlow: 25, trendBias: -0.0006, patternHint: 'breakdown', agmDate: '2027-01-29' },

    { symbol: 'SHIVM', name: 'Shivam Cements Limited', sector: 'Manufacturing', basePrice: 596, changePct: 3.65, vol: 278400, avgVol: 146000, pe: 32.4, eps: 18.40, div: 9.0, bonus: 8.55, rightShare: 0, mcap: 30.0, delivery: 69, instFlow: 85, trendBias: 0.0007, patternHint: 'double_bottom', agmDate: '2027-01-03' },
    { symbol: 'HDL', name: 'Himalayan Distillery Ltd.', sector: 'Manufacturing', basePrice: 1384, changePct: -2.05, vol: 61500, avgVol: 54000, pe: 44.5, eps: 31.10, div: 20.0, bonus: 15.0, rightShare: 0, mcap: 37.0, delivery: 64, instFlow: 49, trendBias: -0.0002, patternHint: 'head_shoulders', agmDate: '2027-01-17' },
    { symbol: 'UNL', name: 'Unilever Nepal Limited', sector: 'Manufacturing', basePrice: 44850, changePct: 0.78, vol: 420, avgVol: 310, pe: 22.1, eps: 2029.4, div: 1714.0, bonus: 0.0, rightShare: 0, mcap: 41.3, delivery: 91, instFlow: 86, trendBias: 0.0004, patternHint: 'rectangle', agmDate: '2026-12-21' },

    { symbol: 'SHL', name: 'Soaltee Hotel Limited', sector: 'Hotels & Tourism', basePrice: 528, changePct: 2.72, vol: 174200, avgVol: 112000, pe: 39.8, eps: 13.27, div: 26.8, bonus: 10.0, rightShare: 0, mcap: 49.0, delivery: 71, instFlow: 77, trendBias: 0.0006, patternHint: 'flag', agmDate: '2026-12-24' },

    { symbol: 'HIDCL', name: 'Hydroelectricity Inv. & Dev.', sector: 'Investment', basePrice: 268, changePct: 4.28, vol: 486200, avgVol: 218000, pe: 38.4, eps: 6.98, div: 5.26, bonus: 5.0, rightShare: 0, mcap: 61.2, delivery: 63, instFlow: 84, trendBias: 0.0007, patternHint: 'breakout', agmDate: '2027-01-10' },
    { symbol: 'CIT', name: 'Citizen Investment Trust', sector: 'Investment', basePrice: 2140, changePct: 1.18, vol: 38400, avgVol: 31000, pe: 43.2, eps: 49.54, div: 14.0, bonus: 14.0, rightShare: 0, mcap: 129.6, delivery: 80, instFlow: 76, trendBias: 0.0004, patternHint: 'cup', agmDate: '2027-02-01' },
    { symbol: 'NIFRA', name: 'Nepal Infrastructure Bank', sector: 'Investment', basePrice: 248, changePct: 1.64, vol: 294000, avgVol: 195000, pe: 34.1, eps: 7.27, div: 4.21, bonus: 0.0, rightShare: 0, mcap: 53.5, delivery: 67, instFlow: 73, trendBias: 0.0003, patternHint: 'triangle', agmDate: '2027-01-14' },

    { symbol: 'STC', name: 'Salt Trading Corporation', sector: 'Trading', basePrice: 5420, changePct: 1.92, vol: 6850, avgVol: 4800, pe: 68.5, eps: 79.12, div: 15.0, bonus: 15.0, rightShare: 0, mcap: 17.4, delivery: 82, instFlow: 71, trendBias: 0.0005, patternHint: 'pennant', agmDate: '2027-01-30' },

    { symbol: 'NTC', name: 'Nepal Doorsanchar Co. Ltd.', sector: 'Others', basePrice: 918, changePct: 0.88, vol: 89400, avgVol: 72000, pe: 23.4, eps: 39.23, div: 40.0, bonus: 0.0, rightShare: 0, mcap: 165.2, delivery: 86, instFlow: 80, trendBias: 0.0003, patternHint: 'rectangle', agmDate: '2027-01-08' },
    { symbol: 'NRIC', name: 'Nepal Reinsurance Co. Ltd.', sector: 'Others', basePrice: 842, changePct: 3.19, vol: 214000, avgVol: 128000, pe: 47.6, eps: 17.69, div: 4.75, bonus: 4.75, rightShare: 0, mcap: 108.0, delivery: 68, instFlow: 82, trendBias: 0.0006, patternHint: 'breakout', agmDate: '2027-01-24' }
  ];

  // Generate 5 years of realistic trading-day OHLCV bars (NEPSE trades Sun–Thu)
  function generateHistory(stock, barsCount) {
    const count = barsCount || 1260; // ~5 years of NEPSE trading days
    const rand = mulberry32(hashStr(stock.symbol + '_NEPSE_V2'));
    const bars = [];
    const endDate = new Date(2026, 11, 16); // Dec 16, 2026

    // Build backward calendar of NEPSE trading days (Sun=0 .. Thu=4)
    const dates = [];
    const cur = new Date(endDate);
    while (dates.length < count) {
      const dow = cur.getDay();
      if (dow !== 5 && dow !== 6) {
        dates.push(new Date(cur));
      }
      cur.setDate(cur.getDate() - 1);
    }
    dates.reverse();

    // Synthesize log-price path with realistic volatility clustering & trend regimes
    const logReturns = new Array(count);
    let volRegime = 0.014;
    let regimeDrift = stock.trendBias;
    for (let i = 0; i < count; i++) {
      if (i % 45 === 0) {
        volRegime = 0.011 + rand() * 0.014;
        regimeDrift = stock.trendBias + (rand() - 0.48) * 0.0014;
      }
      // Box-Muller approximate normal
      const z = (rand() + rand() + rand() + rand() - 2) * 1.22;
      let ret = regimeDrift + z * volRegime;
      // NEPSE daily price circuit limit ±10%
      if (ret > 0.095) ret = 0.095;
      if (ret < -0.095) ret = -0.095;
      logReturns[i] = ret;
    }

    // Shape the final 65 bars to exhibit realistic pattern structures matching patternHint
    const tail = 65;
    const startTail = count - tail;
    for (let k = 0; k < tail; k++) {
      const idx = startTail + k;
      const p = k / tail;
      if (stock.patternHint === 'breakout') {
        logReturns[idx] = p < 0.78 ? (rand() - 0.5) * 0.011 : 0.012 + rand() * 0.014;
      } else if (stock.patternHint === 'double_bottom') {
        if (p < 0.25) logReturns[idx] = -0.008 + (rand() - 0.5) * 0.01;
        else if (p < 0.45) logReturns[idx] = 0.009 + (rand() - 0.5) * 0.01;
        else if (p < 0.68) logReturns[idx] = -0.0085 + (rand() - 0.5) * 0.01;
        else logReturns[idx] = 0.011 + (rand() - 0.4) * 0.01;
      } else if (stock.patternHint === 'double_top') {
        if (p < 0.25) logReturns[idx] = 0.009 + (rand() - 0.5) * 0.01;
        else if (p < 0.45) logReturns[idx] = -0.008 + (rand() - 0.5) * 0.01;
        else if (p < 0.68) logReturns[idx] = 0.008 + (rand() - 0.5) * 0.01;
        else logReturns[idx] = -0.011 + (rand() - 0.6) * 0.01;
      } else if (stock.patternHint === 'cup') {
        if (p < 0.35) logReturns[idx] = -0.006 + (rand() - 0.5) * 0.009;
        else if (p < 0.72) logReturns[idx] = 0.0065 + (rand() - 0.5) * 0.009;
        else if (p < 0.86) logReturns[idx] = -0.0035 + (rand() - 0.5) * 0.007;
        else logReturns[idx] = 0.011 + rand() * 0.01;
      } else if (stock.patternHint === 'flag' || stock.patternHint === 'pennant') {
        if (p < 0.4) logReturns[idx] = 0.011 + (rand() - 0.4) * 0.01;
        else if (p < 0.82) logReturns[idx] = -0.002 + (rand() - 0.5) * 0.008;
        else logReturns[idx] = 0.013 + rand() * 0.012;
      } else if (stock.patternHint === 'head_shoulders') {
        if (p < 0.18) logReturns[idx] = 0.008;
        else if (p < 0.3) logReturns[idx] = -0.008;
        else if (p < 0.48) logReturns[idx] = 0.011;
        else if (p < 0.65) logReturns[idx] = -0.011;
        else if (p < 0.78) logReturns[idx] = 0.006;
        else logReturns[idx] = -0.011;
      } else if (stock.patternHint === 'breakdown') {
        logReturns[idx] = p < 0.78 ? (rand() - 0.5) * 0.01 : -0.014 - rand() * 0.012;
      }
    }

    // Anchor final close to stock.basePrice
    const rawCloses = new Array(count);
    rawCloses[count - 1] = stock.basePrice;
    // Set second-to-last bar to honor stock.changePct accurately
    rawCloses[count - 2] = +(stock.basePrice / (1 + stock.changePct / 100)).toFixed(2);
    for (let i = count - 3; i >= 0; i--) {
      rawCloses[i] = Math.max(45, rawCloses[i + 1] / Math.exp(logReturns[i + 1]));
    }

    for (let i = 0; i < count; i++) {
      const close = +rawCloses[i].toFixed(2);
      const prevClose = i > 0 ? +rawCloses[i - 1].toFixed(2) : close;
      const gap = (rand() - 0.5) * 0.008;
      const open = i === count - 1 ? +(prevClose * (1 + gap * 0.6)).toFixed(2) : +(prevClose * (1 + gap)).toFixed(2);
      const bodyMax = Math.max(open, close);
      const bodyMin = Math.min(open, close);
      const wickUp = bodyMax * (0.003 + rand() * 0.014);
      const wickDn = bodyMin * (0.003 + rand() * 0.014);
      const high = +(bodyMax + wickUp).toFixed(2);
      const low = +Math.max(10, bodyMin - wickDn).toFixed(2);
      const volMult = i === count - 1
        ? stock.vol / Math.max(1, stock.avgVol)
        : 0.55 + rand() * 1.15 + (Math.abs((close - prevClose) / prevClose) > 0.025 ? 0.7 : 0);
      const volume = Math.max(100, Math.round(stock.avgVol * volMult));
      const d = dates[i];
      const yyyy = d.getFullYear();
      const mm = String(d.getMonth() + 1).padStart(2, '0');
      const dd = String(d.getDate()).padStart(2, '0');

      bars.push({
        time: `${yyyy}-${mm}-${dd}`,
        open,
        high,
        low,
        close,
        volume
      });
    }
    return bars;
  }

  // Build hydrated stock objects with 5Y history + 52W metrics
  const historyCache = {};
  const stocks = RAW_STOCKS.map((s) => {
    const bars = generateHistory(s, 1260);
    historyCache[s.symbol] = bars;
    const last = bars[bars.length - 1];
    const prev = bars[bars.length - 2];
    const yearBars = bars.slice(-245);
    let high52 = -Infinity;
    let low52 = Infinity;
    for (let i = 0; i < yearBars.length; i++) {
      if (yearBars[i].high > high52) high52 = yearBars[i].high;
      if (yearBars[i].low < low52) low52 = yearBars[i].low;
    }
    const turnover = +(last.close * last.volume / 1e6).toFixed(2); // Rs. Millions
    const isUpperCircuit = s.changePct >= 9.5;
    const isLowerCircuit = s.changePct <= -9.5;

    return {
      symbol: s.symbol,
      name: s.name,
      sector: s.sector,
      ltp: last.close,
      prevClose: prev.close,
      open: last.open,
      high: last.high,
      low: last.low,
      change: +(last.close - prev.close).toFixed(2),
      changePct: +(((last.close - prev.close) / prev.close) * 100).toFixed(2),
      volume: last.volume,
      avgVol: s.avgVol,
      volRatio: +(last.volume / s.avgVol).toFixed(2),
      turnover,
      high52: +high52.toFixed(2),
      low52: +low52.toFixed(2),
      pe: s.pe,
      eps: s.eps,
      dividend: s.div,
      bonus: s.bonus,
      rightShare: s.rightShare,
      marketCap: s.mcap, // Rs. Billions
      deliveryPct: s.delivery,
      instFlow: s.instFlow, // 0..100
      agmDate: s.agmDate,
      patternHint: s.patternHint,
      upperCircuit: isUpperCircuit,
      lowerCircuit: isLowerCircuit,
      largeTrade: last.volume > s.avgVol * 1.9,
      roe: +((s.eps / Math.max(10, s.basePrice / 3.2)) * 100).toFixed(1),
      growthYoY: +(4 + ((hashStr(s.symbol) % 240) / 10) - (s.changePct < -2 ? 6 : 0)).toFixed(1)
    };
  });

  const stockMap = {};
  stocks.forEach((s) => { stockMap[s.symbol] = s; });

  // Market-wide NEPSE index state
  const market = {
    nepseIndex: 2684.52,
    nepsePrev: 2648.14,
    nepseChange: 36.38,
    nepseChangePct: 1.37,
    sensitiveIndex: 472.18,
    sensitiveChangePct: 1.48,
    floatIndex: 186.44,
    floatChangePct: 1.29,
    totalTurnoverCr: 842.65, // Rs. 8.42 Arba
    totalShares: 16842500,
    totalTransactions: 78420,
    status: 'OPEN', // NEPSE Sun–Thu 11:00–15:00 NPT (simulated active)
    sessionLabel: 'Live Simulated Session (11:00–15:00 NPT)',
    foreignInflowCr: 14.82, // Rs. Crore net FII/NRN institutional flow
    foreignTrend: 'Net Accumulation (+18.4% WoW)',
    circuitStatus: {
      indexLevel: 'NORMAL',
      nextThreshold: '+4.0% (20 min halt)',
      upperCircuitCount: 1,
      lowerCircuitCount: 0
    }
  };

  // News Intelligence (Module 13)
  const newsFeed = [
    {
      id: 'n1',
      title: 'Nabil Bank reports 18.6% YoY surge in Q2 distributable profit; NPL drops to 2.94%',
      source: 'Official NEPSE Disclosure',
      category: 'NEPSE Disclosure',
      symbols: ['NABIL', 'GBIME', 'EBL'],
      sector: 'Commercial Banks',
      time: '14 mins ago',
      sentiment: 'Positive',
      impactScore: 91,
      confidenceScore: 94,
      summary: 'Strong credit growth paired with lower impairment charges boosts NABIL EPS trajectory and lifts sentiment across tier-1 commercial banks.'
    },
    {
      id: 'n2',
      title: 'NRB monetary policy mid-term review eases working capital & margin lending risk weights',
      source: 'National Financial News',
      category: 'Macro & NRB',
      symbols: ['NABIL', 'NIMB', 'SHIVM', 'HIDCL'],
      sector: 'Commercial Banks',
      time: '42 mins ago',
      sentiment: 'Positive',
      impactScore: 95,
      confidenceScore: 92,
      summary: 'Reduction in risk weight on share-backed loans above Rs. 5M unlocks fresh liquidity into NEPSE banking and large-cap counters.'
    },
    {
      id: 'n3',
      title: 'Sanima Mai & Chilime sign 10-year dry-season PPA revision with NEA at favorable tariff',
      source: 'Company Announcement',
      category: 'Company Announcement',
      symbols: ['SHPC', 'CHCL', 'AKPL'],
      sector: 'Hydropower',
      time: '1 hr ago',
      sentiment: 'Positive',
      impactScore: 87,
      confidenceScore: 89,
      summary: 'Higher dry-season revenue visibility strengthens cash flows and dividend capacity across high-margin hydropower operators.'
    },
    {
      id: 'n4',
      title: 'SEBON approves 100% right share pipeline for Ngadi Group Power (NGPL) and cautions on unverified rumors',
      source: 'SEBON Official Circular',
      category: 'SEBON',
      symbols: ['NGPL', 'API', 'AKPL'],
      sector: 'Hydropower',
      time: '2 hrs ago',
      sentiment: 'Positive',
      impactScore: 84,
      confidenceScore: 96,
      summary: 'Formal SEBON greenlight sparks heavy buying in NGPL, driving price near +10% positive circuit; SEBON reiterates strict compliance on insider disclosures.'
    },
    {
      id: 'n5',
      title: 'Goodwill Finance & Forward Microfinance face temporary margin compression amid higher provisioning',
      source: 'Official NEPSE Disclosure',
      category: 'NEPSE Disclosure',
      symbols: ['GFCL', 'FOWAD'],
      sector: 'Finance',
      time: '3 hrs ago',
      sentiment: 'Negative',
      impactScore: 78,
      confidenceScore: 88,
      summary: 'Elevated loan-loss provisions weigh on short-term quarterly earnings, prompting institutional rotation toward commercial banks.'
    },
    {
      id: 'n6',
      title: 'Shivam Cements resumes full clinker export dispatch to northern India border corridor',
      source: 'National Financial News',
      category: 'National Financial News',
      symbols: ['SHIVM'],
      sector: 'Manufacturing',
      time: '4 hrs ago',
      sentiment: 'Positive',
      impactScore: 82,
      confidenceScore: 86,
      summary: 'Higher plant utilization and export incentives expected to expand EBITDA margins by 210 bps over the next two quarters.'
    },
    {
      id: 'n7',
      title: 'Upper Tamakoshi schedules 18-day turbine maintenance shutdown for Unit-3 in Magh',
      source: 'Company Announcement',
      category: 'Company Announcement',
      symbols: ['UPPER', 'RADHI'],
      sector: 'Hydropower',
      time: '5 hrs ago',
      sentiment: 'Negative',
      impactScore: 72,
      confidenceScore: 90,
      summary: 'Planned maintenance temporarily lowers generation output during peak winter tariff window, keeping near-term rallies capped.'
    },
    {
      id: 'n8',
      title: 'Nepal Reinsurance & Nepal Life announce book-closure windows ahead of annual general meetings',
      source: 'Official NEPSE Disclosure',
      category: 'NEPSE Disclosure',
      symbols: ['NRIC', 'NLIC', 'NLG'],
      sector: 'Life Insurance',
      time: '6 hrs ago',
      sentiment: 'Neutral',
      impactScore: 68,
      confidenceScore: 95,
      summary: 'Dividend & bonus eligibility book-closure dates confirmed; institutional desks positioning ahead of AGM season.'
    }
  ];

  // Insider & Corporate Announcements for Dashboard (Module 1)
  const insiderAnnouncements = [
    { symbol: 'NABIL', type: 'Promoter Lock-in Update', detail: 'Institutional mutual fund increased stake by +145,000 units', time: '28m ago', sentiment: 'bull' },
    { symbol: 'NGPL', type: 'SEBON Right Approval', detail: '1:1 Right Share approved — Book close notice pending', time: '1h ago', sentiment: 'bull' },
    { symbol: 'SHPC', type: 'Dividend Book Close', detail: '10% Bonus + 10.5% Cash AGM scheduled Dec 26', time: '2h ago', sentiment: 'bull' },
    { symbol: 'GFCL', type: 'Compliance Notice', detail: 'SEBON sought clarification on unusual price movement', time: '3h ago', sentiment: 'bear' },
    { symbol: 'SHIVM', type: 'Board Meeting', detail: 'Board convenes to review Q2 export margin expansion', time: '4h ago', sentiment: 'bull' }
  ];

  // Live tick simulator — nudges prices gently within realistic NEPSE tick sizes
  function simulateMarketTick() {
    let adv = 0;
    let dec = 0;
    let indexDeltaPct = 0;

    stocks.forEach((s) => {
      const drift = (Math.random() - 0.485) * 0.0045;
      const tickStep = s.ltp >= 1000 ? 1 : 0.5;
      let nextPrice = s.ltp * (1 + drift);
      // Enforce ±10% daily circuit cap
      const maxP = s.prevClose * 1.10;
      const minP = s.prevClose * 0.90;
      nextPrice = Math.min(maxP, Math.max(minP, nextPrice));
      nextPrice = +(Math.round(nextPrice / tickStep) * tickStep).toFixed(2);

      s.ltp = nextPrice;
      if (nextPrice > s.high) s.high = nextPrice;
      if (nextPrice < s.low) s.low = nextPrice;
      s.change = +(s.ltp - s.prevClose).toFixed(2);
      s.changePct = +(((s.ltp - s.prevClose) / s.prevClose) * 100).toFixed(2);
      const addVol = Math.round(s.avgVol * (0.002 + Math.random() * 0.006));
      s.volume += addVol;
      s.volRatio = +(s.volume / s.avgVol).toFixed(2);
      s.turnover = +(s.ltp * s.volume / 1e6).toFixed(2);
      s.upperCircuit = s.changePct >= 9.5;
      s.lowerCircuit = s.changePct <= -9.5;

      // Sync latest OHLCV bar
      const bars = historyCache[s.symbol];
      if (bars && bars.length) {
        const last = bars[bars.length - 1];
        last.close = s.ltp;
        last.high = Math.max(last.high, s.ltp);
        last.low = Math.min(last.low, s.ltp);
        last.volume = s.volume;
      }

      if (s.changePct > 0) adv++;
      else if (s.changePct < 0) dec++;
      indexDeltaPct += s.changePct * (s.marketCap / 1600);
    });

    const newNepse = +(market.nepsePrev * (1 + Math.max(-0.055, Math.min(0.055, (market.nepseChangePct / 100) + (Math.random() - 0.49) * 0.0008)))).toFixed(2);
    market.nepseIndex = newNepse;
    market.nepseChange = +(market.nepseIndex - market.nepsePrev).toFixed(2);
    market.nepseChangePct = +(((market.nepseIndex - market.nepsePrev) / market.nepsePrev) * 100).toFixed(2);
    market.totalTurnoverCr = +(market.totalTurnoverCr + Math.random() * 1.8).toFixed(2);
    market.totalTransactions += Math.floor(40 + Math.random() * 90);
    market.circuitStatus.upperCircuitCount = stocks.filter((x) => x.upperCircuit).length;
    market.circuitStatus.lowerCircuitCount = stocks.filter((x) => x.lowerCircuit).length;

    return { adv, dec };
  }

  function getSectorStats() {
    const map = {};
    SECTORS.forEach((sec) => {
      map[sec] = { sector: sec, count: 0, avgChange: 0, turnover: 0, totalCap: 0, gainers: 0, losers: 0 };
    });
    stocks.forEach((s) => {
      const m = map[s.sector];
      if (!m) return;
      m.count++;
      m.avgChange += s.changePct;
      m.turnover += s.turnover;
      m.totalCap += s.marketCap;
      if (s.changePct > 0) m.gainers++;
      else if (s.changePct < 0) m.losers++;
    });
    return Object.values(map)
      .filter((m) => m.count > 0)
      .map((m) => ({
        ...m,
        avgChange: +(m.avgChange / m.count).toFixed(2),
        turnover: +m.turnover.toFixed(1),
        totalCap: +m.totalCap.toFixed(1)
      }))
      .sort((a, b) => b.avgChange - a.avgChange);
  }

  // Module 25: Data Source Adapter Layer
  const dataSourceConfig = {
    activeProvider: 'simulated_nepse_engine',
    providers: [
      {
        id: 'simulated_nepse_engine',
        name: 'Dhakal NEPSE Quantitative Simulator (Built-in)',
        type: 'Deterministic 5Y OHLCV + Live Tick Engine',
        status: 'Connected',
        latencyMs: 12,
        licensed: true,
        notes: 'Runs 100% locally in-browser on GitHub Pages with 36 NEPSE scrips and real technical analysis.'
      },
      {
        id: 'licensed_nepse_api',
        name: 'Official / Licensed NEPSE Market Data Feed',
        type: 'REST / WebSocket Adapter (Bring Your Own Key)',
        status: 'Standby',
        latencyMs: 0,
        licensed: true,
        endpoint: '',
        apiKey: '',
        notes: 'Plug in an authorized NEPSE data vendor proxy endpoint. Avoid unauthorized scraping; verify NEPSE/vendor licensing terms.'
      }
    ],
    async testCustomEndpoint(url, apiKey) {
      if (!url) return { ok: false, message: 'Please enter a valid HTTPS licensed data endpoint URL.' };
      const t0 = performance.now();
      try {
        const res = await fetch(url, {
          headers: apiKey ? { Authorization: `Bearer ${apiKey}` } : {}
        });
        const ms = Math.round(performance.now() - t0);
        if (!res.ok) return { ok: false, message: `HTTP ${res.status} (${ms}ms) — Verify API key & CORS headers.` };
        return { ok: true, message: `Connected successfully in ${ms}ms (HTTP ${res.status}).` };
      } catch (err) {
        return { ok: false, message: `Network/CORS error: ${err.message}. Ensure your licensed proxy enables CORS.` };
      }
    }
  };

  DAT.Data = {
    SECTORS,
    stocks,
    stockMap,
    market,
    newsFeed,
    insiderAnnouncements,
    dataSourceConfig,
    getHistory(symbol, limit) {
      const bars = historyCache[symbol] || [];
      if (!limit || limit >= bars.length) return bars;
      return bars.slice(-limit);
    },
    getStock(symbol) {
      return stockMap[symbol] || stocks[0];
    },
    getSectorStats,
    simulateMarketTick
  };
})(window.DAT);
