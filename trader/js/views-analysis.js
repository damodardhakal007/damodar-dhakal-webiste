/* ==========================================================================
   Dhakal AI Trader — Analysis, Charts, Scanner, Heatmap, Risk, Journal,
   Backtesting & Comparison Views (Modules 9 to 17)
   ========================================================================== */
window.DAT = window.DAT || {};

(function (DAT) {
  'use strict';

  const F = () => DAT.Fmt;

  // Persistent chart UI options
  const chartPrefs = {
    rangeBars: 160,
    subIndicator: 'RSI',
    indicators: {
      ema: true,
      sma: false,
      vwap: true,
      bb: false,
      supertrend: false,
      ichimoku: false,
      sr: true,
      fibonacci: false,
      trendline: false,
      volumeProfile: false,
      patterns: true
    }
  };

  // ---------------- MODULE 9: ADVANCED CHART ----------------
  function renderCharts(el) {
    const st = DAT.State.get();
    const sym = st.selectedSymbol || 'NABIL';
    const analysis = DAT.TA.analyzeStock(sym);
    const s = analysis.stock;
    const ind = analysis.indicators;

    const overlayDefs = [
      { key: 'ema', label: 'EMA (9/20)' },
      { key: 'sma', label: 'SMA (20/50)' },
      { key: 'vwap', label: 'VWAP' },
      { key: 'bb', label: 'Bollinger Bands' },
      { key: 'supertrend', label: 'SuperTrend' },
      { key: 'ichimoku', label: 'Ichimoku Cloud' },
      { key: 'sr', label: 'Support / Resistance' },
      { key: 'fibonacci', label: 'Fibonacci' },
      { key: 'trendline', label: 'Trend Line' },
      { key: 'volumeProfile', label: 'Volume Profile' },
      { key: 'patterns', label: 'Pattern Detection' }
    ];

    el.innerHTML = `
      <div class="page-header">
        <div>
          <div class="page-title">${s.symbol} Advanced Technical Chart <span class="module-tag">Module 9</span></div>
          <div class="page-subtitle">${s.name} • ${s.sector} • Powered by TradingView Lightweight Charts</div>
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center">
          <select class="select" id="chartSymSel" style="width:190px">
            ${DAT.Data.stocks.map((x) => `<option value="${x.symbol}" ${x.symbol === sym ? 'selected' : ''}>${x.symbol} — Rs. ${x.ltp}</option>`).join('')}
          </select>
          <select class="select" id="chartRangeSel" style="width:120px">
            ${[{ v: 65, l: '3 Months' }, { v: 130, l: '6 Months' }, { v: 245, l: '1 Year' }, { v: 500, l: '2 Years' }, { v: 1200, l: '5 Years' }]
              .map((r) => `<option value="${r.v}" ${chartPrefs.rangeBars === r.v ? 'selected' : ''}>${r.l}</option>`).join('')}
          </select>
          <button class="btn btn-primary btn-sm" onclick="DAT.App.openOrderPrep('${s.symbol}','${analysis.action === 'SELL' ? 'SELL' : 'BUY'}')">Prepare Order</button>
        </div>
      </div>

      <!-- Live Indicator Ribbon -->
      <div class="grid grid-6" style="margin-bottom:14px">
        <div class="kpi-card">
          <div class="kpi-label">LTP / Change</div>
          <div class="kpi-value num" style="font-size:18px">Rs. ${s.ltp}</div>
          <div class="kpi-sub ${s.changePct >= 0 ? 'bull' : 'bear'} num"><b>${F().pct(s.changePct)}</b></div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">RSI (14)</div>
          <div class="kpi-value num" style="font-size:18px;color:${ind.rsi > 70 ? 'var(--bear)' : ind.rsi < 35 ? 'var(--bull)' : 'var(--accent-cyan)'}">${ind.rsi}</div>
          <div class="kpi-sub">${ind.rsi > 70 ? 'Overbought' : ind.rsi < 35 ? 'Oversold' : 'Neutral / Bullish'}</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">MACD / Signal</div>
          <div class="kpi-value num" style="font-size:18px">${ind.macd}</div>
          <div class="kpi-sub">Signal: ${ind.macdSignal} (${ind.macd >= ind.macdSignal ? 'Bullish' : 'Bearish'})</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">SuperTrend / ADX</div>
          <div class="kpi-value num ${ind.superTrendDir === 'Bullish' ? 'bull' : 'bear'}" style="font-size:17px">${ind.superTrendDir}</div>
          <div class="kpi-sub">ADX: ${ind.adx} • ATR: ${ind.atr}</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">Support / Resistance</div>
          <div class="kpi-value num" style="font-size:15px"><span class="bull">${ind.sr.s1}</span> / <span class="bear">${ind.sr.r1}</span></div>
          <div class="kpi-sub">VWAP: Rs. ${ind.vwap}</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">AI Signal</div>
          <div class="kpi-value num" style="font-size:18px"><span class="${analysis.action === 'BUY' ? 'bull' : analysis.action === 'SELL' ? 'bear' : 'warn'}">${analysis.action} ${analysis.confidence}%</span></div>
          <div class="kpi-sub">${analysis.patterns[0] ? analysis.patterns[0].name : ind.trendDir}</div>
        </div>
      </div>

      <!-- Indicator Toggle Toolbar -->
      <div class="card" style="margin-bottom:14px;padding:12px 14px">
        <div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:10px">
          <div class="chip-group" id="indOverlayChips">
            ${overlayDefs.map((o) => `
              <button class="chip ${chartPrefs.indicators[o.key] ? 'active' : ''}" data-ind="${o.key}">${o.label}</button>
            `).join('')}
          </div>
          <div style="display:flex;align-items:center;gap:6px">
            <span class="dim" style="font-size:11.5px;font-weight:600">Oscillator Pane:</span>
            ${['RSI', 'MACD', 'ATR', 'ADX', 'NONE'].map((sub) => `
              <button class="chip ${chartPrefs.subIndicator === sub ? 'active' : ''}" data-sub="${sub}">${sub}</button>
            `).join('')}
          </div>
        </div>
      </div>

      <div class="card">
        <div id="tvMainChart" class="chart-stage"></div>
        <div id="tvSubChart" class="subchart-stage" style="${chartPrefs.subIndicator === 'NONE' ? 'display:none' : ''}"></div>
      </div>
    `;

    el.querySelector('#chartSymSel').addEventListener('change', (e) => {
      st.selectedSymbol = e.target.value;
      DAT.State.save();
      renderCharts(el);
    });
    el.querySelector('#chartRangeSel').addEventListener('change', (e) => {
      chartPrefs.rangeBars = Number(e.target.value);
      renderCharts(el);
    });
    el.querySelectorAll('[data-ind]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const k = btn.dataset.ind;
        chartPrefs.indicators[k] = !chartPrefs.indicators[k];
        renderCharts(el);
      });
    });
    el.querySelectorAll('[data-sub]').forEach((btn) => {
      btn.addEventListener('click', () => {
        chartPrefs.subIndicator = btn.dataset.sub;
        renderCharts(el);
      });
    });

    // Mount TradingView Lightweight Charts on next frame
    requestAnimationFrame(() => {
      DAT.Charts.renderAdvancedChart({
        mainEl: el.querySelector('#tvMainChart'),
        subEl: el.querySelector('#tvSubChart'),
        symbol: sym,
        rangeBars: chartPrefs.rangeBars,
        indicators: chartPrefs.indicators,
        subIndicator: chartPrefs.subIndicator
      });
    });
  }

  // ---------------- MODULE 10: AI PATTERN DETECTION ----------------
  let activePatternFilter = 'ALL';
  function renderPatterns(el) {
    const allPatterns = [];
    DAT.Data.stocks.forEach((s) => {
      const bars = DAT.Data.getHistory(s.symbol, 120);
      const det = DAT.TA.detectPatterns(s, bars);
      det.forEach((p) => allPatterns.push({ stock: s, ...p }));
    });
    allPatterns.sort((a, b) => b.confidence - a.confidence);

    const filterKeys = ['ALL', 'breakout', 'breakdown', 'double_bottom', 'double_top', 'head_shoulders', 'cup', 'triangle', 'flag', 'pennant', 'rectangle'];
    const shown = activePatternFilter === 'ALL' ? allPatterns : allPatterns.filter((p) => p.key === activePatternFilter);

    el.innerHTML = `
      <div class="page-header">
        <div>
          <div class="page-title">AI Chart Pattern Detection <span class="module-tag">Module 10</span></div>
          <div class="page-subtitle">Automated structural detection across NEPSE for Head & Shoulder, Double Top/Bottom, Cup & Handle, Triangle, Flag, Pennant, Rectangle, Breakout & Breakdown</div>
        </div>
        <span class="badge badge-cyan">${allPatterns.length} Active Patterns Detected</span>
      </div>

      <div class="card" style="margin-bottom:16px;padding:12px">
        <div class="chip-group">
          ${filterKeys.map((k) => {
            const label = k === 'ALL' ? 'All Patterns' : DAT.TA.PATTERN_CATALOG[k].name;
            return `<button class="chip ${activePatternFilter === k ? 'active' : ''}" data-pat="${k}">${label}</button>`;
          }).join('')}
        </div>
      </div>

      <div class="grid grid-3">
        ${shown.map((p) => `
          <div class="signal-card ${p.bias === 'Bullish' ? 'buy-glow' : p.bias === 'Bearish' ? 'sell-glow' : 'hold-glow'}">
            <div style="display:flex;justify-content:space-between;align-items:flex-start">
              <div>
                <div style="font-size:17px;font-weight:800">${p.stock.symbol} <span class="dim" style="font-size:12px;font-weight:500">${p.stock.sector}</span></div>
                <div style="font-size:13px;font-weight:700;color:var(--accent-cyan);margin-top:2px">${p.name}</div>
              </div>
              <span class="badge ${p.bias === 'Bullish' ? 'badge-bull' : p.bias === 'Bearish' ? 'badge-bear' : 'badge-warn'}">${p.bias} • ${p.confidence}%</span>
            </div>
            <p class="muted" style="font-size:12px">${p.desc}</p>
            <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px;font-size:11.5px" class="num">
              <div style="background:var(--bg-base);padding:7px;border-radius:7px"><div class="dim">LTP</div><b>${p.stock.ltp}</b></div>
              <div style="background:var(--bg-base);padding:7px;border-radius:7px"><div class="dim">Trigger</div><b>${p.triggerLevel}</b></div>
              <div style="background:var(--bg-base);padding:7px;border-radius:7px"><div class="dim">Target</div><b class="${p.bias === 'Bearish' ? 'bear' : 'bull'}">${p.targetPrice}</b></div>
            </div>
            <div style="display:flex;gap:8px">
              <button class="btn btn-primary btn-sm" style="flex:1" onclick="DAT.App.openChart('${p.stock.symbol}')"><i class='bx bx-candlestick'></i> View Pattern on Chart</button>
              <button class="btn btn-ghost btn-sm" onclick="DAT.App.openOrderPrep('${p.stock.symbol}','${p.bias === 'Bearish' ? 'SELL' : 'BUY'}')">Prep Order</button>
            </div>
          </div>
        `).join('')}
      </div>
    `;

    el.querySelectorAll('[data-pat]').forEach((b) => {
      b.addEventListener('click', () => {
        activePatternFilter = b.dataset.pat;
        renderPatterns(el);
      });
    });
  }

  // ---------------- MODULE 11: SMART SCANNER ----------------
  const activeScans = new Set(['volSpike']);
  function renderScanner(el) {
    const analyses = DAT.TA.analyzeAllStocks();
    const scanDefs = [
      { id: 'volSpike', label: 'Volume Spike (>=1.5x)', fn: (a) => a.stock.volRatio >= 1.5 },
      { id: 'priceSpike', label: 'Price Spike (>=+2.5%)', fn: (a) => a.stock.changePct >= 2.5 },
      { id: 'oversold', label: 'Oversold (RSI < 40)', fn: (a) => a.indicators.rsi < 40 },
      { id: 'overbought', label: 'Overbought (RSI > 68)', fn: (a) => a.indicators.rsi > 68 },
      { id: 'goldenCross', label: 'Golden Cross (SMA50 > 200)', fn: (a) => (a.indicators.sma50 || 0) > (a.indicators.sma200 || 0) },
      { id: 'deathCross', label: 'Death Cross (SMA50 < 200)', fn: (a) => (a.indicators.sma50 || 0) < (a.indicators.sma200 || 0) },
      { id: 'high52', label: 'Near 52W High (<=8%)', fn: (a) => a.stock.ltp >= a.stock.high52 * 0.92 },
      { id: 'low52', label: 'Near 52W Low (<=12%)', fn: (a) => a.stock.ltp <= a.stock.low52 * 1.12 },
      { id: 'highDeliv', label: 'High Delivery (>=72%)', fn: (a) => a.stock.deliveryPct >= 72 },
      { id: 'largeTrade', label: 'Large Trade Block', fn: (a) => a.stock.largeTrade },
      { id: 'instBuy', label: 'Institution Buying (>=78%)', fn: (a) => a.stock.instFlow >= 78 }
    ];

    const matches = analyses.filter((a) => {
      if (!activeScans.size) return true;
      for (const id of activeScans) {
        const def = scanDefs.find((d) => d.id === id);
        if (def && !def.fn(a)) return false;
      }
      return true;
    }).sort((a, b) => b.confidence - a.confidence);

    el.innerHTML = `
      <div class="page-header">
        <div>
          <div class="page-title">Smart NEPSE Scanner <span class="module-tag">Module 11</span></div>
          <div class="page-subtitle">Real-time multi-condition technical, volume, delivery & institutional screener</div>
        </div>
        <button class="btn btn-ghost btn-sm" id="clearScanBtn">Reset Filters</button>
      </div>

      <div class="card" style="margin-bottom:16px">
        <div class="form-label" style="margin-bottom:8px">Toggle Active Scanner Filters (AND logic — click multiple to combine)</div>
        <div class="chip-group">
          ${scanDefs.map((d) => `<button class="chip ${activeScans.has(d.id) ? 'active' : ''}" data-scan="${d.id}">${d.label}</button>`).join('')}
        </div>
      </div>

      <div class="card">
        <div class="card-header">
          <div class="card-title"><i class='bx bx-filter-alt'></i> Scanner Matches (${matches.length} Stocks)</div>
        </div>
        <div class="table-wrap">
          <table class="data-table">
            <thead>
              <tr>
                <th>Symbol</th>
                <th class="right">LTP</th>
                <th class="right">Chg %</th>
                <th class="right">Vol Ratio</th>
                <th class="right">RSI(14)</th>
                <th class="right">Delivery %</th>
                <th class="right">Inst Flow</th>
                <th class="right">52W Range</th>
                <th>AI Signal</th>
                <th class="right">Action</th>
              </tr>
            </thead>
            <tbody>
              ${matches.length ? matches.map((a) => `
                <tr>
                  <td style="cursor:pointer" onclick="DAT.App.openChart('${a.symbol}')"><b>${a.symbol}</b><div class="dim" style="font-size:10.5px">${a.stock.sector}</div></td>
                  <td class="right num"><b>${a.stock.ltp}</b></td>
                  <td class="right num ${a.stock.changePct >= 0 ? 'bull' : 'bear'}"><b>${F().pct(a.stock.changePct)}</b></td>
                  <td class="right num">${a.stock.volRatio}x</td>
                  <td class="right num">${a.indicators.rsi}</td>
                  <td class="right num">${a.stock.deliveryPct}%</td>
                  <td class="right num">${a.stock.instFlow}%</td>
                  <td class="right num dim">${a.stock.low52} – ${a.stock.high52}</td>
                  <td><span class="badge ${a.action === 'BUY' ? 'badge-bull' : a.action === 'SELL' ? 'badge-bear' : 'badge-warn'}">${a.action} ${a.confidence}%</span></td>
                  <td class="right">
                    <button class="btn btn-primary btn-sm" onclick="DAT.App.openOrderPrep('${a.symbol}','${a.action === 'SELL' ? 'SELL' : 'BUY'}')">Prep</button>
                    <button class="btn btn-ghost btn-sm" onclick="DAT.App.openChart('${a.symbol}')">Chart</button>
                  </td>
                </tr>
              `).join('') : `<tr><td colspan="10" style="text-align:center;padding:28px" class="muted">No NEPSE stock matches all active filters simultaneously. Try toggling fewer filters.</td></tr>`}
            </tbody>
          </table>
        </div>
      </div>
    `;

    el.querySelectorAll('[data-scan]').forEach((b) => {
      b.addEventListener('click', () => {
        const id = b.dataset.scan;
        if (activeScans.has(id)) activeScans.delete(id);
        else activeScans.add(id);
        renderScanner(el);
      });
    });
    el.querySelector('#clearScanBtn').addEventListener('click', () => {
      activeScans.clear();
      renderScanner(el);
    });
  }

  // ---------------- MODULE 12: MARKET HEATMAP ----------------
  let heatmapMode = 'sector'; // sector | company
  function renderHeatmap(el) {
    const stocks = [...DAT.Data.stocks].sort((a, b) => b.marketCap - a.marketCap);
    const sectors = DAT.Data.getSectorStats();

    const tileBg = (pct) => {
      if (pct >= 5) return 'linear-gradient(135deg,#047857,#059669)';
      if (pct >= 2) return 'linear-gradient(135deg,#065f46,#10b981)';
      if (pct > 0) return 'linear-gradient(135deg,#0f3f36,#047857)';
      if (pct === 0) return '#1e293b';
      if (pct > -2.5) return 'linear-gradient(135deg,#4c1d24,#991b1b)';
      return 'linear-gradient(135deg,#7f1d1d,#dc2626)';
    };

    el.innerHTML = `
      <div class="page-header">
        <div>
          <div class="page-title">Animated NEPSE Market Heatmap <span class="module-tag">Module 12</span></div>
          <div class="page-subtitle">Entire NEPSE visual breadth — click any company tile to launch its TradingView chart</div>
        </div>
        <div class="chip-group">
          <button class="chip ${heatmapMode === 'sector' ? 'active' : ''}" id="hmSecBtn">Sector-wise</button>
          <button class="chip ${heatmapMode === 'company' ? 'active' : ''}" id="hmCompBtn">Company-wise (Market Cap)</button>
        </div>
      </div>

      ${heatmapMode === 'company' ? `
        <div class="card">
          <div class="heatmap-grid">
            ${stocks.map((s, idx) => `
              <div class="heatmap-tile ${idx < 6 ? 'lg' : ''}" style="background:${tileBg(s.changePct)};animation-delay:${idx * 15}ms" onclick="DAT.App.openChart('${s.symbol}')">
                <div>
                  <div class="hm-sym">${s.symbol}</div>
                  <div class="hm-sec">${s.sector}</div>
                </div>
                <div>
                  <div class="hm-chg num">${F().pct(s.changePct)}</div>
                  <div class="hm-ltp num">Rs. ${s.ltp} • Cap ${s.marketCap}B</div>
                </div>
              </div>
            `).join('')}
          </div>
        </div>
      ` : `
        <div class="grid grid-2">
          ${sectors.map((sec) => {
            const members = stocks.filter((s) => s.sector === sec.sector);
            return `
              <div class="card">
                <div class="card-header">
                  <div class="card-title">${sec.sector} <span class="dim" style="font-size:11.5px">(${members.length})</span></div>
                  <span class="badge ${sec.avgChange >= 0 ? 'badge-bull' : 'badge-bear'} num">${F().pct(sec.avgChange)}</span>
                </div>
                <div class="heatmap-grid">
                  ${members.map((s, idx) => `
                    <div class="heatmap-tile" style="background:${tileBg(s.changePct)};animation-delay:${idx * 25}ms" onclick="DAT.App.openChart('${s.symbol}')">
                      <div><div class="hm-sym">${s.symbol}</div><div class="hm-sec">Vol ${s.volRatio}x</div></div>
                      <div><div class="hm-chg num">${F().pct(s.changePct)}</div><div class="hm-ltp num">Rs. ${s.ltp}</div></div>
                    </div>
                  `).join('')}
                </div>
              </div>
            `;
          }).join('')}
        </div>
      `}
    `;

    el.querySelector('#hmSecBtn').addEventListener('click', () => { heatmapMode = 'sector'; renderHeatmap(el); });
    el.querySelector('#hmCompBtn').addEventListener('click', () => { heatmapMode = 'company'; renderHeatmap(el); });
  }

  // ---------------- MODULE 13: NEWS INTELLIGENCE ----------------
  let newsFilter = 'ALL';
  function renderNews(el) {
    const feed = DAT.Data.newsFeed;
    const shown = newsFilter === 'ALL' ? feed : feed.filter((n) => n.sentiment === newsFilter || n.category === newsFilter);

    el.innerHTML = `
      <div class="page-header">
        <div>
          <div class="page-title">NEPSE News Intelligence <span class="module-tag">Module 13</span></div>
          <div class="page-subtitle">AI-summarized Official NEPSE Disclosures, Company Announcements, SEBON Circulars & Financial News</div>
        </div>
      </div>

      <div class="card" style="margin-bottom:16px;padding:12px">
        <div class="chip-group">
          ${['ALL', 'Positive', 'Negative', 'Neutral', 'NEPSE Disclosure', 'SEBON', 'Company Announcement', 'National Financial News'].map((f) => `
            <button class="chip ${newsFilter === f ? 'active' : ''}" data-nf="${f}">${f}</button>
          `).join('')}
        </div>
      </div>

      <div class="grid grid-2">
        ${shown.map((n) => `
          <div class="card" style="display:flex;flex-direction:column;gap:10px">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
              <span class="badge badge-cyan">${n.source}</span>
              <div style="display:flex;gap:6px;align-items:center">
                <span class="badge ${n.sentiment === 'Positive' ? 'badge-bull' : n.sentiment === 'Negative' ? 'badge-bear' : 'badge-warn'}">${n.sentiment}</span>
                <span class="dim" style="font-size:11px">${n.time}</span>
              </div>
            </div>
            <div style="font-size:15px;font-weight:700;line-height:1.35">${F().esc(n.title)}</div>
            <div style="padding:10px 12px;border-radius:9px;background:var(--bg-base);border-left:3px solid var(--accent-cyan);font-size:12.5px;color:var(--text-secondary)">
              <b class="cyan">AI Summary:</b> ${F().esc(n.summary)}
            </div>
            <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-top:auto">
              <div class="chip-group">
                ${n.symbols.map((sym) => `<button class="chip" onclick="DAT.App.openChart('${sym}')">${sym}</button>`).join('')}
              </div>
              <div class="num" style="font-size:11.5px;display:flex;gap:12px">
                <span>Impact: <b class="warn">${n.impactScore}/100</b></span>
                <span>Confidence: <b class="bull">${n.confidenceScore}%</b></span>
              </div>
            </div>
          </div>
        `).join('')}
      </div>
    `;

    el.querySelectorAll('[data-nf]').forEach((b) => {
      b.addEventListener('click', () => { newsFilter = b.dataset.nf; renderNews(el); });
    });
  }

  // ---------------- MODULE 14: RISK MANAGEMENT ----------------
  function renderRisk(el) {
    const st = DAT.State.get();
    const sym = st.selectedSymbol || 'NABIL';
    const analysis = DAT.TA.analyzeStock(sym);
    const p = st.profile;

    el.innerHTML = `
      <div class="page-header">
        <div>
          <div class="page-title">Risk Management & NEPSE Position Sizer <span class="module-tag">Module 14</span></div>
          <div class="page-subtitle">Automatic quantity sizing, trailing stop, R:R ratio & exact SEBON / Broker Commission / DP / CGT math</div>
        </div>
      </div>

      <div class="grid grid-side-main">
        <div class="card">
          <div class="card-header"><div class="card-title"><i class='bx bx-calculator'></i> Trade Risk Inputs</div></div>
          <div class="form-group">
            <label class="form-label">Select NEPSE Stock (auto-fills AI ATR levels)</label>
            <select class="select" id="riskSym">
              ${DAT.Data.stocks.map((x) => `<option value="${x.symbol}" ${x.symbol === sym ? 'selected' : ''}>${x.symbol} — LTP Rs. ${x.ltp}</option>`).join('')}
            </select>
          </div>
          <div class="grid grid-2">
            <div class="form-group">
              <label class="form-label">Capital (Rs.)</label>
              <input class="input num" type="number" id="riskCap" value="${p.capital}" step="10000">
            </div>
            <div class="form-group">
              <label class="form-label">Max Risk per Trade (%)</label>
              <input class="input num" type="number" id="riskMaxPct" value="${p.maxLossPct}" step="0.1" min="0.2" max="10">
            </div>
            <div class="form-group">
              <label class="form-label">Entry Price (Rs.)</label>
              <input class="input num" type="number" id="riskEntry" value="${analysis.entryPrice}" step="0.5">
            </div>
            <div class="form-group">
              <label class="form-label">Stop Loss (Rs.)</label>
              <input class="input num" type="number" id="riskSL" value="${analysis.stopLoss}" step="0.5">
            </div>
            <div class="form-group">
              <label class="form-label">Target Price (Rs.)</label>
              <input class="input num" type="number" id="riskTarget" value="${analysis.target}" step="0.5">
            </div>
            <div class="form-group">
              <label class="form-label">Trailing Stop (%)</label>
              <input class="input num" type="number" id="riskTrail" value="1.8" step="0.1">
            </div>
          </div>
          <button class="btn btn-primary" style="width:100%" id="riskPrepBtn"><i class='bx bx-paper-plane'></i> Prepare Order With Recommended Qty</button>
        </div>

        <div class="card" id="riskOutput"></div>
      </div>
    `;

    let latestPlan = null;
    function recalc() {
      const cap = Number(el.querySelector('#riskCap').value) || 500000;
      const maxLossPct = Number(el.querySelector('#riskMaxPct').value) || 1;
      const entryPrice = Number(el.querySelector('#riskEntry').value) || 500;
      const stopLoss = Number(el.querySelector('#riskSL').value) || 485;
      const targetPrice = Number(el.querySelector('#riskTarget').value) || 535;
      const trailingStopPct = Number(el.querySelector('#riskTrail').value) || 1.8;

      latestPlan = DAT.TA.calcRiskPlan({ capital: cap, maxLossPct, entryPrice, stopLoss, targetPrice, trailingStopPct });

      el.querySelector('#riskOutput').innerHTML = `
        <div class="card-header">
          <div class="card-title"><i class='bx bx-shield-quarter'></i> Automated Risk Blueprint</div>
          <span class="badge ${latestPlan.rrRatio >= 2 ? 'badge-bull' : latestPlan.rrRatio >= 1.4 ? 'badge-warn' : 'badge-bear'}">R:R Ratio 1 : ${latestPlan.rrRatio}</span>
        </div>
        <div class="grid grid-3" style="margin-bottom:14px">
          <div class="kpi-card">
            <div class="kpi-label">Recommended Quantity</div>
            <div class="kpi-value num cyan">${F().num(latestPlan.recommendedQty)} kitta</div>
            <div class="kpi-sub">Capital Used: ${latestPlan.capitalUtilPct}%</div>
          </div>
          <div class="kpi-card">
            <div class="kpi-label">Position Size</div>
            <div class="kpi-value num">${F().rs(latestPlan.positionSize)}</div>
            <div class="kpi-sub">Trailing Stop: Rs. ${latestPlan.trailingStopPrice}</div>
          </div>
          <div class="kpi-card">
            <div class="kpi-label">Max Loss Guardrail</div>
            <div class="kpi-value num bear">-${F().rs(latestPlan.actualRiskAmount)}</div>
            <div class="kpi-sub">Budgeted: ${F().rs(latestPlan.maxLossAmount)}</div>
          </div>
        </div>
        <div class="grid grid-2">
          <div style="background:var(--bg-base);padding:12px;border-radius:10px;border:1px solid var(--border-subtle)">
            <div style="font-weight:700;margin-bottom:8px;font-size:12.5px">NEPSE Buy Side Charges</div>
            <div style="display:flex;justify-content:space-between;font-size:12px;margin-bottom:4px"><span>Broker (${latestPlan.buyFees.ratePct}%)</span><span class="num">${F().rs(latestPlan.buyFees.brokerCommission, 2)}</span></div>
            <div style="display:flex;justify-content:space-between;font-size:12px;margin-bottom:4px"><span>SEBON Fee (0.015%)</span><span class="num">${F().rs(latestPlan.buyFees.sebonFee, 2)}</span></div>
            <div style="display:flex;justify-content:space-between;font-size:12px;margin-bottom:4px"><span>DP Charge</span><span class="num">Rs. 25.00</span></div>
            <div class="divider"></div>
            <div style="display:flex;justify-content:space-between;font-size:12.5px"><b>Total Buy Fees</b><b class="num">${F().rs(latestPlan.buyFees.totalFees, 2)}</b></div>
          </div>
          <div style="background:var(--bg-base);padding:12px;border-radius:10px;border:1px solid var(--border-subtle)">
            <div style="font-weight:700;margin-bottom:8px;font-size:12.5px">Projected Target Exit (Net of Tax)</div>
            <div style="display:flex;justify-content:space-between;font-size:12px;margin-bottom:4px"><span>Gross Profit</span><span class="num bull">+${F().rs(latestPlan.grossProfit)}</span></div>
            <div style="display:flex;justify-content:space-between;font-size:12px;margin-bottom:4px"><span>Sell Broker + SEBON + DP</span><span class="num">${F().rs(latestPlan.sellFees.totalFees - latestPlan.sellFees.cgt, 2)}</span></div>
            <div style="display:flex;justify-content:space-between;font-size:12px;margin-bottom:4px"><span>Short-Term CGT (7.5%)</span><span class="num warn">${F().rs(latestPlan.sellFees.cgt, 2)}</span></div>
            <div class="divider"></div>
            <div style="display:flex;justify-content:space-between;font-size:13px"><b>Net Take-Home Profit</b><b class="num bull">+${F().rs(latestPlan.netProfit)}</b></div>
          </div>
        </div>
      `;
    }

    el.querySelector('#riskSym').addEventListener('change', (e) => {
      st.selectedSymbol = e.target.value;
      DAT.State.save();
      renderRisk(el);
    });
    ['#riskCap', '#riskMaxPct', '#riskEntry', '#riskSL', '#riskTarget', '#riskTrail'].forEach((id) => {
      el.querySelector(id).addEventListener('input', recalc);
    });
    el.querySelector('#riskPrepBtn').addEventListener('click', () => {
      DAT.App.openOrderPrep(el.querySelector('#riskSym').value, 'BUY', latestPlan ? latestPlan.recommendedQty : 100);
    });

    recalc();
  }

  // ---------------- MODULE 15: AI TRADE JOURNAL ----------------
  function renderJournal(el) {
    const st = DAT.State.get();
    const entries = st.journal;
    const totalPnl = entries.reduce((a, b) => a + b.pnl, 0);
    const wins = entries.filter((e) => e.pnl > 0).length;
    const winRate = entries.length ? ((wins / entries.length) * 100).toFixed(1) : 0;

    el.innerHTML = `
      <div class="page-header">
        <div>
          <div class="page-title">AI Trade Journal <span class="module-tag">Module 15</span></div>
          <div class="page-subtitle">Log every trade with reasoning, emotional discipline, mistakes & automated AI behavioral coaching</div>
        </div>
        <div style="display:flex;gap:10px">
          <span class="badge badge-cyan">Win Rate: ${winRate}%</span>
          <span class="badge ${totalPnl >= 0 ? 'badge-bull' : 'badge-bear'}">Net Journal P/L: ${F().rs(totalPnl)}</span>
        </div>
      </div>

      <div class="grid grid-side-main">
        <div class="card">
          <div class="card-header"><div class="card-title"><i class='bx bx-book-add'></i> Log Completed Trade</div></div>
          <form id="journalForm">
            <div class="grid grid-2">
              <div class="form-group">
                <label class="form-label">Symbol</label>
                <select class="select" name="symbol">${DAT.Data.stocks.map((s) => `<option value="${s.symbol}">${s.symbol}</option>`).join('')}</select>
              </div>
              <div class="form-group">
                <label class="form-label">Emotion Tag</label>
                <select class="select" name="emotion">
                  <option>Disciplined</option><option>Calm</option><option>Confident</option><option>FOMO</option><option>Impatient</option><option>Fearful</option><option>Greedy</option>
                </select>
              </div>
              <div class="form-group"><label class="form-label">Qty</label><input class="input num" type="number" name="qty" value="100" required></div>
              <div class="form-group"><label class="form-label">Holding Days</label><input class="input num" type="number" name="holdingDays" value="3" min="1" required></div>
              <div class="form-group"><label class="form-label">Entry Price</label><input class="input num" type="number" name="entry" value="530" step="0.5" required></div>
              <div class="form-group"><label class="form-label">Exit Price</label><input class="input num" type="number" name="exit" value="558" step="0.5" required></div>
            </div>
            <div class="form-group"><label class="form-label">Trade Reason / Setup</label><textarea class="textarea" name="reason" rows="2" placeholder="Breakout above VWAP + MACD cross..." required></textarea></div>
            <div class="form-group"><label class="form-label">Mistakes / Lessons</label><input class="input" name="mistakes" placeholder="e.g. Exited slightly early or None"></div>
            <button type="submit" class="btn btn-primary" style="width:100%"><i class='bx bx-sparkles'></i> Save & Generate AI Review</button>
          </form>
        </div>

        <div style="display:flex;flex-direction:column;gap:12px">
          ${entries.map((j) => `
            <div class="card">
              <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;flex-wrap:wrap;gap:8px">
                <div>
                  <b style="font-size:15px">${j.symbol}</b>
                  <span class="badge ${j.pnl >= 0 ? 'badge-bull' : 'badge-bear'}" style="margin-left:6px">${j.pnl >= 0 ? 'WIN' : 'LOSS'} ${F().rs(j.pnl)}</span>
                  <span class="badge badge-purple" style="margin-left:4px">${j.emotion}</span>
                </div>
                <div class="dim num" style="font-size:11.5px">${j.date} • ${j.qty} kitta @ ${j.entry} → ${j.exit} (${j.holdingDays}D)</div>
              </div>
              <div style="font-size:12.5px;margin-bottom:5px"><b>Reason:</b> <span class="muted">${F().esc(j.reason)}</span></div>
              <div style="font-size:12.5px;margin-bottom:8px"><b>Mistakes:</b> <span class="muted">${F().esc(j.mistakes || 'None')}</span></div>
              <div style="padding:9px 11px;border-radius:8px;background:var(--bg-base);border-left:3px solid var(--accent-cyan);font-size:12px">
                <b class="cyan"><i class='bx bx-brain'></i> AI Review & Suggestion:</b> ${F().esc(j.aiReview)}
              </div>
            </div>
          `).join('')}
        </div>
      </div>
    `;

    el.querySelector('#journalForm').addEventListener('submit', (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      const qty = Number(fd.get('qty')) || 100;
      const entry = Number(fd.get('entry')) || 500;
      const exit = Number(fd.get('exit')) || 520;
      const buyF = DAT.TA.calcNepseFees(qty * entry, 'BUY');
      const gross = (exit - entry) * qty;
      const sellF = DAT.TA.calcNepseFees(qty * exit, 'SELL', gross, false);
      const netPnl = Math.round(gross - buyF.totalFees - sellF.totalFees);
      const item = {
        id: 'j_' + Date.now(),
        date: '2026-12-16',
        symbol: fd.get('symbol'),
        side: 'BUY',
        qty,
        entry,
        exit,
        holdingDays: Number(fd.get('holdingDays')) || 2,
        pnl: netPnl,
        emotion: fd.get('emotion'),
        reason: fd.get('reason').trim(),
        mistakes: fd.get('mistakes').trim() || 'None'
      };
      item.aiReview = DAT.State.generateJournalAIReview(item);
      st.journal.unshift(item);
      DAT.State.save();
      DAT.App.toast(`Trade logged for ${item.symbol} with AI Review!`, 'bull');
      renderJournal(el);
    });
  }

  // ---------------- MODULE 16: BACKTESTING ENGINE ----------------
  const btConfig = { symbol: 'NABIL', strategyId: 'Swing', periodKey: '1Y', capital: 500000 };
  function renderBacktest(el) {
    const res = DAT.TA.runBacktest({
      symbol: btConfig.symbol,
      strategyId: btConfig.strategyId,
      periodKey: btConfig.periodKey,
      initialCapital: btConfig.capital
    });

    el.innerHTML = `
      <div class="page-header">
        <div>
          <div class="page-title">Historical Strategy Backtesting <span class="module-tag">Module 16</span></div>
          <div class="page-subtitle">Test any strategy across 1M, 3M, 6M, 1Y, or 5Y of NEPSE OHLCV data — net of broker commissions, SEBON fees & CGT</div>
        </div>
      </div>

      <div class="card" style="margin-bottom:16px">
        <div class="grid grid-5" style="align-items:end">
          <div>
            <label class="form-label">NEPSE Stock</label>
            <select class="select" id="btSym">${DAT.Data.stocks.map((s) => `<option value="${s.symbol}" ${s.symbol === btConfig.symbol ? 'selected' : ''}>${s.symbol} — ${s.sector}</option>`).join('')}</select>
          </div>
          <div>
            <label class="form-label">Strategy</label>
            <select class="select" id="btStrat">${DAT.TA.STRATEGIES.map((s) => `<option value="${s.id}" ${s.id === btConfig.strategyId ? 'selected' : ''}>${s.name}</option>`).join('')}</select>
          </div>
          <div>
            <label class="form-label">Backtest Horizon</label>
            <select class="select" id="btPeriod">
              ${[{ k: '1M', l: '1 Month' }, { k: '3M', l: '3 Months' }, { k: '6M', l: '6 Months' }, { k: '1Y', l: '1 Year' }, { k: '5Y', l: '5 Years' }]
                .map((p) => `<option value="${p.k}" ${p.k === btConfig.periodKey ? 'selected' : ''}>${p.l}</option>`).join('')}
            </select>
          </div>
          <div>
            <label class="form-label">Starting Capital (Rs.)</label>
            <input class="input num" type="number" id="btCap" value="${btConfig.capital}" step="50000">
          </div>
          <button class="btn btn-primary" id="btRunBtn"><i class='bx bx-play'></i> Run Backtest</button>
        </div>
      </div>

      <div class="grid grid-6" style="margin-bottom:16px">
        <div class="kpi-card">
          <div class="kpi-label">Final Equity</div>
          <div class="kpi-value num" style="font-size:18px">${F().rs(res.finalEquity)}</div>
          <div class="kpi-sub">Start: ${F().rs(res.initialCapital)}</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">Strategy Return</div>
          <div class="kpi-value num ${res.totalReturnPct >= 0 ? 'bull' : 'bear'}" style="font-size:18px">${F().pct(res.totalReturnPct)}</div>
          <div class="kpi-sub">Buy & Hold: <span class="num">${F().pct(res.buyHoldPct)}</span></div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">Win Rate</div>
          <div class="kpi-value num cyan" style="font-size:18px">${res.winRate}%</div>
          <div class="kpi-sub">${res.winningTrades}W / ${res.losingTrades}L (${res.totalTrades} trades)</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">Max Drawdown</div>
          <div class="kpi-value num bear" style="font-size:18px">-${res.maxDrawdownPct}%</div>
          <div class="kpi-sub">Peak-to-trough</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">Profit Factor</div>
          <div class="kpi-value num" style="font-size:18px">${res.profitFactor}</div>
          <div class="kpi-sub">Sharpe: ${res.sharpe}</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">Avg Win / Loss</div>
          <div class="kpi-value num" style="font-size:14px"><span class="bull">${F().rs(res.avgWin)}</span> / <span class="bear">${F().rs(res.avgLoss)}</span></div>
          <div class="kpi-sub">Net of NEPSE fees</div>
        </div>
      </div>

      <div class="card" style="margin-bottom:16px">
        <div class="card-header">
          <div class="card-title"><i class='bx bx-line-chart'></i> Simulated Equity Curve — ${res.symbol} (${res.strategy.name}, ${res.periodKey})</div>
        </div>
        ${DAT.Charts.renderLineChartSVG(res.equityCurve, { height: 220, color: res.netProfit >= 0 ? '#10b981' : '#ef4444', baseline: res.initialCapital })}
      </div>

      <div class="card">
        <div class="card-header"><div class="card-title"><i class='bx bx-list-ul'></i> Executed Backtest Trade Log (Latest 25)</div></div>
        <div class="table-wrap">
          <table class="data-table">
            <thead><tr><th>Entry</th><th>Exit</th><th class="right">Qty</th><th class="right">Buy</th><th class="right">Sell</th><th class="right">Hold</th><th>Exit Reason</th><th class="right">Net P/L</th></tr></thead>
            <tbody>
              ${res.trades.length ? res.trades.slice(0, 25).map((t) => `
                <tr>
                  <td class="num">${t.entryDate}</td>
                  <td class="num">${t.exitDate}</td>
                  <td class="right num">${t.qty}</td>
                  <td class="right num">${t.entryPrice}</td>
                  <td class="right num">${t.exitPrice}</td>
                  <td class="right num">${t.heldDays}D</td>
                  <td><span class="badge ${t.exitReason === 'Target Hit' ? 'badge-bull' : t.exitReason === 'Stop Loss' ? 'badge-bear' : 'badge-muted'}">${t.exitReason}</span></td>
                  <td class="right num ${t.netPnl >= 0 ? 'bull' : 'bear'}"><b>${F().rs(t.netPnl)} (${F().pct(t.pnlPct)})</b></td>
                </tr>
              `).join('') : `<tr><td colspan="8" style="text-align:center;padding:24px" class="muted">No trade triggers occurred in this short window — try a 6M, 1Y, or 5Y horizon.</td></tr>`}
            </tbody>
          </table>
        </div>
      </div>
    `;

    el.querySelector('#btRunBtn').addEventListener('click', () => {
      btConfig.symbol = el.querySelector('#btSym').value;
      btConfig.strategyId = el.querySelector('#btStrat').value;
      btConfig.periodKey = el.querySelector('#btPeriod').value;
      btConfig.capital = Math.max(50000, Number(el.querySelector('#btCap').value) || 500000);
      renderBacktest(el);
    });
  }

  // ---------------- MODULE 17: STOCK COMPARISON ----------------
  const cmpSymbols = ['NABIL', 'EBL', 'NICA', 'NIMB'];
  function renderCompare(el) {
    const items = cmpSymbols.map((sym) => DAT.TA.analyzeStock(sym));
    const metrics = [
      { label: 'Last Traded Price (LTP)', fn: (a) => `Rs. ${a.stock.ltp}`, best: null },
      { label: 'Daily Change %', fn: (a) => F().pct(a.stock.changePct), num: (a) => a.stock.changePct, highGood: true },
      { label: 'P/E Ratio', fn: (a) => `${a.stock.pe}x`, num: (a) => a.stock.pe, highGood: false },
      { label: 'EPS (Earnings Per Share)', fn: (a) => `Rs. ${a.stock.eps}`, num: (a) => a.stock.eps, highGood: true },
      { label: 'Dividend (Cash + Bonus)', fn: (a) => `${a.stock.dividend}% + ${a.stock.bonus}%`, num: (a) => a.stock.dividend + a.stock.bonus, highGood: true },
      { label: 'YoY Profit Growth', fn: (a) => `${a.stock.growthYoY}%`, num: (a) => a.stock.growthYoY, highGood: true },
      { label: 'Profitability (Est. ROE)', fn: (a) => `${a.stock.roe}%`, num: (a) => a.stock.roe, highGood: true },
      { label: 'Volume / Avg Ratio', fn: (a) => `${F().num(a.stock.volume)} (${a.stock.volRatio}x)`, num: (a) => a.stock.volRatio, highGood: true },
      { label: 'Momentum (RSI / Trend)', fn: (a) => `RSI ${a.indicators.rsi} • ${a.indicators.trendDir}`, num: (a) => a.bullScore, highGood: true },
      { label: 'Institutional Flow', fn: (a) => `${a.stock.instFlow}/100`, num: (a) => a.stock.instFlow, highGood: true },
      { label: 'Market Cap', fn: (a) => `Rs. ${a.stock.marketCap} B`, num: (a) => a.stock.marketCap, highGood: true },
      { label: 'AI Prediction & Score', fn: (a) => `${a.action} (${a.confidence}%)`, num: (a) => a.bullScore, highGood: true }
    ];

    el.innerHTML = `
      <div class="page-header">
        <div>
          <div class="page-title">Stock Comparison Matrix <span class="module-tag">Module 17</span></div>
          <div class="page-subtitle">Side-by-side comparison of PE, EPS, Dividend, Growth, Volume, Momentum, Profitability & AI Score</div>
        </div>
      </div>

      <div class="card" style="margin-bottom:16px">
        <div class="grid grid-4">
          ${cmpSymbols.map((sym, i) => `
            <div>
              <label class="form-label">Compare Stock #${i + 1}</label>
              <select class="select" data-cmp-idx="${i}">
                ${DAT.Data.stocks.map((s) => `<option value="${s.symbol}" ${s.symbol === sym ? 'selected' : ''}>${s.symbol} — ${s.sector}</option>`).join('')}
              </select>
            </div>
          `).join('')}
        </div>
      </div>

      <div class="card">
        <div class="table-wrap">
          <table class="data-table">
            <thead>
              <tr>
                <th>Metric</th>
                ${items.map((a) => `
                  <th class="right">
                    <div style="font-size:15px;color:#fff">${a.symbol}</div>
                    <div class="dim" style="font-weight:400;text-transform:none">${a.stock.sector}</div>
                  </th>
                `).join('')}
              </tr>
            </thead>
            <tbody>
              ${metrics.map((m) => {
                let bestVal = null;
                if (m.num) {
                  const vals = items.map(m.num);
                  bestVal = m.highGood ? Math.max(...vals) : Math.min(...vals);
                }
                return `
                  <tr>
                    <td><b>${m.label}</b></td>
                    ${items.map((a) => {
                      const isBest = m.num && m.num(a) === bestVal;
                      return `<td class="right num ${isBest ? 'bull' : ''}" style="${isBest ? 'font-weight:800;background:rgba(16,185,129,0.08)' : ''}">${m.fn(a)} ${isBest ? '★' : ''}</td>`;
                    }).join('')}
                  </tr>
                `;
              }).join('')}
              <tr>
                <td><b>Quick Actions</b></td>
                ${items.map((a) => `
                  <td class="right">
                    <button class="btn btn-primary btn-sm" onclick="DAT.App.openChart('${a.symbol}')">Chart</button>
                    <button class="btn btn-ghost btn-sm" onclick="DAT.App.openOrderPrep('${a.symbol}','${a.action === 'SELL' ? 'SELL' : 'BUY'}')">Prep</button>
                  </td>
                `).join('')}
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    `;

    el.querySelectorAll('[data-cmp-idx]').forEach((sel) => {
      sel.addEventListener('change', () => {
        cmpSymbols[Number(sel.dataset.cmpIdx)] = sel.value;
        renderCompare(el);
      });
    });
  }

  DAT.ViewsAnalysis = {
    charts: renderCharts,
    patterns: renderPatterns,
    scanner: renderScanner,
    heatmap: renderHeatmap,
    news: renderNews,
    risk: renderRisk,
    journal: renderJournal,
    backtest: renderBacktest,
    compare: renderCompare
  };
})(window.DAT);
