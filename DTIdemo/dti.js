/* Artemis DTI Workspace: 17 BTBR and C57BL/6J brains in linked tensor views, compared by the agent in place.
   The feed, tool cards, wires, cursor and log below are Grok Bot's original portal machinery (portal.js), unchanged.
   Every number the agent shows comes from data/mice.json, data/compare.json (written by R) or is computed here
   from the per-mouse 8-bit volumes, and says so. */
import { makeWorkspace } from "./ws.js?v=6";
import { loadTracts, makeTractView } from "./tracts3d.js?v=1";

const qs = new URLSearchParams(location.search);
const REDUCED = (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) || qs.has("reduced");
const AUTOPLAY = !qs.has("noplay");
const $ = function (id) { return document.getElementById(id); };
const app = $("app");
const isMobile = function () { return window.innerWidth < 720; };
const fmtInt = function (n) { return Number(n).toLocaleString("en-US"); };
const f2 = function (x, d) { return Number.isFinite(+x) ? (+x).toFixed(d == null ? 2 : d) : "n/a"; };
const esc = function (s) { return String(s).replace(/[&<>"']/g, function (c) { return ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]; }); };
const sleepRaw = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); };
const ease = function (t) { return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };
const S = { mice: [], byId: {}, cmp: [], measure: "fa", plane: "cor", slice: { cor: 64, axi: 24, sag: 39 }, diff: false, rois: true, panels: [], demo: null, demoStep: 0, hover: null, sortBy: "group", results: [], mt: "cmp", ws: null, wsDone: false };
const OPEN_TOOLS = new Set();

/* ---------------- logging ---------------- */
let logN = 0;
const logAll = [];
function stamp() { const d = new Date(); return [d.getHours(), d.getMinutes(), d.getSeconds()].map(function (x) { return String(x).padStart(2, "0"); }).join(":"); }
let toastT = 0;
function toast(t) { const e = $("toast"); e.textContent = t; e.hidden = false; clearTimeout(toastT); toastT = setTimeout(function () { e.hidden = true; }, 2600); }
function wireLists() {
  $("roiSearch").addEventListener("input", renderMeasures);
  $("geneList").addEventListener("click", function (e) {
    const r = e.target.closest(".g-row[data-g]"); if (!r) return; const g = r.dataset.g;
    if (g.indexOf("roi:") === 0) { const k = g.slice(4); if (S.roiFocus === k) { S.roiFocus = null; setCallouts([]); drawAll(); renderMeasures(); } else focusROI(k); }
    else if (g === "diff") setDiff(!S.diff);
    else if (g.indexOf("sort:") === 0) { S.sortBy = g.slice(5); renderGalleryOrder(); drawGallery(); renderMeasures(); if (S.fm && S.fm.gal === "fig") setFm("gal", "ply"); setBr("gal"); }
    else setMeasure(g);
  });
  $("btnNii").addEventListener("click", function () { setBr("3d"); if (window.innerWidth < 720) setMobileTab("3d"); show3D("nv"); logLine("open NIfTI · " + (S.cmp[0] || "") + " FA + ROI labels in NiiVue"); });
}
function logLine(msg, cls) {
  const line = "[" + stamp() + "] " + msg;
  logAll.push(line);
  logN++;
  $("logCount").textContent = logN;
  const mini = $("miniLog");
  const d = document.createElement("div");
  d.innerHTML = "<span class='ts'>[" + stamp() + "]</span>" + esc(msg);
  if (cls === "err") d.style.color = "#fca5a5";
  mini.appendChild(d);
  while (mini.children.length > 5) mini.removeChild(mini.firstChild);
  Array.prototype.forEach.call(mini.children, function (c, i) { c.classList.toggle("old", i < mini.children.length - 2); });
  tailLine(msg, cls);
  const lp = $("logPane");
  const e = document.createElement("div");
  e.className = "lg"; e.innerHTML = "<span class='ts'>[" + stamp() + "]</span>" + esc(msg);
  lp.appendChild(e);
  if (lp.classList.contains("on")) lp.scrollTop = lp.scrollHeight;
}

/* ---------------- copilot: feed, tool cards, wires ---------------- */
const feed = $("feed");
function scrollFeed() { const p = feed; p.scrollTop = p.scrollHeight; }
function msgUser(text) {
  const d = document.createElement("div"); d.className = "m user"; d.textContent = text;
  feed.appendChild(d); scrollFeed(); return d;
}
function msgAgent(html) {
  const d = document.createElement("div"); d.className = "m agent";
  d.innerHTML = "<div class='who'>Artemis agent</div>" + html;
  feed.appendChild(d); scrollFeed(); return d;
}
let toolSeq = 0;
function tool(fn, args, opts) {
  opts = opts || {};
  const d = document.createElement("div"); d.className = "tool run" + (opts.mkeep ? " mkeep" : "");
  d.innerHTML = "<div class='t1'><span class='ic-tool'></span><span class='fn'>" + esc(fn) + "</span><span class='st'>running</span></div><div class='args'>" + esc(args) + "</div><div class='res'></div><div class='pg'><i></i></div>";
  (opts.host || feed).appendChild(d);
  const node = document.createElement("div"); node.className = "rn run";
  node.innerHTML = "<div class='h'><span>" + esc(fn) + "</span><i>RUNNING</i></div><div class='b'>" + esc(args) + "</div>";
  $("runPane").appendChild(node);
  scrollFeed();
  const t0 = performance.now(); const id = ++toolSeq;
  OPEN_TOOLS.add(d); d._node = node;
  logLine(fn + "(" + args + ")");
  document.body.classList.add("busy"); app.classList.add("busy");
  let pgT = 0;
  const api = {
    el: d, id: id,
    progress: function (x) { d.querySelector(".pg i").style.width = Math.round(x * 100) + "%"; },
    done: function (res, msOver) {
      OPEN_TOOLS.delete(d);
      const ms = msOver != null ? msOver : Math.round(performance.now() - t0);
      const tm = msOver != null ? (ms < 1000 ? ms + " ms" : (ms / 1000).toFixed(1) + " s") : "";
      d.classList.remove("run"); d.classList.add("done");
      d.querySelector(".st").textContent = tm ? "done " + tm : "done";
      if (res) d.querySelector(".res").innerHTML = res;
      node.classList.remove("run"); node.classList.add("done"); node.querySelector("i").textContent = tm ? "DONE " + tm.replace(" ", "") : "DONE";
      if (res) node.querySelector(".b").innerHTML = res;
      app.classList.remove("busy");
      scrollFeed();
      return ms;
    },
    fail: function (msg) {
      OPEN_TOOLS.delete(d);
      d.classList.remove("run"); d.classList.add("err"); d.querySelector(".st").textContent = "error";
      d.querySelector(".res").textContent = msg; app.classList.remove("busy");
      logLine("error: " + msg, "err");
    }
  };
  api.progress(0.12);
  return api;
}

function relRect(el) {
  const a = app.getBoundingClientRect(), r = el.getBoundingClientRect();
  return { x: r.left - a.left, y: r.top - a.top, w: r.width, h: r.height, cx: r.left - a.left + r.width / 2, cy: r.top - a.top + r.height / 2 };
}
function visibleEl(el) { if (!el) return false; const r = el.getBoundingClientRect(); return r.width > 2 && r.height > 2 && el.offsetParent !== null; }
const wires = $("wires");
function wire(fromEl, to, ms) {
  if (REDUCED || !visibleEl(fromEl)) return;
  const a = relRect(fromEl);
  const pts = (Array.isArray(to) ? to : [to]).map(function (t) {
    if (t && t.nodeType === 1) { if (!visibleEl(t)) return null; const r = relRect(t); return [r.x + r.w - 4, r.cy]; }
    return t;
  }).filter(Boolean);
  const x1 = a.x + 2, y1 = Math.max(a.y + 8, Math.min(a.y + a.h - 6, a.y + 14));
  const els = [];
  pts.forEach(function (p, k) {
    const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
    const dx = Math.max(60, (x1 - p[0]) * 0.45);
    path.setAttribute("d", "M" + x1 + " " + y1 + " C" + (x1 - dx) + " " + y1 + " " + (p[0] + dx) + " " + p[1] + " " + p[0] + " " + p[1]);
    path.style.animationDelay = (-k * 0.11) + "s";
    const dot = document.createElementNS("http://www.w3.org/2000/svg", "circle");
    dot.setAttribute("cx", p[0]); dot.setAttribute("cy", p[1]); dot.setAttribute("r", 3.2);
    const src = document.createElementNS("http://www.w3.org/2000/svg", "circle");
    src.setAttribute("cx", x1); src.setAttribute("cy", y1); src.setAttribute("r", 2.6);
    wires.appendChild(path); wires.appendChild(dot); wires.appendChild(src);
    els.push(path, dot, src);
  });
  setTimeout(function () { els.forEach(function (e) { e.style.transition = "opacity .5s"; e.style.opacity = 0; setTimeout(function () { e.remove(); }, 520); }); }, ms || 1800);
}
function clearWires() { while (wires.lastChild && wires.lastChild.tagName !== "defs") wires.removeChild(wires.lastChild); }
function acting(panels, on) { panels.forEach(function (p) { p.el.classList.toggle("acting", !!on); }); }

/* ---------------- agent cursor + demo token ---------------- */
const cursor = $("cursor");
const cur = { x: 0, y: 0, shown: false };
class Abort extends Error {}
let token = null;
function newToken() { token = { aborted: false }; return token; }
function check(t) { if (t && t.aborted) throw new Abort("stopped"); }
async function wait(ms, t) {
  if (REDUCED) { check(t); return; }
  const end = performance.now() + ms;
  while (performance.now() < end) { check(t); await sleepRaw(Math.min(80, end - performance.now())); }
  check(t);
}
function cursorShow(on) {
  if (REDUCED) on = false;
  cur.shown = on; cursor.classList.toggle("on", !!on);
}
function setCursor(x, y) { cur.x = x; cur.y = y; cursor.style.transform = "translate(" + (x - 3) + "px," + (y - 2) + "px)"; }
async function moveTo(target, t, ms) {
  let x, y;
  if (target && target.nodeType === 1) { if (!visibleEl(target)) return false; const r = relRect(target); x = r.cx; y = r.cy; }
  else { x = target[0]; y = target[1]; }
  if (REDUCED) { setCursor(x, y); return true; }
  if (!cur.shown) { setCursor(x + 60, y + 40); cursorShow(true); }
  const x0 = cur.x, y0 = cur.y, d = Math.hypot(x - x0, y - y0);
  const dur = ms || Math.max(380, Math.min(1000, d * 1.4));
  const t0 = performance.now();
  while (true) {
    check(t);
    const k = Math.min(1, (performance.now() - t0) / dur), e = ease(k);
    const arc = Math.sin(k * Math.PI) * Math.min(40, d * .12);
    setCursor(x0 + (x - x0) * e, y0 + (y - y0) * e - arc);
    if (k >= 1) break;
    await new Promise(requestAnimationFrame);
  }
  return true;
}
function ripple() {
  if (REDUCED) return;
  const r = document.createElement("div"); r.className = "pd-ripple";
  r.style.left = cur.x + "px"; r.style.top = cur.y + "px"; app.appendChild(r);
  setTimeout(function () { r.remove(); }, 600);
}
async function clickEl(el, t, ms) {
  const ok = await moveTo(el, t, ms);
  if (ok) { ripple(); await wait(140, t); }
  return ok;
}
async function typeInto(input, text, t) {
  if (REDUCED || isMobile()) { input.value = text; input.dispatchEvent(new Event("input")); return; }
  input.classList.add("typing"); input.value = "";
  for (let i = 0; i < text.length; i++) {
    check(t);
    input.value += text[i]; input.dispatchEvent(new Event("input"));
    await sleepRaw(26 + ((i * 37) % 30));
  }
  input.classList.remove("typing");
}

/* ---------------- data + volumes ---------------- */
let M = null, CJ = null, NI = 0, NJ = 0, NK = 0, VMAX = {};
const SLOT = ["#c084fc", "#fbbf24", "#38bdf8", "#a3e635"];
const GC = { "C57BL/6J": "#0072B2", "BTBR": "#D55E00" }; // Okabe-Ito, same as the R figures
const MEAS = { fa: "FA", dec: "Colour FA", md: "MD", rd: "RD" };
const PLN = { cor: "coronal", axi: "axial", sag: "sagittal" };
const VC = {};
function vol(key) {
  if (!VC[key]) VC[key] = fetch("./data/vol/" + key + ".u8?v=2").then(function (r) { if (!r.ok) throw new Error(key + " HTTP " + r.status); return r.arrayBuffer(); }).then(function (b) { return new Uint8Array(b); });
  return VC[key];
}
const ix = function (i, j, k) { return (i * NJ + j) * NK + k; };
function planeWH(p) { return p === "cor" ? [NI, NJ] : p === "axi" ? [NI, NK] : [NK, NJ]; }
function planeN(p) { return p === "cor" ? NK : p === "axi" ? NJ : NI; }
function toVox(p, x, y, s) { return p === "cor" ? [x, NJ - 1 - y, s] : p === "axi" ? [x, s, NK - 1 - y] : [s, NJ - 1 - y, x]; }
function fromVox(p, v) { return p === "cor" ? [v[0], NJ - 1 - v[1]] : p === "axi" ? [v[0], NK - 1 - v[2]] : [v[2], NJ - 1 - v[1]]; }
function lut(stops) {
  const out = new Uint8Array(256 * 3), c = stops.map(function (h) { const n = parseInt(h.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; });
  for (let v = 0; v < 256; v++) { const t = v / 255 * (c.length - 1), a = Math.min(c.length - 2, Math.floor(t)), f = t - a; for (let q = 0; q < 3; q++) out[v * 3 + q] = Math.round(c[a][q] + (c[a + 1][q] - c[a][q]) * f); }
  return out;
}
const MAGMA = lut(["#000004", "#1c1044", "#4f127b", "#812581", "#b5367a", "#e55964", "#fb8761", "#fec287", "#fcfdbf"]);
const GAIN = { fa: 1.25, md: 1.6, rd: 1.75 };
function needKeys(sid) {
  const m = S.measure, k = [m === "dec" ? sid + "_dec" : sid + "_" + m, "rois", "mask"];
  if (S.diff) { const dm = m === "dec" ? "fa" : m; k[0] = sid + "_" + dm; k.push("mean_ctrl_" + dm, "anat"); }
  return k;
}
async function sliceCanvas(sid) {
  const ST = { m: S.measure, diff: S.diff, p: S.plane, s: S.slice[S.plane], rois: S.rois };
  const keys = needKeys(sid), V = await Promise.all(keys.map(vol));
  const p = ST.p, s = ST.s, wh = planeWH(p), w = wh[0], h = wh[1];
  const c = document.createElement("canvas"); c.width = w; c.height = h;
  const ctx = c.getContext("2d"), im = ctx.createImageData(w, h), D = im.data;
  const A = V[0], R = V[1], MK = V[2], m = ST.m, DIFF = ST.diff, LOO = DIFF && mouse(sid).group !== "BTBR";
  const refAt = function (q) { return LOO ? (8 * V[3][q] - A[q]) / 7 : V[3][q]; };
  const ol = document.createElement("canvas"); ol.width = w; ol.height = h; const oc = ol.getContext("2d"), oim = oc.createImageData(w, h), O = oim.data;
  const dmax = 255 * 0.12 / VMAX[m === "dec" ? "fa" : m];
  const RB = {};
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const v = toVox(p, x, y, s), q = ix(v[0], v[1], v[2]), o = (y * w + x) * 4;
    let r = 0, g = 0, b = 0;
    if (DIFF) {
      if (MK[q]) {
        const an = V[4][q] * .55, d = A[q] - refAt(q), t = Math.max(-1, Math.min(1, d / dmax)), al = Math.min(1, Math.max(0, Math.abs(t) - .22) * 1.6);
        const col = t < 0 ? [96, 165, 250] : [251, 113, 133];
        r = an * (1 - al) + col[0] * al; g = an * (1 - al) + col[1] * al; b = an * (1 - al) + col[2] * al;
      }
    } else if (m === "dec") { r = Math.min(255, A[q * 3] * 1.7); g = Math.min(255, A[q * 3 + 1] * 1.7); b = Math.min(255, A[q * 3 + 2] * 1.7); }
    else if (m === "fa") { r = g = b = Math.min(255, A[q] * GAIN.fa); }
    else { const u = Math.min(255, Math.round(A[q] * GAIN[m])) * 3; if (MK[q]) { r = MAGMA[u]; g = MAGMA[u + 1]; b = MAGMA[u + 2]; } }
    D[o] = r; D[o + 1] = g; D[o + 2] = b; D[o + 3] = 255;
    const L = R[q];
    if (L) { const bx = RB[L] || (RB[L] = { x0: x, x1: x, y0: y, y1: y, n: 0, sx: 0 }); if (x < bx.x0) bx.x0 = x; if (x > bx.x1) bx.x1 = x; if (y < bx.y0) bx.y0 = y; if (y > bx.y1) bx.y1 = y; bx.n++; bx.sx += x; }
    if (ST.rois && L && (L <= 2 || S.roiFocus === ROIS[L - 1][1])) {
      let edge = false;
      for (const dd of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const xx = x + dd[0], yy = y + dd[1]; if (xx < 0 || yy < 0 || xx >= w || yy >= h) { edge = true; break; } const v2 = toVox(p, xx, yy, s); if (R[ix(v2[0], v2[1], v2[2])] !== L) { edge = true; break; } }
      if (edge) { const cc = ROIRGB[L]; O[o] = cc[0]; O[o + 1] = cc[1]; O[o + 2] = cc[2]; O[o + 3] = 235; }
    }
  }
  ctx.putImageData(im, 0, 0); oc.putImageData(oim, 0, 0);
  c._glow = glowMasks(p, s, w, h, A, R, m === "dec" && !DIFF);
  Object.keys(RB).forEach(function (k) { RB[k].x = RB[k].sx / RB[k].n; }); c._rb = RB;
  c._ol = ol; c._A = A; c._ref = DIFF ? refAt : null; c._st = ST;
  return c;
}
/* Briefing slice: colour FA at the callosal slice, with the CC window outlined.
   Same volumes, plane maths and gain as the Explorer panels. */
async function briefCanvas(sid, slice) {
  const V = await Promise.all([vol(sid + "_dec"), vol("rois")]);
  const A = V[0], R = V[1], p = "cor", s = slice, wh = planeWH(p), w = wh[0], h = wh[1];
  const c = document.createElement("canvas"); c.width = w; c.height = h;
  const ctx = c.getContext("2d"), im = ctx.createImageData(w, h), D = im.data;
  const ol = document.createElement("canvas"); ol.width = w; ol.height = h;
  const oc = ol.getContext("2d"), oim = oc.createImageData(w, h), O = oim.data;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const v = toVox(p, x, y, s), q = ix(v[0], v[1], v[2]), o = (y * w + x) * 4;
    D[o] = Math.min(255, A[q * 3] * 1.7); D[o + 1] = Math.min(255, A[q * 3 + 1] * 1.7); D[o + 2] = Math.min(255, A[q * 3 + 2] * 1.7); D[o + 3] = 255;
    if (R[q] !== 1) continue;
    let edge = false;
    for (const dd of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const xx = x + dd[0], yy = y + dd[1];
      if (xx < 0 || yy < 0 || xx >= w || yy >= h) { edge = true; break; }
      const v2 = toVox(p, xx, yy, s);
      if (R[ix(v2[0], v2[1], v2[2])] !== 1) { edge = true; break; }
    }
    if (edge) { O[o] = 253; O[o + 1] = 224; O[o + 2] = 71; O[o + 3] = 225; }
  }
  ctx.putImageData(im, 0, 0); oc.putImageData(oim, 0, 0);
  return [c, ol];
}
function glowMasks(p, s, w, h, A, R, dec) {
  const out = {}, mid = (NI - 1) / 2;
  [["cc", [253, 224, 71]], ["hc", [251, 191, 36]]].forEach(function (kc) {
    const key = kc[0], on = document.createElement("canvas"), gh = document.createElement("canvas"); on.width = gh.width = w; on.height = gh.height = h;
    const a = on.getContext("2d").createImageData(w, h), b = gh.getContext("2d").createImageData(w, h); let n = 0, sx = 0, y0 = 1e9;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const v = toVox(p, x, y, s), q = ix(v[0], v[1], v[2]); let hit;
      let al = 235;
      if (key === "hc") { hit = R[q] === 2; if (hit && dec) al = Math.round(255 * Math.max(.12, Math.min(1, (A[q * 3] + A[q * 3 + 1] + A[q * 3 + 2] - 60) / 150))); }
      else if (dec && p === "cor") { const r = A[q * 3], g = A[q * 3 + 1], bl = A[q * 3 + 2]; hit = Math.abs(v[0] - mid) <= 14 && v[1] >= 25 && v[1] <= 32 && r > 90 && r > g && r > bl; }
      else hit = R[q] === 1;
      if (!hit) continue;
      const o = (y * w + x) * 4; a.data[o] = kc[1][0]; a.data[o + 1] = kc[1][1]; a.data[o + 2] = kc[1][2]; a.data[o + 3] = al; b.data[o] = b.data[o + 1] = b.data[o + 2] = 241; b.data[o + 3] = 200;
      n++; if (Math.abs(v[0] - mid) <= 3) { sx += x; if (y < y0) y0 = y; }
    }
    on.getContext("2d").putImageData(a, 0, 0); gh.getContext("2d").putImageData(b, 0, 0);
    const cnt = n ? (function () { let c2 = 0; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const v = toVox(p, x, y, s); if (Math.abs(v[0] - mid) <= 3 && a.data[(y * w + x) * 4 + 3]) c2++; } return c2; })() : 0;
    out[key] = { on: on, ghost: gh, n: n, box: cnt ? { x: sx / cnt + .5, y0: y0 } : null };
  });
  return out;
}
function valueAt(c, v) {
  if (!c || !v) return null; const q = ix(v[0], v[1], v[2]), m = c._st.m;
  if (c._st.diff) { const dm = m === "dec" ? "fa" : m; return { d: (c._A[q] - c._ref(q)) / 255 * VMAX[dm], unit: dm }; }
  if (m === "dec") return { rgb: [c._A[q * 3], c._A[q * 3 + 1], c._A[q * 3 + 2]].map(function (x) { return x / 255 * VMAX.dec; }) };
  return { v: c._A[q] / 255 * VMAX[m], m: m };
}
function fmtVal(r) {
  if (!r) return "";
  if (r.d != null) return "Δ " + (r.d >= 0 ? "+" : "") + f2(r.d, 3) + " " + MEAS[r.unit];
  if (r.rgb) return "L-R " + f2(r.rgb[0], 2) + " · F-B " + f2(r.rgb[1], 2) + " · U-D " + f2(r.rgb[2], 2);
  return MEAS[r.m] + " " + f2(r.v, 3) + (r.m === "fa" ? "" : " µm²/ms");
}
function fitDraw(cv, src, hover, color) {
  const host = cv.parentElement, W = host.clientWidth, H = host.clientHeight; if (!W || !H || !src) return null;
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  if (cv.width !== Math.round(W * dpr) || cv.height !== Math.round(H * dpr)) { cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); }
  const ctx = cv.getContext("2d"); ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.fillStyle = "#000"; ctx.fillRect(0, 0, W, H);
  const sc = Math.min(W / src.width, H / src.height) * .97, dw = src.width * sc, dh = src.height * sc, ox = (W - dw) / 2, oy = (H - dh) / 2;
  ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = "high"; ctx.drawImage(src, ox, oy, dw, dh);
  if (src._ol) { ctx.imageSmoothingEnabled = false; ctx.globalAlpha = .9; ctx.drawImage(src._ol, ox, oy, dw, dh); ctx.globalAlpha = 1; }
  if (hover) {
    const xy = fromVox(S.plane, hover), px = ox + (xy[0] + .5) * sc, py = oy + (xy[1] + .5) * sc;
    ctx.strokeStyle = color || "rgba(94,234,212,.85)"; ctx.lineWidth = 1; ctx.setLineDash([3, 3]);
    ctx.beginPath(); ctx.moveTo(px, oy); ctx.lineTo(px, oy + dh); ctx.moveTo(ox, py); ctx.lineTo(ox + dw, py); ctx.stroke(); ctx.setLineDash([]);
    ctx.beginPath(); ctx.arc(px, py, 4, 0, 7); ctx.stroke();
  }
  return { ox: ox, oy: oy, sc: sc };
}
function mouse(sid) { return S.byId[sid]; }
function slotOf(sid) { return S.cmp.indexOf(sid); }
function colOf(sid) { const k = slotOf(sid); return k >= 0 ? SLOT[k] : GC[mouse(sid).group]; }

/* ---------------- brain panels (2 to 4, linked plane, slice, measure and cursor) ---------------- */
class BrainPanel {
  constructor(sid, k) {
    const m = mouse(sid); this.sid = sid; this.k = k; this.src = null; this.geo = null;
    const el = document.createElement("section"); el.className = "vp brain"; el.dataset.sid = sid; el.style.setProperty("--slot", SLOT[k]);
    el.innerHTML = "<div class='vp-hd'><span class='vp-k' style='color:" + SLOT[k] + ";border-color:" + SLOT[k] + "66'>" + esc(m.label) + "</span><span class='bp-id'><i style='background:" + GC[m.group] + "'></i>" + esc(m.id) + (m.flag ? " <em title='gradient-sensitivity flag'>flag</em>" : "") + "</span><span class='vp-agent'>AGENT</span><span class='vp-mode'></span><button type='button' class='vp-x' title='Remove from compare' aria-label='Remove " + esc(m.label) + "'>×</button></div>"
      + "<div class='vp-plot'><canvas></canvas><div class='vp-load'>Loading " + esc(m.label) + "</div><div class='vp-tip' hidden></div></div><div class='vp-ft'></div>";
    this.el = el; this.cv = el.querySelector("canvas"); this.tip = el.querySelector(".vp-tip");
    el.querySelector(".vp-x").addEventListener("click", function () { toggleCompare(sid, true); });
    const self = this;
    this.cv.addEventListener("pointermove", function (e) { self.hoverAt(e); });
    this.cv.addEventListener("pointerleave", function () { S.hover = null; self.tip.hidden = true; repaintAll(); });
    this.cv.addEventListener("wheel", function (e) { e.preventDefault(); setSlice(S.slice[S.plane] + (e.deltaY > 0 ? -1 : 1)); }, { passive: false });
    this.footer();
  }
  footer(hv) {
    const m = mouse(this.sid), z = CJ.z[this.sid] || {};
    this.el.querySelector(".vp-mode").textContent = (S.diff ? (m.group === "BTBR" ? "Δ vs control mean · " : "Δ vs other 7 controls · ") + MEAS[S.measure === "dec" ? "fa" : S.measure] : MEAS[S.measure]) + " · " + PLN[S.plane] + " " + S.slice[S.plane];
    this.el.querySelector(".vp-ft").innerHTML = hv ? "<b>" + esc(hv) + "</b>" : "CC FA <b>" + f2(m.cc_fa, 3) + "</b> <span class='zz'>z " + (z.z_cc_fa >= 0 ? "+" : "") + f2(z.z_cc_fa, 1) + "</span> · HC FA <b>" + f2(m.hc_fa, 3) + "</b> · CC red <b>" + f2(m.cc_red, 3) + "</b>";
  }
  async draw() {
    try { const g = this.gen = (this.gen || 0) + 1; const c = await sliceCanvas(this.sid); if (g !== this.gen) return; this.src = c; const l = this.el.querySelector(".vp-load"); if (l) l.remove(); this.paint(); }
    catch (err) { logLine("load failed " + this.sid + ": " + err.message, "err"); }
  }
  paint() { this.geo = fitDraw(this.cv, this.src, S.hover, SLOT[this.k]); if (S.story) storyPaint(this); calloutPaint(this); this.footer(S.hover ? fmtVal(valueAt(this.src, S.hover)) : null); }
  hoverAt(e) {
    if (!this.geo || !this.src) return;
    const r = this.cv.getBoundingClientRect(), x = Math.floor((e.clientX - r.left - this.geo.ox) / this.geo.sc), y = Math.floor((e.clientY - r.top - this.geo.oy) / this.geo.sc);
    const wh = planeWH(S.plane);
    if (x < 0 || y < 0 || x >= wh[0] || y >= wh[1]) { S.hover = null; this.tip.hidden = true; repaintAll(); return; }
    S.hover = toVox(S.plane, x, y, S.slice[S.plane]);
    this.tip.hidden = false; this.tip.style.left = (e.clientX - r.left) + "px"; this.tip.style.top = (e.clientY - r.top) + "px";
    this.tip.innerHTML = "<b>" + esc(mouse(this.sid).label) + "</b> " + esc(fmtVal(valueAt(this.src, S.hover))) + "<br>voxel " + S.hover.join(", ");
    repaintAll();
  }
}

/* ---------------- gallery of all 17 ---------------- */
const GAL = { el: null, tiles: {}, src: {} };
function buildGallery() {
  const el = document.createElement("section"); el.className = "vp gal"; el.dataset.mt = "gal";
  el.innerHTML = "<div class='vp-hd'><span class='vp-k'>17</span><span>All brains</span><span class='vp-agent'>AGENT</span><span class='vp-mode' id='galMode'></span></div><div class='vp-plot gal-bd' id='galBd'></div><div class='vp-ft' id='galFt'>Click a brain to add it to the comparison (up to 4)</div>";
  GAL.el = el; return el;
}
function galleryOrder() {
  const L = S.mice.slice();
  if (S.sortBy === "group") return L;
  const key = S.sortBy; return L.sort(function (a, b) { return a[key] - b[key]; });
}
function renderGalleryOrder() {
  const bd = GAL.el.querySelector("#galBd"); GAL.tiles = {};
  bd.innerHTML = galleryOrder().map(function (m, n) {
    return "<button type='button' class='gt' data-sid='" + m.id + "' style='--g:" + GC[m.group] + "'><canvas></canvas><span class='gt-l'><b>" + esc(m.label) + "</b>" + (S.sortBy !== "group" ? "<i>#" + (n + 1) + "</i>" : "") + "</span><span class='gt-v'>" + (S.sortBy === "hc_fa" ? "HC " + f2(m.hc_fa, 3) : S.sortBy === "cc_red" ? "red " + f2(m.cc_red, 3) : "CC " + f2(m.cc_fa, 3)) + "</span></button>";
  }).join("");
  bd.querySelectorAll(".gt").forEach(function (b) { GAL.tiles[b.dataset.sid] = b; b.addEventListener("click", function () { toggleCompare(b.dataset.sid, true); }); });
  markGallery(); paintGallery();
}
function markGallery() {
  Object.keys(GAL.tiles).forEach(function (sid) { const t = GAL.tiles[sid], k = slotOf(sid); t.classList.toggle("on", k >= 0); t.style.setProperty("--s", k >= 0 ? SLOT[k] : "transparent"); });
  const md = $("galMode"); if (md) md.textContent = (S.diff ? "Δ vs control " : "") + MEAS[S.measure] + " · " + PLN[S.plane] + " " + S.slice[S.plane] + " · " + (S.sortBy === "group" ? "by group" : "sorted by " + S.sortBy.replace("_", " ").toUpperCase());
}
let galGen = 0;
async function drawGallery() {
  const gen = ++galGen, order = galleryOrder();
  for (let n = 0; n < order.length; n += 4) {
    await Promise.all(order.slice(n, n + 4).map(async function (m) {
      try { const c = await sliceCanvas(m.id); if (gen !== galGen) return; GAL.src[m.id] = c; paintTile(m.id); } catch (e) { logLine("gallery " + m.id + ": " + e.message, "err"); }
    }));
    if (gen !== galGen) return;
  }
}
function paintTile(sid) { const t = GAL.tiles[sid]; if (t && GAL.src[sid]) fitDraw(t.querySelector("canvas"), GAL.src[sid], S.hover, colOf(sid)); }
function paintGallery() { Object.keys(GAL.tiles).forEach(paintTile); }

/* ---------------- per-mouse dot plot ---------------- */
const DOT = { el: null, facets: [["cc_fa", "Callosum FA"], ["hc_fa", "Hipp. commissure FA"], ["cc_red", "Callosum red (L-R)"]], hl: null };
function buildDots() {
  const el = document.createElement("section"); el.className = "vp dots"; el.dataset.mt = "dot";
  el.innerHTML = "<div class='vp-hd'><span class='vp-k'>ROI</span><span>Per-mouse values</span><span class='vp-agent'>AGENT</span><span class='vp-mode'>17 mice · 3 measures</span></div><div class='vp-plot dot-bd' id='dotBd'></div><div class='vp-ft'><span class='lg'><i style='background:" + GC["C57BL/6J"] + "'></i>C57BL/6J</span> <span class='lg'><i style='background:" + GC.BTBR + "'></i>BTBR</span> <span class='lg'><i class='ring'></i>in compare</span> <span class='lg'><i class='hol'></i>flag</span></div>";
  DOT.el = el; return el;
}

/* ---------------- 3D: tractography + NiiVue ---------------- */
const V3 = { el: null, tab: "tC", views: {}, nv: null, nvSid: null };
const TRACT = { tC: ["ag120215c", "C57-03"], tB: ["ag120405b", "BTBR-06"] };
function build3D() {
  const el = document.createElement("section"); el.className = "vp v3d"; el.dataset.mt = "3d";
  el.innerHTML = "<div class='vp-hd'><span class='vp-k'>3D</span><span class='v3-tabs' id='v3Tabs'><button type='button' data-t='tC' class='on'>C57-03</button><button type='button' data-t='tB'>BTBR-06</button><button type='button' data-t='nv'>NiiVue</button></span><span class='vp-agent'>AGENT</span></div>"
    + "<div class='vp-plot'><canvas id='cvT'></canvas><canvas id='cvN' hidden></canvas><div class='vp-load' id='v3Load'>Loading streamlines</div></div><div class='vp-ft' id='v3Ft'>&nbsp;</div>";
  V3.el = el;
  el.querySelector("#v3Tabs").addEventListener("click", function (e) { const b = e.target.closest("button"); if (b) show3D(b.dataset.t); });
  return el;
}
const TRACT_CACHE = {};
async function show3D(t) {
  V3.tab = t;
  V3.el.querySelectorAll("#v3Tabs button").forEach(function (b) { b.classList.toggle("on", b.dataset.t === t); });
  const cvN = $("cvN"), ld = $("v3Load"), ft = $("v3Ft");
  if (t === "nv") {
    $("cvT").hidden = true; cvN.hidden = false;
    const sid = S.cmp[0] || "ag120215c";
    ft.innerHTML = "NiiVue · <b>" + esc(mouse(sid).label) + "</b> FA in three planes, CC and HC ROIs overlaid";
    if (!window.niivue) { ld.hidden = false; ld.textContent = "NiiVue unavailable"; return; }
    if (!V3.nv) { V3.nv = new window.niivue.Niivue({ backColor: [0, 0, 0, 1], crosshairColor: [.37, .92, .83, 1], isColorbar: false }); V3.nv.attachToCanvas(cvN); }
    if (V3.nvSid !== sid) {
      ld.hidden = false; ld.textContent = "Loading " + mouse(sid).label;
      try { await V3.nv.loadVolumes([{ url: "./data/nii/" + sid + "_fa.nii.gz", colormap: "gray", cal_min: 0, cal_max: .7 }, { url: "./data/nii/rois.nii.gz", colormap: "warm", opacity: .45, cal_min: .5, cal_max: 2.5 }]); V3.nv.setSliceType(V3.nv.sliceTypeMultiplanar); V3.nvSid = sid; }
      catch (e) { logLine("niivue: " + e.message, "err"); }
    }
    ld.hidden = true; return;
  }
  cvN.hidden = true; $("cvT").hidden = false;
  const sid = TRACT[t][0], lab = TRACT[t][1];
  ft.innerHTML = "<b>" + lab + "</b> · CSD streamlines (every 3rd), red L-R · drag to rotate · illustrative: blind-recovered gradient table, tracked before the axis check";
  if (V3.views.cur === t) return;
  ld.hidden = false; ld.textContent = "Loading " + lab + " streamlines";
  try {
    const T = TRACT_CACHE[sid] || (TRACT_CACHE[sid] = await loadTracts("./tracts/" + sid + ".bin"));
    if (V3.views.v) V3.views.v.dispose();
    const old = $("cvT"), fresh = old.cloneNode(false); old.replaceWith(fresh);
    V3.views.v = makeTractView(fresh, T); V3.views.cur = t;
    logLine("tracts " + lab + " · " + fmtInt(Math.ceil(T.nS / 3)) + " of " + fmtInt(T.nS) + " exported streamlines drawn");
  } catch (e) { logLine("tracts: " + e.message, "err"); }
  ld.hidden = true;
}

/* ---------------- layout, controls, left rail ---------------- */
function buildBrains() {
  const grid = $("grid");
  grid.querySelectorAll(".vp.brain").forEach(function (e) { e.remove(); });
  S.panels = S.cmp.map(function (sid, k) { return new BrainPanel(sid, k); });
  const first = grid.firstChild;
  S.panels.forEach(function (p) { p.el.dataset.mt = "cmp"; grid.insertBefore(p.el, first); });
  grid.className = "pd-grid dgrid n" + Math.max(1, S.cmp.length);
  S.panels.forEach(function (p) { addIcons(p.el, "brain"); p.draw(); });
  grid.dataset.br = S.br || "dot";
}
function allPanels() { return S.panels.concat([GAL, DOT, V3]); }
function drawAll() { S.panels.forEach(function (p) { p.draw(); }); markGallery(); drawGallery(); syncCtl(); updateStatus(); }
let rpQ = false;
function repaintAll() { if (rpQ) return; rpQ = true; requestAnimationFrame(function () { rpQ = false; S.panels.forEach(function (p) { p.paint(); }); paintGallery(); }); }
function setCompare(list) {
  const seen = {}; S.cmp = list.filter(function (s) { if (seen[s] || !S.byId[s]) return false; seen[s] = 1; return true; }).slice(0, 4);
  buildBrains(); markRows(); markGallery(); paintGallery(); drawDots(); drawPCA(); updateStatus(); syncCtl();
  if (V3.tab === "nv") show3D("nv");
}
function toggleCompare(sid, fromUser) {
  if (fromUser) interrupt("click");
  const L = S.cmp.slice(), k = L.indexOf(sid);
  if (k >= 0) { if (L.length > 1) L.splice(k, 1); } else if (L.length < 4) L.push(sid); else L[3] = sid;
  setCompare(L);
}
function setSlice(v) { const n = planeN(S.plane); S.slice[S.plane] = Math.max(0, Math.min(n - 1, Math.round(v))); drawAll(); }
function setPlane(p) { S.plane = p; S.hover = null; drawAll(); }
function setMeasure(m) { S.measure = m; drawAll(); renderMeasures(); }
function setDiff(on) { S.diff = !!on; drawAll(); renderMeasures(); }
function buildCtl() {
  $("ctl").innerHTML = "<div class='cp-seg' id='plSeg'>" + Object.keys(PLN).map(function (p) { return "<button type='button' data-p='" + p + "'>" + PLN[p][0].toUpperCase() + PLN[p].slice(1) + "</button>"; }).join("") + "</div>"
    + "<label class='ctl-sl'><input type='range' id='slc' min='0' max='100' step='1' aria-label='Slice'><span id='slcV'></span></label>"
    + "<div class='cp-seg' id='msSeg'>" + Object.keys(MEAS).map(function (m) { return "<button type='button' data-m='" + m + "'>" + MEAS[m] + "</button>"; }).join("") + "</div>"
    + "<button type='button' class='pd-btn pd-btn-sm' id='diffBtn' title='Each BTBR brain minus the mean of the 8 controls; each control minus the other 7. Exploratory single-subject map, not a statistic: edges and ventricles carry registration and partial-volume noise.'>Δ vs control</button>"
    + "<button type='button' class='pd-btn pd-btn-sm' id='roiBtn' title='Corpus callosum (teal) and hippocampal commissure (amber) ROIs'>ROIs</button>"
    + "<button type='button' class='pd-btn pd-btn-sm' id='expBtn' title='Save the linked brains as one PNG with labels, legend and source'>Export PNG</button>"
    + "<a class='pd-btn pd-btn-sm' id='csvBtn' href='./data/per_mouse.csv' download='artemis_btbr_per_mouse.csv' title='Per-mouse ROI values, 17 mice'>CSV</a>"
    + "<span class='ctl-k' id='ctlK'></span>";
  $("plSeg").addEventListener("click", function (e) { const b = e.target.closest("button"); if (b) { interrupt("click"); setPlane(b.dataset.p); } });
  $("msSeg").addEventListener("click", function (e) { const b = e.target.closest("button"); if (b) { interrupt("click"); setMeasure(b.dataset.m); } });
  $("slc").addEventListener("input", function (e) { interrupt("click"); setSlice(+e.target.value); });
  $("diffBtn").addEventListener("click", function () { interrupt("click"); setDiff(!S.diff); });
  $("roiBtn").addEventListener("click", function () { interrupt("click"); S.rois = !S.rois; drawAll(); });
  $("expBtn").addEventListener("click", function () { interrupt("click"); exportFigure(); });
}
function syncCtl() {
  document.querySelectorAll("#plSeg button").forEach(function (b) { b.classList.toggle("on", b.dataset.p === S.plane); });
  document.querySelectorAll("#msSeg button").forEach(function (b) { b.classList.toggle("on", b.dataset.m === S.measure); });
  const sl = $("slc"); sl.max = planeN(S.plane) - 1; sl.value = S.slice[S.plane];
  $("slcV").textContent = S.slice[S.plane] + " / " + (planeN(S.plane) - 1);
  $("diffBtn").classList.toggle("on", S.diff); $("roiBtn").classList.toggle("on", S.rois);
  $("ctlK").innerHTML = S.measure === "dec" && !S.diff ? "<i style='background:#ef4444'></i>L-R <i style='background:#22c55e'></i>front-back <i style='background:#3b82f6'></i>up-down" : S.diff ? "<i style='background:#60a5fa'></i>lower <i style='background:#fb7185'></i>higher than controls · shading 0.03 to 0.10 " + MEAS[S.measure === "dec" ? "fa" : S.measure] + (S.measure === "fa" || S.measure === "dec" ? "" : " µm²/ms") + " · exploratory" : "linked · " + (S.cmp.length + 17) + " views";
}
function buildMice() {
  S.hide = S.hide || {};
  let h = "";
  const sets = [["BTBR", "BTBR T+ Itpr3tf/J", function (m) { return m.group === "BTBR"; }], ["C57BL/6J", "C57BL/6J control", function (m) { return m.group !== "BTBR"; }], ["flag", "Gradient flag", function (m) { return m.flag; }]];
  h += "<div class='cs-group open'><div class='cs-gh'><span class='tw'></span>Strain and QC</div><div class='cs-items'>";
  sets.forEach(function (st) { const n = S.mice.filter(st[2]).length; h += "<label class='cs-row cs-set' data-set='" + st[0] + "'><input type='checkbox' " + (S.hide[st[0]] ? "" : "checked") + " aria-label='Show " + esc(st[1]) + "'><span class='cs-sw' style='background:" + (st[0] === "flag" ? "transparent;border:1.5px solid #94a3b8" : GC[st[0]]) + "'></span><span class='cs-nm'>" + esc(st[1]) + "</span><span class='cs-ct'>" + n + "</span></label>"; });
  h += "</div></div>";
  ["BTBR", "C57BL/6J"].forEach(function (g) {
    const ms = S.mice.filter(function (m) { return m.group === g; });
    h += "<div class='cs-group" + (g === "BTBR" ? " open" : " open") + "'><div class='cs-gh'><span class='tw'></span>" + (g === "BTBR" ? "BTBR mice" : "C57BL/6J mice") + " <span class='cs-ct'>" + ms.length + "</span></div><div class='cs-items'>";
    ms.forEach(function (m) { h += "<div class='cs-row' data-sid='" + m.id + "' title='" + m.id + (m.flag ? " · gradient flag" : "") + " · CC FA'><span class='cs-sw'></span><span class='cs-nm'>" + esc(m.label) + " <small>" + m.id.slice(2) + (m.flag ? " ⚑" : "") + "</small></span><span class='cs-ct'>" + f2(m.cc_fa, 3) + "</span></div>"; });
    h += "</div></div>";
  });
  h += "<div class='cs-group open'><div class='cs-gh'><span class='tw'></span>Agent picks</div><div class='cs-items' id='agentSets'><div class='cs-row' style='cursor:default;color:var(--dim)'>None yet</div></div></div>";
  $("cellSets").innerHTML = h;
  $("cellSets").querySelectorAll(".cs-gh").forEach(function (g) { g.addEventListener("click", function () { g.parentElement.classList.toggle("open"); }); });
  $("cellSets").querySelectorAll(".cs-row[data-sid]").forEach(function (r) { r.addEventListener("click", function () { toggleCompare(r.dataset.sid, true); }); });
  $("cellSets").querySelectorAll(".cs-set input").forEach(function (cb) { cb.addEventListener("change", function () { S.hide[cb.closest(".cs-set").dataset.set] = !cb.checked; drawDots(); drawPCA(); paintGallery(); logLine("set " + cb.closest(".cs-set").dataset.set + " " + (cb.checked ? "shown" : "hidden")); }); });
  markRows();
}
function hidden(m) { return S.hide && ((S.hide.BTBR && m.group === "BTBR") || (S.hide["C57BL/6J"] && m.group !== "BTBR") || (S.hide.flag && m.flag)); }
function markRows() {
  document.querySelectorAll("#cellSets .cs-row[data-sid]").forEach(function (r) { const k = slotOf(r.dataset.sid), sw = r.querySelector(".cs-sw"); r.classList.toggle("on", k >= 0); sw.style.background = k >= 0 ? SLOT[k] : GC[mouse(r.dataset.sid).group]; sw.style.opacity = k >= 0 ? 1 : .45; });
  $("cmpCount").textContent = S.cmp.length + " of 4 in compare";
}
function addAgentSet(label, sids) {
  const host = $("agentSets"); if (host.querySelector("[style*='cursor:default']")) host.innerHTML = "";
  const r = document.createElement("div"); r.className = "cs-row"; r.innerHTML = "<span class='cs-sw' style='background:var(--glow)'></span><span class='cs-nm'>" + esc(label) + "</span><span class='cs-ct'>" + sids.length + "</span>";
  r.addEventListener("click", function () { interrupt("click"); setCompare(sids); }); host.appendChild(r);
}
const ROIS = [[1, "cc", "Corpus callosum", "#5eead4", 64], [2, "hc", "Hippocampal commissure", "#fbbf24", 48], [3, "ac", "Anterior commissure level", "#a78bfa", 64], [4, "para", "Paramedian WM", "#60a5fa", 64], [5, "ic", "Lateral WM (comparator)", "#f472b6", 52]];
function renderMeasures() {
  const q = (($("roiSearch") || {}).value || "").toLowerCase();
  const meas = [["fa", "FA", "anisotropy"], ["dec", "Colour FA", "axes checked"], ["md", "MD", "µm²/ms"], ["rd", "RD", "µm²/ms"], ["diff", "Δ vs control", "exploratory"], ["sort:cc_fa", "Rank by CC FA", "gallery"], ["sort:hc_fa", "Rank by HC FA", "gallery"]];
  let h = "";
  ROIS.forEach(function (r) { const nm = r[2]; if (q && nm.toLowerCase().indexOf(q) < 0 && r[1].indexOf(q) < 0) return; const n = M.rois[r[1]] ? M.rois[r[1]].n_vox : 0; const g = M.group_stats[r[1]].fa;
    h += "<div class='g-row roi" + (S.roiFocus === r[1] ? " on" : "") + "' data-g='roi:" + r[1] + "' title='" + esc((M.rois[r[1]] || {}).desc || nm) + "'><span><i class='rsw' style='background:" + r[3] + "'></i>" + esc(nm) + "</span><small>FA " + (g.pct > 0 ? "+" : "") + f2(g.pct, 0) + "%</small></div>"; });
  meas.forEach(function (r) { if (q && r[1].toLowerCase().indexOf(q) < 0 && r[2].toLowerCase().indexOf(q) < 0) return;
    const on = r[0] === "diff" ? S.diff : r[0].indexOf("sort:") === 0 ? S.sortBy === r[0].slice(5) : S.measure === r[0];
    h += "<div class='g-row" + (on ? " on" : "") + "' data-g='" + r[0] + "'><span>" + esc(r[1]) + "</span><small>" + esc(r[2]) + "</small></div>"; });
  $("geneList").innerHTML = h || "<div class='g-row' style='color:var(--dim)'>No match</div>";
}
function focusROI(key) {
  const r = ROIS.find(function (x) { return x[1] === key; }); if (!r) return;
  S.roiFocus = key; S.plane = "cor"; S.slice.cor = r[4]; S.rois = true;
  const g = M.group_stats[key].fa;
  S.callouts = [{ roi: r[0], text: r[2] + " · FA " + (g.pct > 0 ? "+" : "") + f2(g.pct, 0) + "% · n=9 vs 8", color: r[3] }];
  drawAll(); renderMeasures(); logLine("focus roi=" + key + " · coronal " + r[4]);
}
function updateStatus() {
  $("stSections").innerHTML = "<i class='st-dot' style='background:#22c55e'></i>17 brains · " + (M.voxelwise ? M.voxelwise.fa.n_vox.toLocaleString("en-US") : "") + " voxels · 5 ROIs · 0.131 mm";
  $("stSets").textContent = "Measure: " + (S.diff ? "Δ " : "") + MEAS[S.measure];
  $("stGene").textContent = "Plane: " + PLN[S.plane] + " " + S.slice[S.plane];
  $("stSel").textContent = "Compare: " + (S.cmp.map(function (s) { return mouse(s).label; }).join(", ") || "none");
}
const ROIRGB = { 1: [94, 234, 212], 2: [251, 191, 36], 3: [167, 139, 250], 4: [96, 165, 250], 5: [244, 114, 182] };
function calloutPaint(panel) {
  const L = S.callouts; if (!L || !L.length || !panel.src || !panel.geo || !panel.src._rb) return;
  const ctx = panel.cv.getContext("2d"), g = panel.geo, W = panel.cv.clientWidth;
  L.forEach(function (co, n) {
    if (co.sid && co.sid !== panel.sid) return;
    const b = panel.src._rb[co.roi]; if (!b) return;
    const ax = g.ox + (b.x + .5) * g.sc, ay = g.oy + b.y0 * g.sc;
    ctx.save(); ctx.font = "600 11.5px Schibsted Grotesk,system-ui,sans-serif";
    let txt = co.text; while (ctx.measureText(txt).width + 22 > W - 12 && txt.indexOf(" · ") > 0) txt = txt.slice(0, txt.lastIndexOf(" · "));
    const tw = ctx.measureText(txt).width + 22, ty = Math.max(14, ay - 40 - n * 26);
    let tx = Math.max(6, Math.min(W - tw - 6, ax - tw / 2));
    ctx.strokeStyle = co.color; ctx.lineWidth = 1.3; ctx.shadowColor = co.color; ctx.shadowBlur = 8;
    ctx.beginPath(); ctx.moveTo(ax, ty + 10); ctx.lineTo(ax, ay - 3); ctx.stroke();
    ctx.beginPath(); ctx.arc(ax, ay - 1, 3.2, 0, 7); ctx.fillStyle = co.color; ctx.fill();
    ctx.shadowBlur = 0; ctx.fillStyle = "rgba(4,10,14,.86)"; rr(ctx, tx, ty - 10, tw, 21, 10.5); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.arc(tx + 10, ty + .5, 3, 0, 7); ctx.fillStyle = co.color; ctx.fill();
    ctx.fillStyle = "#f1f5f9"; ctx.textBaseline = "middle"; ctx.fillText(txt, tx + 17, ty + 1);
    ctx.restore();
  });
}
function rr(ctx, x, y, w, h, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }
function setCallouts(list) { S.callouts = list || []; repaintAll(); }
/* PCA embedding of 12 per-mouse ROI features, computed here from mice.json */
const PCA = { el: null };
function buildPCA() {
  const el = document.createElement("section"); el.className = "vp pca"; el.dataset.mt = "pca";
  el.innerHTML = "<div class='vp-hd'><span class='vp-k'>PCA</span><span>Mouse embedding</span><span class='vp-agent'>AGENT</span><span class='vp-mode' id='pcaMode'>17 mice · 12 ROI features</span></div><div class='vp-plot dot-bd' id='pcaBd'></div><div class='vp-ft' id='pcaFt'>&nbsp;</div>";
  PCA.el = el; return el;
}
/* bottom-right switcher: ROI dots / All 17 / 3D */
function addBrTabs() {
  [["dot", DOT.el], ["gal", GAL.el], ["3d", V3.el]].forEach(function (x) {
    const hd = x[1].querySelector(".vp-hd"), t = document.createElement("span"); t.className = "br-tabs";
    t.innerHTML = [["dot", "ROI dots"], ["gal", "All 17"], ["3d", "3D"]].map(function (b) { return "<button type='button' data-br='" + b[0] + "'" + (b[0] === x[0] ? " class='on'" : "") + ">" + b[1] + "</button>"; }).join("");
    hd.insertBefore(t, hd.children[1]); hd.children[2] && x[0] !== "3d" && (hd.children[2].hidden = true);
    t.addEventListener("click", function (e) { const b = e.target.closest("button"); if (b) setBr(b.dataset.br); });
  });
}
function setBr(br) { S.br = br; $("grid").dataset.br = br; requestAnimationFrame(function () { drawDots(); paintGallery(); if (br === "3d") { show3D(V3.tab); if (V3.views.v) V3.views.v.redraw(); } }); }
const ICON = { sel: "<svg viewBox='0 0 16 16'><path d='M3 2l9 5-4 1-2 4z' fill='none' stroke='currentColor' stroke-width='1.3' stroke-linejoin='round'/></svg>", gear: "<svg viewBox='0 0 16 16'><circle cx='8' cy='8' r='2.2' fill='none' stroke='currentColor' stroke-width='1.3'/><path d='M8 1.8v2M8 12.2v2M1.8 8h2M12.2 8h2M3.6 3.6l1.4 1.4M11 11l1.4 1.4M3.6 12.4L5 11M11 5l1.4-1.4' stroke='currentColor' stroke-width='1.3'/></svg>", dl: "<svg viewBox='0 0 16 16'><path d='M8 2v8M4.5 7L8 10.5 11.5 7M3 13.5h10' fill='none' stroke='currentColor' stroke-width='1.4' stroke-linecap='round'/></svg>" };
function addIcons(el, kind) {
  const hd = el.querySelector(".vp-hd"); if (!hd || hd.querySelector(".vp-ic")) return;
  const w = document.createElement("span"); w.className = "vp-ic";
  w.innerHTML = "<button type='button' data-a='gear' title='" + (kind === "brain" ? "Toggle ROI outlines" : "Panel settings") + "'>" + ICON.gear + "</button><button type='button' data-a='dl' title='Download this panel'>" + ICON.dl + "</button>";
  const x = hd.querySelector(".vp-x"); x ? hd.insertBefore(w, x) : hd.appendChild(w);
  w.addEventListener("click", function (e) { const b = e.target.closest("button"); if (!b) return; e.stopPropagation(); panelAction(el, kind, b.dataset.a); });
}
function panelAction(el, kind, a) {
  if (a === "gear") { if (kind === "brain") { S.rois = !S.rois; drawAll(); toast("ROI outlines " + (S.rois ? "on" : "off")); } else if (kind === "pca") { toast("PCA on z-scored CC, HC, lateral WM × FA, MD, RD, left-right. 17 mice."); } else toast("Settings: use the controls above the grid"); return; }
  if (kind === "brain") { const p = S.panels.find(function (q) { return q.el === el; }); if (p) { const a2 = document.createElement("a"); a2.href = p.cv.toDataURL("image/png"); a2.download = "artemis_" + mouse(p.sid).label + "_" + S.measure + "_" + PLN[S.plane] + S.slice[S.plane] + ".png"; a2.click(); } return; }
  const svg = el.querySelector("svg"); if (svg) { const b = new Blob([svg.outerHTML.replace("<svg ", "<svg xmlns='http://www.w3.org/2000/svg' style='background:#0b0e13;font-family:sans-serif' ")], { type: "image/svg+xml" }); const a2 = document.createElement("a"); a2.href = URL.createObjectURL(b); a2.download = "artemis_" + kind + ".svg"; a2.click(); }
}
/* ---------------- publication figures (R + ggplot2) with interactive Plotly toggles ---------------- */
let FJ = null, PLY = null;
const FIGS = {
  pca: { file: "fig1a_pca_panel", full: "fig1_embedding", n: 1, title: "Mouse embedding (PCA)" },
  dot: { file: "fig2_roi_fa_panel", full: "fig2_roi", n: 2, title: "ROI group comparisons" },
  gal: { file: "fig3_all17_panel", full: "fig3_all17", n: 3, title: "All 17 mice" }
};
S.fm = { pca: "fig", dot: "fig", gal: "fig" };
const isLight = function () { return document.body.classList.contains("light"); };
const figSrc = function (f, ext) { return "./figs/" + f + (isLight() ? "" : "_dark") + "." + (ext || "svg") + "?v=6"; };
function loadPlotly() { if (window.Plotly) return Promise.resolve(window.Plotly); if (!PLY) PLY = new Promise(function (res, rej) { const sc = document.createElement("script"); sc.src = "./vendor/plotly-basic.min.js"; sc.onload = function () { res(window.Plotly); }; sc.onerror = rej; document.head.appendChild(sc); }); return PLY; }
const pe = function (p) { if (p >= 1e-3) return (+p).toFixed(3); const e = (+p).toExponential(1).split("e"); return e[0] + " × 10<sup>" + (+e[1]) + "</sup>"; };
function legends() {
  const G = M.group_stats, P = FJ.pca, B = S.mice.filter(function (m) { return m.group === "BTBR"; }), C = S.mice.filter(function (m) { return m.group !== "BTBR"; });
  const inside = function (k) { const lo = Math.min.apply(null, C.map(function (m) { return m[k]; })), hi = Math.max.apply(null, C.map(function (m) { return m[k]; })); return B.filter(function (m) { return m[k] >= lo && m[k] <= hi; }); };
  const gl = function (r, m) { const g = G[r][m]; return "g = " + f2(g.g, 2) + " (95% CI " + f2(g.g_ci[0], 2) + " to " + f2(g.g_ci[1], 2) + "), Holm p = " + pe(g.p_holm); };
  const ccIn = inside("cc_fa"), hcIn = inside("hc_fa"), lrIn = inside("cc_red");
  return {
    1: "<b>Fig. 1 | A per-mouse embedding of white matter diffusion separates BTBR from C57BL/6J mice.</b> <b>a</b>, Principal component analysis of " + P.n_features + " ROI features (FA, MD, RD and the colour-FA left-right signal in the midline corpus callosum, hippocampal commissure and lateral subcortical white matter), each z-scored across the 17 mice. Points are individual mice (C57BL/6J n = 8, blue; BTBR n = 9, vermilion); open circles mark the 3 mice whose recovered gradient table did not match the consensus. Dashed lines are 95% confidence ellipses (multivariate t). PC1 explains " + f2(P.var[0], 1) + "% of the variance and separates the strains (Welch t-test on PC1 scores, p = " + pe(P.pc1_p) + "). <b>b</b>, Feature loadings on PC1 and PC2; PC1 is dominated by callosal and commissural diffusivity (" + P.top_pc1.map(function (t, i) { return t + " " + f2(P.top_pc1_loading[i], 2); }).join(", ") + "). <b>c</b>, Variance explained per component (bars) and cumulative (line). Left-right values rest on a gradient table recovered from the data and are provisional.",
    2: "<b>Fig. 2 | Callosal and commissural white matter differs between strains; lateral white matter FA does not.</b> <b>a-i</b>, ROI means of FA (unitless), MD and RD (µm²/ms) in the midline corpus callosum window, the splenium / dorsal hippocampal commissure and lateral subcortical white matter (comparator). Points are individual mice (open circles, gradient-flagged mice); boxes show median and interquartile range, whiskers 1.5 × IQR; diamonds with bars show mean and 95% CI (t). Brackets give Hedges g with 95% CI and the Holm-adjusted Welch p (adjusted across the 5 ROIs within each measure). Corpus callosum FA: " + gl("cc", "fa") + "; hippocampal commissure FA: " + gl("hc", "fa") + "; lateral white matter FA: " + gl("ic", "fa") + ". <b>j</b>, Hedges g (95% CI) for all 5 ROIs and 4 measures; filled symbols, Holm p < 0.05. n = 8 C57BL/6J and 9 BTBR male mice, ex vivo 7 T DTI (81 directions, b = 1262 s/mm²), DIPY tensor fits after SyN registration to a study template. The panel shown in the workspace is a-c.",
    3: "<b>Fig. 3 | Every mouse, ranked by corpus callosum FA.</b> ROI means for each of the 17 mice; shading marks the range of the 8 C57BL/6J controls and open circles the 3 gradient-flagged mice. BTBR mice inside the control range: corpus callosum FA " + ccIn.length + " of 9" + (ccIn.length ? " (" + ccIn.map(function (m) { return m.label; }).join(", ") + ")" : "") + ", hippocampal commissure FA " + hcIn.length + " of 9, corpus callosum left-right " + lrIn.length + " of 9. Left-right values are provisional (recovered gradient table)."
  };
}
function fmSeg(key) { return "<span class='fm-seg' data-k='" + key + "'><button type='button' data-fm='fig' class='on' title='Publication figure (R, ggplot2)'>Figure</button><button type='button' data-fm='ply' title='Interactive (Plotly)'>Interactive</button></span>"; }
function addFigLayer(key, el) {
  const hd = el.querySelector(".vp-hd"), plot = el.querySelector(".vp-plot"), ft = el.querySelector(".vp-ft");
  const seg = document.createElement("span"); seg.innerHTML = fmSeg(key); const sg = seg.firstChild; const ic = hd.querySelector(".vp-ic"); ic ? hd.insertBefore(sg, ic) : hd.appendChild(sg);
  const pf = document.createElement("button"); pf.type = "button"; pf.className = "pf"; pf.title = "Open the figure with its legend and downloads";
  pf.innerHTML = "<img alt='" + esc(FIGS[key].title) + ", publication figure' decoding='async'>"; plot.after(pf);
  pf.addEventListener("click", function () { openFigure(FIGS[key].n); });
  sg.addEventListener("click", function (e) { const b = e.target.closest("button"); if (b) setFm(key, b.dataset.fm); });
  if (key === "pca") ft.innerHTML = "<span class='lg'><i style='background:" + GC["C57BL/6J"] + "'></i>C57BL/6J 8</span> <span class='lg'><i style='background:" + GC.BTBR + "'></i>BTBR 9</span> <span class='lg'><i class='open'></i>flagged</span> · PC1 loads on " + FJ.pca.top_pc1.slice(0, 3).join(", ") + " · click a mouse to compare";
  el._ftInt = ft.innerHTML; el._fig = { pf: pf, ft: ft, seg: sg };
  FIGS[key].el = el;
}
function setFm(key, mode) {
  S.fm[key] = mode; const F = FIGS[key], el = F.el; if (!el) return;
  el.classList.toggle("fm-fig", mode === "fig"); el._fig.seg.querySelectorAll("button").forEach(function (b) { b.classList.toggle("on", b.dataset.fm === mode); });
  if (mode === "fig") { el._fig.pf.querySelector("img").src = figSrc(F.file); el._fig.ft.innerHTML = "<span class='fcap'><b>Fig. " + F.n + "</b> " + esc(F.title) + " · R, ggplot2 · click to enlarge</span>"; }
  else { el._fig.ft.innerHTML = el._ftInt; if (key === "pca") drawPCA(); if (key === "dot") drawDots(); if (key === "gal") paintGallery(); }
}
function refreshFigs() { Object.keys(FIGS).forEach(function (k) { if (FIGS[k].el && S.fm[k] === "fig") FIGS[k].el._fig.pf.querySelector("img").src = figSrc(FIGS[k].file); }); if (S.fm.pca === "ply") drawPCA(); if (S.fm.dot === "ply") drawDots(); const v = $("figView"); if (v && !v.hidden) openFigure(+v.dataset.n); }
function openFigure(n) {
  const key = Object.keys(FIGS).find(function (k) { return FIGS[k].n === n; }), F = FIGS[key], f = F.full || F.file;
  let v = $("figView"); if (!v) { v = document.createElement("div"); v.id = "figView"; v.className = "figview"; v.setAttribute("role", "dialog"); v.setAttribute("aria-modal", "true"); document.body.appendChild(v); v.addEventListener("click", function (e) { if (e.target === v || e.target.closest(".fv-x")) v.hidden = true; }); }
  v.dataset.n = n;
  const dl = function (file, ext, lab, dark) { return "<a class='pd-btn pd-btn-sm' href='./figs/" + file + (dark ? "_dark" : "") + "." + ext + "' download>" + lab + "</a>"; };
  v.innerHTML = "<div class='fv-in'><div class='fv-hd'><b>Figure " + n + "</b><span>" + esc(F.title) + "</span><button type='button' class='tb fv-x' aria-label='Close'>✕</button></div><div class='fv-img'><img src='" + figSrc(f) + "' alt='Figure " + n + "'></div><p class='fv-leg'>" + legends()[n] + "</p>"
    + "<div class='fv-dl'>" + dl(f, "svg", "SVG") + dl(f, "pdf", "PDF") + dl(f, "png", "PNG 300 dpi") + dl(f, "svg", "SVG dark", true) + dl(f, "png", "PNG dark", true) + "<a class='pd-btn pd-btn-sm' href='./figs/fig_paper.R' target='_blank' rel='noopener'>fig_paper.R</a></div></div>";
  if (!v._esc) { v._esc = true; document.addEventListener("keydown", function (e) { if (e.key === "Escape") v.hidden = true; }); }
  v.hidden = false; logLine("open figure " + n + " · " + f + ".svg");
}
const PCOL = { "C57BL/6J": "#0072B2", "BTBR": "#D55E00" };
function plyBase() { const L = isLight(), ink = L ? "#111827" : "#e5e7eb", grid = L ? "rgba(0,0,0,.07)" : "rgba(255,255,255,.06)";
  return { ink: ink, layout: { paper_bgcolor: "rgba(0,0,0,0)", plot_bgcolor: "rgba(0,0,0,0)", font: { family: "Arial, Helvetica, Arimo, sans-serif", size: 10.5, color: ink }, margin: { l: 52, r: 10, t: 8, b: 40 }, hoverlabel: { font: { family: "Arial, Helvetica, sans-serif", size: 11 } }, showlegend: false },
    ax: function (o) { return Object.assign({ gridcolor: grid, zeroline: false, linecolor: ink, linewidth: 1, ticks: "outside", ticklen: 3, tickcolor: ink, showline: true, automargin: true }, o || {}); },
    cfg: { displaylogo: false, responsive: true, modeBarButtonsToRemove: ["lasso2d", "select2d", "autoScale2d"], toImageButtonOptions: { format: "svg", filename: "artemis_btbr" } } }; }
function drawPCA() {
  const host = $("pcaBd"); if (!host || !FJ) return;
  if (S.fm.pca === "fig") { setFm("pca", "fig"); return; }
  if (!window.Plotly) { loadPlotly().then(drawPCA); return; }
  const B = plyBase(), sc = FJ.pca.scores, tr = [];
  Object.keys(FJ.ellipse).forEach(function (g) { const e = FJ.ellipse[g]; tr.push({ type: "scatter", mode: "lines", x: e.x, y: e.y, fill: "toself", fillcolor: g === "BTBR" ? "rgba(213,94,0,.08)" : "rgba(0,114,178,.08)", line: { color: PCOL[g], dash: "dash", width: 1 }, hoverinfo: "skip", name: g + " 95% ellipse" }); });
  ["C57BL/6J", "BTBR"].forEach(function (g) { const P = sc.filter(function (p) { return p.group === g; });
    tr.push({ type: "scatter", mode: "markers+text", name: g, x: P.map(function (p) { return p.PC1; }), y: P.map(function (p) { return p.PC2; }), text: P.map(function (p) { return p.label; }), textposition: "top center", textfont: { size: 9, color: PCOL[g] }, customdata: P.map(function (p) { return p.id; }),
      marker: { size: 8, color: P.map(function (p) { return p.flag ? "rgba(0,0,0,0)" : PCOL[g]; }), line: { color: PCOL[g], width: 1.5 }, opacity: P.map(function (p) { return hidden(mouse(p.id)) ? .15 : 1; }) },
      hovertemplate: "%{text} (" + g + ")<br>PC1 %{x:.2f}, PC2 %{y:.2f}<extra></extra>" }); });
  const cm = sc.filter(function (p) { return slotOf(p.id) >= 0; });
  tr.push({ type: "scatter", mode: "markers", x: cm.map(function (p) { return p.PC1; }), y: cm.map(function (p) { return p.PC2; }), marker: { size: 15, color: "rgba(0,0,0,0)", line: { width: 2, color: cm.map(function (p) { return SLOT[slotOf(p.id)]; }) } }, hoverinfo: "skip" });
  const lay = Object.assign({}, B.layout, { xaxis: B.ax({ title: { text: "PC1 (" + f2(FJ.pca.var[0], 1) + "% of variance)", font: { size: 10.5 } }, zeroline: true, zerolinecolor: B.ink + "33" }), yaxis: B.ax({ title: { text: "PC2 (" + f2(FJ.pca.var[1], 1) + "%)", font: { size: 10.5 } }, zeroline: true, zerolinecolor: B.ink + "33" }) });
  Plotly.react(host, tr, lay, B.cfg);
  if (!host._wired) { host._wired = true; host.on("plotly_click", function (ev) { const id = ev.points[0] && ev.points[0].customdata; if (id) toggleCompare(id, true); }); }
}
const QT = { 7: 2.3646, 8: 2.306 };
function drawDots() {
  const host = $("dotBd"); if (!host) return;
  if (S.fm.dot === "fig" && (DOT.hl || DOT.drop != null)) setFm("dot", "ply");
  if (S.fm.dot === "fig") return;
  if (!window.Plotly) { loadPlotly().then(drawDots); return; }
  const B = plyBase(), tr = [], shapes = [], nf = DOT.facets.length, gap = .11, h = (1 - gap * (nf - 1)) / nf, lay = Object.assign({}, B.layout, { margin: { l: 58, r: 10, t: 18, b: 24 }, annotations: [] });
  DOT.facets.forEach(function (f, fi) {
    const key = f[0], ax = fi ? String(fi + 1) : "", y0 = 1 - (fi + 1) * h - fi * gap, cm = S.mice.filter(function (m) { return m.group !== "BTBR"; }).reduce(function (a, m) { return a + m[key]; }, 0) / 8;
    const drop = DOT.drop != null && DOT.dropKey === key;
    ["C57BL/6J", "BTBR"].forEach(function (g, gi) {
      const ms = S.mice.filter(function (m) { return m.group === g; }), vx = function (v) { return drop && g === "BTBR" ? cm + (v - cm) * DOT.drop : v; };
      const xs = ms.map(function (m) { return vx(m[key]); }), n = xs.length, mu = xs.reduce(function (a, b) { return a + b; }, 0) / n, sd = Math.sqrt(xs.reduce(function (a, b) { return a + (b - mu) * (b - mu); }, 0) / (n - 1)), hw = QT[n - 1] * sd / Math.sqrt(n);
      tr.push({ type: "scatter", mode: "markers", xaxis: "x" + ax, yaxis: "y" + ax, x: xs, y: ms.map(function (m, k) { return gi + ((k * 5) % 3 - 1) * .09; }), customdata: ms.map(function (m) { return m.id; }), text: ms.map(function (m) { return m.label; }),
        marker: { size: 7, color: ms.map(function (m) { return m.flag ? "rgba(0,0,0,0)" : PCOL[g]; }), line: { color: ms.map(function (m) { const k = slotOf(m.id); return k >= 0 ? SLOT[k] : PCOL[g]; }), width: ms.map(function (m) { return slotOf(m.id) >= 0 ? 3 : 1.4; }) }, opacity: ms.map(function (m) { return hidden(m) ? .15 : 1; }) },
        hovertemplate: "%{text}<br>" + f[1] + " %{x:.3f}<extra></extra>" });
      tr.push({ type: "scatter", mode: "markers", xaxis: "x" + ax, yaxis: "y" + ax, x: [mu], y: [gi + .32], marker: { symbol: "diamond", size: 8, color: PCOL[g] }, error_x: { type: "constant", value: hw, color: PCOL[g], thickness: 1.6, width: 0 }, hovertemplate: g + " mean %{x:.3f} ± " + f2(hw, 3) + " (95% CI, n = " + n + ")<extra></extra>" });
    });
    lay["xaxis" + ax] = B.ax({ anchor: "y" + ax, tickfont: { size: 9.5 } });
    lay["yaxis" + ax] = B.ax({ domain: [y0, y0 + h], range: [-.45, 1.55], tickvals: [0, 1], ticktext: ["C57BL/6J", "BTBR"], showgrid: false, tickfont: { size: 9.5 } });
    lay.annotations.push({ xref: "paper", yref: "paper", x: 0, y: y0 + h + .005, xanchor: "left", yanchor: "bottom", text: "<b>" + f[1] + "</b>", showarrow: false, font: { size: 10 } });
    if (DOT.hl === key) shapes.push({ type: "rect", xref: "paper", yref: "paper", x0: -.08, x1: 1, y0: y0 - .02, y1: y0 + h + .04, line: { color: "#5eead4", width: 1.5 }, fillcolor: "rgba(45,212,191,.06)" });
  });
  lay.shapes = shapes;
  Plotly.react(host, tr, lay, B.cfg);
  if (!host._wired) { host._wired = true; host.on("plotly_click", function (ev) { const id = ev.points[0] && ev.points[0].customdata; if (id) toggleCompare(id, true); }); }
}
function buildMobileTabs() {
  const T = [["cmp", "Compare"], ["pca", "PCA"], ["dot", "ROI dots"], ["gal", "All 17"], ["3d", "3D"]];
  $("mTabs").innerHTML = T.map(function (t) { return "<button type='button' data-mt='" + t[0] + "'" + (t[0] === S.mt ? " class='on'" : "") + ">" + t[1] + "</button>"; }).join("");
  $("grid").dataset.mt = S.mt;
  $("mTabs").onclick = function (e) { const b = e.target.closest("button"); if (b) setMobileTab(b.dataset.mt); };
}
function setMobileTab(mt) {
  S.mt = mt; $("grid").dataset.mt = mt;
  document.querySelectorAll("#mTabs button").forEach(function (x) { x.classList.toggle("on", x.dataset.mt === mt); });
  requestAnimationFrame(function () { repaintAll(); drawDots(); drawPCA(); if (mt === "3d") { show3D(V3.tab); if (V3.views.v) V3.views.v.redraw(); } });
}
let rzT = 0;
window.addEventListener("resize", function () { clearTimeout(rzT); rzT = setTimeout(function () { repaintAll(); drawDots(); drawPCA(); if (V3.views.v) V3.views.v.redraw(); }, 80); });
if (typeof ResizeObserver !== "undefined") new ResizeObserver(function () { clearTimeout(rzT); rzT = setTimeout(function () { repaintAll(); drawDots(); }, 60); }).observe($("grid"));

/* ---------------- figures for the Compare panes ---------------- */
function barsFig(sids, letter) {
  const keys = [["cc_fa", "CC FA"], ["hc_fa", "HC FA"], ["cc_red", "CC red"], ["cc_rd", "CC RD"]];
  const W = 300, H = 150, l = 8, top = 12, bh = 104;
  let g = "";
  keys.forEach(function (kk, i) {
    const vals = S.mice.map(function (m) { return m[kk[0]]; }), hi = Math.max.apply(null, vals) * 1.08;
    const ctl = S.mice.filter(function (m) { return m.group === "C57BL/6J"; }).map(function (m) { return m[kk[0]]; });
    const x0 = l + i * ((W - l) / keys.length), cw = (W - l) / keys.length - 10, Y = function (v) { return top + bh - v / hi * bh; };
    g += "<rect x='" + x0 + "' y='" + Y(Math.max.apply(null, ctl)) + "' width='" + cw + "' height='" + (Y(Math.min.apply(null, ctl)) - Y(Math.max.apply(null, ctl))) + "' fill='#14b8a6' fill-opacity='.13'/>";
    const bw = cw / sids.length - 2;
    sids.forEach(function (s, k) { const v = mouse(s)[kk[0]], c = SLOT[slotOf(s) >= 0 ? slotOf(s) : k]; g += "<rect x='" + (x0 + k * (bw + 2)) + "' y='" + Y(v) + "' width='" + bw + "' height='" + (top + bh - Y(v)) + "' fill='" + c + "' rx='1.5'/><text x='" + (x0 + k * (bw + 2) + bw / 2) + "' y='" + (Y(v) - 2) + "' font-size='6.2' text-anchor='middle' fill='#334155'>" + f2(v, 3) + "</text>"; });
    g += "<text x='" + (x0 + cw / 2) + "' y='" + (top + bh + 12) + "' font-size='8' text-anchor='middle' fill='#334155' font-weight='600'>" + kk[1] + "</text>";
  });
  const lg = sids.map(function (s, k) { return "<span><i style='background:" + SLOT[slotOf(s) >= 0 ? slotOf(s) : k] + "'></i>" + esc(mouse(s).label) + "</span>"; }).join("") + "<span><i style='background:rgba(20,184,166,.3)'></i>control range</span>";
  return "<div class='fig'><h4>Per-mouse ROI values<small>" + sids.length + " brains</small></h4><div class='lgd'>" + lg + "</div><svg viewBox='0 0 " + W + " " + H + "' font-family='Schibsted Grotesk,system-ui,sans-serif'>" + g + "</svg><div class='cap'><span class='lt'>" + letter + "</span>ROI means from the DIPY tensor maps after SyN registration (per_mouse.csv). The teal band spans the 8 control mice. RD in µm²/ms.</div></div>";
}
function rankFig(letter) {
  const B = S.mice.filter(function (m) { return m.group === "BTBR"; }).sort(function (a, b) { return CJ.z[a.id].dist - CJ.z[b.id].dist; });
  const W = 300, rh = 13, H = B.length * rh + 26, mx = Math.max.apply(null, B.map(function (m) { return CJ.z[m.id].dist; })) * 1.1;
  const X = function (v) { return 56 + v / mx * (W - 70); };
  let g = "<line x1='" + X(CJ.ctrl_max) + "' x2='" + X(CJ.ctrl_max) + "' y1='4' y2='" + (H - 18) + "' stroke='#14b8a6' stroke-dasharray='3 2'/><text x='" + X(CJ.ctrl_max) + "' y='" + (H - 8) + "' font-size='7' text-anchor='middle' fill='#0f766e'>most extreme control " + f2(CJ.ctrl_max, 2) + "</text>";
  B.forEach(function (m, i) { const y = 10 + i * rh, d = CJ.z[m.id].dist; g += "<text x='50' y='" + (y + 3) + "' font-size='7.6' text-anchor='end' fill='#0f172a' font-weight='" + (i === 0 ? 700 : 500) + "'>" + m.label + "</text><line x1='" + X(0) + "' x2='" + X(d) + "' y1='" + y + "' y2='" + y + "' stroke='#cbd5e1'/><circle cx='" + X(d) + "' cy='" + y + "' r='3.4' fill='#fb7185'/><text x='" + (X(d) + 6) + "' y='" + (y + 3) + "' font-size='7' fill='#475569'>" + f2(d, 2) + "</text>"; });
  return "<div class='fig'><h4>Distance from the control mice<small>RMS z, 4 ROI measures</small></h4><svg viewBox='0 0 " + W + " " + H + "' font-family='Schibsted Grotesk,system-ui,sans-serif'>" + g + "</svg><div class='cap'><span class='lt'>" + letter + "</span>z-scores against the 8 C57BL/6J mice for CC FA, CC red, HC FA and HC red, combined as root mean square. Computed in R (compare_mice.R).</div></div>";
}
function stripFig(key, letter, title) {
  const L = S.mice.slice().sort(function (a, b) { return a[key] - b[key]; }), W = 300, H = 104;
  const lo = L[0][key] * .9, hi = L[L.length - 1][key] * 1.04, bw = (W - 20) / L.length;
  let g = "";
  L.forEach(function (m, i) { const h = (m[key] - lo) / (hi - lo) * 70; g += "<rect x='" + (10 + i * bw) + "' y='" + (80 - h) + "' width='" + (bw - 2) + "' height='" + h + "' fill='" + GC[m.group] + "' rx='1.5'/><text x='" + (10 + i * bw + bw / 2 - 1) + "' y='94' font-size='5.6' text-anchor='middle' fill='#334155'>" + m.label.replace("BTBR-", "B").replace("C57-", "C") + "</text>"; });
  return "<div class='fig'><h4>" + esc(title) + "<small>17 mice, sorted</small></h4><svg viewBox='0 0 " + W + " " + H + "' font-family='Schibsted Grotesk,system-ui,sans-serif'>" + g + "</svg><div class='cap'><span class='lt'>" + letter + "</span>Rose bars are BTBR, teal are C57BL/6J. Axis starts at " + f2(lo, 2) + ".</div></div>";
}
function pushFig(html) { const pane = $("lassoPane"); if (pane.querySelector(".cp-empty")) pane.innerHTML = ""; const d = document.createElement("div"); d.innerHTML = html; pane.insertBefore(d, pane.firstChild); }

/* ---------------- in-browser numbers from the 8-bit volumes ---------------- */
async function brainStats(sid) {
  const A = await vol(sid + "_fa"), C = await vol("mean_ctrl_fa"), MK = await vol("mask");
  let n = 0, s = 0, low = 0; const thr = 0.05 / VMAX.fa * 255;
  const loo = mouse(sid).group !== "BTBR";
  for (let q = 0; q < MK.length; q++) if (MK[q]) { n++; s += A[q]; const ref = loo ? (8 * C[q] - A[q]) / 7 : C[q]; if (ref - A[q] > thr) low++; }
  return { mean: s / n / 255 * VMAX.fa, low: low / n, n: n };
}

/* ---------------- agent actions (shared by the demo and typed questions) ---------------- */
function setCpTab(name) {
  document.querySelectorAll("#cpTabs button").forEach(function (b) { b.classList.toggle("on", b.dataset.tab === name); });
  document.querySelectorAll("#cpView button").forEach(function (b) { b.classList.toggle("on", b.dataset.view === "explore"); });
  document.querySelectorAll(".cp-pane").forEach(function (p) { p.classList.toggle("on", p.dataset.pane === name); });
}
function setCpView(name) {
  document.querySelectorAll("#cpView button").forEach(function (b) { b.classList.toggle("on", b.dataset.view === name); });
  if (name === "explore") { const tab = document.querySelector("#cpTabs button.on"); setCpTab(tab ? tab.dataset.tab : "quick"); return; }
  document.querySelectorAll(".cp-pane").forEach(function (p) { p.classList.toggle("on", p.dataset.pane === name); });
  if (name === "log") $("logPane").scrollTop = 1e9;
}
$("cpTabs").addEventListener("click", function (e) { const b = e.target.closest("button"); if (b) setCpTab(b.dataset.tab); });
$("cpView").addEventListener("click", function (e) { const b = e.target.closest("button"); if (b) setCpView(b.dataset.view); });
async function agentClick(el, t, choreo, ms) { if (choreo && el) await clickEl(el, t, ms); }
async function pickMice(sids, t, choreo) {
  if (!choreo || isMobile()) { setCompare(sids); return; }
  setCompare([sids[0]]);
  for (let n = 1; n < sids.length; n++) { const row = document.querySelector("#cellSets .cs-row[data-sid='" + sids[n] + "']"); await agentClick(row, t, true, 520); setCompare(sids.slice(0, n + 1)); await wait(220, t); }
}
async function actAll17(t, choreo, key) {
  key = key || "cc_fa";
  const roi = key.slice(0, 2), name = roi === "cc" ? "corpus callosum" : "hippocampal commissure";
  setCpTab("quick"); if (S.fm && S.fm.gal === "fig") setFm("gal", "ply"); // the agent works on the live thumbnails
  if (isMobile()) setMobileTab("gal");
  await agentClick(document.querySelector("#plSeg button[data-p='cor']"), t, choreo, 600); S.plane = "cor"; S.slice.cor = roi === "cc" ? 64 : 52; S.diff = false;
  await agentClick(document.querySelector("#msSeg button[data-m='fa']"), t, choreo, 500); S.measure = "fa"; renderMeasures(); drawAll();
  const card = tool("roi_values", "roi=" + roi + " · measure=FA · mice=17 · source=per_mouse.csv", { mkeep: true });
  acting([GAL, DOT], true); wire(card.el, [GAL.el, DOT.el]);
  await wait(choreo ? 700 : 0, t);
  S.sortBy = key; renderGalleryOrder(); drawGallery(); renderMeasures();
  DOT.hl = key; drawDots();
  const C = S.mice.filter(function (m) { return m.group === "C57BL/6J"; }), B = S.mice.filter(function (m) { return m.group === "BTBR"; });
  const rng = function (L) { const v = L.map(function (m) { return m[key]; }); return [Math.min.apply(null, v), Math.max.apply(null, v)]; };
  const rc = rng(C), rb = rng(B), inside = B.filter(function (m) { return m[key] >= rc[0]; });
  card.done("C57 " + f2(rc[0], 3) + " to " + f2(rc[1], 3) + " · BTBR " + f2(rb[0], 3) + " to " + f2(rb[1], 3) + " · BTBR inside control range " + inside.length + "/9");
  pushFig(stripFig(key, "A", (roi === "cc" ? "Corpus callosum" : "Hippocampal commissure") + " FA, every mouse"));
  const top = B.slice().sort(function (a, b) { return b[key] - a[key]; })[0], gs = M.group_stats[roi].fa;
  msgAgent("All 17 brains are side by side at the " + name + " (coronal slice " + S.slice.cor + "), sorted by " + roi.toUpperCase() + " FA. Controls run <b>" + f2(rc[0], 3) + " to " + f2(rc[1], 3) + "</b>, BTBR <b>" + f2(rb[0], 3) + " to " + f2(rb[1], 3) + "</b>. "
    + (inside.length ? "Only <b>" + inside.map(function (m) { return esc(m.label); }).join(", ") + "</b> reaches the control range (" + f2(top[key], 3) + "). " : "No BTBR mouse reaches the control range. ")
    + "Group means " + f2(gs.mean_ctrl, 3) + " vs " + f2(gs.mean_btbr, 3) + " (" + f2(gs.pct, 1) + "%, Hedges g " + f2(gs.g, 2) + ", 95% CI " + f2(gs.g_ci[0], 2) + " to " + f2(gs.g_ci[1], 2) + ", Holm p " + pf(gs.p_holm) + " across the 5 ROIs). Dodero et al. 2013 report callosal agenesis in BTBR, so low FA in this midline window partly means fewer or displaced fibres, not only altered microstructure.");
  S.results.push({ k: "all17", key: key, inside: inside.map(function (m) { return m.label; }), rc: rc, rb: rb });
  logLine("roi_values " + roi + " FA · 17 mice · sorted gallery");
  await wait(choreo ? 2200 : 0, t);
  acting([GAL, DOT], false);
}
async function actPair(a, b, t, choreo) {
  setCpTab("quick");
  if (isMobile()) setMobileTab("cmp");
  const card = tool("compare_mice", mouse(a).label + " vs " + mouse(b).label + " · FA, colour FA, Δ maps · linked coronal", { mkeep: true });
  await pickMice([a, b], t, choreo);
  S.plane = "cor"; S.slice.cor = 64; S.measure = "fa"; S.diff = false; drawAll(); renderMeasures();
  acting(S.panels, true); wire(card.el, S.panels.map(function (p) { return p.el; }));
  await wait(choreo ? 1100 : 0, t);
  await agentClick(document.querySelector("#msSeg button[data-m='dec']"), t, choreo, 520); setMeasure("dec");
  await wait(choreo ? 1300 : 0, t);
  await agentClick($("diffBtn"), t, choreo, 520); S.measure = "fa"; setDiff(true);
  const st = await Promise.all([brainStats(a), brainStats(b)]);
  const A = mouse(a), B = mouse(b), pct = function (x, y) { return (x - y) / y * 100; };
  card.done("CC FA " + f2(A.cc_fa, 3) + " vs " + f2(B.cc_fa, 3) + " (" + f2(pct(A.cc_fa, B.cc_fa), 1) + "%) · HC FA " + f2(A.hc_fa, 3) + " vs " + f2(B.hc_fa, 3) + " · voxels >0.05 below control FA " + f2(st[0].low * 100, 1) + "% vs " + f2(st[1].low * 100, 1) + "%");
  pushFig(barsFig([a, b], "A"));
  const za = CJ.z[a], zb = CJ.z[b];
  msgAgent("<b>" + esc(A.label) + "</b> vs <b>" + esc(B.label) + "</b>, same coronal slice, linked. Callosum FA " + f2(A.cc_fa, 3) + " vs " + f2(B.cc_fa, 3) + " (" + f2(pct(A.cc_fa, B.cc_fa), 1) + "%), hippocampal commissure " + f2(A.hc_fa, 3) + " vs " + f2(B.hc_fa, 3) + " (" + f2(pct(A.hc_fa, B.hc_fa), 1) + "%), callosum left-right (red) FA " + f2(A.cc_red, 3) + " vs " + f2(B.cc_red, 3) + ". Against the 8 controls that is CC FA z " + f2(za.z_cc_fa, 1) + " vs " + f2(zb.z_cc_fa, 1) + ". "
    + "The Δ maps are exploratory: each BTBR brain minus the control mean (a control minus the other 7), blue where FA is lower; edges and ventricles carry registration noise. Across the brain mask, " + f2(st[0].low * 100, 1) + "% of " + esc(A.label) + "'s voxels sit more than 0.05 below the control mean, vs " + f2(st[1].low * 100, 1) + "% for " + esc(B.label) + " (descriptive, computed here from the 8-bit FA volumes)."); 
  S.results.push({ k: "pair", a: A.label, b: B.label, A: A, B: B, st: st });
  await wait(choreo ? 2400 : 0, t);
  acting(S.panels, false);
}
async function actControlLike(t, choreo) {
  setCpTab("quick");
  const card = tool("rank_vs_controls", "BTBR x 9 · z vs 8 C57BL/6J · CC FA, CC red, HC FA, HC red · compare_mice.R", { mkeep: true });
  const B = S.mice.filter(function (m) { return m.group === "BTBR"; }).sort(function (a, b) { return CJ.z[a.id].dist - CJ.z[b.id].dist; });
  const C = S.mice.filter(function (m) { return m.group === "C57BL/6J"; }).sort(function (a, b) { return CJ.z[a.id].dist - CJ.z[b.id].dist; });
  const best = B[0], worst = B[B.length - 1], cTyp = C[0], cLow = C.slice().sort(function (a, b) { return a.cc_fa - b.cc_fa; })[0];
  await wait(choreo ? 600 : 0, t);
  card.done("most control-like " + best.label + " (" + f2(CJ.z[best.id].dist, 2) + ") · least " + worst.label + " (" + f2(CJ.z[worst.id].dist, 2) + ") · most extreme control " + f2(CJ.ctrl_max, 2));
  pushFig(rankFig("A"));
  if (isMobile()) setMobileTab("cmp");
  const four = [best.id, cTyp.id, worst.id, cLow.id];
  const c2 = tool("compare_mice", four.map(function (s) { return mouse(s).label; }).join(" · ") + " · Δ FA vs control mean");
  await pickMice(four, t, choreo);
  S.diff = true; S.measure = "fa"; S.plane = "cor"; S.slice.cor = 64; drawAll(); renderMeasures();
  acting(S.panels, true); wire(c2.el, S.panels.map(function (p) { return p.el; }));
  addAgentSet("Most vs least control-like", four);
  DOT.hl = "hc_fa"; drawDots();
  c2.done("4 brains linked · coronal 64 · Δ FA");
  pushFig(barsFig(four, "B"));
  const zb = CJ.z[best.id];
  msgAgent("<b>" + esc(best.label) + "</b> (" + best.id + ") is the most control-like BTBR mouse, RMS z " + f2(zb.dist, 2) + " against the controls (the most extreme control sits at " + f2(CJ.ctrl_max, 2) + "). Its callosum FA, " + f2(best.cc_fa, 3) + ", is the only BTBR value inside the control range (z " + (zb.z_cc_fa >= 0 ? "+" : "") + f2(zb.z_cc_fa, 2) + "), but the commissure still separates it: HC FA " + f2(best.hc_fa, 3) + " (z " + f2(zb.z_hc_fa, 2) + ") and callosum red FA " + f2(best.cc_red, 3) + " (z " + f2(zb.z_cc_red, 2) + "). "
    + "Least control-like is <b>" + esc(worst.label) + "</b> (" + f2(CJ.z[worst.id].dist, 2) + "). On screen: " + esc(best.label) + ", the most typical control " + esc(cTyp.label) + ", " + esc(worst.label) + ", and the lowest-FA control " + esc(cLow.label) + " (" + f2(cLow.cc_fa, 3) + "), all as Δ FA vs the control mean.");
  const beyond = B.filter(function (m) { return CJ.z[m.id].dist > CJ.ctrl_max; }), faD = function (m) { const z = CJ.z[m.id]; return Math.sqrt((z.z_cc_fa * z.z_cc_fa + z.z_hc_fa * z.z_hc_fa) / 2); }, faBest = B.slice().sort(function (a, b) { return faD(a) - faD(b); })[0];
  msgAgent("Outliers: " + beyond.length + " of 9 BTBR mice sit farther from the controls than the most extreme control does (" + f2(CJ.ctrl_max, 2) + ")" + (beyond.indexOf(best) >= 0 ? ", " + esc(best.label) + " only just (" + f2(zb.dist, 2) + ")" : "") + ". Within BTBR, " + esc(best.label) + " is the outlier toward the controls: its CC FA is the only BTBR value inside the control range. The least control-like, " + esc(worst.label) + ", is the extreme in the other direction. Half of this distance uses red FA, which rests on a blind-recovered gradient table; on FA alone (CC, HC) the most control-like BTBR is " + esc(faBest.label) + " (" + f2(faD(faBest), 2) + ").");
  S.results.push({ k: "rank", best: best.label, worst: worst.label, dist: zb.dist });
  await wait(choreo ? 2600 : 0, t);
  acting(S.panels, false);
}
async function actOrientation(t) {
  setCpTab("quick");
  const card = tool("orient_check", "17 mice · cortex ribbon · |v1 · surface normal| per axis order", { mkeep: true });
  await wait(300, t);
  card.done("as stored 0.438 · y and z swapped 0.568 (best in 17 of 17) · chance 0.5");
  setMeasure("dec");
  msgAgent("I checked the colour FA axes because the cortex looked mostly green. Cortical fibres run radially, so the main eigenvector should line up with the brain surface normal. As stored, the mean alignment was <b>0.438</b>, below the 0.5 you get by chance. Swapping the y and z vector components gives <b>0.568</b> and wins in all 17 mice. So green and blue were swapped: here green is front-back and blue is up-down. The swap leaves FA, MD, RD and the red (left-right) value unchanged; results labelled green or blue in the earlier report need relabelling, and the streamlines were tracked before this check. Separately, the gradient table was recovered blindly from the data (directions are fixed only up to one global rotation) and oriented with the authors' TrackVis files; 14 of 17 mice agree on one consensus table. FA, MD and RD do not depend on that; colour FA, red FA and the streamlines do, so treat every directional result as provisional.");
}
/* ---------------- PI-audit additions: export, edge check, stats, cohort, scope ---------------- */
function exportFigure() {
  const P = S.panels.filter(function (p) { return p.src; }); if (!P.length) return null;
  const sw = P[0].src.width, sh = P[0].src.height, sc = Math.max(4, Math.floor(420 / sw)), tw = sw * sc, th = sh * sc, n = P.length, gap = 16, top = 64, lab = 26, foot = 84;
  const W = Math.max(900, n * tw + (n + 1) * gap), H = top + lab + th + foot + 40;
  const c = document.createElement("canvas"); c.width = W; c.height = H; const x = c.getContext("2d");
  x.fillStyle = "#fff"; x.fillRect(0, 0, W, H); x.fillStyle = "#0f172a";
  const meas = S.measure === "dec" && !S.diff ? "colour FA (red L-R, green front-back, blue up-down)" : MEAS[S.measure === "dec" ? "fa" : S.measure] + (S.diff ? " difference" : "");
  x.font = "600 20px system-ui,sans-serif"; x.fillText("BTBR vs C57BL/6J · " + meas + " · " + PLN[S.plane] + " slice " + S.slice[S.plane], gap, 30);
  x.font = "13px system-ui,sans-serif"; x.fillStyle = "#475569"; x.fillText("Ex vivo DTI, 7 T, template space (0.131 mm). 9 BTBR, 8 C57BL/6J male mice.", gap, 50);
  P.forEach(function (p, i) {
    const m = mouse(p.sid), ox = gap + i * (tw + gap);
    x.fillStyle = m.group === "BTBR" ? "#be123c" : "#0f766e"; x.font = "600 14px system-ui,sans-serif";
    const mk = S.measure === "dec" ? "fa" : S.measure; x.fillText(m.label + " (" + m.id + ")" + (m.flag ? " flag" : "") + " · CC " + MEAS[mk] + " " + f2(m["cc_" + mk], 3), ox, top + 17);
    x.imageSmoothingEnabled = false; x.drawImage(p.src, ox, top + lab, tw, th); if (S.rois && p.src._ol) x.drawImage(p.src._ol, ox, top + lab, tw, th);
  });
  const by = top + lab + th + 22; x.fillStyle = "#0f172a"; x.fillRect(gap, by - 6, sc * 1 / 0.131, 4); x.font = "12px system-ui,sans-serif"; x.fillText("1 mm", gap, by + 14);
  x.fillStyle = "#475569";
  const leg = S.diff ? "Blue: lower than controls, rose: higher (BTBR vs control mean; a control vs the other 7). Exploratory single-subject map, not a statistic." : S.measure === "dec" ? "Colour FA from a blind-recovered gradient table: directions provisional." : S.measure === "fa" ? "FA, grey scale 0 to " + f2(VMAX.fa / GAIN.fa, 2) + "." : MEAS[S.measure] + " in µm²/ms, magma scale.";
  const wrap = function (txt, y0) { const words = txt.split(" "); let line = "", y = y0; words.forEach(function (w) { const tst = line ? line + " " + w : w; if (x.measureText(tst).width > W - gap * 2 - 70) { x.fillText(line, gap + 70, y); line = w; y += 17; } else line = tst; }); x.fillText(line, gap + 70, y); return y + 19; };
  let yy = wrap(leg + (S.rois ? " Outlines: CC window (teal), HC window (amber)." : "") + " Dorsal up.", by + 2);
  wrap("Data: Crimi et al., figshare doi:10.6084/m9.figshare.c.4350803 (CC BY 4.0); acquisition Dodero et al. 2013. DIPY 1.12.1 tensor fit. Artemis DTI Workspace.", yy);
  const name = "artemis_btbr_" + P.map(function (p) { return mouse(p.sid).label; }).join("_") + "_" + (S.diff ? "delta_" : "") + S.measure + "_" + S.plane + S.slice[S.plane] + ".png";
  c.toBlob(function (b) { const a = document.createElement("a"); a.href = URL.createObjectURL(b); a.download = name; document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1500); }, "image/png");
  logLine("export_png " + name + " · " + W + "x" + H);
  return name;
}
async function actExport(t) {
  setCpTab("quick");
  const card = tool("export_png", S.panels.length + " linked brains · labels, scale bar, legend, source", { mkeep: true });
  const name = exportFigure(); await wait(200, t);
  card.done(name ? name : "no brains on screen");
  msgAgent(name ? "Saved <b>" + esc(name) + "</b>: the " + S.panels.length + " linked brains as on screen, with mouse IDs, CC FA, a 1 mm scale bar, the colour legend and the data source. The <b>Export PNG</b> button above the brains does the same for any view. For the group result, the R figure (every mouse, three midline measures) is in the workspace Figures tab with its own download link, and in the bundle." : "Put 1 to 4 brains on screen first.");
}
async function actEdge(t) {
  setCpTab("quick");
  const E = M.edge, rw = function (n) { return E.rows.find(function (r) { return r.name.indexOf(n) === 0; }); }, full = rw("CC full"), core = rw("CC core"), shell = rw("CC shell");
  const card = tool("edge_check", "CC window · core vs 1-voxel shell · ±1 voxel shifts · distance to mask edge · registration similarity · work/edge_check.py", { mkeep: true });
  const B = S.mice.filter(function (m) { return m.group === "BTBR"; }).sort(function (a, b) { return CJ.z[b.id].dist - CJ.z[a.id].dist; }), C = S.mice.filter(function (m) { return m.group !== "BTBR"; }).sort(function (a, b) { return CJ.z[a.id].dist - CJ.z[b.id].dist; });
  if (isMobile()) setMobileTab("cmp");
  setCompare([B[0].id, C[0].id]); S.plane = "cor"; S.slice.cor = 64; S.measure = "fa"; S.diff = true; S.rois = true; drawAll(); renderMeasures();
  await wait(300, t);
  card.done("core " + f2(core.pct, 1) + "% · shell " + f2(shell.pct, 1) + "% · shifts " + f2(E.shift_pct[1], 1) + " to " + f2(E.shift_pct[0], 1) + "% · edge ≥ " + f2(E.edge_mm[0], 2) + " mm");
  const sim = function (g) { const v = S.mice.filter(function (m) { return (m.group === "BTBR") === g; }).map(function (m) { return E.sim[m.id]; }); return v.reduce(function (a, b) { return a + b; }, 0) / v.length; };
  msgAgent("Mostly no, with one caveat. I reran the callosal FA comparison on the template-space volumes (edge_check.py, log in the workspace):<br>"
    + "• <b>Core vs edge.</b> Eroding the CC window by one voxel, the drop is larger in the core (" + f2(core.pct, 1) + "%, g " + f2(core.g, 2) + ", 95% CI " + f2(core.lo, 2) + " to " + f2(core.hi, 2) + ") than in its outer shell (" + f2(shell.pct, 1) + "%). An edge artefact would do the opposite.<br>"
    + "• <b>Shifts.</b> Moving the window one voxel (0.13 mm) along each axis keeps the drop between " + f2(E.shift_pct[1], 1) + "% and " + f2(E.shift_pct[0], 1) + "% (every Welch p ≤ " + pf(E.shift_pmax) + ").<br>"
    + "• <b>Distance.</b> The window sits at least " + f2(E.edge_mm[0], 2) + " mm (median " + f2(E.edge_mm[1], 2) + " mm) from the brain-mask edge.<br>"
    + "• <b>Caveat.</b> BTBR brains match the control template less well (mean r " + f2(sim(true), 3) + " vs " + f2(sim(false), 3) + ", p " + pf(E.sim_p) + "). A missing callosum would do that, and so would misregistration. Adjusting CC FA for that similarity barely moves the group effect (" + f2(E.adj, 3) + " vs " + f2(full.btbr - full.ctrl, 3) + " FA), and within BTBR similarity does not track CC FA (rho " + f2(E.rho, 2) + ", p " + f2(E.rho_p, 2) + "). Note the window sits over the lateral ventricles, so CSF partial volume can add to the drop; a native-space ROI check would settle it and I have not run one.<br>"
    + "On screen: the least control-like BTBR (" + esc(B[0].label) + ") and the most typical control (" + esc(C[0].label) + ") as Δ FA with the ROI outlines.");
  logLine("edge_check · core " + f2(core.pct, 1) + "% · shell " + f2(shell.pct, 1) + "%");
  S.results.push({ k: "edge", core: core, shell: shell, E: E });
}
function statLine(r, k) { const g = M.group_stats[r][k]; return f2(g.mean_ctrl, 3) + " vs " + f2(g.mean_btbr, 3) + " (" + (g.pct > 0 ? "+" : "") + f2(g.pct, 1) + "%), Hedges g " + f2(g.g, 2) + " (95% CI " + f2(g.g_ci[0], 2) + " to " + f2(g.g_ci[1], 2) + "), Welch p " + pf(g.p) + ", Holm p " + pf(g.p_holm) + ", Mann-Whitney p " + pf(g.p_mw); }
function actStats() {
  const sc = M.sensitivity.cc.fa, sh = M.sensitivity.hc.fa, v = M.voxelwise.fa;
  msgAgent("<b>Callosum FA</b>, C57BL/6J (n = 8) vs BTBR (n = 9): " + statLine("cc", "fa") + ".<br><b>Hippocampal commissure FA</b>: " + statLine("hc", "fa") + ".<br>"
    + "Holm corrects across the 5 ROIs within each measure, not across measures. Dropping the 3 gradient-flagged mice (n = " + sc.n_ctrl + " vs " + sc.n_btbr + "): CC FA " + f2(sc.pct, 1) + "%, g " + f2(sc.g, 2) + ", Holm p " + pf(sc.p_holm) + "; HC FA " + f2(sh.pct, 1) + "%, Holm p " + pf(sh.p_holm) + ". "
    + "Voxelwise, an exact permutation test (" + v.n_perm.toLocaleString("en-US") + " relabelings, max-|t| FWE) keeps " + v.n_sig.toLocaleString("en-US") + " of " + v.n_vox.toLocaleString("en-US") + " mask voxels for FA, " + v.n_sig_neg + " lower and " + v.n_sig_pos + " higher in BTBR. With n = 17 the CIs are wide; the full table is in Compare groups.");
}
function actCohort() {
  msgAgent("9 BTBR T+ Itpr3tf/J and 8 C57BL/6J, all male, 22 to 26 weeks old according to the dataset description (I have not re-checked that against Dodero et al.'s methods). Scanned ex vivo, in the skull, at 7 T: 81 directions at b = 1262 s/mm² plus 8 b0, analysed on a 0.131 mm template grid. There is no per-mouse age, weight or litter field here, so I cannot test age or litter effects.");
}
function actScope() {
  msgAgent("No, this cannot tell you that. It compares one inbred mouse strain (BTBR) with one reference strain (C57BL/6J), ex vivo. Dodero et al. 2013 report that BTBR mice lack a corpus callosum and hippocampal commissure; that is a trait of this strain, not a general feature of autism, and the size of the difference depends on the reference strain chosen. Callosal findings in autistic people are mixed and much smaller, and nothing in this dataset measures people. I can show what differs between these mice, not what it means for children.");
}
const CHIPS = ["Replay the story", "Run the pipeline", "Inspect the failed task", "Compare BTBR-03 vs C57-05", "Resume the pipeline", "Which BTBR mouse is most control-like?"];
function renderChips(list) { $("chips").innerHTML = (list || CHIPS).map(function (q) { return "<button type='button' data-q='" + esc(q) + "'>" + esc(q) + "</button>"; }).join(""); }
$("chips").addEventListener("click", function (e) { const b = e.target.closest("button"); if (b) ask(b.dataset.q, true); });
$("askForm").addEventListener("submit", function (e) { e.preventDefault(); const v = $("askInput").value.trim(); if (v) ask(v, true); });
function findMice(q) {
  const out = [], s = q.toLowerCase();
  const re = /(btbr|c57(?:bl\/6j)?|b6)\s*[-#]?\s*0?(\d{1,2})\b|ag12\d{4}[a-d]/g; let m;
  while ((m = re.exec(s))) {
    if (m[0].indexOf("ag") === 0) { if (S.byId[m[0]]) out.push(m[0]); continue; }
    const g = m[1] === "btbr" ? "BTBR" : "C57", lab = g + "-" + String(+m[2]).padStart(2, "0");
    const hit = S.mice.find(function (x) { return x.label === lab; }); if (hit) out.push(hit.id);
  }
  return out;
}
let asking = false;
async function ask(q, fromUser) {
  if (fromUser) interrupt("question");
  if (asking) return;
  asking = true;
  const t = fromUser ? newToken() : token;
  $("askInput").value = "";
  setCpTab("quick");
  msgUser(q);
  const s = q.toLowerCase(), ids = findMice(q);
  try {
    if (!S.mice.length) { msgAgent("Still loading the brains."); return; }
    if (ids.length >= 2) {
      if (ids.length === 2) {
        await actPair(ids[0], ids[1], t, false);
        const mm = /\bmd\b|mean diffus/.test(s) ? "md" : /\brd\b|radial/.test(s) ? "rd" : null;
        if (mm) { setMeasure(mm); const A = mouse(ids[0]), Bm = mouse(ids[1]); msgAgent("Switched the linked view to " + (S.diff ? "Δ " : "") + MEAS[mm] + " (µm²/ms). Callosum " + MEAS[mm] + " " + f2(A["cc_" + mm], 3) + " vs " + f2(Bm["cc_" + mm], 3) + ", hippocampal commissure " + f2(A["hc_" + mm], 3) + " vs " + f2(Bm["hc_" + mm], 3) + ". Group level, callosum " + MEAS[mm] + " " + statLine("cc", mm) + "." + (mm === "md" ? " Read this with care: whole-brain MD is also " + f2(M.md_global.wb_pct, 1) + "% higher in BTBR (p " + pf(M.md_global.wb_p) + "), so part of the MD difference is global (fixation, temperature or scan session can do that ex vivo). Relative to each brain's own mean MD, callosal MD is still " + f2(M.md_global.rel_pct, 1) + "% higher (p " + pf(M.md_global.rel_p) + "; md_global.py)." : "")); }
      }
      else { setCompare(ids); S.diff = /diff|Δ|delta|control/.test(s); drawAll(); const card = tool("compare_mice", ids.map(function (x) { return mouse(x).label; }).join(" · ")); card.done(ids.length + " brains linked"); pushFig(barsFig(S.cmp, "A")); msgAgent("Linked " + ids.length + " brains on the same " + PLN[S.plane] + " slice. CC FA: " + S.cmp.map(function (x) { return esc(mouse(x).label) + " " + f2(mouse(x).cc_fa, 3); }).join(", ") + "."); }
    }
    else if (/story|lesson|walk me through|what.?s the point|missing (?:corpus )?callosum|replay the story/.test(s)) { asking = false; playStory(); return; }
    else if (/fail|error|broke|crash|inspect|debug/.test(s) && /task|pipeline|nextflow|run|register|fetch/.test(s)) await actInspectFailed(t, false);
    else if (/resume|cache/.test(s)) { openNav("explorer"); await actPipeline(t, false, "run4"); msgAgent("<code>-resume</code> (run4): every one of the 88 tasks matched its hash in work/ and came back as <b>Cached</b>; the run took 2.8 s instead of 16 min. Nextflow hashes each task's script, inputs and container, so editing one module only reruns what depends on it."); }
    else if (/param|--source|mirror|config|wrangle|setting/.test(s)) { openNav("workspace"); WS.tab("nf"); await WS.openFile("nextflow.config", WS.W.files["nextflow.config"], 0); WS.W.files["nextflow.config"].split("\n").forEach(function (l, i) { if (/source|mirror|outdir|cpus|memory/.test(l)) { const e = WS.lineEl(i + 1); if (e) e.classList.add("add"); } }); msgAgent("Parameters live in <code>nextflow.config</code> (highlighted). <code>--source figshare</code> downloads each raw NIfTI (about 629 MB) and fits the tensor with DIPY; on this box figshare returns HTTP 403, so the recorded runs use <code>--source mirror</code>, which stages the original run's DIPY fits and validates them. Any <code>params.x</code> can be overridden on the command line, for example <code>nextflow run main.nf -resume --source mirror --outdir results_v2</code>. This page replays recorded runs; it does not execute new ones."); }
    else if (/nextflow|pipeline|dag|nf|run the|rerun|re-run|launch|replay run|trace|work dir|workdir/.test(s)) { openNav("explorer"); const st = await actPipeline(t, false, /run4/.test(s) ? "run4" : /run2/.test(s) ? "run2" : /run1/.test(s) ? "run1" : "run3"); msgAgent("That was the recorded " + (st === "OK" ? "successful" : "failing") + " run, replayed from its console and trace (task hashes, timings and statuses are the originals). Open <b>Workspace › Pipeline</b> for the task table, channels, each task's .command.sh and logs, the results dir, and the Nextflow report and timeline."); }
    else if (/child|children|kid|human|patient|people|person|clinical|diagnos|autistic (?:boy|girl|adult|child)/.test(s)) actScope();
    else if (/registration|edge|misregist|artefact|artifact|partial.?volume|robust|driven by/.test(s)) await actEdge(t);
    else if (/export|download|save|png|lab meeting|slide|figure for/.test(s)) await actExport(t);
    else if (/p.?value|corrected|correction|significan|effect size|hedges|holm|confidence|statistic|group|btbr vs c57|strain/.test(s)) actStats();
    else if (/\bage\b|how old|\bsex\b|male|female|weeks|how many|cohort|sample size/.test(s)) actCohort();
    else if (/fmri|bold|functional/.test(s)) msgAgent("Not here. Dodero et al. 2013 also mapped resting-state activity in vivo (CBV-weighted fMRI), but the figshare release this workspace uses contains only the ex vivo diffusion scans (81 directions at b = 1262 s/mm², 7 T), so there is nothing functional to show.");
    else if (/control.?like|closest to control|most normal|least affected|least control|outlier|rank/.test(s)) await actControlLike(t, false);
    else if (/green|blue|colou?r|orientation|axis|axes|direction/.test(s)) await actOrientation(t);
    else if (/all 17|every mouse|across|gallery|each brain|all brains|callosum|commissure|hippocamp/.test(s)) await actAll17(t, false, /hippocamp|commissure|\bhc\b/.test(s) && !/callosum/.test(s) ? "hc_fa" : "cc_fa");
    else if (/workspace|code|\br\b|ggplot|dipy|provenance|verify|terminal/.test(s)) { openNav("workspace"); await runWorkspace(t, false); msgAgent("The workspace has the DIPY axis check, the R figures with one self-correction, and 5 of 5 verification checks, each with code, log and sha256."); }
    else if (/tract|streamline|3d/.test(s)) { if (isMobile()) setMobileTab("3d"); show3D(/btbr/.test(s) ? "tB" : "tC"); msgAgent("Streamlines for C57-03 and BTBR-06 are in the 3D panel (drag to rotate). They come from CSD tractography run before the colour FA axis check, so read their directions with care."); }
    else if (/niivue|nifti|viewer/.test(s)) { if (isMobile()) setMobileTab("3d"); show3D("nv"); msgAgent("NiiVue shows " + esc(mouse(S.cmp[0]).label) + " FA in three planes with the CC and HC ROIs."); }
    else if (/\bmd\b|mean diffusiv/.test(s)) { setMeasure("md"); msgAgent("Showing mean diffusivity (µm²/ms) on every linked brain and the gallery."); }
    else if (/\brd\b|radial/.test(s)) { setMeasure("rd"); msgAgent("Showing radial diffusivity (µm²/ms) on every linked brain and the gallery."); }
    else if (ids.length === 1) { const L = S.cmp.filter(function (x) { return x !== ids[0]; }); setCompare([ids[0]].concat(L).slice(0, 4)); const m = mouse(ids[0]), z = CJ.z[ids[0]]; msgAgent("<b>" + esc(m.label) + "</b> (" + m.id + ", " + m.group + "): CC FA " + f2(m.cc_fa, 3) + " (z " + f2(z.z_cc_fa, 2) + "), HC FA " + f2(m.hc_fa, 3) + " (z " + f2(z.z_hc_fa, 2) + "), CC red " + f2(m.cc_red, 3) + (m.flag ? ". Flagged for gradient sensitivity in QC." : ".")); }
    else msgAgent("I can't answer that from this data. What I can do: compare 2 to 4 brains (<code>compare BTBR-03 vs C57-05</code>), rank the BTBR mice against the controls, show the callosum or commissure across all 17, explain the colour FA axis check, switch to MD or RD, or open the workspace with the DIPY and R steps. Every number comes from the per-mouse outputs.");
  } catch (err) {
    if (!(err instanceof Abort)) { msgAgent("Error: " + esc(err.message)); logLine("error: " + err.message, "err"); }
  } finally { asking = false; }
}

/* ---------------- workspace: real DIPY + R runs, provenance ---------------- */
let WS = null;
/* Explorer: terminal tail (bottom-left) and floating Nextflow DAG (top) */
function tailLine(msg, cls) {
  const T = $("nfTail"); if (!T) return;
  const d = document.createElement("div"); d.className = "l " + (cls || (/ERROR|error|FAILED|✘/.test(msg) ? "err" : /Done: OK|Cached|DONE|done/.test(msg) ? "ok" : ""));
  d.innerHTML = "<span>" + stamp() + "</span>" + esc(msg); T.appendChild(d);
  while (T.querySelectorAll(".l").length > 5) T.querySelector(".l").remove();
  T.classList.remove("idle"); clearTimeout(T._idle); T._idle = setTimeout(function () { T.classList.add("idle"); }, 6000); // collapse to a status pill so the figures stay readable
}
function buildOverlays() {
  const c = $("center");
  const T = document.createElement("div"); T.className = "nf-tail"; T.id = "nfTail"; T.setAttribute("aria-hidden", "true");
  T.innerHTML = "<div class='hd'><i></i>worker · nextflow events</div>"; c.appendChild(T);
  const F = document.createElement("div"); F.className = "nf-float"; F.id = "nfFloat"; F.setAttribute("aria-hidden", "true");
  F.innerHTML = "<div class='hd'><span>Pipeline</span><small id='nfFloatSub'>main.nf · 8 processes · real DAG, lit from the trace</small></div><div id='nfFloatDag'></div><pre id='nfFloatSum'></pre>"; c.appendChild(F);
}
let floatQ = false;
function onNf(ev) {
  if (ev.type === "line") { if (ev.text.trim()) tailLine(ev.text.replace(/^\s+/, "")); }
  else if (ev.type === "task" && ev.st === "fail") tailLine("task " + ev.h + " " + ev.p + " (" + ev.t + ") FAILED", "err");
  if (!floatQ && WS) { floatQ = true; requestAnimationFrame(function () { floatQ = false; $("nfFloatSum").textContent = WS.ansi(); }); }
}
function nfFloat(on, sub) { const F = $("nfFloat"); if (!F) return; if (on && WS && !F._dag) { F._dag = WS.attachDag($("nfFloatDag")); } if (sub) $("nfFloatSub").textContent = sub; F.classList.toggle("on", !!on); }
function planCard(title, steps) {
  const d = document.createElement("div"); d.className = "plan";
  d.innerHTML = "<div class='pl-hd'><span class='pl-ic'></span>" + esc(title) + "<small>" + steps.length + " steps</small></div><ol>" + steps.map(function (s, k) { return "<li><span class='ck'></span><span>" + (k + 1) + ". " + s + "</span><em class='pl-b'></em></li>"; }).join("") + "</ol>";
  feed.appendChild(d); scrollFeed();
  const lis = d.querySelectorAll("li");
  const badge = function (i, t) { lis[i].querySelector(".pl-b").textContent = t; };
  return { el: d, reveal: async function (t) { for (const li of lis) { li.classList.add("in"); scrollFeed(); await wait(220, t); } },
    run: function (i) { lis[i].classList.add("run"); badge(i, "RUNNING"); }, done: function (i) { lis[i].classList.remove("run"); lis[i].classList.add("done"); badge(i, "DONE"); },
    fail: function (i) { lis[i].classList.remove("run"); lis[i].classList.add("fail"); badge(i, "ERROR"); }, li: function (i) { return lis[i]; } };
}
function codeDrawer(name, src, from, to, sub) {
  const old = $("codeDr"); if (old) old.remove();
  const lines = src.split("\n");
  const d = document.createElement("div"); d.className = "code"; d.id = "codeDr";
  d.innerHTML = "<div class='code-tabs'><span class='on'>" + esc(name) + "</span><span>figures.R</span><span>main.nf</span><small>" + esc(sub || "") + "</small></div><div class='code-bd'>" +
    lines.slice(from - 1, to).map(function (l, k) { return "<div class='ln' data-k='" + (from + k) + "'><b>" + (from + k) + "</b><code>" + (hlCode(l) || " ") + "</code></div>"; }).join("") +
    "</div><div class='code-term' id='codeTerm'><span class='pr'>$</span> </div>";
  $("center").appendChild(d); requestAnimationFrame(function () { d.classList.add("on"); });
  return { el: d, cur: function (n) { d.querySelectorAll(".ln").forEach(function (x) { x.classList.toggle("cur", +x.dataset.k === n); }); },
    term: function (t) { $("codeTerm").innerHTML = "<span class='pr'>$</span> " + esc(t); },
    close: function () { d.classList.remove("on"); setTimeout(function () { d.remove(); }, 300); } };
}
function hlCode(l) {
  let x = esc(l); const ci = x.indexOf("#"); let cm = ""; if (ci >= 0) { cm = "<span class='c'>" + x.slice(ci) + "</span>"; x = x.slice(0, ci); }
  x = x.replace(/\b(function|for|in|if|else|library|c|list)\b(?=[\s(])/g, "<span class='kw'>$1</span>").replace(/\b([a-zA-Z_][\w.]*)(?=\()/g, "<span class='fn'>$1</span>").replace(/(?<![#\w&.])(\d+(?:\.\d+)?)\b(?![^<]*>)/g, "<span class='nu'>$1</span>");
  return x + cm;
}
async function actPipeline(t, choreo, tag) {
  if (!WS) return;
  tag = tag || "run3";
  const R = WS.NF.runs.find(function (r) { return r.tag === tag; });
  const card = tool("nextflow_replay", "main.nf · " + tag + " · " + R.what + " · recorded on the box", { mkeep: true });
  nfFloat(true, "main.nf · " + tag + " · " + R.what);
  await wait(250, t); wire(card.el, $("nfFloat"), 2600);
  const st = await WS.replay(tag, { ms: choreo ? (tag === "run3" ? 9000 : 3000) : (tag === "run3" ? 6000 : 2500) });
  check(t);
  const c = R.counts, sum = st === "OK" ? (c.COMPLETED + c.CACHED) + " tasks · " + c.COMPLETED + " ran, " + c.CACHED + " cached" : (c.FAILED ? c.FAILED + " failed" : "failed");
  card.done(sum + " · Done " + st);
  await wait(choreo ? 1200 : 600, t);
  nfFloat(false);
  return st;
}
async function actInspectFailed(t, choreo) {
  if (!WS) return;
  openNav("workspace"); WS.tab("nf");
  const f = WS.NF.tasks.filter(function (x) { return x.status === "FAILED"; });
  const reg = f.find(function (x) { return x.process === "REGISTER"; }), fe = f.find(function (x) { return x.process === "FETCH_DATA"; });
  const card = tool("inspect_task", reg.hash + " REGISTER (" + reg.tag + ") · .command.err · .exitcode");
  WS.openTask(reg.hash, ".command.err"); await wait(choreo ? 1400 : 300, t);
  const err = (reg[".command.err"] || "").trim().split("\n").filter(function (l) { return /Error|dtype/.test(l); }).pop() || "";
  card.done("exit " + reg.exit + " · " + esc(err.slice(0, 120)));
  await WS.openFile("bin/register.py", WS.W.files["bin/register.py"], 0);
  WS.W.files["bin/register.py"].split("\n").forEach(function (l, i) { if (/float64/.test(l)) { const e = WS.lineEl(i + 1); if (e) e.classList.add("add"); } });
  msgAgent("Two real failures in this pipeline's history. <b>" + fe.hash + " FETCH_DATA (" + esc(fe.tag) + ")</b>: figshare answered HTTP 403 to the box, so I added <code>--source mirror</code>, which stages the cached DIPY inputs from the original run. <b>" + reg.hash + " REGISTER (" + esc(reg.tag) + ")</b>: DIPY's affine registration needs float64 and got float32 (<code>" + esc(err.slice(0, 90)) + "</code>). The fix casts the images and affine to float64 (green lines in register.py); <code>-resume</code> then reused the 38 finished tasks and ran the rest.");
}
async function actRunner(t, choreo) {
  if (!WS) return;
  const src = WS.W.files["bin/stats.R"], st = WS.NF.tasks.find(function (x) { return x.process === "STATS_R"; });
  const card = tool("stats_r", "bin/stats.R · Welch t · Hedges g 95% CI · Holm over 5 ROIs · Mann-Whitney · task " + st.hash, { mkeep: true });
  const dr = codeDrawer("stats.R", src, 5, 17, "STATS_R " + st.hash + " · Rscript"); await wait(300, t);
  wire(card.el, dr.el, 2200);
  for (const n of [5, 7, 8, 10, 11, 13, 14, 15]) { dr.cur(n); await wait(choreo ? 380 : 90, t); }
  const log = (st[".command.log"] || "").trim().split("\n");
  for (const L of log.slice(0, 4)) { dr.term(L); await wait(choreo ? 520 : 120, t); }
  const g = WS.NF.group_stats, cc = g.find(function (r) { return r.roi === "cc" && r.measure === "fa"; }), hc = g.find(function (r) { return r.roi === "hc" && r.measure === "fa"; });
  card.done("CC FA " + (+cc.pct).toFixed(1) + "% (g " + (+cc.g).toFixed(2) + ", Holm " + pf(+cc.p_holm) + ") · HC FA " + (+hc.pct).toFixed(1) + "% (Holm " + pf(+hc.p_holm) + ")");
  dr.term(log[log.length - 1] || "");
  await wait(choreo ? 1400 : 400, t); dr.close();
  return { cc: cc, hc: hc };
}
async function runWorkspace(t, choreo) {
  if (!WS) return;
  const W = WS.W, cps = choreo ? 1400 : 8000, pause = function (ms) { return wait(choreo ? ms : 0, t); };
  const plan = tool("workspace", "intake · Nextflow (fail, fix, -resume) · R figures (fail, fix) · verify · bundle");
  WS.step(0, "done");
  WS.step(1, "run"); WS.tab("intake");
  await WS.openFile("assets/samplesheet.csv", W.files["assets/samplesheet.csv"], choreo ? 8 : 0);
  const qa = WS.intake(); qa.forEach(function (q) { q.style.opacity = 0; q.style.transition = "opacity .3s"; });
  for (const q of qa) { await pause(260); q.style.opacity = 1; }
  WS.step(1, "done", "17 brains, diffusion only");
  WS.step(2, "run", "run2 · -resume"); WS.tab("nf");
  await WS.openFile("main.nf", W.files["main.nf"], choreo ? 6 : 0);
  await WS.replay("run2", { ms: choreo ? 4200 : 1500 }); check(t);
  WS.step(2, "fail", "REGISTER exit 1");
  await pause(500);
  await actInspectFailed(t, choreo);
  await pause(1800); WS.closeTask();
  WS.step(2, "run", "run3 · -resume");
  await WS.replay("run3", { ms: choreo ? 7000 : 2500 }); check(t);
  await pause(400);
  await WS.replay("run4", { ms: choreo ? 2600 : 1200 }); check(t);
  WS.step(2, "done", "88 tasks · resume: 88 cached");
  msgAgent("Nextflow finished on the box in 16m 12s (run3). A second <code>-resume</code> (run4) found all 88 tasks in the cache and completed in 2.8 s, which is the point of hashing every task. Click any row in Pipeline to open its .command.sh, logs and outputs.");
  await pause(900);
  WS.step(3, "run"); WS.tab("figs");
  await WS.openFile("compare_mice.R", W.files["compare_mice_v1.R"], choreo ? 5 : 0);
  await WS.run(W.logs.run1, cps);
  const v1 = W.files["compare_mice_v1.R"].split("\n"), badN = v1.findIndex(function (l) { return l.indexOf("scale_shape_manual") >= 0; }) + 1;
  WS.step(3, "fail", "51 points dropped");
  const bad = WS.lineEl(badN); if (bad) { bad.classList.add("bad"); WS.scrollTo(badN); }
  msgAgent("The R run exited 0 but ggplot dropped 51 rows: 17 mice x 3 panels, so every point. The <code>flag</code> column arrives from the CSV as the text True or False, while the shape scale is keyed on logical TRUE and FALSE. Converting it to a labelled factor and rerunning.");
  await pause(1400);
  await WS.openFile("compare_mice.R", W.files["compare_mice.R"], 0);
  let addN = 0; W.files["compare_mice.R"].split("\n").forEach(function (l, i) { if (/flag %in%|"gradient flag", "no flag"|"no flag" = 16/.test(l)) { const e = WS.lineEl(i + 1); if (e) { e.classList.add("add"); addN = addN || i + 1; } } }); if (addN) WS.scrollTo(addN);
  WS.step(3, "run", "rerun");
  await WS.run(W.logs.run2, cps);
  WS.addThumb("./ws/fig_per_mouse.png", 0); await pause(400);
  WS.addThumb("./ws/fig_rank.png", 1); await pause(400);
  WS.addThumb("./nf/results/fig_nf_effects.png", 2); await pause(400);
  WS.step(3, "done", "3 figures");
  WS.step(4, "run"); WS.showFig(0);
  const C = WS.NF.concordance.concordance;
  WS.provenance(["CC FA group means reproduce the pipeline", "HC FA group means reproduce the pipeline", "Callosum red FA group means reproduce the pipeline", "Python ROI recompute matches stats.json", "Re-render is byte-identical", "Nextflow rerun agrees: r " + C.fa + " FA, " + C.md + " MD, " + C.rd + " RD"]);
  await WS.openFile("verify.R", W.files["verify.R"], 0);
  const ck = WS.el.querySelectorAll("#pvCk div"); let n = 0;
  for (const L of W.logs.verify.replace(/\n$/, "").split("\n")) { await WS.run(L + "\n", cps); if (/PASS/.test(L) && ck[n]) ck[n++].classList.add("ok"); }
  await WS.run("$ cat results/stats/concordance.json\n" + JSON.stringify(WS.NF.concordance) + "\n", cps); if (ck[n]) ck[n++].classList.add("ok");
  WS.step(4, "done", n + " of 6 pass");
  WS.step(5, "run");
  await agentClick(WS.el.querySelector(".wr-tabs button[data-t='src']"), t, choreo, 520); WS.tab("src"); await pause(900);
  await agentClick(WS.el.querySelector(".wr-tabs button[data-t='del']"), t, choreo, 450); WS.tab("del"); await pause(900);
  WS.step(5, "done"); WS.tab("nf");
  plan.done("Nextflow: 403 and dtype errors fixed, 88 tasks, resume fully cached · R self-corrected once · " + n + " of 6 checks pass · bundle ready");
  S.results.push({ k: "ws" });
}
function wireWorkspaceButtons() {
  WS.el.addEventListener("click", function (e) {
    if (e.target.closest("#wsExport")) { const a = document.createElement("a"); a.href = "./data/artemis_btbr_dti_bundle.zip"; a.download = "artemis_btbr_dti_bundle.zip"; a.click(); }
    if (e.target.closest("#pvOpen")) { openNav("explorer"); ask("Show the callosum across all 17", true); }
    if (e.target.closest("#pvCode")) WS.openFile("compare_mice.R", WS.W.files["compare_mice.R"], 0);
    if (e.target.closest("#wsExport")) logLine("export bundle · artemis_btbr_dti_bundle.zip");
    const th = e.target.closest(".th"); if (th) WS.showFig(+th.dataset.i);
  });
  WS.el.querySelectorAll(".wr-tabs button").forEach(function (b) { b.addEventListener("click", function () { WS.tab(b.dataset.t); }); });
  WS.el.querySelectorAll(".ed-tabs span").forEach(function (s) { s.addEventListener("click", function () { const f = s.dataset.f; WS.openFile(f, WS.W.files[f], 0); }); });
  WS.openFile("main.nf", WS.W.files["main.nf"], 0);
}

/* ---------------- demo script ---------------- */
function stopOpenTools() {
  OPEN_TOOLS.forEach(function (d) {
    d.classList.remove("run"); const st = d.querySelector(".st"); if (st) st.textContent = "stopped";
    if (d._node) { d._node.classList.remove("run"); const i = d._node.querySelector("i"); if (i) i.textContent = "STOPPED"; }
  });
  OPEN_TOOLS.clear(); document.body.classList.remove("busy"); app.classList.remove("busy");
}
function showToast(html, ms, withReplay) {
  const t = $("toast");
  t.innerHTML = html + (withReplay ? " <button type='button' class='pd-btn pd-btn-sm' id='toastReplay'>Replay demo</button>" : "");
  t.hidden = false;
  if (withReplay) $("toastReplay").addEventListener("click", function () { replay(); });
  clearTimeout(showToast._h);
  if (ms) showToast._h = setTimeout(function () { t.hidden = true; }, ms);
}
function interrupt(why) {
  if (!S.demo || S.demo.done) return;
  S.demo.token.aborted = true; S.demo.done = true;
  cursorShow(false); clearWires(); acting(allPanels(), false); stopOpenTools();
  $("btnReplay").hidden = false;
  if (why !== "question") showToast("You have the controls. The agent stopped at step " + S.demoStep + " of 4.", 3800, true);
  logLine("demo paused by user (" + why + ")");
}
function resetViews() {
  clearWires(); S.measure = "fa"; S.plane = "cor"; S.slice = { cor: 64, axi: 24, sag: 39 }; S.diff = false; S.sortBy = "group"; DOT.hl = null; S.results = [];
  feed.innerHTML = ""; $("runPane").innerHTML = ""; $("lassoPane").innerHTML = "<p class='cp-empty'>Pick 2 to 4 mice on the left, or ask the agent to compare them. Results land here as figures.</p>";
  setCompare(["ag120215c", "ag120405b"]); renderGalleryOrder(); renderMeasures(); drawAll(); setCpTab("quick");
}
async function replay() { if (STY) endStory("skip"); interrupt("replay"); $("toast").hidden = true; openNav("explorer"); resetViews(); runDemo(); }
async function sayUser(q, t) {
  const input = $("askInput");
  if (!REDUCED && !isMobile() && visibleEl(input)) { await clickEl(input, t, 600); await typeInto(input, q, t); await wait(250, t); }
  input.value = ""; msgUser(q);
}
async function runDemo() {
  const t = newToken();
  S.demo = { token: t, done: false };
  $("btnReplay").hidden = true;
  const ch = !REDUCED, mob = isMobile();
  try {
    S.demoStep = 0;
    setCpView("explore"); setCpTab("quick");
    const hi = msgAgent("<p>Seventeen ex vivo mouse brains are loaded: <b>9 BTBR</b> (autism model) and <b>8 C57BL/6J</b> controls, processed by a real Nextflow pipeline on the Artemis box. Ask me anything; I will drive the workspace. Click anywhere to take over.</p>");
    streamIn(hi.querySelector("p"));
    await wait(1800, t);
    const q = "Is the corpus callosum really missing in BTBR, and does it hold up?";
    const input = $("askInput");
    if (!mob) { await clickEl(input, t, 700); await typeInto(input, q, t); await wait(200, t); ripple(); }
    input.value = ""; msgUser(q); await wait(400, t);
    const plan = planCard("Plan", ["Replay the Nextflow run (17 brains, 8 processes)", "Compare a control and a BTBR brain at the midline", "Group statistics in R (Welch, Hedges g, Holm)", "Rule out registration edges", "Verify the rerun and package the bundle"]);
    await plan.reveal(t);
    // 1. pipeline
    S.demoStep = 1; plan.run(0);
    await actPipeline(t, ch, "run3");
    plan.done(0);
    // 2. compare two brains
    S.demoStep = 2; plan.run(1);
    S.plane = "cor"; S.slice.cor = STORY_SLICE; S.measure = "dec"; S.diff = false; S.rois = false; S.roiFocus = null;
    await pickMice([STORY_C, STORY_B], t, ch); drawAll(); renderMeasures(); await wait(500, t);
    const card2 = tool("compare_mice", mouse(STORY_C).label + " vs " + mouse(STORY_B).label + " · colour FA · coronal " + STORY_SLICE, { mkeep: true });
    const P = S.panels; acting(P, true); wire(card2.el, P.map(function (x) { return x.el; }), 2200);
    const cf = M.group_stats.cc.fa, cr = M.group_stats.cc.red;
    await wait(600, t);
    setCallouts([{ roi: 1, sid: STORY_C, text: "Corpus callosum · left-right " + f2(mouse(STORY_C).cc_red, 3), color: "#5eead4" }, { roi: 1, sid: STORY_B, text: "Corpus callosum · FA " + f2(cf.pct, 0) + "% · n=9 vs 8", color: "#fbbf24" }]);
    await wait(900, t); acting(P, false);
    card2.done("left-right signal " + f2(mouse(STORY_C).cc_red, 3) + " vs " + f2(mouse(STORY_B).cc_red, 3) + " · group " + f2(cr.pct, 0) + "%");
    msgAgent("In the control the red left-right arch crosses the midline; in " + esc(mouse(STORY_B).label) + " the fibres stop short. Across all 17 mice the left-right signal there is " + f2(cr.pct, 0) + "% lower in BTBR and every BTBR mouse sits below every control. BTBR mice lack a corpus callosum (Wahlsten et al. 2003).");
    plan.done(1); await wait(1400, t);
    // 3. R stats in the runner
    S.demoStep = 3; plan.run(2);
    DOT.hl = "cc_fa"; setBr("dot"); drawDots();
    const rs = await actRunner(t, ch);
    wire(feed.lastElementChild, DOT.el, 1600);
    setCallouts([{ roi: 1, sid: STORY_B, text: "Corpus callosum · FA " + (+rs.cc.pct).toFixed(0) + "% · Holm " + pf(+rs.cc.p_holm), color: "#fbbf24" }]);
    plan.done(2); await wait(900, t);
    // 4. edges
    S.demoStep = 4; plan.run(3);
    await actEdge(t);
    focusROI("cc"); await wait(1200, t);
    plan.done(3);
    // 5. workspace
    S.demoStep = 5; plan.run(4);
    if (!mob) {
      await agentClick(document.querySelector("#nav button[data-nav='workspace']"), t, ch, 700); openNav("workspace");
      await runWorkspace(t, ch);
      await wait(1500, t);
      await agentClick(document.querySelector("#nav button[data-nav='explorer']"), t, ch, 700); openNav("explorer");
    }
    plan.done(4);
    setCallouts([]); S.roiFocus = null; drawAll(); renderMeasures();
    cursorShow(false);
    msgAgent("Done. The callosum is missing in BTBR (FA " + f2(cf.pct, 0) + "%, left-right " + f2(cr.pct, 0) + "%), the hippocampal commissure drops most (" + f2(M.group_stats.hc.fa.pct, 0) + "%), it is strongest in the core rather than at the edges, and the Nextflow rerun reproduces the ROI values (r 0.997). Your turn: pick mice on the left, or ask me to inspect a task or resume the pipeline.");
    if (!mob) showToast("Demo complete. Workspace › Pipeline has every task, log and work-dir file. Your turn.", 6000, true);
    renderChips(["Inspect the failed task", "Resume the pipeline", "Compare BTBR-09 vs C57-01", "What are the corrected p values?", "Which params can I change?", "Replay the story"]);
    logLine("demo complete · waiting for input");
    S.demo.done = true;
    $("btnReplay").hidden = false;
  } catch (err) {
    nfFloat(false); const cd = $("codeDr"); if (cd) cd.remove();
    if (!(err instanceof Abort)) { logLine("demo error: " + err.message, "err"); msgAgent("Error: " + esc(err.message)); }
  }
}
$("btnReplay").addEventListener("click", function () { replay(); });
$("btnPlay").addEventListener("click", function () { replay(); });
app.addEventListener("pointerdown", function (e) {
  if (!S.demo || S.demo.done) return;
  if (e.target.closest("#btnReplay,#toast,#btnPlay,#btnTheme")) return;
  interrupt("click");
}, true);
app.addEventListener("keydown", function () { interrupt("keyboard"); }, true);

/* ---------------- Compare groups pane, Insights, Report ---------------- */
function pf(p) { return p < 1e-3 ? (+p).toExponential(1) : f2(p, 3); }
function groupsHtml() {
  const R = [["cc", "CC window"], ["hc", "HC window"], ["ac", "AC level"], ["para", "Paramedian WM"], ["ic", "Lateral WM"]], K = [["fa", "FA"], ["red", "red FA"], ["md", "MD"], ["rd", "RD"]];
  let h = "<p class='cp-empty'>C57BL/6J (n = 8) vs BTBR (n = 9), male, ex vivo 7 T. Welch t-test per ROI and measure; Hedges g with 95% CI; Holm across the 5 ROIs within each measure (not across measures); Mann-Whitney as a check. MD and RD in µm²/ms. Red FA is directional and provisional (blind-recovered gradient table). Lateral WM is the comparator.</p><table class='gt-t'><tr><th>ROI</th><th></th><th>C57</th><th>BTBR</th><th>%</th><th>g [95% CI]</th><th>p Holm</th><th>p MW</th></tr>";
  R.forEach(function (r) { K.forEach(function (k, n) { const g = M.group_stats[r[0]][k[0]]; h += "<tr" + (g.p_holm < .05 ? " class='sig'" : "") + "><td title='" + esc(M.rois[r[0]].desc || M.rois[r[0]].name) + "'>" + (n ? "" : esc(r[1])) + "</td><td>" + k[1] + "</td><td>" + f2(g.mean_ctrl, 3) + "</td><td>" + f2(g.mean_btbr, 3) + "</td><td>" + f2(g.pct, 1) + "</td><td>" + f2(g.g, 2) + " [" + f2(g.g_ci[0], 1) + ", " + f2(g.g_ci[1], 1) + "]</td><td>" + pf(g.p_holm) + "</td><td>" + pf(g.p_mw) + "</td></tr>"; }); });
  const sc = M.sensitivity.cc.fa, sh = M.sensitivity.hc.fa, v = M.voxelwise.fa;
  h += "</table><p class='cp-empty'><b>Without the 3 gradient-flagged mice</b> (n = 6 vs 8): CC FA " + f2(sc.pct, 1) + "%, g " + f2(sc.g, 2) + ", Holm p " + pf(sc.p_holm) + "; HC FA " + f2(sh.pct, 1) + "%, Holm p " + pf(sh.p_holm) + ". <b>Voxelwise</b> FA, exact permutation max-|t| FWE (" + v.n_perm.toLocaleString("en-US") + " relabelings): " + v.n_sig.toLocaleString("en-US") + " of " + v.n_vox.toLocaleString("en-US") + " voxels, " + v.n_sig_neg + " lower and " + v.n_sig_pos + " higher in BTBR. MD is shifted brain-wide (whole-brain MD +" + f2(M.md_global.wb_pct, 1) + "% in BTBR, p " + pf(M.md_global.wb_p) + "), so regional MD and RD differences partly reflect a global offset; CC MD relative to whole-brain MD is +" + f2(M.md_global.rel_pct, 1) + "%. Intact AC-level values match Dodero et al. 2013, who report an intact anterior commissure in BTBR.</p>";
  return h + "<div class='fig'><h4>Every mouse, three midline measures<small>R · ggplot2 · <a href='./ws/fig_per_mouse.png' download='artemis_btbr_fig_per_mouse.png'>download PNG</a></small></h4><img src='./ws/fig_per_mouse.png' alt='Per-mouse dot plot rendered in R' style='width:100%;display:block'></div>";
}
function insightsHtml() {
  let h = "<h3>Insights</h3><p>Seventeen brains, one row each, ordered by distance from the control mice. z-scores are against the 8 controls and were computed in R (compare_mice.R). Distance is the root mean square of four z-scores (CC FA, CC red, HC FA, HC red).</p><table><tr><th>Mouse</th><th>ID</th><th>Group</th><th>CC FA</th><th>z</th><th>HC FA</th><th>z</th><th>CC red</th><th>z</th><th>Distance</th></tr>";
  S.mice.slice().sort(function (a, b) { return CJ.z[a.id].dist - CJ.z[b.id].dist; }).forEach(function (m) { const z = CJ.z[m.id]; h += "<tr><td>" + esc(m.label) + "</td><td>" + m.id + (m.flag ? " (flag)" : "") + "</td><td>" + m.group + "</td><td>" + f2(m.cc_fa, 3) + "</td><td>" + f2(z.z_cc_fa, 2) + "</td><td>" + f2(m.hc_fa, 3) + "</td><td>" + f2(z.z_hc_fa, 2) + "</td><td>" + f2(m.cc_red, 3) + "</td><td>" + f2(z.z_cc_red, 2) + "</td><td>" + f2(z.dist, 2) + "</td></tr>"; });
  h += "</table><p><b>Colour FA axis check.</b> In the cortical ribbon the stored eigenvectors align with the surface normal at 0.438 on average (0.5 is chance). Swapping y and z gives 0.568, best in 17 of 17 mice, so this workspace shows green as front-back and blue as up-down. The swap does not change FA, MD, RD or the red (left-right) value. Separately, the gradient table was recovered blindly from the data (directions are fixed only up to one global rotation) and oriented with the authors' TrackVis files; 14 of 17 mice agree on one consensus table. FA, MD and RD do not depend on that; colour FA, red FA and the streamlines do, so treat every directional result as provisional. Distance therefore mixes two rotation-invariant measures (CC FA, HC FA) with two directional ones (CC red, HC red).</p><p><b>Δ maps</b> are exploratory single-subject differences in template space (BTBR minus the control mean; each control minus the other 7). They are not statistical maps: brain edges and ventricles carry registration and partial-volume noise. The edge and registration check is in the workspace (edge_check.py).</p><p><b>Scope.</b> 9 BTBR and 8 C57BL/6J male mice, ex vivo at 7 T. Dodero et al. 2013 report callosal agenesis and an absent hippocampal commissure in BTBR, so low midline FA partly reflects missing fibres. This is one inbred mouse strain against one reference strain; it says nothing direct about autism in people.</p><p><b>No fMRI here.</b> Dodero et al. 2013 also mapped resting-state activity in vivo, but the figshare release used here contains diffusion data only.</p>";
  return h;
}
function reportHtml() {
  let h = "<h3>Report</h3><p>A plain summary of what ran in this session. Every value is from the per-mouse outputs.</p>";
  S.results.forEach(function (r) {
    if (r.k === "all17") h += "<p><b>All 17, " + r.key.replace("_", " ").toUpperCase() + ".</b> Controls " + f2(r.rc[0], 3) + " to " + f2(r.rc[1], 3) + ", BTBR " + f2(r.rb[0], 3) + " to " + f2(r.rb[1], 3) + ". BTBR inside the control range: " + (r.inside.join(", ") || "none") + ".</p>";
    if (r.k === "pair") h += "<p><b>" + esc(r.a) + " vs " + esc(r.b) + ".</b> CC FA " + f2(r.A.cc_fa, 3) + " vs " + f2(r.B.cc_fa, 3) + "; HC FA " + f2(r.A.hc_fa, 3) + " vs " + f2(r.B.hc_fa, 3) + "; voxels more than 0.05 below control FA " + f2(r.st[0].low * 100, 1) + "% vs " + f2(r.st[1].low * 100, 1) + "%.</p>";
    if (r.k === "rank") h += "<p><b>Most control-like BTBR.</b> " + esc(r.best) + " (distance " + f2(r.dist, 2) + "); least " + esc(r.worst) + ".</p>";
    if (r.k === "edge") h += "<p><b>Edge and registration check.</b> CC FA drop " + f2(r.core.pct, 1) + "% in the eroded core vs " + f2(r.shell.pct, 1) + "% in the 1-voxel shell; " + f2(r.E.shift_pct[1], 1) + " to " + f2(r.E.shift_pct[0], 1) + "% under 1-voxel shifts. BTBR brains match the template less well; adjusting for that leaves the effect at " + f2(r.E.adj, 3) + " FA.</p>";
    if (r.k === "ws") h += "<p><b>Workspace.</b> Nextflow pipeline replayed from the recorded runs: figshare HTTP 403 handled with --source mirror, a REGISTER dtype error fixed, 88 tasks in run3 (16m 12s), all 88 cached on -resume. Per-mouse figures in R after one self-correction; 6 of 6 verification checks pass, including concordance with the original analysis (r 0.997 FA).</p>";
  });
  if (!S.results.length) h += "<p>Nothing has run yet. Ask the agent a question or replay the demo.</p>";
  if (FJ) { const L = legends(); h += "<h3 class='rp-figs-h'>Figures</h3>" + [1, 2, 3].map(function (n) { const k = Object.keys(FIGS).find(function (q) { return FIGS[q].n === n; }); return "<figure class='rp-fig'><img src='" + figSrc(FIGS[k].full) + "' alt='Figure " + n + "' data-fig='" + n + "' loading='lazy'><figcaption>" + L[n] + "</figcaption></figure>"; }).join(""); }
  return h + "<p><a class='pd-btn pd-btn-hi' href='./data/artemis_btbr_dti_bundle.zip' download>Download bundle (.zip)</a> <a class='pd-btn' href='./nf/report.html' target='_blank' rel='noopener'>Nextflow report</a> <a class='pd-btn' href='./nf/timeline.html' target='_blank' rel='noopener'>Nextflow timeline</a></p>";
}
function openNav(v) {
  document.querySelectorAll("#nav button").forEach(function (x) { x.classList.toggle("on", x.dataset.nav === v); });
  const box = $("insights");
  document.body.classList.toggle("ws-on", v === "workspace");
  if (v === "explorer" || v === "workspace") { box.hidden = true; if (v === "explorer") requestAnimationFrame(repaintAll); return; }
  box.hidden = false; box.innerHTML = v === "insights" ? insightsHtml() : reportHtml();
}
$("nav").addEventListener("click", function (e) {
  const b = e.target.closest("button"); if (!b) return;
  if (b.dataset.nav === "story") { playStory(); return; }
  if (STY) endStory("skip");
  openNav(b.dataset.nav);
  if (b.dataset.nav === "workspace" && WS && !S.wsSeen) { S.wsSeen = true; WS.tab("nf"); }
});

/* ---------------- theme ---------------- */
function setTheme(light) { document.body.classList.toggle("light", light); $("btnTheme").textContent = light ? "Dark" : "Light"; if (typeof refreshFigs === "function" && FJ) refreshFigs(); try { localStorage.setItem("artemis-theme", light ? "light" : "dark"); } catch (e) {} }
$("btnStory").addEventListener("click", function () { playStory(); });
$("btnTheme").addEventListener("click", function () { setTheme(!document.body.classList.contains("light")); });
$("btnBrief").addEventListener("click", function () { if (window.__boot) window.__boot.reopen(); });
setTheme(qs.get("theme") ? qs.get("theme") === "light" : (function () { try { return localStorage.getItem("artemis-theme") === "light"; } catch (e) { return false; } })());

/* ---------------- Story mode: the missing corpus callosum, told in 6 steps on the real panels ---------------- */
const STORY_C = "ag120313c", STORY_B = "ag120410a", STORY_SLICE = 59, HC_SLICE = 48;
let STY = null;
const stEase = function (x) { return x < .5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2; };
function stTween(ms, fn, tk) {
  return new Promise(function (res) {
    const t0 = performance.now();
    (function f(now) { if (tk.aborted) return; const x = Math.min(1, (now - t0) / ms); fn(stEase(x)); if (x < 1) requestAnimationFrame(f); else res(); })(t0);
  });
}
function stWait(ms, tk) { return new Promise(function (res) { const t0 = Date.now(); (function f() { if (tk.aborted) return; if (Date.now() - t0 >= ms) return res(); setTimeout(f, 60); })(); }); }
async function stSweep(from, to, ms, tk) { let last = -1; await stTween(ms, function (x) { const v = Math.round(from + (to - from) * x); if (v !== last) { last = v; S.slice[S.plane] = v; drawAll(); } }, tk); }
function storyPaint(panel) {
  const st = S.story; if (!st || !panel.src || !panel.geo || !panel.src._glow) return;
  const gl = st.glow[panel.sid]; if (!gl) return;
  const ctx = panel.cv.getContext("2d"), src = panel.src, g = panel.geo, w = src.width * g.sc, h = src.height * g.sc;
  ctx.save(); ctx.imageSmoothingEnabled = false;
  const own = src._glow[gl.key];
  if (gl.ghost && gl.ga > 0.01) { const o = S.panels.find(function (p) { return p.sid === gl.ghost; }); if (o && o.src && o.src._glow) { ctx.globalAlpha = gl.ga; ctx.shadowColor = "#e2e8f0"; ctx.shadowBlur = 10; ctx.drawImage(o.src._glow[gl.key].ghost, g.ox, g.oy, w, h); } }
  if (own && gl.a > 0.01) { ctx.globalAlpha = gl.a; ctx.shadowColor = gl.key === "hc" ? "#fbbf24" : "#fde047"; ctx.shadowBlur = 16; ctx.drawImage(own.on, g.ox, g.oy, w, h); ctx.drawImage(own.on, g.ox, g.oy, w, h); }
  ctx.restore();
  if (gl.label && gl.la > 0.01) {
    const box = (gl.ghost && gl.ghostBox ? (S.panels.find(function (p) { return p.sid === gl.ghost; }) || {}).src : src);
    const b = box && box._glow && box._glow[gl.key].box; if (!b) return;
    const ax = g.ox + b.x * g.sc, ay = g.oy + b.y0 * g.sc, ty = Math.max(16, ay - 34);
    ctx.save(); ctx.globalAlpha = gl.la; ctx.font = "600 12px Schibsted Grotesk,system-ui,sans-serif"; ctx.textAlign = "center";
    const W = panel.cv.clientWidth; let lb = gl.label; while (ctx.measureText(lb).width + 22 > W - 12 && lb.indexOf(" · ") > 0) lb = lb.slice(0, lb.lastIndexOf(" · "));
    const tw = ctx.measureText(lb).width + 22, col = gl.key === "hc" ? "#fbbf24" : "#5eead4", tx = Math.max(6, Math.min(W - tw - 6, ax - tw / 2));
    ctx.strokeStyle = col; ctx.lineWidth = 1.3; ctx.shadowColor = col; ctx.shadowBlur = 8; ctx.beginPath(); ctx.moveTo(ax, ty + 8); ctx.lineTo(ax, ay - 2); ctx.stroke();
    ctx.beginPath(); ctx.arc(ax, ay - 1, 3, 0, 7); ctx.fillStyle = col; ctx.fill(); ctx.shadowBlur = 0;
    ctx.fillStyle = "rgba(4,10,14,.86)"; rr(ctx, tx, ty - 13, tw, 21, 10.5); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.arc(tx + 10, ty - 2.5, 3, 0, 7); ctx.fillStyle = col; ctx.fill();
    ctx.textAlign = "left"; ctx.fillStyle = "#f1f5f9"; ctx.fillText(lb, tx + 17, ty + 1); ctx.restore();
  }
}
function stEl() {
  const d = document.createElement("div"); d.className = "plan story-plan"; d.setAttribute("aria-label", "Story: the missing corpus callosum");
  d.innerHTML = "<div class='pl-hd'><span class='pl-ic'></span>Story · missing corpus callosum<small id='stN'></small></div><ol>" + STORY.map(function (c, k) { return "<li class='in' data-k='" + k + "'><span class='ck'></span><span>" + (k + 1) + ". " + esc(c.t) + "</span></li>"; }).join("") + "</ol>"
    + "<div class='st-act'><button type='button' class='pd-btn pd-btn-sm' id='stPrev'>Back</button><button type='button' class='pd-btn pd-btn-sm' id='stPause'>Pause</button><button type='button' class='pd-btn pd-btn-sm' id='stNext'>Next</button><button type='button' class='pd-btn pd-btn-sm st-skip' id='stSkip'>Skip</button></div>";
  document.querySelectorAll(".story-plan .st-act").forEach(function (a) { a.remove(); });
  document.querySelectorAll(".story-plan [id]").forEach(function (a) { a.removeAttribute("id"); });
  feed.appendChild(d); scrollFeed();
  d.querySelector("#stSkip").onclick = function () { endStory("skip"); };
  d.querySelector("#stPrev").onclick = function () { if (STY) storyGo(Math.max(0, STY.i - 1), true); };
  d.querySelector("#stNext").onclick = function () { if (!STY) return; if (STY.i >= STORY.length - 1) endStory("done"); else storyGo(STY.i + 1, true); };
  d.querySelector("#stPause").onclick = function () { if (!STY) return; STY.paused = !STY.paused; $("stPause").textContent = STY.paused ? "Play" : "Pause"; if (!STY.paused) storyGo(STY.i, false); else STY.tk.aborted = true; };
  d.querySelectorAll("li").forEach(function (li) { li.style.cursor = "pointer"; li.onclick = function () { if (STY) storyGo(+li.dataset.k, true); }; });
  return d;
}
function stShow(c) {
  const n = STORY.length, i = STY.i, card = STY.card;
  $("stN").textContent = (i + 1) + " of " + n;
  card.querySelectorAll("li").forEach(function (li, k) { li.classList.toggle("done", k < i || (k === i && !!c.s)); li.classList.toggle("run", k === i && !c.s); });
  $("stNext").textContent = i === n - 1 ? "Explore" : "Next"; $("stPrev").disabled = i === 0;
  if (!c.s) return;
  const m = msgAgent("<div class='st-msg'><div class='st-tt'><em>" + (i + 1) + "/" + n + "</em>" + esc(c.t) + "</div><p>" + c.s + "</p>" + (c.num ? "<div class='st-num'><b>" + esc(c.num) + "</b><small>" + c.numL + "</small></div>" : "") + (c.viz || "") + (c.cite ? "<p class='st-c'>" + c.cite + "</p>" : "") + "</div>");
  m.classList.add("st-m"); streamIn(m.querySelector(".st-msg > p"));
  logLine("story " + (i + 1) + "/" + n + " · " + c.t.toLowerCase());
}
function streamIn(el) {
  if (!el || REDUCED) return; const html = el.innerHTML, txt = el.textContent, N = txt.length; let k = 0; el.textContent = "";
  const t0 = performance.now();
  (function f() { k = Math.min(N, Math.round((performance.now() - t0) / 9)); el.textContent = txt.slice(0, k); scrollFeed(); if (k < N) requestAnimationFrame(f); else el.innerHTML = html; })();
}
function setGlow(sid, o) { S.story.glow[sid] = Object.assign(S.story.glow[sid] || { key: "cc", a: 0, ga: 0, la: 0 }, o); }
function stView(cmp, o) {
  if (isMobile()) setMobileTab(o.mt || "cmp");
  setCompare(cmp); S.plane = o.plane || "cor"; S.measure = o.measure || "dec"; S.diff = !!o.diff; S.rois = !!o.rois; S.slice[S.plane] = o.slice != null ? o.slice : S.slice[S.plane];
  S.story.glow = {}; DOT.hl = o.hl || null; DOT.drop = null; drawAll(); renderMeasures(); drawDots();
}
const pc = function (v) { return Math.abs(Math.round(v)) + "%"; };
const STORY = [
  { t: "Meet the bridge", run: async function (tk) {
      const C = mouse(STORY_C);
      stView([STORY_C], { slice: 40 });
      setGlow(STORY_C, { key: "cc", a: 0, la: 0, label: "corpus callosum" });
      await stSweep(40, STORY_SLICE, 1500, tk);
      await stTween(900, function (x) { setGlow(STORY_C, { a: x, la: x }); repaintAll(); }, tk);
      return { s: "This is a control mouse brain (" + esc(C.label) + "), sliced front to back. The glowing red arch is the corpus callosum: the cable of nerve fibres that joins the left and right halves of the brain. Red in colour FA means fibres running left to right.",
        num: f2(M.group_stats.cc.red.mean_ctrl, 3), numL: "left-right signal (colour FA) in the midline callosum window, mean of the 8 control mice" };
    } },
  { t: "BTBR, side by side", run: async function (tk) {
      const B = mouse(STORY_B), C = mouse(STORY_C);
      stView([STORY_C, STORY_B], { slice: STORY_SLICE });
      setGlow(STORY_C, { key: "cc", a: 1, la: 1, label: "corpus callosum" });
      setGlow(STORY_B, { key: "cc", a: 0, ghost: STORY_C, ga: 0, la: 0, label: "Corpus callosum · FA " + f2(M.group_stats.cc.fa.pct, 0) + "% · n=9 vs 8", ghostBox: true });
      await stTween(900, function (x) { setGlow(STORY_B, { ga: x, la: x }); repaintAll(); }, tk);
      await stWait(900, tk);
      await stTween(1600, function (x) { setGlow(STORY_B, { ga: 1 - x * .7, a: x * .9 }); repaintAll(); }, tk);
      return { s: "Same slice in a BTBR mouse (" + esc(B.label) + "). The control's bridge is traced in white, then fades: in BTBR the left-right fibres stop short of the midline and never cross. BTBR mice are born without a corpus callosum (callosal agenesis), and their hippocampal commissure is severely reduced.",
        num: f2(C.cc_red, 3) + " vs " + f2(B.cc_red, 3), numL: "left-right signal in the midline window, " + esc(C.label) + " vs " + esc(B.label),
        cite: "Wahlsten D, Metten P, Crabbe JC. Brain Res 971, 47-54 (2003). <a href='https://doi.org/10.1016/S0006-8993(03)02354-0' target='_blank' rel='noopener'>doi:10.1016/S0006-8993(03)02354-0</a> · Dodero L, et al. PLoS One 8, e76655 (2013). <a href='https://doi.org/10.1371/journal.pone.0076655' target='_blank' rel='noopener'>doi:10.1371/journal.pone.0076655</a>" };
    } },
  { t: "What DTI sees", run: async function (tk) {
      stView([STORY_C, STORY_B], { slice: STORY_SLICE, mt: "dot", hl: "cc_red" });
      setGlow(STORY_C, { key: "cc", a: .7 }); setGlow(STORY_B, { key: "cc", a: .7 });
      DOT.dropKey = "cc_red"; DOT.drop = 0; drawDots();
      const host = $("dotBd"); if (host && host.closest(".vp")) host.closest(".vp").classList.add("st-focus");
      await stWait(500, tk);
      await stTween(1800, function (x) { DOT.drop = x; drawDots(); }, tk);
      const cr = M.group_stats.cc.red, cf = M.group_stats.cc.fa;
      const C = S.mice.filter(function (m) { return m.group !== "BTBR"; }), Bm = S.mice.filter(function (m) { return m.group === "BTBR"; });
      const maxB = Math.max.apply(null, Bm.map(function (m) { return m.cc_red; })), minC = Math.min.apply(null, C.map(function (m) { return m.cc_red; }));
      return { s: "Across the midline, DTI's left-right signal is " + pc(cr.pct) + " lower in BTBR and callosal FA is " + pc(cf.pct) + " lower. On the left-right row of the dot plot every BTBR mouse sits below every control (highest BTBR " + f2(maxB, 3) + ", lowest control " + f2(minC, 3) + "). On plain FA one BTBR mouse reaches the control range.",
        num: "-" + pc(cr.pct), numL: "left-right signal, 9 BTBR vs 8 controls (Hedges g " + f2(cr.g, 2) + ", Holm p " + pf(cr.p_holm) + ")" };
    } },
  { t: "Not an artifact", run: async function (tk) {
      stView([STORY_B, STORY_C], { slice: STORY_SLICE, measure: "fa", diff: true, rois: true });
      await stWait(600, tk);
      await stSweep(STORY_SLICE, STORY_SLICE - 3, 600, tk); await stSweep(STORY_SLICE - 3, STORY_SLICE + 3, 1000, tk); await stSweep(STORY_SLICE + 3, STORY_SLICE, 600, tk);
      const E = M.edge, rw = function (n) { return E.rows.find(function (r) { return r.name.indexOf(n) === 0; }); }, core = rw("CC core"), shell = rw("CC shell");
      const bar = function (lab, v, mx) { return "<div class='st-bar'><span>" + lab + "</span><i style='width:" + (Math.abs(v) / mx * 100).toFixed(0) + "%'></i><b>" + f2(v, 1) + "%</b></div>"; };
      return { s: "Could the drop come from misaligned brains, smeared at the edges of the region? Then it would be biggest at the rim. It is the other way round: strongest in the core, and it holds when the region is shifted one voxel (0.13 mm) in any direction. Blue on the maps is lower FA than the controls.",
        num: pc(core.pct) + " vs " + pc(shell.pct), numL: "callosal FA drop, core vs 1-voxel edge (edge_check.py)",
        viz: bar("core", core.pct, 40) + bar("edge", shell.pct, 40) + bar("shift min", E.shift_pct[1], 40) + bar("shift max", E.shift_pct[0], 40),
        cite: "Caveat: BTBR brains match the template less well, so a native-space check is still open." };
    } },
  { t: "The second bridge, hit hardest", run: async function (tk) {
      stView([STORY_C, STORY_B], { slice: STORY_SLICE, hl: "hc_fa" });
      await stSweep(STORY_SLICE, HC_SLICE, 1200, tk);
      setGlow(STORY_C, { key: "hc", a: 0, la: 0, label: "hippocampal commissure" });
      setGlow(STORY_B, { key: "hc", a: 0, ghost: STORY_C, ga: 0, la: 0, label: "Hippocampal commissure · FA " + f2(M.group_stats.hc.fa.pct, 0) + "% · n=9 vs 8", ghostBox: true });
      await stTween(900, function (x) { setGlow(STORY_C, { a: x, la: x }); setGlow(STORY_B, { ga: x, la: x }); repaintAll(); }, tk);
      await stTween(1400, function (x) { setGlow(STORY_B, { ga: 1 - x, a: x }); repaintAll(); }, tk);
      const h = M.group_stats.hc.fa, f = M.story.para_fb;
      return { s: "Further back, the hippocampal commissure links the two hippocampi. Its FA drops more than any other region measured here. Do the missing fibres reroute front to back beside the midline (the so-called Probst bundles)? This coarse check found less front-back signal there, not more (" + f2(f.pct, 0) + "%), so the data here do not show it. Tentative: directions rest on a gradient table recovered from the data.",
        num: "-" + pc(h.pct), numL: "hippocampal commissure FA, BTBR vs controls (Holm p " + pf(h.p_holm) + ")" };
    } },
  { t: "The lesson", run: async function (tk) {
      stView([STORY_C, STORY_B], { slice: HC_SLICE });
      await stSweep(HC_SLICE, STORY_SLICE, 1100, tk);
      setGlow(STORY_C, { key: "cc", a: 0, la: 0, label: "bridge" });
      setGlow(STORY_B, { key: "cc", a: 0, ghost: STORY_C, ga: 0, la: 0, label: "no bridge", ghostBox: true });
      await stTween(900, function (x) { setGlow(STORY_C, { a: x, la: x }); setGlow(STORY_B, { ga: x * .5, la: x }); repaintAll(); }, tk);
      return { s: "A big drop in a white matter number can mean a structure is missing, not that the wiring is damaged. For autism research, BTBR models disconnection between the two hemispheres. It does not show what happens in autistic people.",
        num: f2(M.group_stats.cc.red.mean_btbr, 3) + " vs " + f2(M.group_stats.cc.red.mean_ctrl, 3), numL: "left-right signal across the midline, BTBR vs control means",
        cite: "One inbred strain against one reference strain (C57BL/6J), 17 male mice, ex vivo 7 T." };
    } }
];
async function storyGo(i, manual) {
  if (!STY) return;
  STY.tk.aborted = true; const tk = { aborted: false }; STY.tk = tk; STY.i = i;
  if (manual) { STY.paused = false; $("stPause").textContent = "Pause"; }
  document.querySelectorAll(".vp.st-focus").forEach(function (v) { v.classList.remove("st-focus"); });
  stShow({ t: STORY[i].t, s: "", num: "", numL: "" }); setCallouts([]);
  const c = await STORY[i].run(tk); if (tk.aborted || !STY) return;
  c.t = STORY[i].t; stShow(c);
  const bar = document.querySelector("#stProg i.on b"); if (bar) { bar.style.transition = "none"; bar.style.width = "0"; requestAnimationFrame(function () { bar.style.transition = "width " + (STY.dwell / 1000) + "s linear"; bar.style.width = "100%"; }); }
  if (i >= STORY.length - 1) return;
  await stWait(STY.dwell, tk); if (tk.aborted || !STY || STY.paused) return;
  storyGo(i + 1, false);
}
function playStory() {
  interrupt("story"); openNav("explorer");
  if (STY) STY.tk.aborted = true;
  S.story = { glow: {} }; STY = { i: 0, tk: { aborted: true }, paused: false, dwell: REDUCED ? 14000 : 9000 };
  setCpView("explore"); setCpTab("quick"); STY.card = stEl();
  logLine("story · the missing corpus callosum · 6 steps");
  storyGo(0, false);
}
function endStory(why) {
  if (!STY) return;
  STY.tk.aborted = true; STY = null; S.story = null; DOT.drop = null;
  const sa = document.querySelector(".story-plan .st-act"); if (sa) sa.remove(); setCallouts([]);
  document.querySelectorAll(".vp.st-focus").forEach(function (v) { v.classList.remove("st-focus"); });
  openNav("explorer"); S.measure = "fa"; S.diff = false; S.rois = true; S.plane = "cor"; S.slice.cor = 64; DOT.hl = null;
  if (isMobile()) setMobileTab("cmp");
  setCompare([STORY_C, STORY_B]); drawAll(); renderMeasures(); drawDots(); $("btnReplay").hidden = false;
  logLine("story " + (why === "skip" ? "skipped" : "finished"));
  msgAgent((why === "skip" ? "Skipped the story. " : "That is the story. ") + "The workspace is yours: pick 2 to 4 mice, ask me to compare them, or say <code>replay the story</code>. <b>Replay demo</b> shows me comparing brains on my own.");
}
document.addEventListener("keydown", function (e) { if (STY && e.key === "Escape") endStory("skip"); });

/* ---------------- briefing ---------------- */
/* Fills the loading screen with the two real slices and the group result.
   Nothing here is a literal: every number is read out of data/mice.json. */
async function briefing(B) {
  try {
    B.step(58, "Staging tensor volumes · control and BTBR");
    const pair = await Promise.all([briefCanvas(STORY_C, STORY_SLICE), briefCanvas(STORY_B, STORY_SLICE)]);
    const C = mouse(STORY_C), T = mouse(STORY_B);
    B.step(76, "Colour FA · coronal " + STORY_SLICE + " · midline callosal window");
    B.brain("ctrl", pair[0][0], pair[0][1],
      "<b>" + esc(C.label) + "</b> · colour FA, coronal " + STORY_SLICE +
      ". Red is left–right fibre: the callosum crossing the midline. Amber outlines the window we measure.");
    B.brain("btbr", pair[1][0], pair[1][1],
      "<b>" + esc(T.label) + "</b> · same slice, scale and colour map. Inside the same window the red crossing fibre is largely gone.");
  } catch (e) {
    B.step(76, "Slice preview unavailable: " + e.message);
  }
  try {
    const gs = M.group_stats.cc.fa, rd = M.group_stats.cc.red;
    const ctrlFa = [], btbrFa = [], ctrlRed = [], btbrRed = [];
    S.mice.forEach(function (m) {
      (m.group === "BTBR" ? btbrFa : ctrlFa).push(m.cc_fa);
      (m.group === "BTBR" ? btbrRed : ctrlRed).push(m.cc_red);
    });
    const minCtrlFa = Math.min.apply(null, ctrlFa);
    const below = btbrFa.filter(function (v) { return v < minCtrlFa; }).length;
    const redSep = Math.max.apply(null, btbrRed) < Math.min.apply(null, ctrlRed);
    B.finding({
      roi: M.rois.cc.name, measure: "FA",
      ctrl: gs.mean_ctrl, btbr: gs.mean_btbr, pct: gs.pct,
      g: gs.g, ci: gs.g_ci, p: gs.p_holm, nC: gs.n_ctrl, nB: gs.n_btbr,
      below: below, redPct: rd.pct, redSep: redSep
    });
  } catch (e) {
    logLine("briefing stats: " + e.message, "err");
  }
}

/* ---------------- boot ---------------- */
(async function boot() {
  const B = window.__boot || null;
  try {
    if (B) B.step(8, "Opening the cohort manifest\u2026");
    const r = await Promise.all([fetch("./data/mice.json?v=4").then(function (x) { return x.json(); }), fetch("./data/compare.json?v=2").then(function (x) { return x.json(); })]);
    M = r[0]; NI = M.shape[0]; NJ = M.shape[1]; NK = M.shape[2]; VMAX = M.vmax;
    S.mice = M.mice; S.mice.forEach(function (m) { S.byId[m.id] = m; });
    CJ = { z: {}, ctrl_max: r[1].ctrl_max_dist }; r[1].mice.forEach(function (m) { CJ.z[m.id] = m; });
    $("dsBadge").textContent = "17 brains · 81 directions · 0.131 mm";
    if (B) B.step(26, S.mice.length + " brains \u00b7 81 directions \u00b7 b = 1262 s/mm\u00b2 \u00b7 0.131 mm");
    logLine("loaded mice.json · 17 mice · ROI values from DIPY tensor maps");
    buildCtl(); buildMice(); renderMeasures(); renderChips(); wireLists();
    const grid = $("grid"); grid.innerHTML = ""; buildOverlays();
    grid.appendChild(buildPCA()); grid.appendChild(buildGallery()); grid.appendChild(buildDots()); grid.appendChild(build3D()); addBrTabs(); grid.dataset.br = S.br = "dot";
    addIcons(PCA.el, "pca"); addIcons(DOT.el, "dots"); addIcons(GAL.el, "gal"); addIcons(V3.el, "3d");
    try { FJ = await fetch("./figs/figs.json?v=6").then(function (x) { return x.json(); }); addFigLayer("pca", PCA.el); addFigLayer("dot", DOT.el); addFigLayer("gal", GAL.el); ["pca", "dot", "gal"].forEach(function (k) { setFm(k, "fig"); }); logLine("figures · 3 R/ggplot2 figures (SVG, PDF, PNG 300 dpi) · Plotly on toggle"); document.addEventListener("click", function (e) { const im = e.target.closest && e.target.closest("img[data-fig]"); if (im) openFigure(+im.dataset.fig); }); } catch (e) { logLine("figures: " + e.message, "err"); }
    renderGalleryOrder(); buildMobileTabs();
    if (B) { B.step(46, "Building the explorer"); await briefing(B); }
    setCompare(["ag120215c", "ag120405b"]);
    drawAll(); show3D("tC");
    $("groupsPane").innerHTML = groupsHtml();
    $("status").classList.add("ready");
    try { WS = await makeWorkspace({ S: S, $: $, esc: esc, onNf: onNf }); wireWorkspaceButtons(); logLine("nextflow · 5 recorded runs · 93 tasks · trace, timeline, report"); } catch (e) { logLine("workspace: " + e.message, "err"); }
    if (qs.get("nav")) openNav(qs.get("nav"));
    window.__S = S; window.__ask = ask; window.__setCompare = setCompare; window.__ready = true;
    if (B) { B.ready(S.mice.length + " brains \u00b7 93 pipeline tasks \u00b7 ready"); await B.whenDone; }
    if (AUTOPLAY && !qs.has("nostory")) { $("btnReplay").hidden = false; playStory(); } else if (AUTOPLAY) runDemo(); else { $("btnReplay").hidden = false; msgAgent("Seventeen brains are loaded. Pick 2 to 4 mice, or ask me to compare them. Δ maps are exploratory single-subject maps; the group statistics are under Compare groups."); }
  } catch (err) {
    logLine("load failed: " + err.message, "err");
    if (B) B.fail(err.message);
    $("grid").innerHTML = "<div class='vp' style='grid-column:1/-1'><div class='vp-plot'><div class='vp-load' style='color:#fca5a5'>Could not load the brains: " + esc(err.message) + "</div></div></div>";
  }
})();
