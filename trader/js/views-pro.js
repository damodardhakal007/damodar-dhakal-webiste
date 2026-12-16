/* ==========================================================================
   Dhakal AI Trader — Pro, Advisor, Automation, Analytics, Forecast,
   Advanced Search, Admin & Data Sources Views (Modules 18 to 25)
   ========================================================================== */
window.DAT = window.DAT || {};

(function (DAT) {
  'use strict';

  const F = () => DAT.Fmt;

  // ---------------- MODULE 18: PORTFOLIO AI ADVISOR ----------------
  function renderAdvisor(el) {
    const st = DAT.State.get();
    const holdings = st.portfolio;
    let totalVal = 0;
    const sectorAlloc = {};
    const recommendations = [];

    holdings.forEach((h) => {
      const a = DAT.TA.analyzeStock(h.symbol);
      const val = h.qty * a.stock.ltp;
      const cost = h.qty * h.buyPrice;
      const pnlPct = ((val - cost) / cost) * 100;
      totalVal += val;
      sectorAlloc[a.stock.sector] = (sectorAlloc[a.stock.sector] || 0) + val;

      let directive = 'HOLD / TRAIL STOP';
      let badge = 'badge-cyan';
      let detail = `Momentum healthy (AI ${a.confidence}%). Maintain trailing stop around Rs. ${a.stopLoss}.`;

      if (pnlPct >= 6.5 && (a.indicators.rsi > 64 || a.action !== 'BUY')) {
        directive = 'BOOK PARTIAL PROFIT';
        badge = 'badge-bull';
        detail = `Up +${pnlPct.toFixed(1)}% with RSI at ${a.indicators.rsi}. Consider booking 40–50% profit and trailing the rest.`;
      } else if (pnlPct <= -5 && a.bullScore >= 58 && a.stock.pe < 30) {
        directive = 'AVERAGE DOWN (SELECTIVE)';
        badge = 'badge-warn';
        detail = `Down ${pnlPct.toFixed(1)}% but fundamentals (PE ${a.stock.pe}) and AI momentum (${a.bullScore}) are recovering near support Rs. ${a.indicators.sr.s1}.`;
      } else if (pnlPct <= -4 && a.bullScore < 48) {
        directive = 'REDUCE HOLDINGS';
        badge = 'badge-bear';
        detail = `Bearish structure (AI ${a.action}, RSI ${a.indicators.rsi}, negative trend). Trim exposure and rotate into stronger Banking/Hydro leaders.`;
      } else if (a.action === 'BUY' && a.confidence >= 80) {
        directive = 'HOLD WINNER / ADD ON DIP';
        badge = 'badge-bull';
        detail = `Strong institutional accumulation (${a.stock.instFlow}/100) and ${a.confidence}% AI confidence. Target Rs. ${a.target}.`;
      }

      recommendations.push({ h, a, val, pnlPct, directive, badge, detail });
    });

    const sectorEntries = Object.entries(sectorAlloc)
      .map(([sec, val]) => ({ sec, val, pct: totalVal ? +((val / totalVal) * 100).toFixed(1) : 0 }))
      .sort((a, b) => b.pct - a.pct);

    const topSectorPct = sectorEntries[0] ? sectorEntries[0].pct : 0;
    const divScore = Math.max(25, Math.min(96, Math.round(100 - Math.max(0, topSectorPct - 30) * 1.4 + sectorEntries.length * 6)));

    el.innerHTML = `
      <div class="page-header">
        <div>
          <div class="page-title">Portfolio AI Advisor <span class="module-tag">Module 18</span></div>
          <div class="page-subtitle">Automated recommendations to Book Profit, Reduce Holdings, Average Down & Rebalance Sector Risk</div>
        </div>
        <button class="btn btn-ghost btn-sm" onclick="DAT.App.navigate('portfolio')">Back to Portfolio</button>
      </div>

      <div class="grid grid-3" style="margin-bottom:16px">
        <div class="card">${DAT.Charts.renderGaugeSVG(divScore, 'Diversification Score', divScore >= 70 ? '#10b981' : '#f59e0b', `${sectorEntries.length} Sectors Active`)}</div>
        <div class="card" style="display:flex;flex-direction:column;justify-content:center;gap:8px">
          <div class="card-title"><i class='bx bx-shield-alt-2'></i> Portfolio Risk Analysis</div>
          <div style="font-size:12.5px" class="muted">
            Largest Sector Exposure: <b style="color:#fff">${sectorEntries[0] ? `${sectorEntries[0].sec} (${sectorEntries[0].pct}%)` : 'None'}</b>
          </div>
          <div style="font-size:12.5px" class="muted">
            Concentration Advice: ${topSectorPct > 45 ? '<span class="warn">High sector concentration (&gt;45%). Cap single-sector weight to &le;35%.</span>' : '<span class="bull">Balanced sector allocation within healthy NEPSE risk limits.</span>'}
          </div>
        </div>
        <div class="card" style="display:flex;flex-direction:column;justify-content:center;gap:8px">
          <div class="card-title"><i class='bx bx-pie-chart'></i> Sector Allocation Breakdown</div>
          ${sectorEntries.map((s) => `
            <div>
              <div style="display:flex;justify-content:space-between;font-size:11.5px;margin-bottom:3px"><span>${s.sec}</span><b class="num">${s.pct}%</b></div>
              <div class="bar-track"><div class="bar-fill" style="width:${s.pct}%;background:${s.pct > 45 ? 'var(--warn)' : 'var(--accent-cyan)'}"></div></div>
            </div>
          `).join('')}
        </div>
      </div>

      <div class="grid grid-2">
        ${recommendations.map((r) => `
          <div class="card">
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px">
              <div>
                <b style="font-size:16px">${r.h.symbol}</b>
                <span class="dim" style="font-size:12px;margin-left:6px">${r.h.qty} kitta • P/L <b class="${r.pnlPct >= 0 ? 'bull' : 'bear'}">${F().pct(r.pnlPct)}</b></span>
              </div>
              <span class="badge ${r.badge}">${r.directive}</span>
            </div>
            <p class="muted" style="font-size:12.5px;margin-bottom:12px">${r.detail}</p>
            <div style="display:flex;gap:8px">
              <button class="btn btn-primary btn-sm" onclick="DAT.App.openOrderPrep('${r.h.symbol}','${r.directive.includes('REDUCE') || r.directive.includes('BOOK') ? 'SELL' : 'BUY'}')">Prepare Action</button>
              <button class="btn btn-ghost btn-sm" onclick="DAT.App.openChart('${r.h.symbol}')">Inspect Chart</button>
            </div>
          </div>
        `).join('')}
      </div>
    `;
  }

  // ---------------- MODULE 19: NOTIFICATION CENTER ----------------
  function renderNotifications(el) {
    const st = DAT.State.get();
    const nc = st.notifications;

    el.innerHTML = `
      <div class="page-header">
        <div>
          <div class="page-title">Notification Center <span class="module-tag">Module 19</span></div>
          <div class="page-subtitle">Real-time Push, Telegram, Email, SMS & Browser Notifications for BUY/SELL Signals, Stop Loss, Target, News & Volume Alerts</div>
        </div>
        <div style="display:flex;gap:8px">
          <button class="btn btn-primary btn-sm" id="testNotifBtn"><i class='bx bx-bell-ring'></i> Trigger Test BUY Signal Alert</button>
          <button class="btn btn-ghost btn-sm" id="markReadBtn">Mark All Read</button>
        </div>
      </div>

      <div class="grid grid-side-main">
        <div class="card">
          <div class="card-header"><div class="card-title"><i class='bx bx-slider'></i> Delivery Channels</div></div>
          <div style="display:flex;flex-direction:column;gap:12px">
            ${[
              { key: 'push', label: 'In-App Push Notifications', desc: 'Instant toast banners inside Dhakal AI Trader' },
              { key: 'browser', label: 'Browser Desktop Notifications', desc: 'Native OS popup alerts via Web Notifications API' },
              { key: 'telegram', label: 'Telegram Bot Alerts', desc: `Bot channel: ${nc.telegramHandle}` },
              { key: 'email', label: 'Email Digests & Signal Alerts', desc: nc.emailAddress },
              { key: 'sms', label: 'SMS Critical Stop-Loss Alerts', desc: 'Nepal Telecom / Ncell SMS gateway (Premium)' }
            ].map((ch) => `
              <div style="display:flex;justify-content:space-between;align-items:center;padding:10px;background:var(--bg-base);border:1px solid var(--border-subtle);border-radius:9px">
                <div>
                  <div style="font-weight:600;font-size:13px">${ch.label}</div>
                  <div class="dim" style="font-size:11px">${ch.desc}</div>
                </div>
                <label class="switch">
                  <input type="checkbox" data-ch="${ch.key}" ${nc.channels[ch.key] ? 'checked' : ''}>
                  <span class="slider"></span>
                </label>
              </div>
            `).join('')}
          </div>
          <div class="divider"></div>
          <div class="form-group">
            <label class="form-label">Telegram Bot / Chat Handle</label>
            <input class="input" id="tgInput" value="${F().esc(nc.telegramHandle)}">
          </div>
          <div class="form-group">
            <label class="form-label">Alert Email Address</label>
            <input class="input" id="emInput" value="${F().esc(nc.emailAddress)}">
          </div>
          <button class="btn btn-ghost btn-sm" id="saveChBtn" style="width:100%">Save Channel Endpoints</button>
        </div>

        <div class="card">
          <div class="card-header"><div class="card-title"><i class='bx bx-list-check'></i> Live Alert Stream (${nc.feed.length})</div></div>
          <div style="display:flex;flex-direction:column;gap:10px">
            ${nc.feed.map((n) => `
              <div style="padding:12px;border-radius:10px;background:var(--bg-base);border:1px solid ${n.read ? 'var(--border-subtle)' : 'rgba(6,182,212,0.45)'};display:flex;justify-content:space-between;gap:12px;align-items:flex-start">
                <div>
                  <div style="margin-bottom:4px">
                    <span class="badge ${n.severity === 'bull' ? 'badge-bull' : n.severity === 'bear' ? 'badge-bear' : n.severity === 'warn' ? 'badge-warn' : 'badge-cyan'}">${n.type}</span>
                    <b style="margin-left:6px">${n.symbol}</b>
                    ${!n.read ? '<span class="badge badge-purple" style="margin-left:4px">NEW</span>' : ''}
                  </div>
                  <div style="font-size:12.5px;color:var(--text-secondary)">${F().esc(n.text)}</div>
                </div>
                <div class="dim" style="font-size:11px;white-space:nowrap">${n.time}</div>
              </div>
            `).join('')}
          </div>
        </div>
      </div>
    `;

    el.querySelectorAll('[data-ch]').forEach((inp) => {
      inp.addEventListener('change', () => {
        const k = inp.dataset.ch;
        if (k === 'browser' && inp.checked && 'Notification' in window) {
          Notification.requestPermission().then((perm) => {
            nc.channels.browser = perm === 'granted';
            DAT.State.save();
            DAT.App.toast(perm === 'granted' ? 'Browser notifications enabled!' : 'Browser notification permission denied.', perm === 'granted' ? 'bull' : 'warn');
            renderNotifications(el);
          });
          return;
        }
        nc.channels[k] = inp.checked;
        DAT.State.save();
      });
    });

    el.querySelector('#saveChBtn').addEventListener('click', () => {
      nc.telegramHandle = el.querySelector('#tgInput').value.trim();
      nc.emailAddress = el.querySelector('#emInput').value.trim();
      DAT.State.save();
      DAT.App.toast('Notification endpoints saved.', 'bull');
    });

    el.querySelector('#markReadBtn').addEventListener('click', () => {
      nc.feed.forEach((n) => { n.read = true; });
      DAT.State.save();
      DAT.App.updateNotifDot();
      renderNotifications(el);
    });

    el.querySelector('#testNotifBtn').addEventListener('click', () => {
      const top = DAT.TA.analyzeStock('NABIL');
      const msg = `BUY Signal: ${top.symbol} @ Rs. ${top.entryPrice} | Target Rs. ${top.target} | SL Rs. ${top.stopLoss} (${top.confidence}% AI)`;
      nc.feed.unshift({ id: 'nt_' + Date.now(), type: 'BUY Signal', symbol: top.symbol, text: msg, time: 'Just now', severity: 'bull', read: false });
      DAT.State.save();
      DAT.App.toast(msg, 'bull');
      if (nc.channels.browser && 'Notification' in window && Notification.permission === 'granted') {
        new Notification('Dhakal AI Trader — BUY Signal', { body: msg });
      }
      DAT.App.updateNotifDot();
      renderNotifications(el);
    });
  }

  // ---------------- MODULE 20: AUTOMATION & SAFE BROKER ABSTRACTION ----------------
  function renderAutomation(el) {
    const st = DAT.State.get();
    const au = st.automation;

    const modes = [
      { id: 'MANUAL_ONLY', title: 'Manual Signal Only', badge: 'Safest', desc: 'Displays AI trade plans & levels. You manually place orders on your official NEPSE TMS portal.' },
      { id: 'ONE_CLICK_PREP', title: 'One-Click Order Preparation', badge: 'Recommended', desc: 'Auto-calculates position size, stop loss & target, builds a verified TMS-ready order slip with mandatory human confirmation.' },
      { id: 'BROKER_API_OAUTH', title: 'Official Broker API / OAuth Layer', badge: 'Partner-Ready', desc: 'Abstraction adapter ready for officially authorized SEBON/NEPSE broker OAuth APIs when available. Never collects TMS passwords.' }
    ];

    el.innerHTML = `
      <div class="page-header">
        <div>
          <div class="page-title">Automation & Safe Broker Abstraction <span class="module-tag">Module 20</span></div>
          <div class="page-subtitle">Compliance-first execution architecture: zero TMS credential storage, mandatory order confirmation & full audit trail</div>
        </div>
        <button class="btn btn-primary btn-sm" onclick="DAT.App.openOrderPrep('${st.selectedSymbol}','BUY')"><i class='bx bx-paper-plane'></i> Test Order Preparation Modal</button>
      </div>

      <div class="alert-banner safe">
        <i class='bx bxs-lock-alt' style="font-size:22px;flex-shrink:0"></i>
        <div>
          <b>Strict Regulatory & Security Safeguard:</b> Dhakal AI Trader intentionally prohibits collecting or storing NEPSE TMS usernames or passwords. All execution routes through a clean abstraction layer supporting Manual Signals, One-Click Order Preparation, or future Official Broker OAuth APIs — with explicit user confirmation before any order action.
        </div>
      </div>

      <div class="grid grid-3" style="margin-bottom:16px">
        ${modes.map((m) => `
          <div class="card" style="cursor:pointer;border-color:${au.mode === m.id ? 'var(--accent-cyan)' : 'var(--border-subtle)'};background:${au.mode === m.id ? 'rgba(6,182,212,0.08)' : 'var(--bg-card)'}" data-au-mode="${m.id}">
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px">
              <b>${au.mode === m.id ? '● ' : '○ '}${m.title}</b>
              <span class="badge ${au.mode === m.id ? 'badge-cyan' : 'badge-muted'}">${m.badge}</span>
            </div>
            <p class="muted" style="font-size:12px">${m.desc}</p>
          </div>
        `).join('')}
      </div>

      <div class="card" style="margin-bottom:16px">
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:12px">
          <div>
            <div style="font-weight:700">Mandatory Order Confirmation Dialog Before Execution</div>
            <div class="muted" style="font-size:12px">Enforces final human review of Symbol, Quantity, Limit Price, Broker Fees & Stop Loss before logging or dispatching.</div>
          </div>
          <label class="switch">
            <input type="checkbox" id="auConfirmToggle" ${au.requireConfirmation ? 'checked' : ''}>
            <span class="slider"></span>
          </label>
        </div>
      </div>

      <div class="card">
        <div class="card-header">
          <div class="card-title"><i class='bx bx-history'></i> Immutable Execution & Order Preparation Audit Log (${au.auditLog.length})</div>
          <button class="btn btn-ghost btn-sm" id="exportAuditBtn"><i class='bx bx-download'></i> Export CSV</button>
        </div>
        <div class="table-wrap">
          <table class="data-table">
            <thead><tr><th>Timestamp</th><th>Execution Mode</th><th>Symbol</th><th>Side</th><th class="right">Qty</th><th class="right">Price</th><th>Status</th><th>Compliance Note</th></tr></thead>
            <tbody>
              ${au.auditLog.map((row) => `
                <tr>
                  <td class="num muted">${row.timestamp}</td>
                  <td>${row.mode}</td>
                  <td><b>${row.symbol}</b></td>
                  <td><span class="badge ${row.side === 'BUY' ? 'badge-bull' : 'badge-bear'}">${row.side}</span></td>
                  <td class="right num">${row.qty}</td>
                  <td class="right num">Rs. ${row.price}</td>
                  <td><span class="badge badge-cyan">${row.status}</span></td>
                  <td class="muted" style="font-size:11.5px">${F().esc(row.note)}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;

    el.querySelectorAll('[data-au-mode]').forEach((card) => {
      card.addEventListener('click', () => {
        au.mode = card.dataset.auMode;
        DAT.State.save();
        DAT.App.toast(`Automation mode switched to ${au.mode.replace(/_/g, ' ')}.`, 'bull');
        renderAutomation(el);
      });
    });

    el.querySelector('#auConfirmToggle').addEventListener('change', (e) => {
      au.requireConfirmation = e.target.checked;
      DAT.State.save();
    });

    el.querySelector('#exportAuditBtn').addEventListener('click', () => {
      const csv = ['Timestamp,Mode,Symbol,Side,Qty,Price,Status,Note', ...au.auditLog.map((r) => `"${r.timestamp}","${r.mode}","${r.symbol}","${r.side}",${r.qty},${r.price},"${r.status}","${r.note}"`)].join('\n');
      downloadCSV('dhakal-ai-trader-audit-log.csv', csv);
    });
  }

  // ---------------- MODULE 21: PERFORMANCE ANALYTICS ----------------
  function renderAnalytics(el) {
    const journal = DAT.State.get().journal;
    const wins = journal.filter((j) => j.pnl > 0);
    const losses = journal.filter((j) => j.pnl <= 0);
    const totalPnl = journal.reduce((a, b) => a + b.pnl, 0);
    const winRate = journal.length ? +((wins.length / journal.length) * 100).toFixed(1) : 0;
    const avgProfit = wins.length ? Math.round(wins.reduce((a, b) => a + b.pnl, 0) / wins.length) : 0;
    const avgLoss = losses.length ? Math.round(losses.reduce((a, b) => a + b.pnl, 0) / losses.length) : 0;
    const avgHold = journal.length ? (journal.reduce((a, b) => a + b.holdingDays, 0) / journal.length).toFixed(1) : 0;
    const bestTrade = journal.reduce((best, cur) => (!best || cur.pnl > best.pnl ? cur : best), null);
    const worstTrade = journal.reduce((worst, cur) => (!worst || cur.pnl < worst.pnl ? cur : worst), null);

    // Build cumulative equity curve from journal
    let eq = DAT.State.get().profile.capital;
    const curve = [{ time: 'Start', value: eq }];
    [...journal].reverse().forEach((j) => {
      eq += j.pnl;
      curve.push({ time: j.date, value: eq });
    });

    const dailyPnl = 3420;
    const weeklyPnl = wins.slice(0, 2).reduce((a, b) => a + b.pnl, 0);
    const monthlyPnl = totalPnl;
    const yearlyPnl = totalPnl + 64200;

    el.innerHTML = `
      <div class="page-header">
        <div>
          <div class="page-title">Trading Performance Analytics <span class="module-tag">Module 21</span></div>
          <div class="page-subtitle">Daily, Weekly, Monthly & Yearly P/L breakdown, Win Rate, Expectancy, Best/Worst Trade & Holding Metrics</div>
        </div>
      </div>

      <div class="grid grid-4" style="margin-bottom:16px">
        <div class="kpi-card"><div class="kpi-label">Daily P/L</div><div class="kpi-value num bull">+${F().rs(dailyPnl)}</div><div class="kpi-sub">Today's session</div></div>
        <div class="kpi-card"><div class="kpi-label">Weekly P/L</div><div class="kpi-value num bull">+${F().rs(weeklyPnl)}</div><div class="kpi-sub">Current NEPSE week</div></div>
        <div class="kpi-card"><div class="kpi-label">Monthly P/L</div><div class="kpi-value num ${monthlyPnl >= 0 ? 'bull' : 'bear'}">${F().rs(monthlyPnl)}</div><div class="kpi-sub">From logged trades</div></div>
        <div class="kpi-card"><div class="kpi-label">Yearly P/L (FY)</div><div class="kpi-value num bull">+${F().rs(yearlyPnl)}</div><div class="kpi-sub">Annualized trajectory</div></div>
      </div>

      <div class="grid grid-5" style="margin-bottom:16px">
        <div class="kpi-card"><div class="kpi-label">Win Rate</div><div class="kpi-value num cyan">${winRate}%</div><div class="kpi-sub">${wins.length}W / ${losses.length}L</div></div>
        <div class="kpi-card"><div class="kpi-label">Average Profit</div><div class="kpi-value num bull" style="font-size:18px">+${F().rs(avgProfit)}</div><div class="kpi-sub">Per winning trade</div></div>
        <div class="kpi-card"><div class="kpi-label">Average Loss</div><div class="kpi-value num bear" style="font-size:18px">${F().rs(avgLoss)}</div><div class="kpi-sub">Per losing trade</div></div>
        <div class="kpi-card"><div class="kpi-label">Best / Worst Trade</div><div class="kpi-value num" style="font-size:14px"><span class="bull">${bestTrade ? `${bestTrade.symbol} +${F().rs(bestTrade.pnl)}` : '-'}</span></div><div class="kpi-sub bear">${worstTrade ? `Worst: ${worstTrade.symbol} ${F().rs(worstTrade.pnl)}` : '-'}</div></div>
        <div class="kpi-card"><div class="kpi-label">Average Holding</div><div class="kpi-value num">${avgHold} Days</div><div class="kpi-sub">Short-term swing sweet spot</div></div>
      </div>

      <div class="card">
        <div class="card-header"><div class="card-title"><i class='bx bx-trending-up'></i> Cumulative Account Equity Growth</div></div>
        ${DAT.Charts.renderLineChartSVG(curve, { height: 240, color: '#06b6d4', baseline: DAT.State.get().profile.capital })}
      </div>
    `;
  }

  // ---------------- MODULE 22: AI FORECAST ----------------
  function renderForecast(el) {
    const st = DAT.State.get();
    const sym = st.selectedSymbol || 'NABIL';
    const fc = DAT.TA.generateForecast(sym);

    const chartPts = [{ time: 'Today', value: fc.ltp }, ...fc.horizons.map((h) => ({ time: h.label, value: h.targetPrice }))];

    el.innerHTML = `
      <div class="page-header">
        <div>
          <div class="page-title">AI Multi-Horizon Price Forecast <span class="module-tag">Module 22</span></div>
          <div class="page-subtitle">Probabilistic return, risk range & confidence projection for Tomorrow, 3 Days, 1 Week, 2 Weeks & 1 Month</div>
        </div>
        <select class="select" id="fcSymSel" style="width:210px">
          ${DAT.Data.stocks.map((s) => `<option value="${s.symbol}" ${s.symbol === sym ? 'selected' : ''}>${s.symbol} — Rs. ${s.ltp}</option>`).join('')}
        </select>
      </div>

      <div class="grid grid-5" style="margin-bottom:16px">
        ${fc.horizons.map((h) => `
          <div class="card" style="border-top:3px solid ${h.expectedReturn >= 0 ? 'var(--bull)' : 'var(--bear)'}">
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px">
              <b>${h.label}</b>
              <span class="badge ${h.risk === 'Low' ? 'badge-bull' : h.risk === 'High' ? 'badge-bear' : 'badge-warn'}">${h.risk} Risk</span>
            </div>
            <div class="num ${h.expectedReturn >= 0 ? 'bull' : 'bear'}" style="font-size:22px;font-weight:800">${F().pct(h.expectedReturn)}</div>
            <div class="num" style="font-size:14px;font-weight:700;margin:4px 0">Target: Rs. ${h.targetPrice}</div>
            <div class="dim num" style="font-size:11px;margin-bottom:10px">Range: ${h.lowPrice} – ${h.highPrice}</div>
            <div style="display:flex;justify-content:space-between;font-size:11.5px;padding-top:8px;border-top:1px solid var(--border-subtle)">
              <span>Prob: <b class="cyan">${h.probability}%</b></span>
              <span>Conf: <b>${h.confidence}%</b></span>
            </div>
          </div>
        `).join('')}
      </div>

      <div class="card">
        <div class="card-header">
          <div class="card-title"><i class='bx bx-radar'></i> ${sym} Forecast Trajectory Curve (Base LTP: Rs. ${fc.ltp})</div>
          <button class="btn btn-primary btn-sm" onclick="DAT.App.openChart('${sym}')">Open Live Chart</button>
        </div>
        ${DAT.Charts.renderLineChartSVG(chartPts, { height: 220, color: fc.horizons[4].expectedReturn >= 0 ? '#10b981' : '#ef4444', baseline: fc.ltp })}
      </div>
    `;

    el.querySelector('#fcSymSel').addEventListener('change', (e) => {
      st.selectedSymbol = e.target.value;
      DAT.State.save();
      renderForecast(el);
    });
  }

  // ---------------- MODULE 23: ADVANCED SEARCH ----------------
  const searchFilters = { query: '', sector: 'ALL', trend: 'ALL', maxPE: 100, minEPS: 0, minDiv: 0, minBonus: 0, minPrice: 0, maxPrice: 50000, minCap: 0, minVol: 0 };
  function renderSearch(el) {
    const all = DAT.TA.analyzeAllStocks();
    const results = all.filter((a) => {
      const s = a.stock;
      const q = searchFilters.query.trim().toLowerCase();
      if (q && !s.symbol.toLowerCase().includes(q) && !s.name.toLowerCase().includes(q) && !s.sector.toLowerCase().includes(q)) return false;
      if (searchFilters.sector !== 'ALL' && s.sector !== searchFilters.sector) return false;
      if (searchFilters.trend !== 'ALL' && a.indicators.trendDir !== searchFilters.trend) return false;
      if (s.pe > searchFilters.maxPE) return false;
      if (s.eps < searchFilters.minEPS) return false;
      if (s.dividend < searchFilters.minDiv) return false;
      if (s.bonus < searchFilters.minBonus) return false;
      if (s.ltp < searchFilters.minPrice || s.ltp > searchFilters.maxPrice) return false;
      if (s.marketCap < searchFilters.minCap) return false;
      if (s.volume < searchFilters.minVol) return false;
      return true;
    }).sort((a, b) => b.confidence - a.confidence);

    el.innerHTML = `
      <div class="page-header">
        <div>
          <div class="page-title">Advanced NEPSE Stock Search <span class="module-tag">Module 23</span></div>
          <div class="page-subtitle">Filter across Sector, Market Cap, Volume, Dividend, Bonus, EPS, PE, Price Range & Market Trend</div>
        </div>
        <button class="btn btn-ghost btn-sm" id="advExportBtn"><i class='bx bx-download'></i> Export Results CSV</button>
      </div>

      <div class="card" style="margin-bottom:16px">
        <div class="grid grid-5" style="gap:10px">
          <div><label class="form-label">Keyword / Symbol</label><input class="input" id="sfQuery" value="${F().esc(searchFilters.query)}" placeholder="NABIL, Hydro..."></div>
          <div><label class="form-label">Sector</label>
            <select class="select" id="sfSector">
              <option value="ALL">All Sectors</option>
              ${DAT.Data.SECTORS.map((sec) => `<option value="${sec}" ${searchFilters.sector === sec ? 'selected' : ''}>${sec}</option>`).join('')}
            </select>
          </div>
          <div><label class="form-label">Market Trend</label>
            <select class="select" id="sfTrend">
              ${['ALL', 'Uptrend', 'Sideways', 'Downtrend'].map((t) => `<option value="${t}" ${searchFilters.trend === t ? 'selected' : ''}>${t}</option>`).join('')}
            </select>
          </div>
          <div><label class="form-label">Max P/E Ratio</label><input class="input num" type="number" id="sfPE" value="${searchFilters.maxPE}"></div>
          <div><label class="form-label">Min EPS (Rs.)</label><input class="input num" type="number" id="sfEPS" value="${searchFilters.minEPS}"></div>
          <div><label class="form-label">Min Cash Div (%)</label><input class="input num" type="number" id="sfDiv" value="${searchFilters.minDiv}"></div>
          <div><label class="form-label">Min Bonus (%)</label><input class="input num" type="number" id="sfBonus" value="${searchFilters.minBonus}"></div>
          <div><label class="form-label">Min Price (Rs.)</label><input class="input num" type="number" id="sfMinP" value="${searchFilters.minPrice}"></div>
          <div><label class="form-label">Max Price (Rs.)</label><input class="input num" type="number" id="sfMaxP" value="${searchFilters.maxPrice}"></div>
          <div><label class="form-label">Min Market Cap (B)</label><input class="input num" type="number" id="sfCap" value="${searchFilters.minCap}"></div>
        </div>
        <div style="margin-top:12px;display:flex;gap:8px">
          <button class="btn btn-primary btn-sm" id="sfApplyBtn"><i class='bx bx-search'></i> Apply Search Filters</button>
          <button class="btn btn-ghost btn-sm" id="sfResetBtn">Reset</button>
        </div>
      </div>

      <div class="card">
        <div class="card-header"><div class="card-title">Matched NEPSE Companies (${results.length})</div></div>
        <div class="table-wrap">
          <table class="data-table">
            <thead>
              <tr><th>Symbol</th><th>Sector</th><th class="right">LTP</th><th class="right">PE</th><th class="right">EPS</th><th class="right">Div / Bonus</th><th class="right">Cap (B)</th><th class="right">Volume</th><th>Trend</th><th>AI</th></tr>
            </thead>
            <tbody>
              ${results.map((a) => `
                <tr style="cursor:pointer" onclick="DAT.App.openChart('${a.symbol}')">
                  <td><b>${a.symbol}</b><div class="dim" style="font-size:10.5px">${a.stock.name}</div></td>
                  <td>${a.stock.sector}</td>
                  <td class="right num"><b>${a.stock.ltp}</b></td>
                  <td class="right num">${a.stock.pe}</td>
                  <td class="right num">${a.stock.eps}</td>
                  <td class="right num">${a.stock.dividend}% / ${a.stock.bonus}%</td>
                  <td class="right num">${a.stock.marketCap}</td>
                  <td class="right num">${F().num(a.stock.volume)}</td>
                  <td><span class="badge ${a.indicators.trendDir === 'Uptrend' ? 'badge-bull' : a.indicators.trendDir === 'Downtrend' ? 'badge-bear' : 'badge-muted'}">${a.indicators.trendDir}</span></td>
                  <td><span class="badge ${a.action === 'BUY' ? 'badge-bull' : a.action === 'SELL' ? 'badge-bear' : 'badge-warn'}">${a.action} ${a.confidence}%</span></td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;

    el.querySelector('#sfApplyBtn').addEventListener('click', () => {
      searchFilters.query = el.querySelector('#sfQuery').value;
      searchFilters.sector = el.querySelector('#sfSector').value;
      searchFilters.trend = el.querySelector('#sfTrend').value;
      searchFilters.maxPE = Number(el.querySelector('#sfPE').value) || 100;
      searchFilters.minEPS = Number(el.querySelector('#sfEPS').value) || 0;
      searchFilters.minDiv = Number(el.querySelector('#sfDiv').value) || 0;
      searchFilters.minBonus = Number(el.querySelector('#sfBonus').value) || 0;
      searchFilters.minPrice = Number(el.querySelector('#sfMinP').value) || 0;
      searchFilters.maxPrice = Number(el.querySelector('#sfMaxP').value) || 50000;
      searchFilters.minCap = Number(el.querySelector('#sfCap').value) || 0;
      renderSearch(el);
    });
    el.querySelector('#sfResetBtn').addEventListener('click', () => {
      Object.assign(searchFilters, { query: '', sector: 'ALL', trend: 'ALL', maxPE: 100, minEPS: 0, minDiv: 0, minBonus: 0, minPrice: 0, maxPrice: 50000, minCap: 0, minVol: 0 });
      renderSearch(el);
    });
    el.querySelector('#advExportBtn').addEventListener('click', () => {
      const csv = ['Symbol,Name,Sector,LTP,PE,EPS,Dividend,Bonus,MarketCapB,Volume,Trend,AIAction,AIConfidence',
        ...results.map((a) => `${a.symbol},"${a.stock.name}","${a.stock.sector}",${a.stock.ltp},${a.stock.pe},${a.stock.eps},${a.stock.dividend},${a.stock.bonus},${a.stock.marketCap},${a.stock.volume},${a.indicators.trendDir},${a.action},${a.confidence}`)
      ].join('\n');
      downloadCSV('nepse-advanced-search.csv', csv);
    });
  }

  // ---------------- MODULE 24 & 25: ADMIN DASHBOARD + DATA SOURCES ----------------
  function renderAdmin(el) {
    const st = DAT.State.get();
    const adm = st.admin;
    const ds = DAT.Data.dataSourceConfig;
    const weights = adm.modelWeights;

    const proUsers = adm.users.filter((u) => u.tier === 'Pro').length;
    const premUsers = adm.users.filter((u) => u.tier === 'Premium').length;
    const mrr = proUsers * 1499 + premUsers * 3499 + 148500;

    el.innerHTML = `
      <div class="page-header">
        <div>
          <div class="page-title">Admin Console & Data Sources <span class="module-tag">Modules 24 & 25</span></div>
          <div class="page-subtitle">Manage Users, Subscription Plans, Live AI Model Weights, Disclosures, Market Data Providers, API Logs & Revenue</div>
        </div>
        <button class="btn btn-ghost btn-sm bear" id="resetAppBtn"><i class='bx bx-reset'></i> Reset Demo State</button>
      </div>

      <!-- System Health & Revenue KPIs -->
      <div class="grid grid-5" style="margin-bottom:16px">
        <div class="kpi-card"><div class="kpi-label">Monthly Revenue (MRR)</div><div class="kpi-value num bull">${F().rs(mrr)}</div><div class="kpi-sub">+22.4% MoM • Free/Pro/Premium</div></div>
        <div class="kpi-card"><div class="kpi-label">Active Subscribers</div><div class="kpi-value num">1,428</div><div class="kpi-sub">Pro: 342 • Premium: 118</div></div>
        <div class="kpi-card"><div class="kpi-label">AI Signal Accuracy (30D)</div><div class="kpi-value num cyan">78.4%</div><div class="kpi-sub">Tracked across 412 signals</div></div>
        <div class="kpi-card"><div class="kpi-label">System Health</div><div class="kpi-value num bull" style="font-size:18px">99.98% OK</div><div class="kpi-sub">Latency: 14ms • Worker Healthy</div></div>
        <div class="kpi-card"><div class="kpi-label">Data Provider (M25)</div><div class="kpi-value num" style="font-size:15px;color:var(--accent-cyan)">Simulator Active</div><div class="kpi-sub">Licensed REST Adapter Ready</div></div>
      </div>

      <!-- Monetization Tiers Overview -->
      <div class="grid grid-3" style="margin-bottom:16px">
        ${[
          { name: 'Free', price: 'Rs. 0 / mo', badge: 'badge-muted', perks: ['Basic NEPSE AI Dashboard', 'Delayed Signals (15m)', 'Standard Charts & Heatmap'] },
          { name: 'Pro', price: 'Rs. 1,499 / mo', badge: 'badge-cyan', perks: ['Real-time AI Predictions & Confidence Score', 'Smart Scanner & Pattern Detection', 'Portfolio Analytics & AI Trade Journal'] },
          { name: 'Premium', price: 'Rs. 3,499 / mo', badge: 'badge-purple', perks: ['5-Year Strategy Backtesting Engine', 'Custom Strategies & Multi-Horizon Forecast', 'Authorized Broker Automation & Priority Alerts'] }
        ].map((t) => `
          <div class="card" style="border-color:${st.tier === t.name ? 'var(--accent-cyan)' : 'var(--border-subtle)'}">
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px">
              <b style="font-size:16px">${t.name} Tier</b>
              <span class="badge ${t.badge}">${t.price}</span>
            </div>
            <ul style="padding-left:18px;font-size:12px;color:var(--text-secondary);margin-bottom:12px">
              ${t.perks.map((pk) => `<li style="margin-bottom:3px">${pk}</li>`).join('')}
            </ul>
            <button class="btn ${st.tier === t.name ? 'btn-primary' : 'btn-ghost'} btn-sm" style="width:100%" onclick="DAT.App.setTier('${t.name}')">${st.tier === t.name ? 'Current Active Plan' : 'Preview ' + t.name + ' Plan'}</button>
          </div>
        `).join('')}
      </div>

      <!-- Module 25: Data Sources & Licensing Compliance -->
      <div class="card" style="margin-bottom:16px">
        <div class="card-header">
          <div class="card-title"><i class='bx bx-data'></i> Module 25 — Market Data Sources & Licensing Adapter</div>
          <span class="badge badge-bull">Compliance Verified</span>
        </div>
        <div class="alert-banner info" style="margin-bottom:12px">
          <i class='bx bx-info-circle' style="font-size:18px;flex-shrink:0"></i>
          <div>NEPSE's public endpoints are restricted and may not provide a stable real-time public API. Before switching to live market ingestion, connect an <b>official or licensed NEPSE market data provider</b> and verify licensing & usage terms rather than relying on unauthorized scraping.</div>
        </div>
        <div class="grid grid-2">
          <div>
            ${ds.providers.map((p) => `
              <div style="padding:10px 12px;background:var(--bg-base);border:1px solid var(--border-subtle);border-radius:9px;margin-bottom:8px">
                <div style="display:flex;justify-content:space-between;align-items:center">
                  <b>${p.name}</b>
                  <span class="badge ${p.status === 'Connected' ? 'badge-bull' : 'badge-muted'}">${p.status}</span>
                </div>
                <div class="dim" style="font-size:11px;margin:3px 0">${p.type}</div>
                <div class="muted" style="font-size:11.5px">${p.notes}</div>
              </div>
            `).join('')}
          </div>
          <div style="background:var(--bg-base);padding:12px;border-radius:10px;border:1px solid var(--border-subtle)">
            <div style="font-weight:700;margin-bottom:8px">Connect Licensed NEPSE REST Feed (BYO Endpoint)</div>
            <div class="form-group"><label class="form-label">Licensed API Endpoint URL (HTTPS)</label><input class="input mono" id="dsUrl" placeholder="https://api.your-licensed-nepse-vendor.com/v1/quotes"></div>
            <div class="form-group"><label class="form-label">API Bearer Token (Optional)</label><input class="input mono" type="password" id="dsKey" placeholder="Bearer token..."></div>
            <button class="btn btn-primary btn-sm" id="dsTestBtn"><i class='bx bx-plug'></i> Test Endpoint Connectivity</button>
            <div id="dsTestResult" style="font-size:12px;margin-top:8px" class="muted"></div>
          </div>
        </div>
      </div>

      <!-- Live AI Model Weights + Publish Announcement -->
      <div class="grid grid-2" style="margin-bottom:16px">
        <div class="card">
          <div class="card-header">
            <div class="card-title"><i class='bx bx-brain'></i> Live AI Prediction Model Weights</div>
            <button class="btn btn-ghost btn-sm" id="resetWeightsBtn">Reset Defaults</button>
          </div>
          <div class="grid grid-2" style="gap:10px">
            ${Object.entries(weights).map(([k, val]) => `
              <div>
                <label class="form-label">${k}: <b class="cyan">${val}</b></label>
                <input type="range" min="0" max="25" value="${val}" data-wkey="${k}" style="width:100%">
              </div>
            `).join('')}
          </div>
        </div>

        <div class="card">
          <div class="card-header"><div class="card-title"><i class='bx bx-news'></i> Publish Official NEPSE / Admin Announcement</div></div>
          <form id="adminNewsForm">
            <div class="form-group"><label class="form-label">Headline</label><input class="input" name="title" placeholder="e.g. NABIL announces 22% dividend for FY..." required></div>
            <div class="grid grid-2">
              <div class="form-group"><label class="form-label">Target Symbol</label><select class="select" name="symbol">${DAT.Data.stocks.map((s) => `<option value="${s.symbol}">${s.symbol}</option>`).join('')}</select></div>
              <div class="form-group"><label class="form-label">Sentiment</label><select class="select" name="sentiment"><option>Positive</option><option>Neutral</option><option>Negative</option></select></div>
            </div>
            <div class="form-group"><label class="form-label">AI Summary Note</label><textarea class="textarea" name="summary" rows="2" required></textarea></div>
            <button type="submit" class="btn btn-primary btn-sm" style="width:100%">Publish to News Intelligence & Recalculate AI Scores</button>
          </form>
        </div>
      </div>

      <!-- Users & API Logs -->
      <div class="grid grid-2">
        <div class="card">
          <div class="card-header"><div class="card-title"><i class='bx bx-group'></i> User & Subscription Management</div></div>
          <table class="data-table">
            <thead><tr><th>User</th><th>Plan</th><th>Status</th><th>Last Seen</th></tr></thead>
            <tbody>
              ${adm.users.map((u) => `
                <tr>
                  <td><b>${F().esc(u.name)}</b><div class="dim" style="font-size:10.5px">${F().esc(u.email)}</div></td>
                  <td><span class="badge ${u.tier === 'Premium' ? 'badge-purple' : u.tier === 'Pro' ? 'badge-cyan' : 'badge-muted'}">${u.tier}</span></td>
                  <td><span class="badge ${u.status === 'Active' ? 'badge-bull' : 'badge-bear'}">${u.status}</span></td>
                  <td class="dim">${u.lastSeen}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>

        <div class="card">
          <div class="card-header"><div class="card-title"><i class='bx bx-terminal'></i> Recent API & Engine Logs</div></div>
          <table class="data-table">
            <thead><tr><th>Time</th><th>Endpoint</th><th>Status</th><th class="right">Latency</th></tr></thead>
            <tbody>
              ${adm.apiLogs.map((l) => `
                <tr>
                  <td class="num dim">${l.time}</td>
                  <td class="mono" style="font-size:11.5px">${l.endpoint}</td>
                  <td><span class="badge badge-bull">${l.status}</span></td>
                  <td class="right num cyan">${l.latency}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;

    el.querySelectorAll('[data-wkey]').forEach((inp) => {
      inp.addEventListener('input', () => {
        weights[inp.dataset.wkey] = Number(inp.value);
        DAT.State.save();
        inp.previousElementSibling.querySelector('b').textContent = inp.value;
      });
    });

    el.querySelector('#resetWeightsBtn').addEventListener('click', () => {
      adm.modelWeights = { ...DAT.TA.DEFAULT_WEIGHTS };
      DAT.State.save();
      DAT.App.toast('AI model weights restored to defaults.', 'bull');
      renderAdmin(el);
    });

    el.querySelector('#adminNewsForm').addEventListener('submit', (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      const sym = fd.get('symbol');
      const s = DAT.Data.getStock(sym);
      DAT.Data.newsFeed.unshift({
        id: 'n_' + Date.now(),
        title: fd.get('title').trim(),
        source: 'Admin / Official Disclosure',
        category: 'NEPSE Disclosure',
        symbols: [sym],
        sector: s.sector,
        time: 'Just now',
        sentiment: fd.get('sentiment'),
        impactScore: 88,
        confidenceScore: 95,
        summary: fd.get('summary').trim()
      });
      DAT.App.toast(`Published disclosure for ${sym} — AI predictions refreshed!`, 'bull');
      e.target.reset();
    });

    el.querySelector('#dsTestBtn').addEventListener('click', async () => {
      const out = el.querySelector('#dsTestResult');
      out.textContent = 'Testing connection...';
      const res = await ds.testCustomEndpoint(el.querySelector('#dsUrl').value.trim(), el.querySelector('#dsKey').value.trim());
      out.innerHTML = `<span class="${res.ok ? 'bull' : 'warn'}">${F().esc(res.message)}</span>`;
    });

    el.querySelector('#resetAppBtn').addEventListener('click', () => {
      DAT.State.reset();
      DAT.App.toast('Demo state reset to defaults.', 'warn');
      DAT.App.renderActiveView();
    });
  }

  function downloadCSV(filename, text) {
    const blob = new Blob([text], { type: 'text/csv;charset=utf-8;' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  }

  DAT.ViewsPro = {
    advisor: renderAdvisor,
    notifications: renderNotifications,
    automation: renderAutomation,
    analytics: renderAnalytics,
    forecast: renderForecast,
    search: renderSearch,
    admin: renderAdmin
  };
})(window.DAT);
