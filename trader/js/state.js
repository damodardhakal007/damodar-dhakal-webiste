/* ==========================================================================
   Dhakal AI Trader — Persistent Application State & Formatters
   ========================================================================== */
window.DAT = window.DAT || {};

(function (DAT) {
  'use strict';

  const STORAGE_KEY = 'dhakal_ai_trader_state_v1';

  const DEFAULT_STATE = {
    activeView: 'dashboard',
    selectedSymbol: 'NABIL',
    buySellMode: 'BOTH', // BUY_ONLY | SELL_ONLY | BOTH
    tier: 'Premium', // Free | Pro | Premium
    liveSimEnabled: true,

    // Module 2: Personal Trading Profile (Strictly NO TMS credentials)
    profile: {
      traderName: 'Damodar Dhakal',
      capital: 500000,
      dailyTargetPct: 2.0,
      maxLossPct: 1.0,
      preferredSectors: ['Hydropower', 'Commercial Banks'],
      riskLevel: 'Moderate', // Conservative | Moderate | Aggressive
      brokerNumber: '58 (Naasa Securities)',
      tmsNumber: 'TMS-58-004921', // Public reference code only — never password!
      favoriteStocks: ['NABIL', 'SHPC', 'EBL', 'CHCL', 'SHIVM', 'HIDCL']
    },

    // Module 3: Strategy Builder
    strategy: {
      activeStrategies: ['Swing', 'Breakout', 'Momentum'],
      minConfidence: 70,
      minVolRatio: 1.2,
      maxRiskLevel: 'High',
      preferProfileSectors: false
    },

    // Module 7: Portfolio Holdings
    portfolio: [
      { id: 'p1', symbol: 'NABIL', qty: 220, buyPrice: 518.0, buyDate: '2026-11-18', sector: 'Commercial Banks' },
      { id: 'p2', symbol: 'SHPC', qty: 260, buyPrice: 472.5, buyDate: '2026-11-26', sector: 'Hydropower' },
      { id: 'p3', symbol: 'EBL', qty: 140, buyPrice: 598.0, buyDate: '2026-10-08', sector: 'Commercial Banks' },
      { id: 'p4', symbol: 'UPPER', qty: 320, buyPrice: 234.0, buyDate: '2026-11-04', sector: 'Hydropower' },
      { id: 'p5', symbol: 'SHIVM', qty: 150, buyPrice: 562.0, buyDate: '2026-12-01', sector: 'Manufacturing' },
      { id: 'p6', symbol: 'NLIC', qty: 100, buyPrice: 715.0, buyDate: '2026-11-21', sector: 'Life Insurance' }
    ],

    // Module 8: Auto Watchlist & Alerts
    watchlist: ['NABIL', 'SHPC', 'EBL', 'CHCL', 'AKPL', 'SHIVM', 'HIDCL', 'NGPL'],
    alerts: [
      { id: 'a1', symbol: 'NABIL', type: 'Price Alert', condition: 'Above Rs. 555', active: true, triggered: false },
      { id: 'a2', symbol: 'SHPC', type: 'Volume Alert', condition: 'Vol > 2.0x Avg', active: true, triggered: true },
      { id: 'a3', symbol: 'NGPL', type: 'Circuit Alert', condition: 'Positive Circuit (+9.5%)', active: true, triggered: true },
      { id: 'a4', symbol: 'EBL', type: 'Dividend Alert', condition: '15.5% Cash + 10% Bonus', active: true, triggered: false },
      { id: 'a5', symbol: 'SCB', type: 'AGM Alert', condition: 'AGM on 2026-12-22', active: true, triggered: false },
      { id: 'a6', symbol: 'LICN', type: 'Right Share Alert', condition: '88.45% Right Pipeline', active: true, triggered: false }
    ],

    // Module 15: AI Trade Journal
    journal: [
      {
        id: 'j1',
        date: '2026-12-14',
        symbol: 'SHPC',
        side: 'BUY',
        qty: 200,
        entry: 478,
        exit: 506,
        holdingDays: 3,
        pnl: 4980,
        emotion: 'Disciplined',
        reason: 'Volume breakout above 475 resistance with Hydro sector leadership and MACD cross.',
        mistakes: 'Exited 10% early before full target.',
        aiReview: 'Strong rule alignment (+5.9% gross). Consider using a 1.5% trailing stop to let breakout winners run.'
      },
      {
        id: 'j2',
        date: '2026-12-11',
        symbol: 'NABIL',
        side: 'BUY',
        qty: 180,
        entry: 522,
        exit: 544,
        holdingDays: 4,
        pnl: 3320,
        emotion: 'Calm',
        reason: 'Banking index reversal + RSI recovering from 46 + institutional accumulation.',
        mistakes: 'None — respected stop loss and target plan.',
        aiReview: 'Textbook swing execution. Risk-to-reward was 2.1:1 with clean confirmation across VWAP and volume.'
      },
      {
        id: 'j3',
        date: '2026-12-08',
        symbol: 'GFCL',
        side: 'BUY',
        qty: 120,
        entry: 792,
        exit: 758,
        holdingDays: 2,
        pnl: -4510,
        emotion: 'FOMO',
        reason: 'Chased finance sector rally late in session without checking RSI overbought warning.',
        mistakes: 'Entered above upper Bollinger Band; ignored 1% max loss rule.',
        aiReview: 'Behavioral alert: FOMO entries in high-beta Finance scrips hurt win rate. Enforce AI Risk Calculator position sizing before order preparation.'
      },
      {
        id: 'j4',
        date: '2026-12-03',
        symbol: 'SHIVM',
        side: 'BUY',
        qty: 150,
        entry: 554,
        exit: 589,
        holdingDays: 5,
        pnl: 4610,
        emotion: 'Confident',
        reason: 'Double bottom reversal + cement export positive disclosure.',
        mistakes: 'Slightly wide initial stop.',
        aiReview: 'Great fundamental + technical confluence. Holding 5 days captured 82% of the swing leg.'
      },
      {
        id: 'j5',
        date: '2026-11-27',
        symbol: 'UPPER',
        side: 'BUY',
        qty: 250,
        entry: 236,
        exit: 226,
        holdingDays: 3,
        pnl: -2840,
        emotion: 'Impatient',
        reason: 'Tried to catch falling knife ahead of maintenance announcement.',
        mistakes: 'Entered below VWAP and EMA20.',
        aiReview: 'Avoid counter-trend buys when SuperTrend is bearish and news sentiment is negative.'
      },
      {
        id: 'j6',
        date: '2026-11-22',
        symbol: 'CHCL',
        side: 'BUY',
        qty: 160,
        entry: 528,
        exit: 556,
        holdingDays: 4,
        pnl: 3890,
        emotion: 'Disciplined',
        reason: 'Bull Flag breakout on 1.8x volume surge.',
        mistakes: 'None.',
        aiReview: 'High-conviction pattern trade with 88% AI confidence score. Replicate this setup.'
      }
    ],

    // Module 19: Notification Center
    notifications: {
      channels: {
        push: true,
        telegram: true,
        email: true,
        sms: false,
        browser: false
      },
      telegramHandle: '@dhakal_nepse_bot',
      emailAddress: 'trader@shukdevdhakal.com.np',
      feed: [
        { id: 'nt1', type: 'BUY Signal', symbol: 'NABIL', text: 'NABIL BUY Signal triggered (92% AI Confidence) — Target Rs. 574, SL Rs. 534', time: '4 mins ago', severity: 'bull', read: false },
        { id: 'nt2', type: 'Volume Alert', symbol: 'SHPC', text: 'SHPC Volume Explosion 2.6x average — Institutional breakout confirmed', time: '16 mins ago', severity: 'cyan', read: false },
        { id: 'nt3', type: 'News Alert', symbol: 'NGPL', text: 'SEBON approves 100% right share pipeline for NGPL — Approaching +10% circuit', time: '38 mins ago', severity: 'warn', read: false },
        { id: 'nt4', type: 'Target Hit', symbol: 'SHIVM', text: 'SHIVM crossed swing target zone Rs. 592 (+6.1% from entry)', time: '1 hr ago', severity: 'bull', read: true },
        { id: 'nt5', type: 'Stop Loss Hit', symbol: 'GFCL', text: 'GFCL breached trailing stop Rs. 755 — Risk guard alert issued', time: '2 hrs ago', severity: 'bear', read: true }
      ]
    },

    // Module 20: Automation & Broker Abstraction Layer (Zero TMS Password Storage)
    automation: {
      mode: 'ONE_CLICK_PREP', // MANUAL_ONLY | ONE_CLICK_PREP | BROKER_API_OAUTH
      requireConfirmation: true,
      selectedBrokerApi: 'Official OAuth / Broker API (Awaiting SEBON/NEPSE Partner Authorization)',
      oauthConnected: false,
      auditLog: [
        { id: 'au1', timestamp: '2026-12-16 11:24:10', mode: 'One-Click Order Prep', symbol: 'NABIL', side: 'BUY', qty: 150, price: 548, status: 'Prepared (User Confirmed)', note: 'TMS order slip copied; zero credentials stored.' },
        { id: 'au2', timestamp: '2026-12-15 14:12:04', mode: 'Manual Signal Only', symbol: 'SHPC', side: 'BUY', qty: 200, price: 492, status: 'Signal Logged', note: 'Reviewed in Strategy Builder.' },
        { id: 'au3', timestamp: '2026-12-14 13:05:44', mode: 'One-Click Order Prep', symbol: 'SHIVM', side: 'SELL', qty: 100, price: 590, status: 'Prepared (User Confirmed)', note: 'Partial profit booking per AI Advisor.' }
      ]
    },

    // Module 24: Admin Dashboard
    admin: {
      modelWeights: { ...DAT.TA.DEFAULT_WEIGHTS },
      users: [
        { id: 'u1', name: 'Damodar Dhakal', email: 'damodar@shukdevdhakal.com.np', tier: 'Premium', status: 'Active', joined: '2026-08-12', lastSeen: 'Online now' },
        { id: 'u2', name: 'Aarav Shrestha', email: 'aarav.nepse@gmail.com', tier: 'Pro', status: 'Active', joined: '2026-09-04', lastSeen: '12m ago' },
        { id: 'u3', name: 'Pratiksha Koirala', email: 'pratiksha.k@outlook.com', tier: 'Premium', status: 'Active', joined: '2026-10-19', lastSeen: '1h ago' },
        { id: 'u4', name: 'Suman Adhikari', email: 'suman.trader@yahoo.com', tier: 'Free', status: 'Active', joined: '2026-11-28', lastSeen: '3h ago' },
        { id: 'u5', name: 'Bikash Gurung', email: 'bikash.g@gmail.com', tier: 'Pro', status: 'Suspended', joined: '2026-07-15', lastSeen: '4d ago' }
      ],
      apiLogs: [
        { time: '11:42:08', endpoint: '/api/v1/nepse/quotes', status: 200, latency: '14ms', source: 'Simulated Engine' },
        { time: '11:41:55', endpoint: '/api/v1/ai/predictions', status: 200, latency: '38ms', source: 'TA + ML Scorer' },
        { time: '11:40:12', endpoint: '/api/v1/news/sebon-disclosures', status: 200, latency: '29ms', source: 'News Intelligence' },
        { time: '11:38:44', endpoint: '/api/v1/broker/oauth-status', status: 200, latency: '9ms', source: 'Broker Abstraction' },
        { time: '11:35:01', endpoint: '/api/v1/backtest/run', status: 200, latency: '62ms', source: 'Backtest Worker' }
      ]
    }
  };

  function deepMerge(target, src) {
    if (!src || typeof src !== 'object') return target;
    const out = Array.isArray(target) ? [...target] : { ...target };
    Object.keys(src).forEach((k) => {
      if (src[k] && typeof src[k] === 'object' && !Array.isArray(src[k]) && target[k] && typeof target[k] === 'object') {
        out[k] = deepMerge(target[k], src[k]);
      } else {
        out[k] = src[k];
      }
    });
    return out;
  }

  let state = null;

  function load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        state = deepMerge(DEFAULT_STATE, JSON.parse(raw));
        return state;
      }
    } catch (e) {
      // ignore storage errors
    }
    state = JSON.parse(JSON.stringify(DEFAULT_STATE));
    return state;
  }

  function save() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (e) {
      // ignore quota errors
    }
  }

  function reset() {
    state = JSON.parse(JSON.stringify(DEFAULT_STATE));
    save();
    return state;
  }

  load();

  // Formatters
  function fmtRs(val, decimals = 0) {
    const n = Number(val) || 0;
    const sign = n < 0 ? '-' : '';
    const abs = Math.abs(n);
    return `${sign}Rs. ${abs.toLocaleString('en-IN', { minimumFractionDigits: decimals, maximumFractionDigits: decimals })}`;
  }

  function fmtNum(val, decimals = 0) {
    return (Number(val) || 0).toLocaleString('en-IN', { minimumFractionDigits: decimals, maximumFractionDigits: decimals });
  }

  function fmtPct(val, withSign = true) {
    const n = Number(val) || 0;
    const sign = withSign && n > 0 ? '+' : '';
    return `${sign}${n.toFixed(2)}%`;
  }

  function generateJournalAIReview(entry) {
    const tips = [];
    if (entry.pnl > 0) {
      tips.push(`Profitable execution (${fmtRs(entry.pnl)}).`);
    } else {
      tips.push(`Loss recorded (${fmtRs(entry.pnl)}) — review entry confirmation and stop-loss sizing.`);
    }
    if (['FOMO', 'Greedy', 'Fearful', 'Impatient'].includes(entry.emotion)) {
      tips.push(`Emotional flag (${entry.emotion}): wait for candle close confirmation and enforce pre-trade checklist.`);
    } else {
      tips.push(`Healthy mindset (${entry.emotion}) contributed to rule consistency.`);
    }
    if (entry.holdingDays <= 1) tips.push('Short holding window — ensure NEPSE brokerage + DP charges do not erode edge.');
    else tips.push('Use trailing stop once price reaches +1.5x ATR to protect unrealized gains.');
    return tips.join(' ');
  }

  DAT.State = {
    get: () => state,
    save,
    reset,
    generateJournalAIReview
  };

  DAT.Fmt = {
    rs: fmtRs,
    num: fmtNum,
    pct: fmtPct,
    esc(str) {
      return String(str == null ? '' : str)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
    }
  };
})(window.DAT);
