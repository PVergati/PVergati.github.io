/* Cruscotti d'esempio della pagina: SVG disegnato a mano, dati d'esempio deterministici, testi in inglese o italiano. */
(() => {
  "use strict";
  const IT = document.documentElement.lang === "it";
  const SVGNS = "http://www.w3.org/2000/svg";
  const T = IT ? {
    pv: "Valore pianificato", ev: "Valore guadagnato", ac: "Costo effettivo",
    bac: "Budget", progress: "Avanzamento", cpi: "Indice di costo (CPI)", spi: "Indice dei tempi (SPI)", eac: "Costo previsto a finire",
    over: "oltre il budget", under: "sotto il budget", today: "oggi", month: "Mese",
    online: "Online", retail: "Negozi", wholesale: "Ingrosso", dup: "Doppioni (tolti)",
    files: "File d'origine", rows: "Righe dopo la pulizia", removed: "Doppioni tolti", overstated: "Fatturato gonfiato prima della pulizia",
    total: "Totale", showTable: "Mostra come tabella", showChart: "Mostra il grafico", efficient: "in linea", late: "in ritardo", ahead: "in anticipo", costly: "sopra i costi",
  } : {
    pv: "Planned value", ev: "Earned value", ac: "Actual cost",
    bac: "Budget", progress: "Progress", cpi: "Cost index (CPI)", spi: "Schedule index (SPI)", eac: "Forecast at completion",
    over: "over budget", under: "under budget", today: "today", month: "Month",
    online: "Online", retail: "Retail", wholesale: "Wholesale", dup: "Duplicates (removed)",
    files: "Source files", rows: "Rows after cleanup", removed: "Duplicates removed", overstated: "Revenue overstated before cleanup",
    total: "Total", showTable: "Show as table", showChart: "Show chart", efficient: "on track", late: "behind schedule", ahead: "ahead of schedule", costly: "over cost",
  };
  const LOCALE = IT ? "it-IT" : "en-GB";
  const money = (v) => new Intl.NumberFormat(LOCALE, { style: "currency", currency: "EUR", maximumFractionDigits: 0 }).format(v);
  const compact = (v) => {
    if (v === 0) return "0";
    if (v >= 1e6) return `${(v / 1e6).toLocaleString(LOCALE, { maximumFractionDigits: 1 })}M`;
    return `${Math.round(v / 1000).toLocaleString(LOCALE)}${IT ? "k" : "K"}`;
  };
  const num = (v, d = 0) => v.toLocaleString(LOCALE, { minimumFractionDigits: d, maximumFractionDigits: d });
  const monthName = (i, year) => new Intl.DateTimeFormat(LOCALE, { month: "short" }).format(new Date(year, i, 1)).replace(".", "");

  const el = (tag, attrs = {}, parent) => {
    const node = document.createElementNS(SVGNS, tag);
    for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, v);
    if (parent) parent.appendChild(node);
    return node;
  };
  const html = (tag, cls, text, parent) => {
    const node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text !== undefined) node.textContent = text;
    if (parent) parent.appendChild(node);
    return node;
  };
  /* Massimo dell'asse: quattro intervalli da un passo «tondo» (1, 1,5, 2, 2,5, 3, 4, 5, 6, 8 × 10^n) che coprono il valore. */
  const niceMax = (v, ticks = 4) => {
    const raw = v / ticks, mag = Math.pow(10, Math.floor(Math.log10(raw)));
    const step = [1, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10].map((k) => k * mag).find((s) => s >= raw);
    return step * ticks;
  };

  /* Tooltip comune: valori in evidenza, nomi in secondo piano, chiave a linea. */
  function tooltip(host) {
    const box = html("div", "tip", undefined, host);
    box.setAttribute("role", "status");
    box.hidden = true;
    return {
      show(x, y, title, rows, side = false) {
        box.replaceChildren();
        html("div", "tip-title", title, box);
        for (const r of rows) {
          const row = html("div", "tip-row", undefined, box);
          const key = html("span", "tip-key", undefined, row);
          key.style.background = r.color;
          if (r.hatch) key.classList.add("hatch");
          html("strong", "", r.value, row);
          html("span", "tip-name", r.name, row);
        }
        box.hidden = false;
        const hw = host.clientWidth, bw = box.offsetWidth;
        if (side) {
          /* Accanto alla linea del cursore, mai sopra le etichette del grafico. */
          const right = x + 16;
          box.style.left = `${right + bw <= hw ? right : Math.max(x - 16 - bw, 0)}px`;
          box.style.top = `${y}px`;
        } else {
          box.style.left = `${Math.min(Math.max(x - bw / 2, 0), hw - bw)}px`;
          box.style.top = `${Math.max(y - box.offsetHeight - 14, 0)}px`;
        }
      },
      hide() { box.hidden = true; },
    };
  }

  function legend(parent, items) {
    const ul = html("ul", "legend", undefined, parent);
    for (const it of items) {
      const li = html("li", "", undefined, ul);
      const key = html("span", `key ${it.shape}`, undefined, li);
      key.style.background = it.color;
      if (it.hatch) key.classList.add("hatch");
      html("span", "", it.name, li);
    }
    return ul;
  }

  function tableView(parent, head, rows) {
    const wrap = html("div", "table-view", undefined, parent);
    const table = html("table", "", undefined, wrap);
    const tr = html("tr", "", undefined, html("thead", "", undefined, table));
    head.forEach((h) => { const th = html("th", "", h, tr); th.scope = "col"; });
    const body = html("tbody", "", undefined, table);
    rows.forEach((r) => { const row = html("tr", "", undefined, body); r.forEach((c) => html("td", "", c, row)); });
    return wrap;
  }

  function viewToggle(card, chartBox, buildTable) {
    const btn = html("button", "view-toggle", T.showTable, card);
    btn.type = "button";
    btn.setAttribute("aria-pressed", "false");
    let table = null;
    btn.addEventListener("click", () => {
      const showing = btn.getAttribute("aria-pressed") === "true";
      if (table) table.remove();
      table = showing ? null : buildTable(card);
      if (table) card.insertBefore(table, btn);
      chartBox.hidden = !showing;
      btn.setAttribute("aria-pressed", String(!showing));
      btn.textContent = showing ? T.showTable : T.showChart;
    });
    return { refresh() { if (table) { const next = buildTable(card); card.replaceChild(next, table); table = next; } } };
  }

  /* ---------- Cruscotto 1: avanzamento e costi (valore guadagnato) ---------- */
  const PROJECTS = [
    { id: "erp", en: "ERP rollout", it: "Nuovo gestionale", bac: 1180000, months: 14, now: 9, spi: 0.9, cpi: 0.93 },
    { id: "wh", en: "Warehouse expansion", it: "Ampliamento magazzino", bac: 2650000, months: 16, now: 11, spi: 1.03, cpi: 1.04 },
    { id: "fit", en: "Office fit-out", it: "Allestimento uffici", bac: 640000, months: 10, now: 6, spi: 0.97, cpi: 0.99 },
  ];
  const sCurve = (t, n) => 1 / (1 + Math.exp(-9 * (t / n - 0.5)));
  function evmSeries(p) {
    const base0 = sCurve(0, p.months), base1 = sCurve(p.months, p.months);
    const pv = [], ev = [], ac = [];
    for (let m = 0; m <= p.months; m++) {
      const share = (sCurve(m, p.months) - base0) / (base1 - base0);
      pv.push(p.bac * share);
      if (m <= p.now) {
        const wobble = 1 + 0.012 * Math.sin(m * 1.7);
        const e = p.bac * share * (1 - (1 - p.spi) * (m / p.now)) * wobble;
        ev.push(m === 0 ? 0 : e);
        ac.push(m === 0 ? 0 : (e / (1 - (1 - p.cpi) * (m / p.now))) * (1 + 0.008 * Math.cos(m * 2.3)));
      }
    }
    return { pv, ev, ac };
  }

  function evmDashboard(card) {
    const controls = card.querySelector(".dash-controls");
    const tiles = html("div", "tiles", undefined, card);
    const chartBox = html("div", "chart", undefined, card);
    chartBox.tabIndex = 0;
    const colors = { pv: "var(--s1)", ev: "var(--s3)", ac: "var(--s2)" };
    legend(card, [
      { name: T.pv, color: colors.pv, shape: "line" },
      { name: T.ev, color: colors.ev, shape: "line" },
      { name: T.ac, color: colors.ac, shape: "line" },
    ]);
    const tip = tooltip(chartBox);
    let project = PROJECTS[0], data = evmSeries(project), focus = project.now;

    const toggle = viewToggle(card, chartBox, () => {
      const rows = data.pv.map((v, m) => [`${T.month} ${m}`, money(v), m < data.ev.length ? money(data.ev[m]) : "–", m < data.ac.length ? money(data.ac[m]) : "–"]);
      return tableView(card, [T.month, T.pv, T.ev, T.ac], rows);
    });

    PROJECTS.forEach((p, i) => {
      const b = html("button", "chip", IT ? p.it : p.en, controls);
      b.type = "button";
      b.setAttribute("aria-pressed", String(i === 0));
      b.addEventListener("click", () => {
        controls.querySelectorAll(".chip").forEach((c) => c.setAttribute("aria-pressed", String(c === b)));
        project = p; data = evmSeries(p); focus = p.now;
        renderTiles(); draw(); toggle.refresh();
      });
    });

    function renderTiles() {
      const ev = data.ev[project.now], ac = data.ac[project.now], pv = data.pv[project.now];
      const cpi = ev / ac, spi = ev / pv, eac = project.bac / cpi, delta = eac - project.bac;
      tiles.replaceChildren();
      const tile = (label, value, note, state) => {
        const t = html("div", "tile", undefined, tiles);
        html("span", "tile-label", label, t);
        html("span", "tile-value", value, t);
        if (note) {
          const n = html("span", `tile-note ${state || ""}`, undefined, t);
          if (state) html("span", "state-icon", state === "good" ? "●" : "▲", n).setAttribute("aria-hidden", "true");
          n.append(note);
        }
      };
      tile(T.bac, money(project.bac));
      tile(T.progress, `${num((ev / project.bac) * 100)}%`, `${T.today}: ${T.month.toLowerCase()} ${project.now}/${project.months}`);
      tile(T.cpi, num(cpi, 2), cpi >= 0.98 ? T.efficient : T.costly, cpi >= 0.98 ? "good" : "serious");
      tile(T.spi, num(spi, 2), spi >= 1 ? T.ahead : spi >= 0.97 ? T.efficient : T.late, spi >= 0.97 ? "good" : "serious");
      tile(T.eac, money(eac), `${delta > 0 ? "+" : "−"}${money(Math.abs(delta))} ${delta > 0 ? T.over : T.under}`, delta > 0 ? "serious" : "good");
    }

    function draw() {
      chartBox.querySelectorAll("svg").forEach((s) => s.remove());
      const W = Math.max(chartBox.clientWidth, 280), H = W < 520 ? 240 : 300;
      const m = { l: W < 520 ? 44 : 56, r: W < 520 ? 12 : 24, t: 16, b: 30 };
      const svg = el("svg", { viewBox: `0 0 ${W} ${H}`, width: W, height: H, role: "img",
        "aria-label": `${IT ? project.it : project.en}: ${T.pv}, ${T.ev}, ${T.ac}` }, chartBox);
      const maxV = niceMax(Math.max(...data.pv, ...data.ac) * 1.04);
      const x = (i) => m.l + (i / project.months) * (W - m.l - m.r);
      const y = (v) => H - m.b - (v / maxV) * (H - m.t - m.b);
      const ticks = 4;
      for (let k = 0; k <= ticks; k++) {
        const v = (maxV / ticks) * k;
        el("line", { x1: m.l, x2: W - m.r, y1: y(v), y2: y(v), class: k ? "grid" : "axis" }, svg);
        el("text", { x: m.l - 8, y: y(v) + 4, "text-anchor": "end", class: "tick" }, svg).textContent = compact(v);
      }
      const step = W < 520 ? Math.ceil(project.months / 5) : 2;
      for (let i = 0; i <= project.months; i += step) {
        el("text", { x: x(i), y: H - 8, "text-anchor": "middle", class: "tick" }, svg).textContent = `M${i}`;
      }
      el("line", { x1: x(project.now), x2: x(project.now), y1: m.t, y2: H - m.b, class: "today" }, svg);
      el("text", { x: x(project.now) + 6, y: m.t + 10, class: "tick" }, svg).textContent = T.today;
      const path = (arr) => arr.map((v, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${y(v).toFixed(1)}`).join("");
      el("path", { d: `${path(data.ev)}L${x(data.ev.length - 1)},${y(0)}L${x(0)},${y(0)}Z`, class: "wash", fill: colors.ev }, svg);
      for (const key of ["pv", "ac", "ev"]) el("path", { d: path(data[key]), class: "line", stroke: colors[key] }, svg);
      for (const key of ["ev", "ac"]) {
        const i = data[key].length - 1;
        el("circle", { cx: x(i), cy: y(data[key][i]), r: 4.5, fill: colors[key], class: "dot" }, svg);
      }
      const cross = el("line", { y1: m.t, y2: H - m.b, class: "cross", visibility: "hidden" }, svg);
      const dots = ["pv", "ev", "ac"].map((k) => el("circle", { r: 4.5, fill: colors[k], class: "dot", visibility: "hidden" }, svg));
      const hit = el("rect", { x: m.l, y: m.t, width: W - m.l - m.r, height: H - m.t - m.b, fill: "transparent" }, svg);

      const show = (i) => {
        focus = i;
        cross.setAttribute("x1", x(i)); cross.setAttribute("x2", x(i)); cross.setAttribute("visibility", "visible");
        const rows = [];
        ["pv", "ev", "ac"].forEach((k, j) => {
          const v = data[k][i];
          if (v === undefined) { dots[j].setAttribute("visibility", "hidden"); return; }
          dots[j].setAttribute("cx", x(i)); dots[j].setAttribute("cy", y(v)); dots[j].setAttribute("visibility", "visible");
          rows.push({ name: T[k], value: money(v), color: colors[k] });
        });
        tip.show(x(i), m.t + (H - m.t - m.b) * 0.4, `${T.month} ${i}${i === project.now ? ` (${T.today})` : ""}`, rows, true);
      };
      const hide = () => { cross.setAttribute("visibility", "hidden"); dots.forEach((d) => d.setAttribute("visibility", "hidden")); tip.hide(); };
      const fromPointer = (ev) => {
        const r = svg.getBoundingClientRect();
        const px = ((ev.clientX - r.left) / r.width) * W;
        return Math.round(Math.min(Math.max((px - m.l) / (W - m.l - m.r), 0), 1) * project.months);
      };
      hit.addEventListener("pointermove", (ev) => show(fromPointer(ev)));
      hit.addEventListener("pointerdown", (ev) => show(fromPointer(ev)));
      hit.addEventListener("pointerleave", hide);
      chartBox.onfocus = () => show(focus);
      chartBox.onblur = hide;
      chartBox.onkeydown = (ev) => {
        if (ev.key === "ArrowRight") { show(Math.min(focus + 1, project.months)); ev.preventDefault(); }
        if (ev.key === "ArrowLeft") { show(Math.max(focus - 1, 0)); ev.preventDefault(); }
      };
    }

    renderTiles(); draw();
    let lastW = 0;
    new ResizeObserver(() => { if (chartBox.clientWidth !== lastW) { lastW = chartBox.clientWidth; draw(); } }).observe(chartBox);
  }

  /* ---------- Cruscotto 2: vendite per canale dopo la pulizia ---------- */
  function salesData() {
    const base = { online: 118000, retail: 152000, wholesale: 96000 };
    const season = [0.82, 0.78, 0.9, 0.95, 1.0, 1.04, 0.92, 0.7, 1.02, 1.08, 1.18, 1.36];
    const months = season.map((s, i) => {
      const online = Math.round(base.online * s * (1 + i * 0.018));
      const retail = Math.round(base.retail * s * (1 - i * 0.006));
      const wholesale = Math.round(base.wholesale * (0.9 + 0.1 * Math.sin(i)) );
      const dup = Math.round((online + retail + wholesale) * (0.045 + 0.03 * ((i * 7) % 5) / 4));
      return { online, retail, wholesale, dup };
    });
    return months;
  }

  function salesDashboard(card) {
    const controls = card.querySelector(".dash-controls");
    const data = salesData();
    const year = 2025;
    const tiles = html("div", "tiles", undefined, card);
    const chartBox = html("div", "chart", undefined, card);
    const keys = ["wholesale", "retail", "online"];
    const colors = { online: "var(--s1)", retail: "var(--s2)", wholesale: "var(--s3)", dup: "var(--dup)" };
    const legendBox = html("div", "", undefined, card);
    const tip = tooltip(chartBox);
    let withDup = false;

    const btn = html("button", "chip", IT ? "Mostra i doppioni tolti" : "Show the duplicates removed", controls);
    btn.type = "button";
    btn.setAttribute("aria-pressed", "false");
    btn.addEventListener("click", () => {
      withDup = !withDup;
      btn.setAttribute("aria-pressed", String(withDup));
      renderLegend(); draw(); toggle.refresh();
    });

    const toggle = viewToggle(card, chartBox, () => {
      const head = [T.month, T.online, T.retail, T.wholesale, T.total].concat(withDup ? [T.dup] : []);
      const rows = data.map((d, i) => {
        const tot = d.online + d.retail + d.wholesale;
        return [monthName(i, year), money(d.online), money(d.retail), money(d.wholesale), money(tot)].concat(withDup ? [money(d.dup)] : []);
      });
      return tableView(card, head, rows);
    });

    function renderLegend() {
      legendBox.replaceChildren();
      const items = [
        { name: T.online, color: colors.online, shape: "rect" },
        { name: T.retail, color: colors.retail, shape: "rect" },
        { name: T.wholesale, color: colors.wholesale, shape: "rect" },
      ];
      if (withDup) items.push({ name: T.dup, color: colors.dup, shape: "rect", hatch: true });
      legend(legendBox, items);
    }

    const totalClean = data.reduce((s, d) => s + d.online + d.retail + d.wholesale, 0);
    const totalDup = data.reduce((s, d) => s + d.dup, 0);
    const avgRow = 21.6;
    const rowsClean = Math.round(totalClean / avgRow), rowsDup = Math.round(totalDup / avgRow);
    const t = (label, value, note) => {
      const box = html("div", "tile", undefined, tiles);
      html("span", "tile-label", label, box);
      html("span", "tile-value", value, box);
      if (note) html("span", "tile-note", note, box);
    };
    t(T.files, "3", IT ? "gestionale, e-commerce, Excel" : "ERP, web shop, Excel");
    t(T.rows, num(rowsClean));
    t(T.removed, num(rowsDup), `${num((rowsDup / (rowsClean + rowsDup)) * 100, 1)}%`);
    t(T.overstated, money(totalDup), `+${num((totalDup / totalClean) * 100, 1)}%`);

    function draw() {
      chartBox.querySelectorAll("svg").forEach((s) => s.remove());
      const W = Math.max(chartBox.clientWidth, 280), H = W < 520 ? 240 : 300;
      const m = { l: W < 520 ? 40 : 56, r: 8, t: 22, b: 30 };
      const svg = el("svg", { viewBox: `0 0 ${W} ${H}`, width: W, height: H, role: "img",
        "aria-label": IT ? "Fatturato mensile per canale" : "Monthly revenue by channel" }, chartBox);
      const totals = data.map((d) => d.online + d.retail + d.wholesale + (withDup ? d.dup : 0));
      const maxV = niceMax(Math.max(...totals) * 1.06);
      const y = (v) => H - m.b - (v / maxV) * (H - m.t - m.b);
      for (let k = 0; k <= 4; k++) {
        const v = (maxV / 4) * k;
        el("line", { x1: m.l, x2: W - m.r, y1: y(v), y2: y(v), class: k ? "grid" : "axis" }, svg);
        el("text", { x: m.l - 8, y: y(v) + 4, "text-anchor": "end", class: "tick" }, svg).textContent = compact(v);
      }
      const slot = (W - m.l - m.r) / data.length, bw = Math.min(24, slot * 0.62);
      const peak = totals.indexOf(Math.max(...totals));
      data.forEach((d, i) => {
        const cx = m.l + slot * i + slot / 2;
        let acc = 0;
        const parts = keys.map((k) => ({ k, v: d[k] })).concat(withDup ? [{ k: "dup", v: d.dup }] : []);
        parts.forEach((p, j) => {
          const y0 = y(acc), y1 = y(acc + p.v), top = j === parts.length - 1;
          const h = Math.max(y0 - y1 - (j ? 2 : 0), 1);
          const yy = y1;
          const shape = top
            ? el("path", { d: `M${cx - bw / 2},${yy + h}V${yy + 4}Q${cx - bw / 2},${yy} ${cx - bw / 2 + 4},${yy}H${cx + bw / 2 - 4}Q${cx + bw / 2},${yy} ${cx + bw / 2},${yy + 4}V${yy + h}Z` }, svg)
            : el("rect", { x: cx - bw / 2, y: yy, width: bw, height: h }, svg);
          shape.setAttribute("fill", colors[p.k]);
          shape.setAttribute("class", `seg${p.k === "dup" ? " hatch-fill" : ""}`);
          shape.setAttribute("tabindex", "0");
          const label = `${monthName(i, year)} ${year}`;
          const reveal = () => {
            svg.querySelectorAll(".seg.on").forEach((s) => s.classList.remove("on"));
            shape.classList.add("on");
            tip.show(cx, yy, label, [{ name: T[p.k], value: money(p.v), color: colors[p.k], hatch: p.k === "dup" },
              { name: T.total, value: money(d.online + d.retail + d.wholesale), color: "transparent" }]);
          };
          shape.addEventListener("pointerenter", reveal);
          shape.addEventListener("pointerdown", reveal);
          shape.addEventListener("focus", reveal);
          shape.addEventListener("pointerleave", () => { shape.classList.remove("on"); tip.hide(); });
          shape.addEventListener("blur", () => { shape.classList.remove("on"); tip.hide(); });
          acc += p.v;
        });
        if (W >= 520 || i % 2 === 0) el("text", { x: cx, y: H - 8, "text-anchor": "middle", class: "tick" }, svg).textContent = monthName(i, year);
        if (i === peak) el("text", { x: cx, y: y(totals[i]) - 7, "text-anchor": "middle", class: "peak" }, svg).textContent = compact(totals[i]);
      });
    }

    renderLegend(); draw();
    let lastW = 0;
    new ResizeObserver(() => { if (chartBox.clientWidth !== lastW) { lastW = chartBox.clientWidth; draw(); } }).observe(chartBox);
  }

  const evm = document.getElementById("dash-evm");
  const sales = document.getElementById("dash-sales");
  if (evm) evmDashboard(evm);
  if (sales) salesDashboard(sales);
})();
