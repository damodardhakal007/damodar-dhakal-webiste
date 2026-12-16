/* ==========================================================================
   Dhakal AI Trader — TradingView Lightweight Charts & SVG/Canvas Visuals
   ========================================================================== */
window.DAT = window.DAT || {};

(function (DAT) {
  'use strict';

  let activeCharts = [];

  function destroyCharts() {
    activeCharts.forEach((c) => {
      try { c.remove(); } catch (e) {}
    });
    activeCharts = [];
  }

  // ---------------- Semi-Circle Radial Gauge SVG ----------------
  function renderGaugeSVG(value, label, color, sublabel = '') {
    const pct = Math.max(0, Math.min(100, Number(value) || 0));
    const r = 46;
    const cx = 60;
    const cy = 58;
    const circ = Math.PI * r;
    const dashOffset = circ * (1 - pct / 100);
    return `
      <div class="gauge-wrap">
        <svg width="124" height="74" viewBox="0 0 120 72">
          <path d="M 14 58 A 46 46 0 0 1 106 58" fill="none" stroke="rgba(148,163,184,0.14)" stroke-width="10" stroke-linecap="round"/>
          <path d="M 14 58 A 46 46 0 0 1 106 58" fill="none" stroke="${color}" stroke-width="10" stroke-linecap="round"
                stroke-dasharray="${circ.toFixed(1)}" stroke-dashoffset="${dashOffset.toFixed(1)}"/>
          <text x="60" y="50" text-anchor="middle" fill="#f1f5f9" font-size="18" font-weight="800" font-family="JetBrains Mono, monospace">${pct}%</text>
          <text x="60" y="66" text-anchor="middle" fill="#94a3b8" font-size="9.5" font-weight="600">${DAT.Fmt.esc(label)}</text>
        </svg>
        ${sublabel ? `<div style="font-size:11px;color:var(--text-muted);margin-top:-2px">${DAT.Fmt.esc(sublabel)}</div>` : ''}
      </div>
    `;
  }

  // ---------------- Line / Area Equity Curve SVG ----------------
  function renderLineChartSVG(points, { height = 210, color = '#06b6d4', labelPrefix = 'Rs. ', baseline = null } = {}) {
    if (!points || points.length < 2) {
      return '<div class="muted" style="padding:28px;text-align:center">Not enough data points to plot.</div>';
    }
    const w = 720;
    const h = height;
    const padL = 62, padR = 16, padT = 16, padB = 26;
    const vals = points.map((p) => p.value);
    if (baseline !== null) vals.push(baseline);
    const minV = Math.min(...vals);
    const maxV = Math.max(...vals);
    const span = maxV - minV || 1;

    const toX = (i) => padL + (i / (points.length - 1)) * (w - padL - padR);
    const toY = (v) => padT + (1 - (v - minV) / span) * (h - padT - padB);

    const pathD = points.map((p, i) => `${i === 0 ? 'M' : 'L'} ${toX(i).toFixed(1)} ${toY(p.value).toFixed(1)}`).join(' ');
    const areaD = `${pathD} L ${toX(points.length - 1).toFixed(1)} ${(h - padB).toFixed(1)} L ${toX(0).toFixed(1)} ${(h - padB).toFixed(1)} Z`;

    const gridLines = [0, 0.25, 0.5, 0.75, 1].map((t) => {
      const v = minV + span * (1 - t);
      const y = padT + t * (h - padT - padB);
      return `
        <line x1="${padL}" y1="${y.toFixed(1)}" x2="${w - padR}" y2="${y.toFixed(1)}" stroke="rgba(148,163,184,0.1)" stroke-dasharray="3 3"/>
        <text x="${padL - 8}" y="${(y + 3).toFixed(1)}" text-anchor="end" fill="#64748b" font-size="10" font-family="JetBrains Mono, monospace">${labelPrefix}${Math.round(v).toLocaleString('en-IN')}</text>
      `;
    }).join('');

    const baseLineSvg = baseline !== null
      ? `<line x1="${padL}" y1="${toY(baseline).toFixed(1)}" x2="${w - padR}" y2="${toY(baseline).toFixed(1)}" stroke="#f59e0b" stroke-width="1" stroke-dasharray="5 4"/>`
      : '';

    const firstDate = points[0].time || '';
    const midDate = points[Math.floor(points.length / 2)].time || '';
    const lastDate = points[points.length - 1].time || '';
    const gradId = 'g_' + Math.random().toString(36).slice(2, 8);

    return `
      <svg viewBox="0 0 ${w} ${h}" style="width:100%;height:auto;display:block">
        <defs>
          <linearGradient id="${gradId}" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="${color}" stop-opacity="0.32"/>
            <stop offset="100%" stop-color="${color}" stop-opacity="0.01"/>
          </linearGradient>
        </defs>
        ${gridLines}
        ${baseLineSvg}
        <path d="${areaD}" fill="url(#${gradId})"/>
        <path d="${pathD}" fill="none" stroke="${color}" stroke-width="2.2" stroke-linejoin="round"/>
        <text x="${padL}" y="${h - 6}" fill="#64748b" font-size="10" font-family="JetBrains Mono, monospace">${firstDate}</text>
        <text x="${(padL + w - padR) / 2}" y="${h - 6}" text-anchor="middle" fill="#64748b" font-size="10" font-family="JetBrains Mono, monospace">${midDate}</text>
        <text x="${w - padR}" y="${h - 6}" text-anchor="end" fill="#64748b" font-size="10" font-family="JetBrains Mono, monospace">${lastDate}</text>
      </svg>
    `;
  }

  // ---------------- Module 9 & 10: TradingView Lightweight Charts ----------------
  function renderAdvancedChart({ mainEl, subEl, symbol, rangeBars = 180, indicators = {}, subIndicator = 'RSI' }) {
    destroyCharts();
    if (!mainEl) return;
    mainEl.innerHTML = '';
    if (subEl) subEl.innerHTML = '';

    const fullBars = DAT.Data.getHistory(symbol, Math.max(rangeBars + 80, 260));
    const bars = fullBars.slice(-rangeBars);
    const fullCloses = fullBars.map((b) => b.close);
    const offset = fullBars.length - bars.length;

    const TA = DAT.TA;
    const stock = DAT.Data.getStock(symbol);
    const sma20 = TA.calcSMA(fullCloses, 20).slice(offset);
    const sma50 = TA.calcSMA(fullCloses, 50).slice(offset);
    const ema9 = TA.calcEMA(fullCloses, 9).slice(offset);
    const ema20 = TA.calcEMA(fullCloses, 20).slice(offset);
    const bb = TA.calcBollinger(fullCloses, 20, 2);
    const vwap = TA.calcVWAP(fullBars, 20).slice(offset);
    const ichi = TA.calcIchimoku(fullBars);
    const st = TA.calcSuperTrend(fullBars, 10, 3);
    const fib = TA.calcFibonacci(bars, Math.min(90, bars.length));
    const sr = TA.calcSupportResistance(bars, Math.min(120, bars.length));
    const trend = TA.calcTrendLine(bars, Math.min(45, bars.length));
    const vp = TA.calcVolumeProfile(bars, 14, Math.min(90, bars.length));
    const patterns = TA.detectPatterns(stock, fullBars);

    // Subchart series arrays
    const rsi = TA.calcRSI(fullCloses, 14).slice(offset);
    const macdObj = TA.calcMACD(fullCloses);
    const atr = TA.calcATR(fullBars, 14).slice(offset);
    const adx = TA.calcADX(fullBars, 14).slice(offset);

    const hasTV = typeof window.LightweightCharts !== 'undefined' && typeof window.LightweightCharts.createChart === 'function';

    if (!hasTV) {
      // Fallback pure SVG candlestick chart if CDN is offline
      mainEl.innerHTML = renderLineChartSVG(
        bars.map((b) => ({ time: b.time, value: b.close })),
        { height: 420, color: '#10b981' }
      );
      return;
    }

    const chart = window.LightweightCharts.createChart(mainEl, {
      width: mainEl.clientWidth || 780,
      height: mainEl.clientHeight || 440,
      layout: {
        background: { type: 'solid', color: '#080d18' },
        textColor: '#94a3b8',
        fontFamily: 'Inter, sans-serif'
      },
      grid: {
        vertLines: { color: 'rgba(148, 163, 184, 0.07)' },
        horzLines: { color: 'rgba(148, 163, 184, 0.07)' }
      },
      crosshair: { mode: 0 },
      rightPriceScale: { borderColor: 'rgba(148, 163, 184, 0.16)' },
      timeScale: { borderColor: 'rgba(148, 163, 184, 0.16)', timeVisible: false }
    });
    activeCharts.push(chart);

    const candleSeries = chart.addCandlestickSeries({
      upColor: '#10b981',
      downColor: '#ef4444',
      borderVisible: false,
      wickUpColor: '#10b981',
      wickDownColor: '#ef4444'
    });
    candleSeries.setData(bars.map((b) => ({ time: b.time, open: b.open, high: b.high, low: b.low, close: b.close })));

    // Volume histogram at bottom of main pane
    const volSeries = chart.addHistogramSeries({
      priceFormat: { type: 'volume' },
      priceScaleId: ''
    });
    volSeries.priceScale().applyOptions({ scaleMargins: { top: 0.82, bottom: 0 } });
    volSeries.setData(bars.map((b) => ({
      time: b.time,
      value: b.volume,
      color: b.close >= b.open ? 'rgba(16, 185, 129, 0.28)' : 'rgba(239, 68, 68, 0.28)'
    })));

    const addLineOverlay = (arr, color, width = 1.5, style = 0, title = '') => {
      const data = [];
      for (let i = 0; i < bars.length; i++) {
        if (arr[i] !== null && arr[i] !== undefined) data.push({ time: bars[i].time, value: arr[i] });
      }
      if (!data.length) return null;
      const s = chart.addLineSeries({ color, lineWidth: width, lineStyle: style, priceLineVisible: false, lastValueVisible: Boolean(title), title });
      s.setData(data);
      return s;
    };

    if (indicators.ema) {
      addLineOverlay(ema9, '#06b6d4', 1.6, 0, 'EMA9');
      addLineOverlay(ema20, '#3b82f6', 1.6, 0, 'EMA20');
    }
    if (indicators.sma) {
      addLineOverlay(sma20, '#f59e0b', 1.5, 0, 'SMA20');
      addLineOverlay(sma50, '#a855f7', 1.7, 0, 'SMA50');
    }
    if (indicators.vwap) {
      addLineOverlay(vwap, '#ec4899', 2, 2, 'VWAP');
    }
    if (indicators.bb) {
      addLineOverlay(bb.upper.slice(offset), 'rgba(99, 102, 241, 0.75)', 1.2, 2, 'BB+');
      addLineOverlay(bb.middle.slice(offset), 'rgba(99, 102, 241, 0.45)', 1, 1, '');
      addLineOverlay(bb.lower.slice(offset), 'rgba(99, 102, 241, 0.75)', 1.2, 2, 'BB-');
    }
    if (indicators.supertrend) {
      const stVals = st.values.slice(offset);
      const stDirs = st.direction.slice(offset);
      const stData = [];
      for (let i = 0; i < bars.length; i++) {
        if (stVals[i] !== null) {
          stData.push({ time: bars[i].time, value: stVals[i], color: stDirs[i] === 1 ? '#10b981' : '#ef4444' });
        }
      }
      const stSeries = chart.addLineSeries({ lineWidth: 2, priceLineVisible: false, title: 'SuperTrend' });
      stSeries.setData(stData);
    }
    if (indicators.ichimoku) {
      addLineOverlay(ichi.tenkan.slice(offset), '#38bdf8', 1.2, 0, 'Tenkan');
      addLineOverlay(ichi.kijun.slice(offset), '#f43f5e', 1.2, 0, 'Kijun');
      addLineOverlay(ichi.spanA.slice(offset), 'rgba(16, 185, 129, 0.55)', 1, 2, 'SpanA');
      addLineOverlay(ichi.spanB.slice(offset), 'rgba(239, 68, 68, 0.55)', 1, 2, 'SpanB');
    }
    if (indicators.trendline && trend.points.length) {
      const tl = chart.addLineSeries({ color: '#fde047', lineWidth: 2, lineStyle: 2, priceLineVisible: false, title: 'Trend' });
      tl.setData(trend.points);
    }
    if (indicators.sr) {
      candleSeries.createPriceLine({ price: sr.r1, color: '#ef4444', lineWidth: 1, lineStyle: 2, axisLabelVisible: true, title: 'R1' });
      candleSeries.createPriceLine({ price: sr.r2, color: 'rgba(239,68,68,0.6)', lineWidth: 1, lineStyle: 3, axisLabelVisible: true, title: 'R2' });
      candleSeries.createPriceLine({ price: sr.s1, color: '#10b981', lineWidth: 1, lineStyle: 2, axisLabelVisible: true, title: 'S1' });
      candleSeries.createPriceLine({ price: sr.s2, color: 'rgba(16,185,129,0.6)', lineWidth: 1, lineStyle: 3, axisLabelVisible: true, title: 'S2' });
    }
    if (indicators.fibonacci) {
      fib.levels.forEach((lv) => {
        candleSeries.createPriceLine({
          price: lv.price,
          color: lv.ratio === 0.618 ? '#f59e0b' : 'rgba(148,163,184,0.45)',
          lineWidth: lv.ratio === 0.618 ? 1.5 : 1,
          lineStyle: 1,
          axisLabelVisible: true,
          title: `Fib ${lv.label}`
        });
      });
    }
    if (indicators.patterns && patterns.length) {
      const p0 = patterns[0];
      const lastBar = bars[bars.length - 1];
      candleSeries.setMarkers([
        {
          time: lastBar.time,
          position: p0.bias === 'Bearish' ? 'aboveBar' : 'belowBar',
          color: p0.bias === 'Bearish' ? '#ef4444' : '#10b981',
          shape: p0.bias === 'Bearish' ? 'arrowDown' : 'arrowUp',
          text: `${p0.name} (${p0.confidence}%)`
        }
      ]);
      candleSeries.createPriceLine({
        price: p0.targetPrice,
        color: '#06b6d4',
        lineWidth: 1,
        lineStyle: 2,
        axisLabelVisible: true,
        title: 'AI Pattern Target'
      });
    }

    // Volume Profile Overlay (visual right-hand histogram strip)
    if (indicators.volumeProfile) {
      const vpWrap = document.createElement('div');
      vpWrap.style.cssText = 'position:absolute;top:14px;left:12px;width:130px;pointer-events:none;z-index:5;background:rgba(8,13,24,0.68);border:1px solid rgba(148,163,184,0.16);border-radius:8px;padding:6px 8px;';
      vpWrap.innerHTML = `<div style="font-size:10px;font-weight:700;color:#06b6d4;margin-bottom:4px">VOL PROFILE (POC: ${vp.pocPrice})</div>` +
        vp.buckets.slice().reverse().map((bk) => {
          const pct = Math.round((bk.volume / (vp.maxVol || 1)) * 100);
          const isPoc = bk.priceMid === vp.pocPrice;
          return `<div style="display:flex;align-items:center;gap:4px;margin-bottom:2px">
            <span style="font-size:9px;width:36px;color:#94a3b8;font-family:monospace">${Math.round(bk.priceMid)}</span>
            <div style="flex:1;height:5px;background:rgba(148,163,184,0.12);border-radius:2px;overflow:hidden">
              <div style="width:${pct}%;height:100%;background:${isPoc ? '#f59e0b' : '#06b6d4'}"></div>
            </div>
          </div>`;
        }).join('');
      mainEl.appendChild(vpWrap);
    }

    chart.timeScale().fitContent();

    // ---------------- Subchart Pane (RSI / MACD / ATR / ADX) ----------------
    if (subEl && subIndicator !== 'NONE') {
      const subChart = window.LightweightCharts.createChart(subEl, {
        width: subEl.clientWidth || 780,
        height: subEl.clientHeight || 155,
        layout: { background: { type: 'solid', color: '#080d18' }, textColor: '#94a3b8', fontFamily: 'Inter, sans-serif' },
        grid: { vertLines: { color: 'rgba(148, 163, 184, 0.06)' }, horzLines: { color: 'rgba(148, 163, 184, 0.06)' } },
        rightPriceScale: { borderColor: 'rgba(148, 163, 184, 0.16)' },
        timeScale: { borderColor: 'rgba(148, 163, 184, 0.16)' }
      });
      activeCharts.push(subChart);

      if (subIndicator === 'RSI') {
        const s = subChart.addLineSeries({ color: '#8b5cf6', lineWidth: 2, title: 'RSI(14)' });
        s.setData(bars.map((b, i) => rsi[i] !== null ? { time: b.time, value: rsi[i] } : null).filter(Boolean));
        s.createPriceLine({ price: 70, color: 'rgba(239,68,68,0.6)', lineWidth: 1, lineStyle: 2, title: 'OB 70' });
        s.createPriceLine({ price: 30, color: 'rgba(16,185,129,0.6)', lineWidth: 1, lineStyle: 2, title: 'OS 30' });
      } else if (subIndicator === 'MACD') {
        const mArr = macdObj.macd.slice(offset);
        const sigArr = macdObj.signal.slice(offset);
        const histArr = macdObj.hist.slice(offset);
        const hSeries = subChart.addHistogramSeries({ title: 'Hist' });
        hSeries.setData(bars.map((b, i) => histArr[i] !== null ? { time: b.time, value: histArr[i], color: histArr[i] >= 0 ? 'rgba(16,185,129,0.55)' : 'rgba(239,68,68,0.55)' } : null).filter(Boolean));
        const mSeries = subChart.addLineSeries({ color: '#06b6d4', lineWidth: 1.8, title: 'MACD' });
        mSeries.setData(bars.map((b, i) => mArr[i] !== null ? { time: b.time, value: mArr[i] } : null).filter(Boolean));
        const sSeries = subChart.addLineSeries({ color: '#f59e0b', lineWidth: 1.5, title: 'Signal' });
        sSeries.setData(bars.map((b, i) => sigArr[i] !== null ? { time: b.time, value: sigArr[i] } : null).filter(Boolean));
      } else if (subIndicator === 'ATR') {
        const s = subChart.addAreaSeries({ lineColor: '#f59e0b', topColor: 'rgba(245,158,11,0.3)', bottomColor: 'rgba(245,158,11,0.01)', title: 'ATR(14)' });
        s.setData(bars.map((b, i) => atr[i] !== null ? { time: b.time, value: atr[i] } : null).filter(Boolean));
      } else if (subIndicator === 'ADX') {
        const s = subChart.addLineSeries({ color: '#10b981', lineWidth: 2, title: 'ADX(14)' });
        s.setData(bars.map((b, i) => adx[i] !== null ? { time: b.time, value: adx[i] } : null).filter(Boolean));
        s.createPriceLine({ price: 25, color: 'rgba(6,182,212,0.6)', lineWidth: 1, lineStyle: 2, title: 'Trend 25' });
      }
      subChart.timeScale().fitContent();
    }

    // Resize listener
    const handleResize = () => {
      if (mainEl && activeCharts[0]) {
        try { activeCharts[0].applyOptions({ width: mainEl.clientWidth }); } catch (e) {}
      }
      if (subEl && activeCharts[1]) {
        try { activeCharts[1].applyOptions({ width: subEl.clientWidth }); } catch (e) {}
      }
    };
    window.onresize = handleResize;
  }

  DAT.Charts = {
    destroyCharts,
    renderGaugeSVG,
    renderLineChartSVG,
    renderAdvancedChart
  };
})(window.DAT);
