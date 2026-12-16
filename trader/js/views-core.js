/* ==========================================================================
   Dhakal AI Trader — Core Views (Modules 1 to 8)
   ========================================================================== */
window.DAT = window.DAT || {};

(function (DAT) {
  'use strict';

  const F = () => DAT.Fmt;

  function heatmapTileColor(pct) {
    if (pct >= 5) return 'linear-gradient(135deg,#047857,#059669)';
    if (pct >= 2.5) return 'linear-gradient(135deg,#065f46,#10b981)';
    if (pct > 0) return 'linear-gradient(135deg,#0f3f36,#047857)';
    if (pct === 0) return '#1e293b';
    if (pct > -2.5) return 'linear-gradient(135deg,#4c1d24,#991b1b)';
    return 'linear-gradient(135deg,#7f1d1d,#dc2626)';
  }

  // ---------------- MODULE 1: AI DASHBOARD ----------------
  function renderDashboard(el) {
    const m = DAT.Data.market;
    const stocks = DAT.Data.stocks;
    const analyses = DAT.TA.analyzeAllStocks();
    const sectors = DAT.Data.getSectorStats();

    const adv = stocks.filter((s) => s.changePct > 0).length;
    const dec = stocks.filter((s) => s.changePct < 0).length;
    const unch = stocks.length - adv - dec;
    const buyPressure = Math.round((adv / stocks.length) * 100);
    const sellPressure = 100 - buyPressure;

    const topGainers = [...stocks].sort((a, b) => b.changePct - a.changePct).slice(0, 6);
    const topLosers = [...stocks].sort((a, b) => a.changePct - b.changePct).slice(0, 6);
    const volExplosions = [...stocks].filter((s) => s.volRatio >= 1.6).sort((a, b) => b.volRatio - a.volRatio).slice(0, 5);

    const avgBull = Math.round(analyses.reduce((a, b) => a + b.bullScore, 0) / analyses.length);
    const highRiskCount = analyses.filter((a) => a.riskLevel === 'High').length;
    const riskScore = Math.round(28 + (highRiskCount / analyses.length) * 55);
    const posNews = DAT.Data.newsFeed.filter((n) => n.sentiment === 'Positive').length;
    const newsSentScore = Math.round((posNews / DAT.Data.newsFeed.length) * 100);
    const marketSentScore = Math.min(94, Math.max(18, Math.round(buyPressure * 0.6 + avgBull * 0.4)));

    const topSignals = analyses
      .filter((a) => {
        const mode = DAT.State.get().buySellMode;
        if (mode === 'BUY_ONLY') return a.action === 'BUY';
        if (mode === 'SELL_ONLY') return a.action === 'SELL';
        return a.action !== 'HOLD';
      })
      .sort((a, b) => b.confidence - a.confidence)
      .slice(0, 4);

    el.innerHTML = `
      <div class="page-header">
        <div>
          <div class="page-title">AI Trading Dashboard <span class="module-tag">Module 1</span></div>
          <div class="page-subtitle">Real-time NEPSE market intelligence, breadth, institutional flows, and AI conviction meters</div>
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap">
          <span class="badge ${m.status === 'OPEN' ? 'badge-bull' : 'badge-warn'}">
            <i class='bx bxs-circle' style="font-size:8px"></i> ${m.status} • ${m.sessionLabel}
          </span>
          <button class="btn btn-primary btn-sm" onclick="DAT.App.navigate('predictions')"><i class='bx bx-brain'></i> All AI Predictions</button>
        </div>
      </div>

      <!-- Top Market KPI Row -->
      <div class="grid grid-5" style="margin-bottom:16px">
        <div class="kpi-card">
          <div class="kpi-label">Today's NEPSE Index <i class='bx bx-line-chart cyan'></i></div>
          <div class="kpi-value num">${F().num(m.nepseIndex, 2)}</div>
          <div class="kpi-sub">
            <span class="${m.nepseChange >= 0 ? 'bull' : 'bear'} num" style="font-weight:700">${m.nepseChange >= 0 ? '+' : ''}${m.nepseChange} (${F().pct(m.nepseChangePct)})</span>
          </div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">Total Turnover <i class='bx bx-coin-stack cyan'></i></div>
          <div class="kpi-value num">Rs. ${F().num(m.totalTurnoverCr, 2)} Cr</div>
          <div class="kpi-sub">${F().num(m.totalTransactions)} trades • Sensitive <span class="bull">${F().pct(m.sensitiveChangePct)}</span></div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">Market Breadth <i class='bx bx-bar-chart-alt-2 cyan'></i></div>
          <div class="kpi-value num"><span class="bull">${adv}</span> / <span class="bear">${dec}</span> <span class="dim" style="font-size:14px">/ ${unch}</span></div>
          <div class="kpi-sub">Advancing vs Declining vs Unchanged</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">Foreign / NRN Flow <i class='bx bx-globe cyan'></i></div>
          <div class="kpi-value num bull">+Rs. ${m.foreignInflowCr} Cr</div>
          <div class="kpi-sub">${m.foreignTrend}</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">Circuit Breaker Status <i class='bx bx-shield-quarter warn'></i></div>
          <div class="kpi-value num" style="font-size:18px;color:var(--bull)">${m.circuitStatus.indexLevel}</div>
          <div class="kpi-sub">Upper: <b class="bull">${m.circuitStatus.upperCircuitCount}</b> • Lower: <b class="bear">${m.circuitStatus.lowerCircuitCount}</b> • Next: ${m.circuitStatus.nextThreshold}</div>
        </div>
      </div>

      <!-- AI Meters & Buy/Sell Pressure -->
      <div class="grid grid-5" style="margin-bottom:16px">
        <div class="card">${DAT.Charts.renderGaugeSVG(avgBull, 'AI Prediction Meter', '#06b6d4', avgBull >= 60 ? 'Bullish Bias' : 'Neutral / Mixed')}</div>
        <div class="card">${DAT.Charts.renderGaugeSVG(riskScore, 'Risk Meter', riskScore > 60 ? '#ef4444' : '#f59e0b', riskScore > 60 ? 'Elevated Volatility' : 'Controlled Risk')}</div>
        <div class="card">${DAT.Charts.renderGaugeSVG(marketSentScore, 'Market Sentiment', '#10b981', marketSentScore >= 60 ? 'Greed / Accumulation' : 'Cautious')}</div>
        <div class="card">${DAT.Charts.renderGaugeSVG(newsSentScore, 'News Sentiment', '#8b5cf6', `${posNews}/${DAT.Data.newsFeed.length} Positive Disclosures`)}</div>
        <div class="card" style="display:flex;flex-direction:column;justify-content:center;gap:10px">
          <div class="card-title"><i class='bx bx-transfer-alt'></i> Buy / Sell Pressure</div>
          <div class="pressure-bar">
            <div class="pressure-buy" style="width:${buyPressure}%"></div>
            <div class="pressure-sell" style="width:${sellPressure}%"></div>
          </div>
          <div style="display:flex;justify-content:space-between;font-size:12px" class="num">
            <span class="bull"><b>Buy ${buyPressure}%</b></span>
            <span class="bear"><b>Sell ${sellPressure}%</b></span>
          </div>
          <div style="font-size:11px;color:var(--text-muted)">Orderbook imbalance favors institutional accumulation in Banking & Hydro.</div>
        </div>
      </div>

      <!-- Top AI Signals Strip -->
      <div class="card" style="margin-bottom:16px">
        <div class="card-header">
          <div class="card-title"><i class='bx bx-bolt-circle'></i> High-Conviction AI Signals <span class="badge badge-cyan">${DAT.State.get().buySellMode.replace('_', ' ')}</span></div>
          <button class="btn btn-ghost btn-sm" onclick="DAT.App.navigate('strategy')">Open Strategy Builder</button>
        </div>
        <div class="grid grid-4">
          ${topSignals.map((a) => `
            <div class="signal-card ${a.action === 'BUY' ? 'buy-glow' : 'sell-glow'}">
              <div style="display:flex;justify-content:space-between;align-items:center">
                <div>
                  <div style="font-size:16px;font-weight:800;cursor:pointer" onclick="DAT.App.openChart('${a.symbol}')">${a.symbol}</div>
                  <div style="font-size:11px;color:var(--text-muted)">${a.stock.sector}</div>
                </div>
                <span class="badge ${a.action === 'BUY' ? 'badge-bull' : 'badge-bear'}">${a.action} • ${a.confidence}%</span>
              </div>
              <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:6px;font-size:11.5px" class="num">
                <div><div class="dim">LTP</div><b>${a.entryPrice}</b></div>
                <div><div class="dim">Target</div><b class="bull">${a.target}</b></div>
                <div><div class="dim">SL</div><b class="bear">${a.stopLoss}</b></div>
              </div>
              <div style="display:flex;justify-content:space-between;align-items:center;font-size:11.5px">
                <span class="stars">${a.stars}</span>
                <span class="bull num">+${a.expectedProfitPct}% (${a.holdingDays})</span>
              </div>
              <div style="display:flex;gap:6px">
                <button class="btn btn-primary btn-sm" style="flex:1" onclick="DAT.App.openOrderPrep('${a.symbol}','${a.action}')">Prepare Order</button>
                <button class="btn btn-ghost btn-sm" onclick="DAT.App.openChart('${a.symbol}')"><i class='bx bx-candlestick'></i></button>
              </div>
            </div>
          `).join('')}
        </div>
      </div>

      <!-- Gainers, Losers & Volume Explosion Alerts -->
      <div class="grid grid-3" style="margin-bottom:16px">
        <div class="card">
          <div class="card-header">
            <div class="card-title"><i class='bx bx-trending-up bull'></i> Top Gainers</div>
            <span class="badge badge-bull">NEPSE Leaders</span>
          </div>
          <table class="data-table">
            <thead><tr><th>Symbol</th><th class="right">LTP</th><th class="right">Change</th><th class="right">Vol</th></tr></thead>
            <tbody>
              ${topGainers.map((s) => `
                <tr style="cursor:pointer" onclick="DAT.App.openChart('${s.symbol}')">
                  <td><b>${s.symbol}</b><div class="dim" style="font-size:10.5px">${s.sector}</div></td>
                  <td class="right num">${F().num(s.ltp, 1)}</td>
                  <td class="right num bull"><b>${F().pct(s.changePct)}</b></td>
                  <td class="right num muted">${F().num(s.volume)}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>

        <div class="card">
          <div class="card-header">
            <div class="card-title"><i class='bx bx-trending-down bear'></i> Top Losers</div>
            <span class="badge badge-bear">Under Pressure</span>
          </div>
          <table class="data-table">
            <thead><tr><th>Symbol</th><th class="right">LTP</th><th class="right">Change</th><th class="right">Vol</th></tr></thead>
            <tbody>
              ${topLosers.map((s) => `
                <tr style="cursor:pointer" onclick="DAT.App.openChart('${s.symbol}')">
                  <td><b>${s.symbol}</b><div class="dim" style="font-size:10.5px">${s.sector}</div></td>
                  <td class="right num">${F().num(s.ltp, 1)}</td>
                  <td class="right num bear"><b>${F().pct(s.changePct)}</b></td>
                  <td class="right num muted">${F().num(s.volume)}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>

        <div class="card">
          <div class="card-header">
            <div class="card-title"><i class='bx bxs-flame warn'></i> Volume Explosion Alerts</div>
            <span class="badge badge-warn">Vol &ge; 1.6x</span>
          </div>
          <div style="display:flex;flex-direction:column;gap:9px">
            ${volExplosions.map((s) => `
              <div style="display:flex;align-items:center;justify-content:space-between;padding:8px 10px;background:var(--bg-base);border:1px solid var(--border-subtle);border-radius:9px;cursor:pointer" onclick="DAT.App.openChart('${s.symbol}')">
                <div>
                  <div style="font-weight:700">${s.symbol} <span class="badge badge-warn" style="margin-left:4px">${s.volRatio}x Vol</span></div>
                  <div style="font-size:11px;color:var(--text-muted)">Turnover Rs. ${s.turnover}M • Inst Flow ${s.instFlow}%</div>
                </div>
                <div class="right num">
                  <div style="font-weight:700">${s.ltp}</div>
                  <div class="${s.changePct >= 0 ? 'bull' : 'bear'}" style="font-size:11.5px">${F().pct(s.changePct)}</div>
                </div>
              </div>
            `).join('')}
          </div>
        </div>
      </div>

      <!-- Sector Performance + Live Mini Heatmap + Insider Announcements -->
      <div class="grid grid-main-side">
        <div class="card">
          <div class="card-header">
            <div class="card-title"><i class='bx bxs-grid'></i> Live NEPSE Heatmap Preview</div>
            <button class="btn btn-ghost btn-sm" onclick="DAT.App.navigate('heatmap')">Full Screen Heatmap</button>
          </div>
          <div class="heatmap-grid" style="margin-bottom:16px">
            ${stocks.slice(0, 12).map((s, idx) => `
              <div class="heatmap-tile ${idx < 2 ? 'lg' : ''}" style="background:${heatmapTileColor(s.changePct)}" onclick="DAT.App.openChart('${s.symbol}')">
                <div><div class="hm-sym">${s.symbol}</div><div class="hm-sec">${s.sector}</div></div>
                <div><div class="hm-chg num">${F().pct(s.changePct)}</div><div class="hm-ltp num">Rs. ${s.ltp}</div></div>
              </div>
            `).join('')}
          </div>

          <div class="card-title" style="margin-bottom:10px"><i class='bx bx-pie-chart-alt-2'></i> Sector Performance</div>
          <div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px">
            ${sectors.map((sec) => {
              const barW = Math.min(100, Math.max(8, Math.abs(sec.avgChange) * 18));
              return `
                <div style="background:var(--bg-base);border:1px solid var(--border-subtle);padding:9px 11px;border-radius:9px">
                  <div style="display:flex;justify-content:space-between;font-size:12px;margin-bottom:5px">
                    <span style="font-weight:600">${sec.sector}</span>
                    <span class="num ${sec.avgChange >= 0 ? 'bull' : 'bear'}" style="font-weight:700">${F().pct(sec.avgChange)}</span>
                  </div>
                  <div class="bar-track">
                    <div class="bar-fill" style="width:${barW}%;background:${sec.avgChange >= 0 ? 'var(--bull)' : 'var(--bear)'}"></div>
                  </div>
                </div>
              `;
            }).join('')}
          </div>
        </div>

        <div class="card">
          <div class="card-header">
            <div class="card-title"><i class='bx bx-broadcast'></i> Insider & Corporate Announcements</div>
            <button class="btn btn-ghost btn-sm" onclick="DAT.App.navigate('news')">News Hub</button>
          </div>
          <div style="display:flex;flex-direction:column;gap:10px">
            ${DAT.Data.insiderAnnouncements.map((item) => `
              <div style="padding:10px 12px;border-radius:10px;background:var(--bg-base);border:1px solid var(--border-subtle)">
                <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px">
                  <span><b>${item.symbol}</b> <span class="badge ${item.sentiment === 'bull' ? 'badge-bull' : 'badge-bear'}" style="margin-left:5px">${item.type}</span></span>
                  <span class="dim" style="font-size:11px">${item.time}</span>
                </div>
                <div style="font-size:12px;color:var(--text-secondary)">${item.detail}</div>
              </div>
            `).join('')}
          </div>
        </div>
      </div>
    `;
  }

  // ---------------- MODULE 2: PERSONAL TRADING PROFILE ----------------
  function renderProfile(el) {
    const st = DAT.State.get();
    const p = st.profile;
    const dailyTargetRs = +(p.capital * p.dailyTargetPct / 100).toFixed(0);
    const maxLossRs = +(p.capital * p.maxLossPct / 100).toFixed(0);

    el.innerHTML = `
      <div class="page-header">
        <div>
          <div class="page-title">Personal Trading Profile <span class="module-tag">Module 2</span></div>
          <div class="page-subtitle">Configure your NEPSE capital, target profit, risk guardrails, preferred sectors, and broker reference</div>
        </div>
      </div>

      <div class="alert-banner safe">
        <i class='bx bx-shield-alt-2' style="font-size:20px;flex-shrink:0"></i>
        <div>
          <b>Zero-Credential Security Architecture:</b> Dhakal AI Trader <b>never</b> asks for or stores your TMS username or password. Your Broker Number and TMS Client Code are stored locally solely for order-slip formatting and audit tagging.
        </div>
      </div>

      <div class="grid grid-main-side">
        <div class="card">
          <div class="card-header"><div class="card-title"><i class='bx bx-user-circle'></i> Trading Parameters</div></div>
          <form id="profileForm">
            <div class="grid grid-2">
              <div class="form-group">
                <label class="form-label">Trader Name</label>
                <input class="input" name="traderName" value="${F().esc(p.traderName)}" required>
              </div>
              <div class="form-group">
                <label class="form-label">Trading Capital (NPR)</label>
                <input class="input num" type="number" name="capital" min="10000" step="5000" value="${p.capital}" required>
              </div>
              <div class="form-group">
                <label class="form-label">Daily Target Profit (%)</label>
                <input class="input num" type="number" name="dailyTargetPct" min="0.2" max="20" step="0.1" value="${p.dailyTargetPct}" required>
              </div>
              <div class="form-group">
                <label class="form-label">Maximum Daily Loss / Stop Loss (%)</label>
                <input class="input num" type="number" name="maxLossPct" min="0.2" max="10" step="0.1" value="${p.maxLossPct}" required>
              </div>
              <div class="form-group">
                <label class="form-label">Risk Level</label>
                <select class="select" name="riskLevel">
                  ${['Conservative', 'Moderate', 'Aggressive'].map((r) => `<option value="${r}" ${p.riskLevel === r ? 'selected' : ''}>${r}</option>`).join('')}
                </select>
              </div>
              <div class="form-group">
                <label class="form-label">NEPSE Broker Number (Reference Only)</label>
                <input class="input" name="brokerNumber" value="${F().esc(p.brokerNumber)}" placeholder="e.g. 58 (Naasa Securities)">
              </div>
              <div class="form-group">
                <label class="form-label">TMS Client Code (Public Ref — No Password!)</label>
                <input class="input mono" name="tmsNumber" value="${F().esc(p.tmsNumber)}" placeholder="e.g. TMS-58-004921">
              </div>
              <div class="form-group">
                <label class="form-label">Favorite Stocks (comma-separated NEPSE symbols)</label>
                <input class="input mono" name="favoriteStocks" value="${F().esc(p.favoriteStocks.join(', '))}">
              </div>
            </div>

            <div class="form-group" style="margin-top:6px">
              <label class="form-label">Preferred NEPSE Sectors</label>
              <div class="chip-group" id="profileSectorChips">
                ${DAT.Data.SECTORS.map((sec) => `
                  <button type="button" class="chip ${p.preferredSectors.includes(sec) ? 'active' : ''}" data-sector="${sec}">${sec}</button>
                `).join('')}
              </div>
            </div>

            <div style="margin-top:16px;display:flex;gap:10px">
              <button type="submit" class="btn btn-primary"><i class='bx bx-save'></i> Save Profile & Sync Risk Engine</button>
              <button type="button" class="btn btn-ghost" onclick="DAT.App.navigate('risk')">Open Risk Calculator</button>
            </div>
          </form>
        </div>

        <div class="card">
          <div class="card-header"><div class="card-title"><i class='bx bx-id-card'></i> Live Risk Envelope Summary</div></div>
          <div style="display:flex;flex-direction:column;gap:12px">
            <div class="kpi-card">
              <div class="kpi-label">Allocated Capital</div>
              <div class="kpi-value num">${F().rs(p.capital)}</div>
              <div class="kpi-sub">Broker: ${F().esc(p.brokerNumber)}</div>
            </div>
            <div class="grid grid-2">
              <div class="kpi-card">
                <div class="kpi-label">Daily Profit Target (${p.dailyTargetPct}%)</div>
                <div class="kpi-value num bull" style="font-size:18px">+${F().rs(dailyTargetRs)}</div>
              </div>
              <div class="kpi-card">
                <div class="kpi-label">Max Daily Loss (${p.maxLossPct}%)</div>
                <div class="kpi-value num bear" style="font-size:18px">-${F().rs(maxLossRs)}</div>
              </div>
            </div>
            <div style="padding:12px;background:var(--bg-base);border:1px solid var(--border-subtle);border-radius:10px">
              <div style="font-size:11.5px;color:var(--text-muted);margin-bottom:6px">Preferred Sectors</div>
              <div class="chip-group">
                ${p.preferredSectors.map((s) => `<span class="badge badge-cyan">${s}</span>`).join('') || '<span class="muted">All Sectors</span>'}
              </div>
            </div>
            <div style="padding:12px;background:var(--bg-base);border:1px solid var(--border-subtle);border-radius:10px">
              <div style="font-size:11.5px;color:var(--text-muted);margin-bottom:6px">Favorite Watchlist Shortcuts</div>
              <div class="chip-group">
                ${p.favoriteStocks.map((sym) => `<button class="chip" onclick="DAT.App.openChart('${sym}')">${sym}</button>`).join('')}
              </div>
            </div>
          </div>
        </div>
      </div>
    `;

    el.querySelectorAll('#profileSectorChips .chip').forEach((btn) => {
      btn.addEventListener('click', () => btn.classList.toggle('active'));
    });

    el.querySelector('#profileForm').addEventListener('submit', (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      p.traderName = fd.get('traderName').trim() || 'Trader';
      p.capital = Math.max(10000, Number(fd.get('capital')) || 500000);
      p.dailyTargetPct = Number(fd.get('dailyTargetPct')) || 2;
      p.maxLossPct = Number(fd.get('maxLossPct')) || 1;
      p.riskLevel = fd.get('riskLevel');
      p.brokerNumber = fd.get('brokerNumber').trim();
      p.tmsNumber = fd.get('tmsNumber').trim();
      p.preferredSectors = Array.from(el.querySelectorAll('#profileSectorChips .chip.active')).map((b) => b.dataset.sector);
      p.favoriteStocks = fd.get('favoriteStocks')
        .split(',')
        .map((s) => s.trim().toUpperCase())
        .filter((s) => DAT.Data.stockMap[s]);
      if (!p.favoriteStocks.length) p.favoriteStocks = ['NABIL', 'SHPC'];
      DAT.State.save();
      DAT.App.toast('Trading profile saved & synced with Risk & Strategy engines!', 'bull');
      renderProfile(el);
    });
  }

  // ---------------- MODULE 3 & 4: STRATEGY BUILDER + BUY/SELL MODE ----------------
  function renderStrategy(el) {
    const st = DAT.State.get();
    const cfg = st.strategy;
    const mode = st.buySellMode;
    const all = DAT.TA.analyzeAllStocks();

    const filtered = all.filter((a) => {
      if (mode === 'BUY_ONLY' && a.action !== 'BUY') return false;
      if (mode === 'SELL_ONLY' && a.action !== 'SELL') return false;
      if (a.confidence < cfg.minConfidence) return false;
      if (a.stock.volRatio < cfg.minVolRatio) return false;
      if (cfg.preferProfileSectors && st.profile.preferredSectors.length && !st.profile.preferredSectors.includes(a.stock.sector)) return false;
      return true;
    }).sort((a, b) => b.confidence - a.confidence);

    el.innerHTML = `
      <div class="page-header">
        <div>
          <div class="page-title">Strategy Builder & Buy/Sell Mode <span class="module-tag">Modules 3 & 4</span></div>
          <div class="page-subtitle">Combine NEPSE trading styles with Buy Only, Sell Only, or Buy + Sell execution filters</div>
        </div>
        <div class="mode-switcher">
          <button class="mode-btn ${mode === 'BUY_ONLY' ? 'active' : ''}" data-mode="BUY_ONLY" onclick="DAT.App.setBuySellMode('BUY_ONLY')">Buy Only</button>
          <button class="mode-btn ${mode === 'SELL_ONLY' ? 'active' : ''}" data-mode="SELL_ONLY" onclick="DAT.App.setBuySellMode('SELL_ONLY')">Sell Only</button>
          <button class="mode-btn ${mode === 'BOTH' ? 'active' : ''}" data-mode="BOTH" onclick="DAT.App.setBuySellMode('BOTH')">Buy + Sell</button>
        </div>
      </div>

      <div class="card" style="margin-bottom:16px">
        <div class="card-header">
          <div class="card-title"><i class='bx bx-slider-alt'></i> Select Active Strategies (Choose One or Multiple)</div>
          <span class="badge badge-cyan">${cfg.activeStrategies.length} Active</span>
        </div>
        <div class="grid grid-4" style="margin-bottom:14px">
          ${DAT.TA.STRATEGIES.map((s) => {
            const active = cfg.activeStrategies.includes(s.id);
            return `
              <div style="padding:11px 12px;border-radius:10px;border:1px solid ${active ? 'var(--accent-cyan)' : 'var(--border-subtle)'};background:${active ? 'rgba(6,182,212,0.1)' : 'var(--bg-base)'};cursor:pointer" data-strat="${s.id}">
                <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px">
                  <b>${active ? '✅' : '⬜'} ${s.id}</b>
                  <span class="dim" style="font-size:10.5px">${s.holdMax}D max</span>
                </div>
                <div style="font-size:11.5px;color:var(--text-secondary)">${s.desc}</div>
              </div>
            `;
          }).join('')}
        </div>

        <div class="grid grid-4" style="align-items:end;padding-top:10px;border-top:1px solid var(--border-subtle)">
          <div>
            <label class="form-label">Min AI Confidence: <b class="cyan">${cfg.minConfidence}%</b></label>
            <input type="range" id="stratConf" min="50" max="92" value="${cfg.minConfidence}" style="width:100%">
          </div>
          <div>
            <label class="form-label">Min Volume Ratio: <b class="cyan">${cfg.minVolRatio}x</b></label>
            <input type="range" id="stratVol" min="0.5" max="2.5" step="0.1" value="${cfg.minVolRatio}" style="width:100%">
          </div>
          <div style="display:flex;align-items:center;gap:10px;padding-bottom:4px">
            <label class="switch">
              <input type="checkbox" id="stratPrefSec" ${cfg.preferProfileSectors ? 'checked' : ''}>
              <span class="slider"></span>
            </label>
            <span style="font-size:12px">Preferred Sectors Only (${st.profile.preferredSectors.join(' + ') || 'Any'})</span>
          </div>
          <div class="right">
            <button class="btn btn-primary btn-sm" onclick="DAT.App.navigate('backtest')"><i class='bx bx-history'></i> Backtest Active Strategy</button>
          </div>
        </div>
      </div>

      <div class="card">
        <div class="card-header">
          <div class="card-title"><i class='bx bx-radar'></i> Live Strategy Signal Matrix (${filtered.length} Matches)</div>
          <span class="muted" style="font-size:12px">Mode: <b>${mode.replace('_', ' ')}</b></span>
        </div>
        <div class="table-wrap">
          <table class="data-table">
            <thead>
              <tr>
                <th>Symbol</th>
                <th>Action</th>
                <th class="right">Entry / LTP</th>
                <th class="right">Target</th>
                <th class="right">Stop Loss</th>
                <th class="right">Expected Profit</th>
                <th>Holding Time</th>
                <th class="right">Probability</th>
                <th class="right">AI Score</th>
                <th class="right">Action</th>
              </tr>
            </thead>
            <tbody>
              ${filtered.length ? filtered.map((a) => `
                <tr>
                  <td style="cursor:pointer" onclick="DAT.App.openChart('${a.symbol}')">
                    <b>${a.symbol}</b>
                    <div class="dim" style="font-size:11px">${a.stock.sector} • Vol ${a.stock.volRatio}x</div>
                  </td>
                  <td><span class="badge ${a.action === 'BUY' ? 'badge-bull' : a.action === 'SELL' ? 'badge-bear' : 'badge-warn'}">${a.action}</span></td>
                  <td class="right num"><b>${a.entryPrice}</b></td>
                  <td class="right num bull"><b>${a.target}</b></td>
                  <td class="right num bear"><b>${a.stopLoss}</b></td>
                  <td class="right num bull"><b>+${a.expectedProfitPct}%</b></td>
                  <td>${a.holdingDays}</td>
                  <td class="right num">${a.probability}%</td>
                  <td class="right num"><b class="cyan">${a.confidence}%</b> <span class="stars" style="font-size:11px">${a.stars}</span></td>
                  <td class="right">
                    <button class="btn btn-primary btn-sm" onclick="DAT.App.openOrderPrep('${a.symbol}','${a.action === 'HOLD' ? 'BUY' : a.action}')">Prep</button>
                    <button class="btn btn-ghost btn-sm" onclick="DAT.App.openChart('${a.symbol}')">Chart</button>
                  </td>
                </tr>
              `).join('') : `<tr><td colspan="10" style="text-align:center;padding:28px" class="muted">No stocks match current threshold filters. Lower minimum confidence or volume ratio above.</td></tr>`}
            </tbody>
          </table>
        </div>
      </div>
    `;

    el.querySelectorAll('[data-strat]').forEach((card) => {
      card.addEventListener('click', () => {
        const id = card.dataset.strat;
        const idx = cfg.activeStrategies.indexOf(id);
        if (idx >= 0) {
          if (cfg.activeStrategies.length > 1) cfg.activeStrategies.splice(idx, 1);
        } else {
          cfg.activeStrategies.push(id);
        }
        DAT.State.save();
        renderStrategy(el);
      });
    });

    el.querySelector('#stratConf').addEventListener('input', (e) => {
      cfg.minConfidence = Number(e.target.value);
      DAT.State.save();
      renderStrategy(el);
    });
    el.querySelector('#stratVol').addEventListener('input', (e) => {
      cfg.minVolRatio = Number(e.target.value);
      DAT.State.save();
      renderStrategy(el);
    });
    el.querySelector('#stratPrefSec').addEventListener('change', (e) => {
      cfg.preferProfileSectors = e.target.checked;
      DAT.State.save();
      renderStrategy(el);
    });
  }

  // ---------------- MODULE 5 & 6: AI PREDICTION ENGINE & CONFIDENCE SCORE ----------------
  function renderPredictions(el) {
    const st = DAT.State.get();
    const mode = st.buySellMode;
    const all = DAT.TA.analyzeAllStocks().sort((a, b) => b.confidence - a.confidence);
    const list = all.filter((a) => {
      if (mode === 'BUY_ONLY') return a.action === 'BUY';
      if (mode === 'SELL_ONLY') return a.action === 'SELL';
      return true;
    });
    const inspected = all.find((a) => a.symbol === st.selectedSymbol) || list[0] || all[0];

    el.innerHTML = `
      <div class="page-header">
        <div>
          <div class="page-title">AI Prediction Engine & Confidence Score <span class="module-tag">Modules 5 & 6</span></div>
          <div class="page-subtitle">Multi-factor quantitative scoring across Price, Volume, Moving Averages, RSI, MACD, VWAP, S/R, News, Sector & Index</div>
        </div>
        <div style="display:flex;gap:8px;align-items:center">
          <select class="select" id="predInspectSel" style="width:200px">
            ${DAT.Data.stocks.map((s) => `<option value="${s.symbol}" ${s.symbol === inspected.symbol ? 'selected' : ''}>${s.symbol} — ${s.sector}</option>`).join('')}
          </select>
          <button class="btn btn-primary btn-sm" onclick="DAT.App.openChart('${inspected.symbol}')"><i class='bx bx-candlestick'></i> Open Chart</button>
        </div>
      </div>

      <!-- Featured AI Confidence Breakdown Card (Module 6) -->
      <div class="card" style="margin-bottom:16px;border-color:rgba(6,182,212,0.35)">
        <div class="grid grid-side-main">
          <div style="display:flex;flex-direction:column;justify-content:space-between;gap:12px;border-right:1px solid var(--border-subtle);padding-right:16px">
            <div style="display:flex;justify-content:space-between;align-items:flex-start">
              <div>
                <div style="font-size:24px;font-weight:800">${inspected.symbol} <span class="badge ${inspected.action === 'BUY' ? 'badge-bull' : inspected.action === 'SELL' ? 'badge-bear' : 'badge-warn'}" style="font-size:13px">${inspected.action}</span></div>
                <div class="muted" style="font-size:12.5px">${inspected.stock.name} • ${inspected.stock.sector}</div>
              </div>
              <div class="right">
                <div class="num" style="font-size:28px;font-weight:800;color:var(--accent-cyan)">${inspected.confidence}%</div>
                <div class="stars" style="font-size:15px">${inspected.stars}</div>
              </div>
            </div>

            <div class="grid grid-2" style="gap:10px">
              <div style="background:var(--bg-base);padding:10px;border-radius:9px;border:1px solid var(--border-subtle)">
                <div class="dim" style="font-size:11px">Expected Profit</div>
                <div class="num bull" style="font-size:17px;font-weight:800">+${inspected.expectedProfitPct}%</div>
              </div>
              <div style="background:var(--bg-base);padding:10px;border-radius:9px;border:1px solid var(--border-subtle)">
                <div class="dim" style="font-size:11px">Holding Time / Risk</div>
                <div style="font-size:14px;font-weight:700">${inspected.holdingDays} • <span class="${inspected.riskLevel === 'Low' ? 'bull' : inspected.riskLevel === 'High' ? 'bear' : 'warn'}">${inspected.riskLevel}</span></div>
              </div>
              <div style="background:var(--bg-base);padding:10px;border-radius:9px;border:1px solid var(--border-subtle)">
                <div class="dim" style="font-size:11px">Target / Stop Loss</div>
                <div class="num" style="font-size:13px"><b class="bull">${inspected.target}</b> / <b class="bear">${inspected.stopLoss}</b></div>
              </div>
              <div style="background:var(--bg-base);padding:10px;border-radius:9px;border:1px solid var(--border-subtle)">
                <div class="dim" style="font-size:11px">LTP / Win Probability</div>
                <div class="num" style="font-size:13px"><b>Rs. ${inspected.entryPrice}</b> • ${inspected.probability}%</div>
              </div>
            </div>

            <div>
              <div class="form-label">AI Signal Reasoning</div>
              <div class="reason-list">
                ${inspected.reasons.map((r) => `<span class="reason-tag"><i class='bx bx-check-circle bull'></i> ${r}</span>`).join('')}
              </div>
            </div>

            <div style="display:flex;gap:8px">
              <button class="btn btn-primary" style="flex:1" onclick="DAT.App.openOrderPrep('${inspected.symbol}','${inspected.action === 'HOLD' ? 'BUY' : inspected.action}')"><i class='bx bx-paper-plane'></i> Prepare Order Slip</button>
              <button class="btn btn-ghost" onclick="DAT.App.navigate('forecast')">AI Forecast</button>
            </div>
          </div>

          <div>
            <div class="card-title" style="margin-bottom:12px"><i class='bx bx-chip'></i> 10-Factor AI Confidence Score Breakdown</div>
            <div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px">
              ${inspected.factors.map((f) => {
                const col = f.score >= 68 ? 'var(--bull)' : f.score <= 42 ? 'var(--bear)' : 'var(--warn)';
                return `
                  <div style="background:var(--bg-base);padding:10px 12px;border-radius:9px;border:1px solid var(--border-subtle)">
                    <div style="display:flex;justify-content:space-between;font-size:12px;margin-bottom:5px">
                      <span>${f.name}</span>
                      <b class="num" style="color:${col}">${f.score}/100</b>
                    </div>
                    <div class="bar-track"><div class="bar-fill" style="width:${f.score}%;background:${col}"></div></div>
                  </div>
                `;
              }).join('')}
            </div>
          </div>
        </div>
      </div>

      <!-- Prediction Grid -->
      <div class="grid grid-3">
        ${list.slice(0, 12).map((a) => `
          <div class="signal-card ${a.action === 'BUY' ? 'buy-glow' : a.action === 'SELL' ? 'sell-glow' : 'hold-glow'}">
            <div style="display:flex;justify-content:space-between;align-items:center">
              <div style="cursor:pointer" onclick="DAT.State.get().selectedSymbol='${a.symbol}';DAT.App.renderActiveView()">
                <div style="font-size:17px;font-weight:800">${a.symbol}</div>
                <div class="dim" style="font-size:11px">${a.stock.name}</div>
              </div>
              <div class="right">
                <span class="badge ${a.action === 'BUY' ? 'badge-bull' : a.action === 'SELL' ? 'badge-bear' : 'badge-warn'}">${a.action} ${a.confidence}%</span>
                <div class="stars" style="font-size:12px;margin-top:2px">${a.stars}</div>
              </div>
            </div>
            <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:6px;font-size:11.5px" class="num">
              <div><div class="dim">LTP</div><b>${a.entryPrice}</b></div>
              <div><div class="dim">Profit</div><b class="bull">+${a.expectedProfitPct}%</b></div>
              <div><div class="dim">Hold</div><b>${a.holdingDays}</b></div>
              <div><div class="dim">Risk</div><b class="${a.riskLevel === 'Low' ? 'bull' : a.riskLevel === 'High' ? 'bear' : 'warn'}">${a.riskLevel}</b></div>
            </div>
            <div class="reason-list">
              ${a.reasons.slice(0, 4).map((r) => `<span class="reason-tag">${r}</span>`).join('')}
            </div>
            <div style="display:flex;gap:6px;margin-top:auto">
              <button class="btn btn-primary btn-sm" style="flex:1" onclick="DAT.App.openOrderPrep('${a.symbol}','${a.action === 'HOLD' ? 'BUY' : a.action}')">Prepare Order</button>
              <button class="btn btn-ghost btn-sm" onclick="DAT.State.get().selectedSymbol='${a.symbol}';DAT.App.renderActiveView()">Inspect</button>
              <button class="btn btn-ghost btn-sm" onclick="DAT.App.openChart('${a.symbol}')"><i class='bx bx-line-chart'></i></button>
            </div>
          </div>
        `).join('')}
      </div>
    `;

    el.querySelector('#predInspectSel').addEventListener('change', (e) => {
      st.selectedSymbol = e.target.value;
      DAT.State.save();
      renderPredictions(el);
    });
  }

  // ---------------- MODULE 7: PORTFOLIO MANAGER ----------------
  function renderPortfolio(el) {
    const st = DAT.State.get();
    const holdings = st.portfolio;

    let totalInv = 0, totalVal = 0, totalBroker = 0, totalTax = 0, dailyGain = 0;

    const rows = holdings.map((h) => {
      const s = DAT.Data.getStock(h.symbol);
      const inv = h.qty * h.buyPrice;
      const buyFees = DAT.TA.calcNepseFees(inv, 'BUY');
      const curVal = h.qty * s.ltp;
      const grossPnl = curVal - inv;
      const sellFees = DAT.TA.calcNepseFees(curVal, 'SELL', grossPnl, false);
      const netPnl = grossPnl - buyFees.totalFees - sellFees.totalFees;
      const pnlPct = (netPnl / inv) * 100;
      const dayChg = h.qty * s.change;

      totalInv += inv;
      totalVal += curVal;
      totalBroker += buyFees.brokerCommission + sellFees.brokerCommission;
      totalTax += sellFees.cgt;
      dailyGain += dayChg;

      return { h, s, inv, curVal, grossPnl, netPnl, pnlPct, dayChg, broker: buyFees.brokerCommission + sellFees.brokerCommission, cgt: sellFees.cgt };
    });

    const netTotalPnl = totalVal - totalInv - totalBroker - totalTax;
    const netTotalPct = totalInv ? (netTotalPnl / totalInv) * 100 : 0;
    const monthlyGain = +(netTotalPnl * 0.62 + dailyGain * 2.1).toFixed(0);
    const yearlyGain = +(netTotalPnl * 1.48 + 38400).toFixed(0);

    el.innerHTML = `
      <div class="page-header">
        <div>
          <div class="page-title">Portfolio Manager <span class="module-tag">Module 7</span></div>
          <div class="page-subtitle">Live NEPSE holdings tracker with exact Broker Commission, SEBON, DP, and 7.5% Capital Gains Tax (CGT)</div>
        </div>
        <div style="display:flex;gap:8px">
          <button class="btn btn-primary btn-sm" onclick="DAT.App.navigate('advisor')"><i class='bx bx-bot'></i> Portfolio AI Advisor</button>
        </div>
      </div>

      <div class="grid grid-5" style="margin-bottom:16px">
        <div class="kpi-card">
          <div class="kpi-label">Total Investment</div>
          <div class="kpi-value num">${F().rs(totalInv)}</div>
          <div class="kpi-sub">${holdings.length} active NEPSE scrips</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">Current Market Value</div>
          <div class="kpi-value num">${F().rs(totalVal)}</div>
          <div class="kpi-sub">Net Return: <span class="${netTotalPnl >= 0 ? 'bull' : 'bear'}"><b>${F().pct(netTotalPct)}</b></span></div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">Net Profit / Loss</div>
          <div class="kpi-value num ${netTotalPnl >= 0 ? 'bull' : 'bear'}">${F().rs(netTotalPnl)}</div>
          <div class="kpi-sub">Broker: ${F().rs(totalBroker)} • CGT: ${F().rs(totalTax)}</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">Daily / Monthly Gain</div>
          <div class="kpi-value num ${dailyGain >= 0 ? 'bull' : 'bear'}" style="font-size:18px">${F().rs(dailyGain)}</div>
          <div class="kpi-sub">Monthly Est: <b class="${monthlyGain >= 0 ? 'bull' : 'bear'}">${F().rs(monthlyGain)}</b></div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">Yearly Gain (FY)</div>
          <div class="kpi-value num bull" style="font-size:18px">+${F().rs(yearlyGain)}</div>
          <div class="kpi-sub">Realized + Unrealized</div>
        </div>
      </div>

      <div class="grid grid-main-side">
        <div class="card">
          <div class="card-header"><div class="card-title"><i class='bx bx-briefcase'></i> Active NEPSE Holdings</div></div>
          <div class="table-wrap">
            <table class="data-table">
              <thead>
                <tr>
                  <th>Symbol</th>
                  <th class="right">Qty</th>
                  <th class="right">Buy Avg</th>
                  <th class="right">LTP</th>
                  <th class="right">Current Val</th>
                  <th class="right">Broker + CGT</th>
                  <th class="right">Net P/L</th>
                  <th class="right">Action</th>
                </tr>
              </thead>
              <tbody>
                ${rows.map((r) => `
                  <tr>
                    <td style="cursor:pointer" onclick="DAT.App.openChart('${r.h.symbol}')">
                      <b>${r.h.symbol}</b>
                      <div class="dim" style="font-size:10.5px">${r.s.sector}</div>
                    </td>
                    <td class="right num">${r.h.qty}</td>
                    <td class="right num">${F().num(r.h.buyPrice, 1)}</td>
                    <td class="right num"><b>${F().num(r.s.ltp, 1)}</b></td>
                    <td class="right num">${F().rs(r.curVal)}</td>
                    <td class="right num muted">${F().rs(r.broker + r.cgt)}</td>
                    <td class="right num ${r.netPnl >= 0 ? 'bull' : 'bear'}">
                      <b>${F().rs(r.netPnl)}</b>
                      <div style="font-size:11px">${F().pct(r.pnlPct)}</div>
                    </td>
                    <td class="right">
                      <button class="btn btn-ghost btn-sm" onclick="DAT.App.openOrderPrep('${r.h.symbol}','SELL')">Sell</button>
                      <button class="btn btn-ghost btn-sm bear" data-del-hold="${r.h.id}"><i class='bx bx-trash'></i></button>
                    </td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        </div>

        <div class="card">
          <div class="card-header"><div class="card-title"><i class='bx bx-plus-circle'></i> Add Holding to Portfolio</div></div>
          <form id="addHoldingForm">
            <div class="form-group">
              <label class="form-label">NEPSE Stock</label>
              <select class="select" name="symbol">
                ${DAT.Data.stocks.map((s) => `<option value="${s.symbol}">${s.symbol} — Rs. ${s.ltp} (${s.sector})</option>`).join('')}
              </select>
            </div>
            <div class="grid grid-2">
              <div class="form-group">
                <label class="form-label">Quantity (Kitta)</label>
                <input class="input num" type="number" name="qty" min="10" step="10" value="100" required>
              </div>
              <div class="form-group">
                <label class="form-label">Buy Price (Rs.)</label>
                <input class="input num" type="number" name="buyPrice" min="10" step="0.5" value="540" required>
              </div>
            </div>
            <div class="form-group">
              <label class="form-label">Purchase Date</label>
              <input class="input" type="date" name="buyDate" value="2026-12-16">
            </div>
            <button type="submit" class="btn btn-primary" style="width:100%"><i class='bx bx-plus'></i> Record Holding</button>
          </form>
        </div>
      </div>
    `;

    el.querySelectorAll('[data-del-hold]').forEach((btn) => {
      btn.addEventListener('click', () => {
        st.portfolio = st.portfolio.filter((x) => x.id !== btn.dataset.delHold);
        DAT.State.save();
        DAT.App.toast('Holding removed from portfolio.', 'warn');
        renderPortfolio(el);
      });
    });

    const symSelect = el.querySelector('#addHoldingForm [name="symbol"]');
    const priceInput = el.querySelector('#addHoldingForm [name="buyPrice"]');
    symSelect.addEventListener('change', () => {
      priceInput.value = DAT.Data.getStock(symSelect.value).ltp;
    });

    el.querySelector('#addHoldingForm').addEventListener('submit', (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      const sym = fd.get('symbol');
      const s = DAT.Data.getStock(sym);
      st.portfolio.push({
        id: 'p_' + Date.now(),
        symbol: sym,
        qty: Number(fd.get('qty')) || 10,
        buyPrice: Number(fd.get('buyPrice')) || s.ltp,
        buyDate: fd.get('buyDate') || '2026-12-16',
        sector: s.sector
      });
      DAT.State.save();
      DAT.App.toast(`Added ${fd.get('qty')} kitta of ${sym} to portfolio.`, 'bull');
      renderPortfolio(el);
    });
  }

  // ---------------- MODULE 8: AUTO WATCHLIST & ALERTS ----------------
  function renderWatchlist(el) {
    const st = DAT.State.get();
    const wlStocks = st.watchlist.map((sym) => DAT.TA.analyzeStock(sym));

    el.innerHTML = `
      <div class="page-header">
        <div>
          <div class="page-title">Auto Watchlist & Smart Alerts <span class="module-tag">Module 8</span></div>
          <div class="page-subtitle">Track favorite NEPSE scrips with automated Price, Volume, Circuit, Dividend, Bonus, Right Share & AGM alerts</div>
        </div>
        <div style="display:flex;gap:8px">
          <select class="select" id="wlAddSelect" style="width:200px">
            ${DAT.Data.stocks.filter((s) => !st.watchlist.includes(s.symbol)).map((s) => `<option value="${s.symbol}">${s.symbol} — ${s.name}</option>`).join('')}
          </select>
          <button class="btn btn-primary btn-sm" id="wlAddBtn"><i class='bx bx-plus'></i> Add to Watchlist</button>
        </div>
      </div>

      <div class="grid grid-main-side">
        <div class="card">
          <div class="card-header"><div class="card-title"><i class='bx bx-star'></i> Tracked Watchlist (${wlStocks.length})</div></div>
          <div class="table-wrap">
            <table class="data-table">
              <thead>
                <tr>
                  <th>Symbol</th>
                  <th class="right">LTP</th>
                  <th class="right">Chg %</th>
                  <th class="right">Vol Ratio</th>
                  <th>Corporate Events</th>
                  <th>AI Signal</th>
                  <th class="right">Actions</th>
                </tr>
              </thead>
              <tbody>
                ${wlStocks.map((a) => `
                  <tr>
                    <td style="cursor:pointer" onclick="DAT.App.openChart('${a.symbol}')">
                      <b>${a.symbol}</b>
                      <div class="dim" style="font-size:10.5px">${a.stock.sector}</div>
                    </td>
                    <td class="right num"><b>${a.stock.ltp}</b></td>
                    <td class="right num ${a.stock.changePct >= 0 ? 'bull' : 'bear'}"><b>${F().pct(a.stock.changePct)}</b></td>
                    <td class="right num">${a.stock.volRatio}x</td>
                    <td style="font-size:11.5px">
                      ${a.stock.dividend > 0 ? `<span class="badge badge-bull">Div ${a.stock.dividend}%</span> ` : ''}
                      ${a.stock.bonus > 0 ? `<span class="badge badge-cyan">Bonus ${a.stock.bonus}%</span> ` : ''}
                      ${a.stock.rightShare > 0 ? `<span class="badge badge-purple">Right ${a.stock.rightShare}%</span> ` : ''}
                      <div class="dim" style="font-size:10.5px">AGM: ${a.stock.agmDate}</div>
                    </td>
                    <td><span class="badge ${a.action === 'BUY' ? 'badge-bull' : a.action === 'SELL' ? 'badge-bear' : 'badge-warn'}">${a.action} ${a.confidence}%</span></td>
                    <td class="right">
                      <button class="btn btn-ghost btn-sm" onclick="DAT.App.openChart('${a.symbol}')">Chart</button>
                      <button class="btn btn-ghost btn-sm bear" data-rm-wl="${a.symbol}"><i class='bx bx-x'></i></button>
                    </td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        </div>

        <div class="card">
          <div class="card-header"><div class="card-title"><i class='bx bx-bell-plus'></i> Automated Alert Rules</div></div>
          <form id="addAlertForm" style="margin-bottom:14px;padding-bottom:12px;border-bottom:1px solid var(--border-subtle)">
            <div class="grid grid-2">
              <div class="form-group">
                <label class="form-label">Stock</label>
                <select class="select" name="symbol">
                  ${DAT.Data.stocks.map((s) => `<option value="${s.symbol}">${s.symbol}</option>`).join('')}
                </select>
              </div>
              <div class="form-group">
                <label class="form-label">Alert Category</label>
                <select class="select" name="type">
                  <option>Price Alert</option>
                  <option>Volume Alert</option>
                  <option>Circuit Alert</option>
                  <option>Dividend Alert</option>
                  <option>Bonus Alert</option>
                  <option>Right Share Alert</option>
                  <option>AGM Alert</option>
                </select>
              </div>
            </div>
            <div class="form-group">
              <label class="form-label">Trigger Condition</label>
              <input class="input" name="condition" placeholder="e.g. Above Rs. 560 or Vol > 2x" required>
            </div>
            <button type="submit" class="btn btn-primary btn-sm" style="width:100%"><i class='bx bx-bell'></i> Create Alert Rule</button>
          </form>

          <div style="display:flex;flex-direction:column;gap:8px">
            ${st.alerts.map((al) => `
              <div style="display:flex;justify-content:space-between;align-items:center;padding:9px 10px;background:var(--bg-base);border:1px solid ${al.triggered ? 'var(--warn-border)' : 'var(--border-subtle)'};border-radius:9px">
                <div>
                  <div><b>${al.symbol}</b> <span class="badge ${al.triggered ? 'badge-warn' : 'badge-cyan'}">${al.type}</span></div>
                  <div class="muted" style="font-size:11.5px">${F().esc(al.condition)}</div>
                </div>
                <button class="btn btn-ghost btn-sm bear" data-rm-alert="${al.id}"><i class='bx bx-trash'></i></button>
              </div>
            `).join('')}
          </div>
        </div>
      </div>
    `;

    const addBtn = el.querySelector('#wlAddBtn');
    if (addBtn) {
      addBtn.addEventListener('click', () => {
        const sel = el.querySelector('#wlAddSelect');
        if (sel && sel.value && !st.watchlist.includes(sel.value)) {
          st.watchlist.unshift(sel.value);
          DAT.State.save();
          DAT.App.toast(`${sel.value} added to Auto Watchlist.`, 'bull');
          renderWatchlist(el);
        }
      });
    }

    el.querySelectorAll('[data-rm-wl]').forEach((btn) => {
      btn.addEventListener('click', () => {
        st.watchlist = st.watchlist.filter((s) => s !== btn.dataset.rmWl);
        DAT.State.save();
        renderWatchlist(el);
      });
    });

    el.querySelectorAll('[data-rm-alert]').forEach((btn) => {
      btn.addEventListener('click', () => {
        st.alerts = st.alerts.filter((a) => a.id !== btn.dataset.rmAlert);
        DAT.State.save();
        renderWatchlist(el);
      });
    });

    el.querySelector('#addAlertForm').addEventListener('submit', (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      st.alerts.unshift({
        id: 'a_' + Date.now(),
        symbol: fd.get('symbol'),
        type: fd.get('type'),
        condition: fd.get('condition').trim(),
        active: true,
        triggered: false
      });
      DAT.State.save();
      DAT.App.toast(`Alert created for ${fd.get('symbol')} (${fd.get('type')}).`, 'bull');
      renderWatchlist(el);
    });
  }

  DAT.ViewsCore = {
    dashboard: renderDashboard,
    profile: renderProfile,
    strategy: renderStrategy,
    predictions: renderPredictions,
    portfolio: renderPortfolio,
    watchlist: renderWatchlist
  };
})(window.DAT);
