/* ==========================================================================
   Dhakal AI Trader — Main Router, Ticker, Quick Search & Safe Order Modal
   ========================================================================== */
window.DAT = window.DAT || {};

(function (DAT) {
  'use strict';

  const VIEW_REGISTRY = {
    dashboard: (el) => DAT.ViewsCore.dashboard(el),
    profile: (el) => DAT.ViewsCore.profile(el),
    strategy: (el) => DAT.ViewsCore.strategy(el),
    predictions: (el) => DAT.ViewsCore.predictions(el),
    portfolio: (el) => DAT.ViewsCore.portfolio(el),
    watchlist: (el) => DAT.ViewsCore.watchlist(el),
    charts: (el) => DAT.ViewsAnalysis.charts(el),
    patterns: (el) => DAT.ViewsAnalysis.patterns(el),
    scanner: (el) => DAT.ViewsAnalysis.scanner(el),
    heatmap: (el) => DAT.ViewsAnalysis.heatmap(el),
    news: (el) => DAT.ViewsAnalysis.news(el),
    risk: (el) => DAT.ViewsAnalysis.risk(el),
    journal: (el) => DAT.ViewsAnalysis.journal(el),
    backtest: (el) => DAT.ViewsAnalysis.backtest(el),
    compare: (el) => DAT.ViewsAnalysis.compare(el),
    advisor: (el) => DAT.ViewsPro.advisor(el),
    notifications: (el) => DAT.ViewsPro.notifications(el),
    automation: (el) => DAT.ViewsPro.automation(el),
    analytics: (el) => DAT.ViewsPro.analytics(el),
    forecast: (el) => DAT.ViewsPro.forecast(el),
    search: (el) => DAT.ViewsPro.search(el),
    admin: (el) => DAT.ViewsPro.admin(el)
  };

  let tickInterval = null;

  function renderTicker() {
    const track = document.getElementById('tickerTrack');
    if (!track) return;
    const m = DAT.Data.market;
    const items = [
      `<span class="ticker-item" onclick="DAT.App.navigate('dashboard')">
        <span class="ticker-sym cyan">NEPSE</span>
        <span class="ticker-price num">${DAT.Fmt.num(m.nepseIndex, 2)}</span>
        <span class="num ${m.nepseChange >= 0 ? 'bull' : 'bear'}"><b>${DAT.Fmt.pct(m.nepseChangePct)}</b></span>
      </span>`,
      ...DAT.Data.stocks.slice(0, 22).map((s) => `
        <span class="ticker-item" onclick="DAT.App.openChart('${s.symbol}')">
          <span class="ticker-sym">${s.symbol}</span>
          <span class="ticker-price num">${s.ltp}</span>
          <span class="num ${s.changePct >= 0 ? 'bull' : 'bear'}">${DAT.Fmt.pct(s.changePct)}</span>
        </span>
      `)
    ].join('');
    // Duplicate for seamless marquee loop
    track.innerHTML = items + items;
  }

  function navigate(viewId) {
    if (!VIEW_REGISTRY[viewId]) viewId = 'dashboard';
    const st = DAT.State.get();
    st.activeView = viewId;
    DAT.State.save();

    document.querySelectorAll('.nav-item').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.view === viewId);
    });

    // Close mobile sidebar
    document.getElementById('sidebar')?.classList.remove('open');
    document.getElementById('sidebarOverlay')?.classList.remove('open');

    renderActiveView();
    window.scrollTo({ top: 0, behavior: 'instant' });
  }

  function renderActiveView() {
    const viewport = document.getElementById('contentViewport');
    if (!viewport) return;
    DAT.Charts.destroyCharts();
    const viewId = DAT.State.get().activeView || 'dashboard';
    const fn = VIEW_REGISTRY[viewId] || VIEW_REGISTRY.dashboard;
    fn(viewport);
    syncTopbarControls();
  }

  function openChart(symbol) {
    const st = DAT.State.get();
    st.selectedSymbol = symbol;
    DAT.State.save();
    navigate('charts');
  }

  function setBuySellMode(mode) {
    const st = DAT.State.get();
    st.buySellMode = mode;
    DAT.State.save();
    syncTopbarControls();
    renderActiveView();
    toast(`Signal mode switched to ${mode.replace('_', ' ')}`, 'bull');
  }

  function setTier(tier) {
    const st = DAT.State.get();
    st.tier = tier;
    DAT.State.save();
    syncTopbarControls();
    toast(`Switched active preview tier to ${tier}.`, 'bull');
    if (st.activeView === 'admin') renderActiveView();
  }

  function syncTopbarControls() {
    const st = DAT.State.get();
    document.querySelectorAll('#topbarModeSwitcher .mode-btn').forEach((b) => {
      b.classList.toggle('active', b.dataset.mode === st.buySellMode);
    });
    const tierSel = document.getElementById('tierSelect');
    if (tierSel) tierSel.value = st.tier;

    const liveBtn = document.getElementById('liveToggleBtn');
    const liveDot = document.getElementById('tickerLiveDot');
    if (liveBtn) {
      liveBtn.classList.toggle('active', st.liveSimEnabled);
      liveBtn.title = st.liveSimEnabled ? 'Live Market Simulation ON (Click to Pause)' : 'Live Market Simulation PAUSED (Click to Resume)';
    }
    if (liveDot) liveDot.classList.toggle('paused', !st.liveSimEnabled);
    updateNotifDot();
  }

  function updateNotifDot() {
    const unread = DAT.State.get().notifications.feed.filter((n) => !n.read).length;
    const dot = document.getElementById('notifBellDot');
    if (dot) dot.style.display = unread > 0 ? 'block' : 'none';
    const navBadge = document.getElementById('navNotifBadge');
    if (navBadge) {
      navBadge.textContent = unread > 0 ? String(unread) : '';
      navBadge.style.display = unread > 0 ? 'inline-block' : 'none';
    }
  }

  function toast(message, type = 'cyan') {
    const stack = document.getElementById('toastStack');
    if (!stack) return;
    const el = document.createElement('div');
    el.className = `toast ${type}`;
    el.textContent = message;
    stack.appendChild(el);
    setTimeout(() => {
      el.style.opacity = '0';
      el.style.transform = 'translateY(8px)';
      el.style.transition = 'all 0.2s';
      setTimeout(() => el.remove(), 220);
    }, 3600);
  }

  // ---------------- Quick Search Modal (Ctrl+K) ----------------
  function openQuickSearch() {
    const modal = document.getElementById('quickSearchModal');
    const input = document.getElementById('quickSearchInput');
    if (!modal || !input) return;
    modal.classList.add('open');
    input.value = '';
    renderQuickSearchResults('');
    setTimeout(() => input.focus(), 40);
  }

  function closeQuickSearch() {
    document.getElementById('quickSearchModal')?.classList.remove('open');
  }

  function renderQuickSearchResults(query) {
    const box = document.getElementById('quickSearchResults');
    if (!box) return;
    const q = query.trim().toLowerCase();
    const matches = DAT.Data.stocks
      .filter((s) => !q || s.symbol.toLowerCase().includes(q) || s.name.toLowerCase().includes(q) || s.sector.toLowerCase().includes(q))
      .slice(0, 8);

    box.innerHTML = matches.length ? matches.map((s) => `
      <div style="display:flex;justify-content:space-between;align-items:center;padding:9px 11px;border-radius:9px;cursor:pointer;border:1px solid var(--border-subtle);background:var(--bg-base);margin-bottom:6px"
           onclick="DAT.App.closeQuickSearch();DAT.App.openChart('${s.symbol}')">
        <div>
          <b>${s.symbol}</b> <span class="muted" style="font-size:12px">— ${s.name}</span>
          <div class="dim" style="font-size:11px">${s.sector} • PE ${s.pe} • EPS ${s.eps}</div>
        </div>
        <div class="right num">
          <b>Rs. ${s.ltp}</b>
          <div class="${s.changePct >= 0 ? 'bull' : 'bear'}" style="font-size:11.5px">${DAT.Fmt.pct(s.changePct)}</div>
        </div>
      </div>
    `).join('') : '<div class="muted" style="text-align:center;padding:18px">No matching NEPSE scrips found.</div>';
  }

  // ---------------- Safe Order Preparation & Confirmation Modal (Module 20) ----------------
  function openOrderPrep(symbol, side = 'BUY', presetQty = null) {
    const modal = document.getElementById('orderPrepModal');
    const body = document.getElementById('orderPrepBody');
    if (!modal || !body) return;

    const st = DAT.State.get();
    const analysis = DAT.TA.analyzeStock(symbol);
    const s = analysis.stock;
    const plan = DAT.TA.calcRiskPlan({
      capital: st.profile.capital,
      maxLossPct: st.profile.maxLossPct,
      entryPrice: s.ltp,
      stopLoss: analysis.stopLoss,
      targetPrice: analysis.target
    });
    const qty = presetQty || plan.recommendedQty;
    const fees = DAT.TA.calcNepseFees(qty * s.ltp, side);

    body.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px">
        <div>
          <div style="font-size:18px;font-weight:800">Safe Order Preparation <span class="badge ${side === 'BUY' ? 'badge-bull' : 'badge-bear'}">${side}</span></div>
          <div class="dim" style="font-size:11.5px">Mode: ${st.automation.mode.replace(/_/g, ' ')} • Broker: ${DAT.Fmt.esc(st.profile.brokerNumber)}</div>
        </div>
        <button class="icon-btn" onclick="DAT.App.closeOrderPrep()"><i class='bx bx-x'></i></button>
      </div>

      <div class="alert-banner safe" style="margin-bottom:12px;padding:9px 12px;font-size:11.5px">
        <i class='bx bx-shield-quarter' style="font-size:17px"></i>
        <div><b>No TMS Passwords Stored:</b> This prepares a verified NEPSE order slip & logs it to your audit trail. Execute in your official TMS portal or via future SEBON-authorized OAuth API.</div>
      </div>

      <form id="orderPrepForm">
        <div class="grid grid-2">
          <div class="form-group">
            <label class="form-label">Symbol</label>
            <input class="input mono" name="symbol" value="${s.symbol}" readonly>
          </div>
          <div class="form-group">
            <label class="form-label">Order Side</label>
            <select class="select" name="side">
              <option value="BUY" ${side === 'BUY' ? 'selected' : ''}>BUY</option>
              <option value="SELL" ${side === 'SELL' ? 'selected' : ''}>SELL</option>
            </select>
          </div>
          <div class="form-group">
            <label class="form-label">Quantity (AI Risk-Sized Kitta)</label>
            <input class="input num" type="number" name="qty" min="10" step="10" value="${qty}" required>
          </div>
          <div class="form-group">
            <label class="form-label">Limit Price (Rs.)</label>
            <input class="input num" type="number" name="price" step="0.5" value="${s.ltp}" required>
          </div>
          <div class="form-group">
            <label class="form-label">AI Stop Loss (Rs.)</label>
            <input class="input num" type="number" name="sl" step="0.5" value="${analysis.stopLoss}">
          </div>
          <div class="form-group">
            <label class="form-label">AI Target (Rs.)</label>
            <input class="input num" type="number" name="target" step="0.5" value="${analysis.target}">
          </div>
        </div>

        <div style="background:var(--bg-base);border:1px solid var(--border-subtle);border-radius:10px;padding:10px 12px;margin-bottom:12px;font-size:12px" class="num">
          <div style="display:flex;justify-content:space-between;margin-bottom:4px"><span>Est. Order Value</span><b>${DAT.Fmt.rs(qty * s.ltp)}</b></div>
          <div style="display:flex;justify-content:space-between;margin-bottom:4px"><span>Broker (${fees.ratePct}%) + SEBON + DP</span><span>${DAT.Fmt.rs(fees.totalFees, 2)}</span></div>
          <div style="display:flex;justify-content:space-between"><span>TMS Client Reference</span><span class="cyan">${DAT.Fmt.esc(st.profile.tmsNumber || 'Not Set')}</span></div>
        </div>

        <label style="display:flex;align-items:center;gap:8px;font-size:12px;margin-bottom:14px;cursor:pointer">
          <input type="checkbox" id="confirmOrderChk" required>
          <span>I confirm the order parameters above and authorize logging this prepared order slip to my Audit Trail.</span>
        </label>

        <div style="display:flex;gap:8px">
          <button type="submit" class="btn ${side === 'BUY' ? 'btn-bull' : 'btn-bear'}" style="flex:1"><i class='bx bx-check-shield'></i> Confirm & Copy TMS Order Slip</button>
          <button type="button" class="btn btn-ghost" onclick="DAT.App.closeOrderPrep()">Cancel</button>
        </div>
      </form>
    `;

    modal.classList.add('open');

    body.querySelector('#orderPrepForm').addEventListener('submit', (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      const oSym = fd.get('symbol');
      const oSide = fd.get('side');
      const oQty = Number(fd.get('qty'));
      const oPrice = Number(fd.get('price'));
      const oSl = Number(fd.get('sl'));
      const oTarget = Number(fd.get('target'));

      const slip = `NEPSE ORDER SLIP | ${oSide} ${oSym} | Qty: ${oQty} kitta | Limit: Rs. ${oPrice} | SL: Rs. ${oSl} | Target: Rs. ${oTarget} | Ref: ${st.profile.tmsNumber}`;
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(slip).catch(() => {});
      }

      const now = new Date();
      const ts = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')} ${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}:${String(now.getSeconds()).padStart(2, '0')}`;

      st.automation.auditLog.unshift({
        id: 'au_' + Date.now(),
        timestamp: ts,
        mode: st.automation.mode === 'MANUAL_ONLY' ? 'Manual Signal Only' : st.automation.mode === 'BROKER_API_OAUTH' ? 'Broker API (OAuth Ready)' : 'One-Click Order Prep',
        symbol: oSym,
        side: oSide,
        qty: oQty,
        price: oPrice,
        status: 'Prepared (User Confirmed)',
        note: `SL ${oSl} / Target ${oTarget} — TMS slip copied.`
      });
      DAT.State.save();
      closeOrderPrep();
      toast(`Order confirmed & copied to clipboard: ${oSide} ${oQty} ${oSym} @ Rs. ${oPrice}`, 'bull');
      if (st.activeView === 'automation') renderActiveView();
    });
  }

  function closeOrderPrep() {
    document.getElementById('orderPrepModal')?.classList.remove('open');
  }

  function startLiveTicker() {
    if (tickInterval) clearInterval(tickInterval);
    tickInterval = setInterval(() => {
      if (!DAT.State.get().liveSimEnabled) return;
      DAT.Data.simulateMarketTick();
      renderTicker();
    }, 6500);
  }

  function init() {
    renderTicker();
    syncTopbarControls();

    // Sidebar nav clicks
    document.querySelectorAll('.nav-item[data-view]').forEach((btn) => {
      btn.addEventListener('click', () => navigate(btn.dataset.view));
    });

    // Topbar Buy/Sell mode switcher
    document.querySelectorAll('#topbarModeSwitcher .mode-btn').forEach((btn) => {
      btn.addEventListener('click', () => setBuySellMode(btn.dataset.mode));
    });

    // Tier select
    document.getElementById('tierSelect')?.addEventListener('change', (e) => setTier(e.target.value));

    // Live simulation toggle
    document.getElementById('liveToggleBtn')?.addEventListener('click', () => {
      const st = DAT.State.get();
      st.liveSimEnabled = !st.liveSimEnabled;
      DAT.State.save();
      syncTopbarControls();
      toast(st.liveSimEnabled ? 'Live NEPSE tick simulation resumed.' : 'Live tick simulation paused.', 'cyan');
    });

    // Mobile sidebar toggle
    const sidebar = document.getElementById('sidebar');
    const overlay = document.getElementById('sidebarOverlay');
    document.getElementById('mobileMenuBtn')?.addEventListener('click', () => {
      sidebar?.classList.toggle('open');
      overlay?.classList.toggle('open');
    });
    overlay?.addEventListener('click', () => {
      sidebar?.classList.remove('open');
      overlay?.classList.remove('open');
    });

    // Quick search modal
    document.getElementById('quickSearchBtn')?.addEventListener('click', openQuickSearch);
    document.getElementById('quickSearchInput')?.addEventListener('input', (e) => renderQuickSearchResults(e.target.value));
    document.getElementById('quickSearchModal')?.addEventListener('click', (e) => {
      if (e.target.id === 'quickSearchModal') closeQuickSearch();
    });
    document.getElementById('orderPrepModal')?.addEventListener('click', (e) => {
      if (e.target.id === 'orderPrepModal') closeOrderPrep();
    });

    // Keyboard shortcuts (Ctrl+K / Escape)
    document.addEventListener('keydown', (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        openQuickSearch();
      } else if (e.key === 'Escape') {
        closeQuickSearch();
        closeOrderPrep();
      }
    });

    startLiveTicker();
    navigate(DAT.State.get().activeView || 'dashboard');
  }

  DAT.App = {
    init,
    navigate,
    renderActiveView,
    openChart,
    setBuySellMode,
    setTier,
    openOrderPrep,
    closeOrderPrep,
    openQuickSearch,
    closeQuickSearch,
    updateNotifDot,
    toast
  };

  document.addEventListener('DOMContentLoaded', init);
})(window.DAT);
