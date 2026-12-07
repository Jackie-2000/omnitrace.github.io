/* OmniTrace project page: theme toggle, hero animation, mass-vs-peaks illustration, example explorer, scroll effects. */
(function () {
  "use strict";
  const $ = (s, el) => (el || document).querySelector(s);
  const h = (tag, attrs, ...kids) => {
    const el = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs || {})) {
      if (k === "class") el.className = v;
      else if (k === "style") el.style.cssText = v;
      else if (k.startsWith("on")) el.addEventListener(k.slice(2), v);
      else el.setAttribute(k, v);
    }
    for (const c of kids.flat()) if (c != null) el.append(c.nodeType ? c : document.createTextNode(c));
    return el;
  };
  const SVGNS = "http://www.w3.org/2000/svg";
  const s = (tag, attrs) => {
    const el = document.createElementNS(SVGNS, tag);
    for (const [k, v] of Object.entries(attrs || {})) el.setAttribute(k, v);
    return el;
  };
  const css = (name) => getComputedStyle(document.documentElement).getPropertyValue(name).trim();

  /* ---------------- theme ---------------- */
  const root = document.documentElement;
  try { const t = localStorage.getItem("ot-theme"); if (t) root.dataset.theme = t; } catch (e) { /* storage blocked */ }
  $("#theme").addEventListener("click", () => {
    const dark = root.dataset.theme ? root.dataset.theme === "dark" : matchMedia("(prefers-color-scheme: dark)").matches;
    root.dataset.theme = dark ? "light" : "dark";
    try { localStorage.setItem("ot-theme", root.dataset.theme); } catch (e) { /* ignore */ }
    drawPeaks(); if (state.ex) updateHeat();
  });

  /* ---------------- copy bibtex ---------------- */
  $("#copy-bib").addEventListener("click", (e) => {
    navigator.clipboard.writeText($("#bib-text").textContent).then(() => {
      e.target.textContent = "Copied"; setTimeout(() => (e.target.textContent = "Copy"), 1400);
    });
  });

  /* ---------------- heat colour ---------------- */
  function hexRgb(x) {
    x = x.replace("#", "");
    if (x.length === 3) x = x.split("").map((c) => c + c).join("");
    return [0, 2, 4].map((i) => parseInt(x.slice(i, i + 2), 16));
  }
  function heat(v) {           // v in [0, 1]: surface -> mint -> sky -> teal
    const stops = [css("--heat-0") || "#ffffff", "#BFDFD2", "#7BC0CD", "#4198AC"].map(hexRgb);
    v = Math.max(0, Math.min(1, v)) * (stops.length - 1);
    const i = Math.min(stops.length - 2, Math.floor(v)), f = v - i;
    const c = stops[i].map((a, k) => Math.round(a + (stops[i + 1][k] - a) * f));
    return `rgb(${c[0]},${c[1]},${c[2]})`;
  }

  /* ---------------- mass vs peaks ---------------- */
  // synthetic attention of one generated token: 8 question tokens, then 4 one-second video units of 14 positions each
  const PQ = [0.02, 0.05, 0.03, 0.11, 0.04, 0.02, 0.03, 0.02];
  const rnd = (i) => { const x = Math.sin(i * 12.9898) * 43758.5453; return x - Math.floor(x); };
  const PV = [0.0055, 0.0068, 0.0158, 0.0049].map((b, u) => Array.from({ length: 14 }, (_, j) => b * (0.55 + 0.9 * rnd(u * 31 + j + 1))));
  let peakMode = "mass";
  function drawPeaks() {
    const svg = $("#peak-svg"); svg.innerHTML = "";
    const ink = css("--ink"), muted = css("--muted"), ours = css("--ours"), line = css("--line"), teal = css("--teal");
    const base = 112, scale = 92 / 0.11;
    let x = 8;
    const qx = [];
    PQ.forEach((v) => { qx.push(x); x += 12; });
    x += 18;
    const vx = PV.map((u) => { const xs = u.map((_, j) => x + j * 6); x += 14 * 6 + 12; return xs; });
    // baseline
    svg.append(s("line", { x1: 4, x2: 516, y1: base, y2: base, stroke: line }));
    const allMax = Math.max(...PQ);
    PQ.forEach((v, i) => {
      const isPeak = peakMode === "peak" && v === allMax;
      svg.append(s("rect", { x: qx[i], y: base - v * scale, width: 9, height: v * scale, rx: 1.5,
        fill: isPeak ? ours : muted, opacity: isPeak ? 1 : 0.45 }));
    });
    const sums = PV.map((u) => u.reduce((a, b) => a + b, 0));
    const best = sums.indexOf(Math.max(...sums));
    PV.forEach((u, k) => u.forEach((v, j) => {
      svg.append(s("rect", { x: vx[k][j], y: base - v * scale, width: 5, height: v * scale, rx: 1,
        fill: peakMode === "mass" && k === best ? ours : teal, opacity: 0.9 }));
    }));
    const text = (x0, y0, str, opt) => { const t = s("text", Object.assign({ x: x0, y: y0, "font-size": 11, fill: muted, "text-anchor": "middle" }, opt || {})); t.textContent = str; svg.append(t); };
    text(qx[0] + 46, base + 16, "question tokens");
    PV.forEach((u, k) => text(vx[k][0] + 41, base + 16, `video ${k}–${k + 1} s`));
    if (peakMode === "peak") {
      const i = PQ.indexOf(allMax);
      text(qx[i] + 4, base - allMax * scale - 8, "argmax", { fill: css("--ours-ink"), "font-weight": 700 });
      text(260, 168, "Each token votes for its single most-attended position.", { fill: ink, "font-size": 12 });
      text(260, 188, "A sharp text token wins. No video position is ever the peak,", { "font-size": 12 });
      text(260, 206, "even though one second holds far more weight in total.", { "font-size": 12 });
    } else {
      const top = 150, sc = 70 / Math.max(...sums);
      text(qx[0] + 46, top + 44, "not a candidate", { "font-style": "italic" });
      sums.forEach((v, k) => {
        svg.append(s("rect", { x: vx[k][0], y: top + 70 - v * sc, width: 82, height: v * sc, rx: 2,
          fill: k === best ? ours : teal, opacity: k === best ? 1 : 0.55 }));
        text(vx[k][0] + 41, top + 70 - v * sc - 5, v.toFixed(2), { fill: k === best ? css("--ours-ink") : muted, "font-weight": k === best ? 700 : 400 });
      });
      text(260, 242, "summed per unit", { "font-size": 10 });
    }
    $("#peak-note").textContent = peakMode === "peak"
      ? "Hard tracing follows peaks. That works when a source is a few text tokens, but one second of video is hundreds of positions that each get little weight."
      : "OmniTrace sums the attention mass of every position in a unit (and over the tokens of a sentence). The second that holds the most mass stands out, with no extra pass.";
  }
  document.querySelectorAll("#peak-toggle button").forEach((b) => b.addEventListener("click", () => {
    peakMode = b.dataset.mode;
    document.querySelectorAll("#peak-toggle button").forEach((x) => x.classList.toggle("on", x === b));
    drawPeaks();
  }));
  drawPeaks();

  /* ---------------- example explorer ---------------- */
  const TAB_NAMES = { video: "Video", audio: "Audio", document: "Documents" };
  const state = { data: null, ex: null, model: null, sent: -1 };
  const fmt = (t) => (Math.round(t * 10) / 10).toFixed(1);

  function spansOf(m, idx) {       // labelled time units -> merged intervals
    const iv = idx.map((j) => [m.units[j].t0, m.units[j].t1]).sort((a, b) => a[0] - b[0]);
    const out = [];
    for (const [a, b] of iv) {
      if (out.length && a - out[out.length - 1][1] < 0.06) out[out.length - 1][1] = Math.max(out[out.length - 1][1], b);
      else out.push([a, b]);
    }
    return out;
  }
  function chipsFor(ex, m, row) {
    if (!row.labels.length) return [h("span", { class: "chip none" }, "no source")];
    if (ex.key === "document") return row.labels.map((j) => h("span", { class: "chip" }, m.units[j].sid));
    return spansOf(m, row.labels).map(([a, b]) => h("span", { class: "chip" }, `${fmt(a)}–${fmt(b)} s`));
  }
  const currentRow = () => (state.sent < 0 ? state.model.response : state.model.sentences[state.sent]);

  function seek(t) {
    const p = $("#ex-player");
    if (!p) return;
    p.currentTime = Math.max(0, t);
    const pr = p.play(); if (pr && pr.catch) pr.catch(() => {});
  }

  function timeTrack(ex, m) {
    const dur = ex.duration;
    const track = h("div", { class: "track", id: "heat" });
    m.units.forEach((u, j) => {
      const a = Math.min(u.t0, dur), b = Math.min(u.t1, dur);
      if (b <= a) return;
      track.append(h("div", {
        class: "cell", "data-j": j, title: `${fmt(u.t0)}–${fmt(u.t1)} s`,
        style: `left:${(a / dur) * 100}%;width:calc(${((b - a) / dur) * 100}% - 1px)`,
        onclick: () => seek(u.t0),
      }));
    });
    track.append(h("div", { class: "playhead" }));
    return track;
  }
  function axis(dur) {
    const ax = h("div", { class: "axis" });
    const step = dur > 40 ? 10 : 5;
    for (let t = 0; t <= dur + 1e-6; t += step) ax.append(h("span", { style: `left:${(t / dur) * 100}%` }, `${t}s`));
    return ax;
  }
  function row(label, el) { return h("div", { class: "track-row" }, h("div", { class: "rl" }, label), el); }

  function renderMedia() {
    const ex = state.ex, m = state.model, box = $("#ex-media");
    box.innerHTML = "";
    box.append(h("div", { class: "qbox" }, (ex.key === "document" ? "" : "Q: ") + cap(ex.question)));
    if (ex.key === "video" || ex.key === "audio") {
      const opts = h("div", { class: "opts" });
      m.options_shown.forEach((o, i) => opts.append(h("span", {
        class: "opt" + (i === m.answer_idx_shown ? " ans" : "") + (i === m.pred_idx ? " pred" : ""),
        title: (i === m.answer_idx_shown ? "correct answer" : "") + (i === m.pred_idx ? " · model's answer" : ""),
      }, `${"ABCDE"[i]}. ${o}`)));
      box.append(opts);
    }
    if (ex.key === "video") {
      box.append(h("video", { class: "player", id: "ex-player", src: "static/examples/" + ex.video, controls: "", muted: "", playsinline: "", preload: "metadata" }));
      const wrap = h("div", { class: "track-wrap" });
      const ev = h("div", { class: "track ev" });
      ex.evidence.forEach(([a, b]) => ev.append(h("div", { class: "ev-seg", title: `human evidence ${a}–${b} s`, style: `left:${(a / ex.duration) * 100}%;width:${((Math.min(b, ex.duration) - a) / ex.duration) * 100}%` })));
      const frames = h("div", { class: "track frames" }, ex.frames.map((f) => h("img", { src: "static/examples/" + f, alt: "", loading: "lazy" })));
      frames.append(h("div", { class: "playhead" }));
      wrap.append(row("human evidence", ev), row("frames (1/s)", frames), row("attention mass", timeTrack(ex, m)), row("", axis(ex.duration)));
      box.append(wrap);
      box.append(legend(true));
    } else if (ex.key === "audio") {
      box.append(h("audio", { class: "player", id: "ex-player", src: "static/examples/" + ex.audio, controls: "", preload: "metadata" }));
      const wrap = h("div", { class: "track-wrap" });
      const wave = h("div", { class: "track wave" });
      const svg = s("svg", { viewBox: `0 0 ${ex.waveform.length} 100`, preserveAspectRatio: "none" });
      const n = ex.waveform.length;
      let d = `M0 50`;
      ex.waveform.forEach((v, i) => (d += ` L${i} ${50 - v * 46}`));
      for (let i = n - 1; i >= 0; i--) d += ` L${i} ${50 + ex.waveform[i] * 46}`;
      svg.append(s("path", { d: d + " Z", fill: css("--teal"), opacity: 0.75 }));
      wave.append(svg, h("div", { class: "playhead" }));
      wrap.append(row("waveform", wave), row("attention mass", timeTrack(ex, m)), row("", axis(ex.duration)));
      box.append(wrap);
      box.append(legend(false));
    } else {
      const imgs = h("div", { class: "quotes-img" }), txts = h("div", { class: "quotes-txt" });
      ex.quotes.forEach((q) => {
        const j = m.units.findIndex((u) => u.sid === q.sid);
        const card = h("div", { class: "quote", "data-j": j, title: q.sid + (q.gold ? " · gold evidence" : "") },
          h("div", { class: "qh" }, h("span", null, q.sid), q.gold ? h("span", { class: "gold" }, "gold") : null),
          h("div", { class: "mass" }, h("b", { style: "width:0" })),
          q.image ? h("img", { src: "static/examples/" + q.image, alt: q.sid, loading: "lazy" }) : h("div", { class: "qt" }, q.text));
        (q.image ? imgs : txts).append(card);
      });
      box.append(h("div", { class: "small muted", style: "margin-top:8px" }, "15 quotes from one report: 5 images and 10 text passages. Bars show attention mass, and orange outlines are labelled quotes. Hover a passage to read it."), imgs, txts);
      const lg = h("div", { class: "legend" },
        h("span", null, h("i", { class: "labbox" }), "labelled by OmniTrace"),
        h("span", null, h("i", { class: "evbox" }), "gold evidence (human)"));
      box.append(lg);
    }
    const p = $("#ex-player");
    if (p) p.addEventListener("timeupdate", () => {
      document.querySelectorAll(".track .playhead").forEach((ph) => {
        ph.style.display = "block"; ph.style.left = `${(p.currentTime / ex.duration) * 100}%`;
      });
    });
  }
  function legend(withEv) {
    return h("div", { class: "legend" },
      h("span", null, h("i", { class: "grad" }), "attention mass (scaled per sentence)"),
      h("span", null, h("i", { class: "labbox" }), "labelled by OmniTrace"),
      withEv ? h("span", null, h("i", { class: "evbox" }), "human-marked evidence (not used by OmniTrace)") : null);
  }
  const cap = (q) => q.charAt(0).toUpperCase() + q.slice(1) + (/[?.!]$/.test(q) ? "" : "?");

  function updateHeat() {
    const r = currentRow(), mx = Math.max(...r.scores) || 1, lab = new Set(r.labels);
    if (state.ex.key === "document") {
      document.querySelectorAll(".quote").forEach((el) => {
        const j = +el.dataset.j, v = r.scores[j] / mx;
        el.querySelector(".mass b").style.width = `${Math.max(2, v * 100)}%`;
        el.classList.toggle("lab", lab.has(j));
        el.classList.toggle("dim", !lab.has(j) && v < 0.35);
      });
    } else {
      document.querySelectorAll("#heat .cell").forEach((el) => {
        const j = +el.dataset.j;
        el.style.background = heat(r.scores[j] / mx);
        el.classList.toggle("lab", lab.has(j));
      });
    }
    document.querySelectorAll(".sent").forEach((el) => el.classList.toggle("on", +el.dataset.k === state.sent));
  }

  function renderText() {
    const ex = state.ex, m = state.model, box = $("#ex-text");
    box.innerHTML = "";
    box.append(h("div", { class: "lbl small muted" }, `${m.name}'s response, one sentence per row`));
    const list = h("div", { class: "sents" });
    const mk = (k, text, rowData, cls) => h("div", {
      class: "sent " + (cls || ""), "data-k": k,
      onmouseenter: () => { state.sent = k; updateHeat(); },
      onclick: () => { state.sent = k; updateHeat(); },
    }, text, h("div", { class: "chips" }, chipsFor(ex, m, rowData)));
    list.append(mk(-1, "Whole response", m.response, "whole"));
    m.sentences.forEach((sn, k) => list.append(mk(k, sn.text, sn)));
    box.append(list);

    const v = h("div", { class: "verdict" });
    if (ex.key === "document") {
      v.append(h("b", null, m.correct ? "Judged correct" : "Judged incorrect"), " by an LLM judge against the reference answer: ", h("i", null, ex.reference));
    } else {
      const ok = m.pred_idx === m.answer_idx_shown;
      v.append(h("b", null, `Model answers ${m.pred_idx != null ? "ABCDE"[m.pred_idx] : "?"} ${ok ? "(correct)" : "(incorrect)"}.`),
        " The orange-outlined units come from the generation pass alone. No annotation, no extra forward pass.");
    }
    box.append(v);

    const c = m.causal;
    if (c) {
      const what = ex.key === "document" ? `${c.k} quotes` : `${c.k} units (${Math.round(ex.budget * 100)}% of the clip)`;
      const mx = Math.max(c.drop_top, c.drop_random, 1e-6);
      const ratio = c.drop_random > 0 ? c.drop_top / c.drop_random : null;
      box.append(h("div", { class: "cause" },
        h("b", null, "Causal check on this question. "),
        `Hide the ${what} OmniTrace ranks highest for the response and replay it. Its log-probability drops by`,
        h("div", { class: "bars" },
          h("span", { class: "small" }, "OmniTrace's top"), h("div", { class: "bar", style: `width:${(c.drop_top / mx) * 100}%;background:var(--ours)` }), h("span", { class: "num" }, c.drop_top.toFixed(3)),
          h("span", { class: "small" }, `random (mean of ${c.n_random})`), h("div", { class: "bar", style: `width:${(Math.max(c.drop_random, 0) / mx) * 100}%;background:var(--teal)` }), h("span", { class: "num" }, c.drop_random.toFixed(3))),
        h("div", { class: "small muted", style: "margin-top:4px" },
          "nats per token" + (ratio && ratio >= 1.15 ? ` · ${ratio.toFixed(1)}× the random drop` : ratio ? " · about the same as random on this question (video effects are small; see the aggregate curves)" : ""))));
    }
  }

  function selectExample(i) {
    state.ex = state.data.examples[i];
    document.querySelectorAll("#ex-tabs button").forEach((b, k) => b.classList.toggle("on", k === i));
    const models = Object.keys(state.ex.models);
    if (!state.model || !state.ex.models[state.modelKey]) state.modelKey = models[0];
    renderModels();
  }
  function renderModels() {
    const seg = $("#ex-models"); seg.innerHTML = "";
    Object.entries(state.ex.models).forEach(([k, m]) => seg.append(h("button", {
      class: k === state.modelKey ? "on" : "", onclick: () => { state.modelKey = k; renderModels(); },
    }, m.name)));
    state.model = state.ex.models[state.modelKey];
    state.sent = -1;
    renderMedia(); renderText(); updateHeat();
  }

  fetch("static/examples/examples.json").then((r) => r.json()).then((d) => {
    state.data = d;
    try { startStage(d); } catch (e) { console.error(e); }
    const tabs = $("#ex-tabs");
    d.examples.forEach((ex, i) => tabs.append(h("button", { onclick: () => selectExample(i) }, TAB_NAMES[ex.key] || ex.key)));
    const want = (location.hash.match(/ex=(\w+)/) || [])[1];
    const i0 = Math.max(0, d.examples.findIndex((e) => e.key === want));
    selectExample(i0);
    if (want) setTimeout(() => $("#examples").scrollIntoView(), 50);
  }).catch(() => {
    $("#ex-media").textContent = "Could not load the examples (open the page through a web server, not as a local file).";
  });

  /* ---------------- hero animation ----------------
     Replays one real Qwen2.5-Omni sentence per modality: words appear, attention mass on each unit
     builds up (the real per-sentence scores, split over the words), then the labelled units become the citation. */
  const SCENES = [
    { key: "video", sent: 3, name: "Video" },
    { key: "audio", sent: 0, name: "Audio" },
    { key: "document", sent: 1, name: "Document" },
  ];
  const short = (sid) => sid.replace("image", "img").replace("text", "txt");
  function startStage(d) {
    const lane = $("#stage-lane");
    if (!lane) return;
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const scenes = SCENES.map((sc) => {
      const ex = d.examples.find((e) => e.key === sc.key);
      if (!ex) return null;
      const m = ex.models["qwen2.5-omni-7b"] || Object.values(ex.models)[0];
      return Object.assign({ ex, m, row: m.sentences[sc.sent] }, sc);
    }).filter(Boolean);
    const tabs = $("#stage-tabs");
    scenes.forEach((sc, i) => tabs.append(h("button", { onclick: () => play(i) }, sc.name)));
    const steps = [...document.querySelectorAll("#stage-steps [data-s]")];
    let idx = 0, timers = [], visible = true;
    const at = (ms, fn) => timers.push(setTimeout(fn, ms));
    const setStep = (k) => steps.forEach((el) => el.classList.toggle("on", +el.dataset.s <= k));

    function unitMedia(sc, j) {
      const ex = sc.ex, u = sc.m.units[j];
      if (ex.key === "video") {
        const f = ex.frames[Math.min(j, ex.frames.length - 1)];
        return h("div", { class: "m" }, h("img", { src: "static/examples/" + f, alt: "" }));
      }
      if (ex.key === "audio") {
        const w = ex.waveform, n = w.length, a = Math.floor((u.t0 / ex.duration) * n), b = Math.max(a + 1, Math.floor((Math.min(u.t1, ex.duration) / ex.duration) * n));
        const gmax = Math.sqrt(Math.max(...w)) || 1, box = h("div", { class: "m wave" });
        const k = 6, step = (b - a) / k;
        for (let i = 0; i < k; i++) {
          const seg = w.slice(Math.floor(a + i * step), Math.max(Math.floor(a + i * step) + 1, Math.floor(a + (i + 1) * step)));
          const v = Math.sqrt(Math.max(0, ...seg)) / gmax;
          box.append(h("b", { style: `height:${Math.max(4, v * 100)}%` }));
        }
        return box;
      }
      const q = ex.quotes.find((x) => x.sid === u.sid) || {};
      if (q.image) return h("div", { class: "m doc-img" }, h("img", { src: "static/examples/" + q.image, alt: "" }));
      const box = h("div", { class: "m doc-txt" });
      for (let i = 0; i < 6; i++) box.append(h("i", { style: `width:${55 + rnd(j * 7 + i) * 45}%` }));
      return box;
    }

    function play(i) {
      timers.forEach(clearTimeout); timers = [];
      idx = i;
      const sc = scenes[i], ex = sc.ex, m = sc.m, row = sc.row, n = m.units.length;
      [...tabs.children].forEach((b, k) => b.classList.toggle("on", k === i));
      $("#stage-q").innerHTML = "";
      $("#stage-q").append(h("span", null, "Q  "), cap(ex.question));

      lane.innerHTML = "";
      lane.style.gridTemplateColumns = `repeat(${n}, minmax(0, 1fr))`;
      const cols = m.units.map((u, j) => {
        const bar = h("b");
        const col = h("div", { class: "u" }, unitMedia(sc, j), h("div", { class: "bar" }, bar),
          ex.key === "document" ? h("div", { class: "tag" }, short(u.sid)) : null);
        lane.append(col);
        return { col, bar, media: col.firstChild };
      });
      const axisEl = $("#stage-axis"); axisEl.innerHTML = "";
      if (ex.key === "document") axisEl.append(h("span", null, "15 quotes from one report"), h("span", null, "attention mass ↑"));
      else axisEl.append(h("span", null, "0 s"), h("span", null, "one unit ≈ 1 s · attention mass ↑"), h("span", null, `${Math.round(ex.duration)} s`));

      const text = row.text.replace(/^\d+\.\s*/, "");
      const words = text.split(/\s+/);
      const sentEl = $("#stage-sent"); sentEl.innerHTML = "";
      const wEls = words.map((w) => { const e = h("span", { class: "w" }, w + " "); sentEl.append(e); return e; });
      const cite = h("span", { class: "cite" }, ex.key === "document"
        ? row.labels.map((j) => short(m.units[j].sid)).join(" · ")
        : spansOf(m, row.labels).map(([a, b]) => `${fmt(a)}–${fmt(b)} s`).join(" · "));
      sentEl.append(cite);

      // split each unit's real score over the words with a fixed jitter, so totals equal the real scores
      const wts = words.map((_, k) => 0.35 + rnd(k * 13 + i * 101));
      const wsum = wts.reduce((a, b) => a + b, 0);
      const smax = Math.max(...row.scores) || 1;
      const cum = new Array(n).fill(0);
      const paint = (frac) => cols.forEach((c, j) => {
        const v = Math.min(1, (frac == null ? row.scores[j] : cum[j]) / smax);
        c.bar.style.height = `${v * 100}%`;
        c.media.style.opacity = (0.28 + 0.72 * v).toFixed(2);
      });
      const finish = () => {
        wEls.forEach((e) => e.classList.add("in")); wEls.forEach((e) => e.classList.remove("cur"));
        paint(null);
        row.labels.forEach((j) => cols[j] && cols[j].col.classList.add("lab"));
        cite.classList.add("in");
        setStep(2);
      };
      if (reduce) { finish(); return; }

      setStep(-1); paint(0);
      const T0 = 500, DT = 150;
      words.forEach((_, k) => at(T0 + k * DT, () => {
        if (k > 0) wEls[k - 1].classList.remove("cur");
        wEls[k].classList.add("in", "cur");
        setStep(k < 2 ? 0 : 1);
        for (let j = 0; j < n; j++) cum[j] += row.scores[j] * wts[k] / wsum;
        paint(0);
      }));
      at(T0 + words.length * DT + 450, finish);
      at(T0 + words.length * DT + 4200, () => { if (visible) play((idx + 1) % scenes.length); });
    }
    new IntersectionObserver((ents) => ents.forEach((e) => {
      const was = visible; visible = e.isIntersecting;
      if (visible && !was) play(idx);
    }), { threshold: 0.2 }).observe($("#stage"));
    play(0);
  }

  /* ---------------- nav + scroll effects ---------------- */
  const nav = $("#nav");
  new IntersectionObserver(([e]) => nav.classList.toggle("solid", !e.isIntersecting), { rootMargin: "-60px 0px 0px 0px" }).observe($("#top"));
  const links = [...document.querySelectorAll(".nav .links a")];
  const secObs = new IntersectionObserver((ents) => ents.forEach((e) => {
    if (e.isIntersecting) links.forEach((a) => a.classList.toggle("on", a.getAttribute("href") === "#" + e.target.id));
  }), { rootMargin: "-45% 0px -50% 0px" });
  document.querySelectorAll("section[id]").forEach((sec) => secObs.observe(sec));
  if (!matchMedia("(prefers-reduced-motion: reduce)").matches && "IntersectionObserver" in window) {
    const els = document.querySelectorAll(".sec-head, .explorer, .compare, .steps, .peaks-wrap, .stats, .fig, .grid2, .bib");
    const rObs = new IntersectionObserver((ents) => ents.forEach((e) => {
      if (e.isIntersecting) { e.target.classList.add("shown"); rObs.unobserve(e.target); }
    }), { rootMargin: "0px 0px -8% 0px" });
    els.forEach((el) => { el.classList.add("reveal"); rObs.observe(el); });
  }
})();
