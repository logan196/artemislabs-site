/* Artemis Biolabs premium layer: disease-in-motion scenes.
   Canvas 2D, rendered only while on screen, DPR capped at 2, reduced motion = static final frame.
   Every quantity comes from the scene's JSON block, which is copied from the portal's own results. */
(function () {
  "use strict";
  var W = window, D = document, AP = W.ArtemisPremium || {};
  var reduced = !!AP.reduced;
  function clamp(x, a, b) { return x < a ? a : x > b ? b : x; }
  function eo3(x) { x = clamp(x, 0, 1); return 1 - Math.pow(1 - x, 3); }
  function eio(x) { x = clamp(x, 0, 1); return x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; }
  function rng(seed) { var a = seed >>> 0; return function () { a = (a + 0x6D2B79F5) >>> 0; var t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  function noiseFn(seed) { var r = rng(seed), w = []; for (var i = 0; i < 5; i++) w.push([r() * 6 - 3, r() * 6 - 3, r() * 6.283]); return function (x, y) { var s = 0; w.forEach(function (k) { s += Math.sin(k[0] * x + k[1] * y + k[2]); }); return s / 5; }; }
  function hexA(c) { return [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)]; }
  function mix(a, b, k) { a = hexA(a); b = hexA(b); return "rgb(" + [0, 1, 2].map(function (i) { return Math.round(a[i] + (b[i] - a[i]) * k); }).join(",") + ")"; }
  function hexGrid(x0, y0, x1, y1, s, keep) { var out = [], row = 0; for (var y = y0; y <= y1; y += s * 0.866, row++) for (var x = x0 + (row % 2 ? s / 2 : 0); x <= x1; x += s) if (keep(x, y)) out.push({ x: x, y: y }); return out; }
  var HIT = D.createElement("canvas").getContext("2d");
  function inP(p, x, y) { return HIT.isPointInPath(p, x, y); }
  var sprites = {};
  function glow(col, r) {
    var k = col + r; if (sprites[k]) return sprites[k];
    var c = D.createElement("canvas"), n = Math.ceil(r * 2 * 2); c.width = c.height = n; var g = c.getContext("2d");
    var gr = g.createRadialGradient(n / 2, n / 2, 0, n / 2, n / 2, n / 2); var a = hexA(col);
    gr.addColorStop(0, "rgba(" + a + ",.55)"); gr.addColorStop(0.35, "rgba(" + a + ",.22)"); gr.addColorStop(1, "rgba(" + a + ",0)");
    g.fillStyle = gr; g.fillRect(0, 0, n, n); return (sprites[k] = c);
  }
  function dots(ctx, list, r, col) { if (!list.length) return; ctx.fillStyle = col; ctx.beginPath(); list.forEach(function (p) { var rr = p.r || r; ctx.moveTo(p.x + rr, p.y); ctx.arc(p.x, p.y, rr, 0, 6.2832); }); ctx.fill(); }
  function label(ctx, txt, x, y, opt) { opt = opt || {}; ctx.font = (opt.weight || 600) + " " + (opt.size || 10.5) + "px 'JetBrains Mono',ui-monospace,monospace"; ctx.fillStyle = opt.color || "#66737a"; ctx.textAlign = opt.align || "left"; ctx.textBaseline = opt.base || "alphabetic"; ctx.fillText(opt.upper === false ? txt : txt.toUpperCase(), x, y); }
  function bez(p0, p1, p2, p3, n) { var o = []; for (var i = 0; i <= n; i++) { var t = i / n, u = 1 - t; o.push([u * u * u * p0[0] + 3 * u * u * t * p1[0] + 3 * u * t * t * p2[0] + t * t * t * p3[0], u * u * u * p0[1] + 3 * u * u * t * p1[1] + 3 * u * t * t * p2[1] + t * t * t * p3[1]]); } return o; }
  function distPoly(poly, x, y) { var best = 1e9; for (var i = 0; i < poly.length - 1; i++) { var a = poly[i], b = poly[i + 1], dx = b[0] - a[0], dy = b[1] - a[1], L = dx * dx + dy * dy, t = L ? clamp(((x - a[0]) * dx + (y - a[1]) * dy) / L, 0, 1) : 0, ex = a[0] + t * dx - x, ey = a[1] + t * dy - y, d = Math.sqrt(ex * ex + ey * ey); if (d < best) best = d; } return best; }
  function smoothPath(pts) { var p = new Path2D(), n = pts.length; var m = function (i) { var a = pts[i % n], b = pts[(i + 1) % n]; return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; }; var s = m(n - 1); p.moveTo(s[0], s[1]); for (var i = 0; i < n; i++) { var e = m(i); p.quadraticCurveTo(pts[i][0], pts[i][1], e[0], e[1]); } p.closePath(); return p; }
  function rankBy(list, key) { var s = list.slice().sort(function (a, b) { return a[key] - b[key]; }); s.forEach(function (p, i) { p.rank = (i + 0.5) / s.length; }); }

  var SCENES = {};

  /* ===== Gate: spinal cord cross-section, reactive glial-immune zone spreading ===== */
  SCENES.cord = function (C) {
    var spots = [], cx, cy, rx, ry, s, gm, outline, from = 0, to = C.fracs[0], tMode = 0, cur = 0;
    var COL = { wm: "#d5dfe2", gm: "#a9bfcb", canal: "#7d97a5", react: "#c98a2e", core: "#b5485d" };
    return {
      layout: function (w, h) {
        cx = w / 2; cy = h * 0.5; ry = Math.min(h * 0.40, w * 0.30); rx = ry * 1.28; s = Math.max(6, rx / 27);
        var G = [[-.36, -.80], [-.26, -.82], [-.14, -.40], [-.07, -.18], [.07, -.18], [.14, -.40], [.26, -.82], [.36, -.80], [.27, -.30], [.30, -.05], [.50, .10], [.62, .35], [.58, .58], [.38, .62], [.18, .42], [.08, .26], [-.08, .26], [-.18, .42], [-.38, .62], [-.58, .58], [-.62, .35], [-.50, .10], [-.30, -.05], [-.27, -.30]];
        gm = smoothPath(G.map(function (p) { return [cx + p[0] * rx, cy + p[1] * ry]; }));
        outline = new Path2D(); outline.ellipse(cx, cy, rx, ry, 0, 0, 6.2832);
        var N = noiseFn(7), R = rng(11), seeds = [[-.48, .42], [.48, .42], [-.70, -.05], [.70, -.05], [-.32, .84], [.32, .84]];
        spots = hexGrid(cx - rx, cy - ry, cx + rx, cy + ry, s, function (x, y) { var u = (x - cx) / rx, v = (y - cy) / ry; if (u * u + v * v > 0.97) return false; if (Math.abs(u) < 0.035 && v > 0.74) return false; return true; });
        spots.forEach(function (p) {
          var u = (p.x - cx) / rx, v = (p.y - cy) / ry;
          p.t = Math.hypot(u, (v - .04) * ry / rx) < 0.05 ? "canal" : inP(gm, p.x, p.y) ? "gm" : "wm";
          var d = 9; seeds.forEach(function (q) { d = Math.min(d, Math.hypot(u - q[0], v - q[1])); });
          p.score = d + 0.16 * N(u * 2.2, v * 2.2) + 0.05 * R();
        });
        rankBy(spots, "score");
      },
      mode: function (i, t) { from = cur; to = C.fracs[i]; tMode = t; },
      draw: function (ctx, w, h, t) {
        var k = reduced ? 1 : eio((t - tMode) / 1.5); cur = from + (to - from) * k;
        ctx.fillStyle = "#fbfaf6"; ctx.fill(outline);
        ctx.save(); ctx.fillStyle = "rgba(169,191,203,.16)"; ctx.fill(gm); ctx.restore();
        var g = { wm: [], gm: [], canal: [], react: [], core: [] }, front = [];
        spots.forEach(function (p) {
          if (p.rank < cur) { (p.rank < cur * 0.45 ? g.core : g.react).push(p); if (p.rank > cur - 0.03) front.push(p); }
          else g[p.t].push(p);
        });
        var r = s * 0.36;
        ["wm", "gm", "canal", "react", "core"].forEach(function (key) { dots(ctx, g[key], r, COL[key]); });
        if (!reduced && k < 1) { var sp = glow("#c98a2e", s * 1.4); front.forEach(function (p) { ctx.drawImage(sp, p.x - s * 1.4, p.y - s * 1.4); }); }
        ctx.lineWidth = 1.2; ctx.strokeStyle = "rgba(11,31,42,.35)"; ctx.stroke(outline);
        ctx.setLineDash([3, 4]); ctx.strokeStyle = "rgba(11,31,42,.22)"; ctx.stroke(gm); ctx.setLineDash([]);
        label(ctx, "Dorsal", cx, cy - ry - 10, { align: "center" }); label(ctx, "Ventral", cx, cy + ry + 20, { align: "center" });
        label(ctx, "Reactive zone", 18, 26, { color: "#33424a" });
        ctx.font = "500 30px 'Source Serif 4',Georgia,serif"; ctx.fillStyle = "#0b1f2a"; ctx.textAlign = "left"; ctx.fillText((cur * 100).toFixed(1) + "%", 18, 60);
        label(ctx, "of spots, donor median", 18, 78, { size: 9.5 });
        /* mini bars, one per group */
        var bx = w - 18 - 3 * 46, by = h - 22;
        C.fracs.forEach(function (f, i) { var x = bx + i * 46, hh = f * 150 * Math.min(1, h / 420); ctx.fillStyle = Math.abs(f - to) < 1e-6 ? "#c98a2e" : "#d9d3c7"; ctx.fillRect(x, by - hh, 30, hh); label(ctx, C.short[i], x + 15, by + 13, { align: "center", size: 9 }); });
      }
    };
  };

  /* ===== Xie: sagittal brain, glial hotspots migrating into fiber tracts with age ===== */
  SCENES.brain = function (C) {
    var spots = [], parts = [], ox, oy, S, s, path, tMode = 0, regionSpots = {}, plan = [];
    var REG = C.regions; /* [{key,label,enrich:[p21,adult,aged],tint}] */
    function P(u, v) { return [ox + u * S, oy + v * S]; }
    return {
      layout: function (w, h) {
        S = Math.min(w * 0.9, (h - 30) / 0.62); ox = (w - S) / 2; oy = (h - S * 0.62) / 2 + 6;
        var segs = [[[.04, .40], [.02, .30], [.08, .24], [.15, .25]], [[.15, .25], [.20, .13], [.36, .05], [.55, .06]], [[.55, .06], [.68, .07], [.76, .12], [.79, .19]], [[.79, .19], [.86, .15], [.96, .22], [.97, .34]], [[.97, .34], [.98, .46], [.92, .54], [.84, .55]], [[.84, .55], [.78, .58], [.70, .60], [.62, .58]], [[.62, .58], [.50, .57], [.40, .58], [.30, .53]], [[.30, .53], [.22, .50], [.16, .46], [.12, .44]], [[.12, .44], [.09, .46], [.05, .45], [.04, .40]]];
        path = new Path2D(); var a = P(.04, .40); path.moveTo(a[0], a[1]);
        segs.forEach(function (g) { var b = P(g[1][0], g[1][1]), c = P(g[2][0], g[2][1]), d = P(g[3][0], g[3][1]); path.bezierCurveTo(b[0], b[1], c[0], c[1], d[0], d[1]); });
        path.closePath();
        var curves = {
          tracts: { poly: bez(P(.33, .29), P(.42, .36), P(.50, .48), P(.68, .54), 24), hw: .024 * S },
          cc: { poly: bez(P(.28, .28), P(.40, .16), P(.55, .15), P(.63, .24), 24), hw: .016 * S },
          strata: { poly: bez(P(.60, .29), P(.71, .30), P(.73, .40), P(.66, .47), 24), hw: .013 * S }
        };
        s = S / 72;
        spots = hexGrid(ox, oy, ox + S, oy + S * 0.62, s, function (x, y) { return inP(path, x, y); });
        var R = rng(5);
        spots.forEach(function (p) {
          p.reg = "other";
          for (var k = 0; k < 6; k++) { var an = k * 1.0472; if (!inP(path, p.x + Math.cos(an) * s * 1.05, p.y + Math.sin(an) * s * 1.05)) { p.reg = "surface"; break; } }
          if (p.reg === "other") for (var key in curves) if (distPoly(curves[key].poly, p.x, p.y) < curves[key].hw) { p.reg = key; break; }
          p.pri = R();
        });
        regionSpots = {}; spots.forEach(function (p) { (regionSpots[p.reg] = regionSpots[p.reg] || []).push(p); });
        Object.keys(regionSpots).forEach(function (k) { regionSpots[k].sort(function (a, b) { return a.pri - b.pri; }); });
        parts = []; this._curves = curves;
        this.mode(this._m || 0, 0, true);
      },
      mode: function (i, t, instant) {
        this._m = i; tMode = t;
        var Hn = Math.round(spots.length * C.hotFrac), want = [], used = 0;
        REG.forEach(function (r) { var list = regionSpots[r.key] || [], n = Math.min(list.length, Math.round(r.enrich[i] * C.hotFrac * list.length)); used += n; want = want.concat(list.slice(0, n)); });
        var other = regionSpots.other || [], nO = Math.max(0, Math.min(other.length, Hn - used));
        for (var j = 0; j < nO; j++) want.push(other[Math.floor((j + 0.5) * other.length / nO)]);
        plan = want;
        /* match particles to targets: nearest free particle */
        var free = parts.slice(), next = [];
        want.forEach(function (q) {
          var bi = -1, bd = 1e18; for (var k = 0; k < free.length; k++) { var d = (free[k].x - q.x) * (free[k].x - q.x) + (free[k].y - q.y) * (free[k].y - q.y); if (d < bd) { bd = d; bi = k; } }
          var p = bi >= 0 ? free.splice(bi, 1)[0] : { x: q.x, y: q.y, a: 0 };
          p.fx = p.x; p.fy = p.y; p.fa = p.a; p.tx = q.x; p.ty = q.y; p.ta = 1; p.dl = Math.random() * 0.5; p.bend = (Math.random() - .5) * 0.5; next.push(p);
        });
        free.forEach(function (p) { p.fx = p.x; p.fy = p.y; p.fa = p.a; p.tx = p.x; p.ty = p.y; p.ta = 0; p.dl = Math.random() * 0.3; p.bend = 0; next.push(p); });
        parts = next;
        if (instant) parts.forEach(function (p) { p.x = p.tx; p.y = p.ty; p.a = p.ta; p.fx = p.x; p.fy = p.y; p.fa = p.a; });
        this.counts = { total: want.length, spots: spots.length };
      },
      draw: function (ctx, w, h, t) {
        ctx.fillStyle = "#fbfaf6"; ctx.fill(path);
        var groups = {}; spots.forEach(function (p) { (groups[p.reg] = groups[p.reg] || []).push(p); });
        var tint = { other: "#dde3e2", surface: "#cbd7d6" }; REG.forEach(function (r) { tint[r.key] = r.tint; });
        Object.keys(groups).forEach(function (k) { dots(ctx, groups[k], s * 0.34, tint[k] || "#dde3e2"); });
        ctx.lineWidth = 1.2; ctx.strokeStyle = "rgba(11,31,42,.35)"; ctx.stroke(path);
        var sp = glow("#c98a2e", s * 1.35);
        parts.forEach(function (p) {
          var k = reduced ? 1 : eio((t - tMode - p.dl) / 1.6), mx = (p.fx + p.tx) / 2 - (p.ty - p.fy) * p.bend, my = (p.fy + p.ty) / 2 + (p.tx - p.fx) * p.bend, u = 1 - k;
          p.x = u * u * p.fx + 2 * u * k * mx + k * k * p.tx; p.y = u * u * p.fy + 2 * u * k * my + k * k * p.ty; p.a = p.fa + (p.ta - p.fa) * k;
          if (p.a <= 0.01) return;
          ctx.globalAlpha = p.a * 0.8; ctx.drawImage(sp, p.x - s * 1.35, p.y - s * 1.35); ctx.globalAlpha = p.a;
          ctx.fillStyle = "#c98a2e"; ctx.beginPath(); ctx.arc(p.x, p.y, s * 0.42, 0, 6.2832); ctx.fill(); ctx.globalAlpha = 1;
        });
        /* region labels with leader lines */
        var L = this._curves, lab = [["tracts", "Fiber tracts", L.tracts.poly[20], [0, 1]], ["cc", "Corpus callosum", L.cc.poly[10], [0, -1]], ["strata", "Hippocampal strata", L.strata.poly[22], [1, 0.4]]];
        ctx.strokeStyle = "rgba(11,31,42,.35)"; ctx.lineWidth = 1;
        lab.forEach(function (l) { var p = l[2], ex = p[0] + l[3][0] * S * 0.07, ey = p[1] + l[3][1] * S * 0.07; ctx.beginPath(); ctx.moveTo(p[0], p[1]); ctx.lineTo(ex, ey); ctx.stroke(); label(ctx, l[1], ex + (l[3][0] > 0 ? 4 : 0), ey + (l[3][1] < 0 ? -4 : 12), { align: l[3][0] > 0 ? "left" : "center", color: "#33424a", size: 9.5 }); });
        label(ctx, "Brain surface", ox + S * 0.30, oy + S * 0.035, { color: "#33424a", size: 9.5, align: "center" });
        label(ctx, C.ages[this._m], 18, 26, { color: "#33424a" });
        ctx.font = "500 30px 'Source Serif 4',Georgia,serif"; ctx.fillStyle = "#0b1f2a"; ctx.textAlign = "left"; ctx.fillText(C.tractLabel[this._m], 18, 60);
        label(ctx, "hotspot enrichment, fiber tracts", 18, 78, { size: 9.5 });
      }
    };
  };

  /* ===== Li: heart chambers, Tnni1 to Tnni3 switching by stage ===== */
  SCENES.heart = function (C) {
    var spots = [], ox, oy, S, s, atria, vent, tMode = 0, prev = 0, cur = 0;
    var FET = "#ecd3b4", ADU = "#1f6f78";
    return {
      layout: function (w, h) {
        var side = 140; S = Math.min((w - side) * 0.92, h * 0.86); ox = (w - side - S) / 2 + 6; oy = (h - S) / 2 + 4;
        function P(u, v) { return [ox + u * S, oy + v * S]; }
        atria = new Path2D(); var a1 = P(.32, .27), a2 = P(.68, .26);
        atria.ellipse(a1[0], a1[1], .17 * S, .135 * S, -0.2, 0, 6.2832); atria.moveTo(a2[0] + .16 * S, a2[1]); atria.ellipse(a2[0], a2[1], .16 * S, .125 * S, 0.2, 0, 6.2832);
        vent = new Path2D(); var pts = [[.16, .44], [.14, .62], [.32, .82], [.52, .96], [.70, .80], [.86, .62], [.84, .44], [.80, .36], [.62, .36], [.50, .40], [.38, .35], [.20, .36], [.16, .44]];
        var q = pts.map(function (p) { return P(p[0], p[1]); }); vent.moveTo(q[0][0], q[0][1]);
        for (var i = 1; i + 2 < q.length; i += 3) vent.bezierCurveTo(q[i][0], q[i][1], q[i + 1][0], q[i + 1][1], q[i + 2][0], q[i + 2][1]);
        vent.closePath(); this._sept = [P(.50, .40), P(.53, .90)]; this._vessels = [P(.47, .02), P(.55, .17)];
        s = S / 46; var N = noiseFn(3), R = rng(9);
        spots = hexGrid(ox, oy, ox + S, oy + S, s, function (x, y) { return inP(atria, x, y) || inP(vent, x, y); });
        spots.forEach(function (p) { p.ch = inP(vent, p.x, p.y) ? "v" : "a"; p.score = 0.55 * R() + 0.45 * (N((p.x - ox) / S * 4, (p.y - oy) / S * 4) + 1) / 2; p.dl = R() * 0.6; });
        rankBy(spots.filter(function (p) { return p.ch === "a"; }), "score"); rankBy(spots.filter(function (p) { return p.ch === "v"; }), "score");
      },
      mode: function (i, t) { prev = cur; cur = i; tMode = t; },
      draw: function (ctx, w, h, t) {
        var st = C.stages, A = st[cur].a, V = st[cur].v, Ap = st[prev].a, Vp = st[prev].v;
        var grow = 0.84 + 0.16 * (cur / (st.length - 1)), beat = reduced ? 1 : 1 + 0.012 * Math.pow(Math.max(0, Math.sin(t * 6.2)), 6);
        var pcx = ox + S / 2, pcy = oy + S / 2;
        ctx.save(); ctx.translate(pcx, pcy); ctx.scale(grow * beat, grow * beat); ctx.translate(-pcx, -pcy);
        ctx.fillStyle = "#fbfaf6"; ctx.fill(atria); ctx.fill(vent);
        var adult = [], fetal = [], trans = [];
        spots.forEach(function (p) {
          var sh = p.ch === "a" ? A : V, shp = p.ch === "a" ? Ap : Vp, on = p.rank < sh, was = p.rank < shp;
          if (on === was || reduced) (on ? adult : fetal).push(p);
          else { var k = eio((t - tMode - p.dl) / 0.9); trans.push({ x: p.x, y: p.y, c: on ? mix(FET, ADU, k) : mix(ADU, FET, k) }); }
        });
        var r = s * 0.38; dots(ctx, fetal, r, FET); dots(ctx, adult, r, ADU);
        trans.forEach(function (p) { ctx.fillStyle = p.c; ctx.beginPath(); ctx.arc(p.x, p.y, r * 1.15, 0, 6.2832); ctx.fill(); });
        ctx.lineWidth = 1.3 / grow; ctx.strokeStyle = "rgba(11,31,42,.38)"; ctx.stroke(atria); ctx.stroke(vent);
        ctx.setLineDash([3, 4]); ctx.beginPath(); ctx.moveTo(this._sept[0][0], this._sept[0][1]); ctx.lineTo(this._sept[1][0], this._sept[1][1]); ctx.stroke(); ctx.setLineDash([]);
        label(ctx, "Atria", ox + S * 0.08, oy + S * 0.09, { color: "#33424a", size: 9.5 }); label(ctx, "Ventricle", ox + S * 0.10, oy + S * 0.80, { color: "#33424a", size: 9.5, align: "center" });
        ctx.restore();
        /* thermometers */
        var bx = w - 118, top = oy + 34, bh = S * 0.62;
        label(ctx, "Stage", 18, 26, { color: "#33424a" }); ctx.font = "500 30px 'Source Serif 4',Georgia,serif"; ctx.fillStyle = "#0b1f2a"; ctx.textAlign = "left"; ctx.fillText(C.stageLabels[cur], 18, 60);
        label(ctx, "Tnni3 share", bx - 4, top - 14, { size: 9.5 });
        [["Atria", Ap, A], ["Ventricle", Vp, V]].forEach(function (b, i) {
          var x = bx + i * 54, k = reduced ? 1 : eio((t - tMode) / 1.2), val = b[1] + (b[2] - b[1]) * k;
          ctx.fillStyle = "#efeadf"; ctx.fillRect(x, top, 24, bh); ctx.fillStyle = ADU; ctx.fillRect(x, top + bh * (1 - val), 24, bh * val);
          ctx.font = "500 17px 'Source Serif 4',Georgia,serif"; ctx.fillStyle = "#0b1f2a"; ctx.textAlign = "center"; ctx.fillText(val.toFixed(2), x + 12, top + bh + 22);
          label(ctx, b[0], x + 12, top + bh + 38, { align: "center", size: 9 });
        });
      }
    };
  };

  /* ===== Garza: wound closing, then germ-like follicle buds with Wif1+ fibroblasts ===== */
  SCENES.wound = function (C) {
    var lanes = [], w0, h0, LOOP = 9.5;
    function buildLane(y0, lh, w, share, wif, seed) {
      var R = rng(seed), L = { y0: y0, lh: lh, cells: [], derm: [], buds: [], wif: [] };
      var surf = y0 + lh * 0.30, eT = lh * 0.15, r = Math.max(2.2, eT / 6.2), wl = w * 0.30, wr = w * 0.70, mid = (wl + wr) / 2, half = (wr - wl) / 2;
      L.surf = surf; L.eT = eT; L.r = r; L.wl = wl; L.wr = wr;
      for (var row = 0; row < 3; row++) for (var x = 14 + (row % 2) * r; x < w - 14; x += r * 2.05) {
        var y = surf + r + row * r * 1.9, inW = x > wl && x < wr, d = inW ? 1 - Math.abs(x - mid) / half : 0;
        L.cells.push({ x: x, y: y, row: row, d: d, inW: inW, ex: x < mid ? wl : wr });
      }
      var dTop = surf + eT + r, dBot = y0 + lh - 6, sp = r * 1.62;
      for (var yy = dTop; yy < dBot; yy += sp * 0.9) for (var xx = 14; xx < w - 14; xx += sp) { var jx = xx + (R() - .5) * sp * .6, jy = yy + (R() - .5) * sp * .6; L.derm.push({ x: jx, y: jy, bed: jx > wl && jx < wr, mac: R() < 0.08 }); }
      var bed = L.derm.filter(function (c) { return c.bed; }); L.nBed = bed.length;
      L.nGerm = Math.round(share * L.nBed); L.nWif = Math.round(wif * L.nBed);
      var nb = Math.max(1, Math.round(L.nGerm / 5)), per = [], left = L.nGerm;
      for (var b = 0; b < nb; b++) { var k = Math.round(left / (nb - b)); per.push(k); left -= k; }
      per.forEach(function (k, b) { L.buds.push({ x: wl + half * 2 * (b + 0.5) / nb + (R() - .5) * r * 2, n: k, dl: R() * 0.5 }); });
      /* Wif1+ fibroblasts: chosen from bed cells nearest the buds, they gather under each bud tip */
      var pool = bed.slice().sort(function (a, b2) { return a.y - b2.y; }).slice(0, Math.max(L.nWif * 3, 1));
      for (var i = 0; i < L.nWif; i++) { var c = pool[Math.floor(R() * pool.length)]; L.wif.push({ hx: c.x, hy: c.y, bud: i % nb, slot: Math.floor(i / nb) }); }
      return L;
    }
    return {
      layout: function (w, h) { w0 = w; h0 = h; var lh = (h - 18) / 2; lanes = [buildLane(6, lh, w, C.germ[0], C.wif[0], 21), buildLane(12 + lh, lh, w, C.germ[1], C.wif[1], 37)]; this.counts = lanes.map(function (L) { return { bed: L.nBed, germ: L.nGerm, wif: L.nWif }; }); },
      mode: function () {},
      draw: function (ctx, w, h, t) {
        var tt = reduced ? 7 : t % LOOP, close = eio((tt - 0.4) / 2.6), grow = eio((tt - 3.0) / 3.0), fade = reduced ? 1 : 1 - eo3((tt - 8.9) / 0.6);
        ctx.globalAlpha = fade;
        lanes.forEach(function (L, li) {
          var r = L.r;
          ctx.fillStyle = li ? "rgba(224,69,123,.035)" : "rgba(47,109,181,.03)"; ctx.fillRect(0, L.y0, w, L.lh);
          /* dermis */
          var fib = [], mac = []; L.derm.forEach(function (c) { (c.mac ? mac : fib).push(c); });
          ctx.fillStyle = "rgba(224,69,123,.045)"; ctx.fillRect(L.wl, L.surf + L.eT, L.wr - L.wl, L.y0 + L.lh - L.surf - L.eT - 4);
          ctx.setLineDash([2, 4]); ctx.strokeStyle = "rgba(11,31,42,.18)"; ctx.beginPath(); ctx.moveTo(L.wl, L.surf - 6); ctx.lineTo(L.wl, L.y0 + L.lh - 4); ctx.moveTo(L.wr, L.surf - 6); ctx.lineTo(L.wr, L.y0 + L.lh - 4); ctx.stroke(); ctx.setLineDash([]);
          label(ctx, "Wound bed", (L.wl + L.wr) / 2, L.surf - 10, { align: "center", size: 8.5, color: "#8a8170" });
          dots(ctx, fib, r * 0.48, "#d6cdb8"); dots(ctx, mac, r * 0.55, "#14808A");
          /* scab over the open wound */
          var sc = 1 - eo3((tt - 1.6) / 1.6);
          if (sc > 0.01) { ctx.fillStyle = "rgba(142,108,47," + (0.28 * sc).toFixed(3) + ")"; ctx.beginPath(); ctx.ellipse((L.wl + L.wr) / 2, L.surf + L.eT * 0.2, (L.wr - L.wl) / 2 * (1 - close * 0.6), L.eT * 0.7, 0, 0, 6.2832); ctx.fill(); }
          /* epidermis: basal row darker, wound cells slide in from the edges */
          var rows = [[], [], []], act = [];
          L.cells.forEach(function (c) {
            if (!c.inW) { rows[c.row].push(c); return; }
            var a = eo3((close - c.d * 0.85) / 0.15); if (a <= 0) return;
            act.push({ x: c.ex + (c.x - c.ex) * a, y: c.y });
          });
          dots(ctx, rows[2], r * 0.92, "#2F6DB5"); dots(ctx, rows[1], r * 0.92, "#5BA3E0"); dots(ctx, rows[0], r * 0.92, "#9CC7EE"); dots(ctx, act, r * 0.92, "#5BA3E0");
          /* germ-like buds grow down from the basal layer */
          var base = L.surf + r + 2 * r * 1.9;
          L.buds.forEach(function (b, bi) {
            var g = eio((grow - b.dl * 0.4) / 0.75), pts = [];
            for (var k = 0; k < b.n; k++) { var col = k % 2, rowk = Math.floor(k / 2); pts.push({ x: b.x + (col - 0.5) * r * 1.9 * (rowk === 0 ? 1 : 0.9), y: base + r * 1.6 + rowk * r * 1.85 * g }); }
            if (g > 0) { ctx.globalAlpha = fade * g; dots(ctx, pts, r * 0.95, "#E0457B"); ctx.globalAlpha = fade; }
            b.tip = base + r * 1.6 + Math.floor((b.n - 1) / 2) * r * 1.85 * g + r * 2.2;
          });
          /* Wif1+ fibroblasts gather beneath each bud */
          var wf = L.wif.map(function (f) {
            var b = L.buds[f.bud], g = eio((grow - 0.15) / 0.8), ang = (f.slot - 1) * 0.9, tx = b.x + Math.sin(ang) * r * 2.2, ty = (b.tip || base) + r * 0.6 + Math.cos(ang) * r * 0.8;
            return { x: f.hx + (tx - f.hx) * g, y: f.hy + (ty - f.hy) * g };
          });
          dots(ctx, wf, r * 0.75, "#D9A45B");
          label(ctx, C.laneLabels[li], 14, L.y0 + 16, { color: "#33424a", size: 9.5 });
          label(ctx, L.nGerm + " germ-like · " + L.nWif + " Wif1+ of " + L.nBed + " wound-bed cells", w - 14, L.y0 + 16, { align: "right", size: 9 });
        });
        ctx.globalAlpha = 1;
        var ph = tt < 3.0 ? "Re-epithelialisation" : tt < 6.2 ? "Germ-like follicle buds form" : "Neogenesis niche";
        label(ctx, reduced ? "Neogenesis niche" : ph, w / 2, h - 6, { align: "center", size: 9, color: "#66737a" });
      }
    };
  };

  /* ===== Park: gastric glands, Aqp5+ to mucinous lineage flow, PD-1 near Areg+ cells ===== */
  SCENES.gland = function (C) {
    var glands = [], cells = [], tcells = [], drops = [], w0, h0, top, bot, gw, r, m = 0, tMode = 0;
    function wallPos(g, side, s) { /* s: 0 base centre .. 1 top opening along one side */
      var baseR = gw / 2, straight = bot - top - baseR, arc = Math.PI / 2 * baseR, Ltot = straight + arc, d = s * Ltot;
      if (d < arc) { var an = Math.PI / 2 + side * (d / baseR); return [g.x + Math.cos(an) * baseR * 1, bot - baseR + Math.sin(an) * baseR]; }
      return [g.x + side * baseR, bot - baseR - (d - arc)];
    }
    function assign() {
      var M = C.modes[m], R = rng(3 + m);
      cells.forEach(function (c) { c.ctse = false; c.areg = false; });
      var order = cells.slice().sort(function (a, b) { return a.s0 - b.s0; });
      var nCt = Math.round(M.ctse * cells.length);
      for (var i = 0; i < nCt; i++) order[Math.floor((i + 0.5) * order.length / Math.max(nCt, 1))].ctse = true;
      var rest = order.filter(function (c) { return !c.ctse; }), nb = Math.round(M.baseShare * rest.length);
      M.baseThresh = rest.length ? (rest[Math.max(0, nb - 1)].s0 + rest[Math.min(rest.length - 1, nb)].s0) / 2 : 0.3;
      cells.forEach(function (c) { c.s = c.s0; });
      if (M.flow) cells.forEach(function (c) { c.areg = !c.ctse && c.s0 < M.baseThresh; });
      else { var nA = Math.round(M.aregShare * cells.length), sh = cells.slice().sort(function () { return R() - .5; }); for (var k = 0; k < nA; k++) sh[k].areg = true; }
      /* T cells: near = within ~30 um (drawn as 2.6 cell diameters) of an Areg+ tumour cell */
      var lim = r * 2 * 2.6, near = [], far = [];
      tcells.forEach(function (t) { var dmin = 1e9; cells.forEach(function (c) { if (!c.areg) return; var p = wallPos(c.g, c.side, c.s0); dmin = Math.min(dmin, Math.hypot(p[0] - t.hx, p[1] - t.hy)); }); (dmin < lim ? near : far).push(t); t.pd1 = false; });
      [[near, M.pdNear], [far, M.pdFar]].forEach(function (pair) { var n = Math.round(pair[1] * pair[0].length); pair[0].forEach(function (t, i) { t.pd1 = i < n; t.near = pair === near; }); });
      this.counts = { near: near.length, nearPd: Math.round(M.pdNear * near.length), far: far.length, farPd: Math.round(M.pdFar * far.length) };
    }
    var api = {
      layout: function (w, h) {
        w0 = w; h0 = h; top = h * 0.17; bot = h * 0.88; var n = w < 520 ? 3 : 4; gw = Math.min(w / (n * 2.3), 74); r = Math.max(3, gw / 9);
        glands = []; for (var i = 0; i < n; i++) glands.push({ x: w * (i + 0.5) / n });
        cells = []; var R = rng(17);
        glands.forEach(function (g) {
          var baseR = gw / 2, Ltot = (bot - top - baseR) + Math.PI / 2 * baseR, nper = Math.floor(Ltot / (r * 2.15));
          [-1, 1].forEach(function (side) { for (var k = 0; k < nper; k++) cells.push({ g: g, side: side, s0: (k + 0.5) / nper, jit: R() }); });
        });
        tcells = []; var tries = 0;
        while (tcells.length < 46 && tries++ < 4000) {
          var x = 10 + R() * (w - 20), y = top + 10 + R() * (bot - top);
          if (glands.some(function (g) { return Math.abs(x - g.x) < gw / 2 + r * 2.2 && y < bot + r; })) continue;
          if (tcells.some(function (t) { return Math.hypot(t.hx - x, t.hy - y) < r * 2.6; })) continue;
          tcells.push({ hx: x, hy: y, ph: R() * 6.28, sp: 0.6 + R() * 0.6 });
        }
        assign.call(api);
      },
      mode: function (i, t) { m = i; tMode = t; drops = []; assign.call(api); },
      draw: function (ctx, w, h, t) {
        var M = C.modes[m], k0 = reduced ? 1 : eo3((t - tMode) / 0.8);
        ctx.fillStyle = "#f6efe6"; ctx.fillRect(0, 0, w, top - 4);
        label(ctx, "Gastric lumen", 14, 20, { color: "#8a7a63", size: 9.5 }); label(ctx, M.name, w - 14, 20, { align: "right", color: "#33424a", size: 9.5 });
        ctx.fillStyle = "#fbf7f2"; ctx.fillRect(0, top - 4, w, h - top + 4);
        glands.forEach(function (g) { ctx.fillStyle = "#fffaf3"; ctx.beginPath(); ctx.moveTo(g.x - gw / 2, top - 4); ctx.lineTo(g.x - gw / 2, bot - gw / 2); ctx.arc(g.x, bot - gw / 2, gw / 2, Math.PI, 0, true); ctx.lineTo(g.x + gw / 2, top - 4); ctx.fill(); });
        var groups = {}, flash = [];
        cells.forEach(function (c) {
          if (M.flow && !reduced) { c.s = (c.s0 + t * 0.018) % 1; } else c.s = c.s0;
          var st = c.ctse ? "ctse" : (c.s < M.baseThresh ? "base" : "top");
          if (M.flow && !c.ctse && !reduced) { var dd = c.s - M.baseThresh; if (dd > 0 && dd < 0.035) flash.push(c); }
          var p = wallPos(c.g, c.side, c.s); c.x = p[0]; c.y = p[1];
          var fadeEdge = M.flow && !reduced ? clamp(Math.min(c.s / 0.04, (1 - c.s) / 0.04), 0, 1) : 1;
          (groups[st] = groups[st] || []).push({ x: p[0], y: p[1], r: r * (0.55 + 0.45 * fadeEdge) });
        });
        ctx.globalAlpha = k0;
        dots(ctx, groups.base || [], r, M.colors.base); dots(ctx, groups.top || [], r, M.colors.top); dots(ctx, groups.ctse || [], r, M.colors.ctse);
        /* Areg+ tumour cells carry a white core (static positions; RKP flow keeps the Aqp5+ zone in place) */
        ctx.fillStyle = "rgba(255,255,255,.85)"; ctx.beginPath();
        cells.forEach(function (c) { var isA = M.flow ? (!c.ctse && c.s < M.baseThresh) : c.areg; if (isA) { ctx.moveTo(c.x + r * 0.35, c.y); ctx.arc(c.x, c.y, r * 0.35, 0, 6.2832); } }); ctx.fill();
        if (flash.length) { var sp = glow("#3cc0ad", r * 1.7); flash.forEach(function (c) { ctx.drawImage(sp, c.x - r * 1.7, c.y - r * 1.7); }); }
        ctx.globalAlpha = 1;
        /* mucus droplets released into the lumen (RKP, mucinous cells) */
        if (M.flow && !reduced) {
          if (Math.random() < 0.18 && drops.length < 40) { var g = glands[Math.floor(Math.random() * glands.length)]; drops.push({ x: g.x + (Math.random() - .5) * gw * 0.5, y: top + 6, vy: -(10 + Math.random() * 12), born: t, rr: r * (0.5 + Math.random() * 0.6) }); }
          drops = drops.filter(function (d) { var age = t - d.born; return age < 2.6; });
          drops.forEach(function (d) { var age = t - d.born, a = 0.35 * (1 - age / 2.6); ctx.fillStyle = "rgba(201,138,46," + a.toFixed(3) + ")"; ctx.beginPath(); ctx.arc(d.x + Math.sin(age * 2 + d.x) * 3, d.y + d.vy * age, d.rr, 0, 6.2832); ctx.fill(); });
        }
        /* T cells with PD-1 rings */
        tcells.forEach(function (tc) {
          var x = tc.hx + (reduced ? 0 : Math.sin(t * tc.sp + tc.ph) * r * 0.5), y = tc.hy + (reduced ? 0 : Math.cos(t * tc.sp * 0.8 + tc.ph) * r * 0.5);
          ctx.fillStyle = "#C2185B"; ctx.beginPath(); ctx.arc(x, y, r * 0.7, 0, 6.2832); ctx.fill();
          if (tc.pd1) { var pul = reduced ? 1 : 0.75 + 0.25 * Math.sin(t * 3 + tc.ph); ctx.strokeStyle = "rgba(232,89,12," + (0.9 * k0 * pul).toFixed(3) + ")"; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.arc(x, y, r * 1.35, 0, 6.2832); ctx.stroke(); }
        });
        var c = api.counts; label(ctx, "PD-1+ T cells drawn: " + c.nearPd + " of " + c.near + " near Areg+ · " + c.farPd + " of " + c.far + " further away", w / 2, h - 8, { align: "center", size: 9 });
      }
    };
    return api;
  };

  /* ---------- mount ---------- */
  function mount(sec) {
    var cfg; try { cfg = JSON.parse(sec.querySelector("script.ap-scene-data").textContent); } catch (e) { return; }
    var make = SCENES[cfg.scene]; if (!make) return;
    var inst = make(cfg), cv = sec.querySelector("canvas"), ctx = cv.getContext("2d");
    var modes = [].slice.call(sec.querySelectorAll(".ap-mode")), big = sec.querySelector(".ap-big"), sub = sec.querySelector(".ap-sub"), facts = sec.querySelector(".ap-facts"), cap = sec.querySelector(".ap-dyncap");
    var st = { w: 0, h: 0, t: 0, mode: 0, modeT: 0, auto: !reduced, vis: false, raf: 0, last: 0 };
    var dpr = Math.min(W.devicePixelRatio || 1, 2), DWELL = cfg.dwell || 5.5;
    function render() { ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, st.w, st.h); inst.draw(ctx, st.w, st.h, st.t); }
    function caption() { if (cap && cfg.capTpl && inst.counts) cap.textContent = cfg.capTpl.replace(/\{(\w+)\.(\w+)\}/g, function (_, a, b) { var o = inst.counts[a]; return o && o[b] != null ? o[b] : _; }).replace(/\{(\w+)\}/g, function (_, a) { return inst.counts[a] != null ? inst.counts[a] : _; }); }
    function size() { var r = cv.getBoundingClientRect(); if (!r.width) return; st.w = r.width; st.h = r.height; cv.width = Math.round(st.w * dpr); cv.height = Math.round(st.h * dpr); inst.layout(st.w, st.h); if (inst.mode) inst.mode(st.mode, st.t, true); caption(); render(); }
    function setReadout(i) {
      var M = (cfg.readouts || [])[i] || (cfg.readouts || [])[0]; if (!M) return;
      if (big) { var p = AP.parseNum ? AP.parseNum(M.big) : null, prev = AP.parseNum ? AP.parseNum(big.dataset.v || "") : null;
        big.dataset.v = M.big;
        if (p && prev && !reduced && prev.dp === p.dp) { var t0 = performance.now(), a = prev.val; (function step(now) { var k = clamp((now - t0) / 700, 0, 1); big.innerHTML = (k < 1 ? AP.fmtNum(p, a + (p.val - a) * eo3(k)) : M.big) + (M.unit ? "<small>" + M.unit + "</small>" : ""); if (k < 1) requestAnimationFrame(step); })(t0); }
        else big.innerHTML = M.big + (M.unit ? "<small>" + M.unit + "</small>" : ""); }
      if (sub) sub.innerHTML = M.sub || "";
      if (facts && M.facts) facts.innerHTML = M.facts.map(function (f) { return "<li><span>" + f[0] + "</span><b>" + f[1] + "</b></li>"; }).join("");
    }
    function setMode(i, user) {
      st.mode = i; st.modeT = st.t; if (user) st.auto = false;
      modes.forEach(function (b, j) { b.setAttribute("aria-pressed", j === i ? "true" : "false"); var tk = b.querySelector(".ap-tick"); if (tk) tk.style.transform = "scaleX(0)"; });
      if (inst.mode) inst.mode(i, st.t); caption(); setReadout(i); if (reduced || !st.vis) render();
    }
    modes.forEach(function (b, j) { b.addEventListener("click", function () { setMode(j, true); }); });
    function loop(now) {
      st.raf = 0; if (!st.vis) return;
      var dt = st.last ? Math.min(0.05, (now - st.last) / 1000) : 0; st.last = now; st.t += dt;
      if (st.auto && modes.length > 1) {
        var k = (st.t - st.modeT) / DWELL, tk = modes[st.mode].querySelector(".ap-tick"); if (tk) tk.style.transform = "scaleX(" + clamp(k, 0, 1).toFixed(3) + ")";
        if (k >= 1) setMode((st.mode + 1) % modes.length, false);
      }
      render(); st.raf = requestAnimationFrame(loop);
    }
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { st.vis = e.isIntersecting; if (st.vis && !reduced && !st.raf) { st.last = 0; st.raf = requestAnimationFrame(loop); } });
    }, { threshold: 0.2 });
    if ("ResizeObserver" in W) new ResizeObserver(function () { size(); }).observe(cv); else W.addEventListener("resize", size);
    size(); setMode(0, false); if (!reduced) io.observe(sec); else render();
    AP.scenes = AP.scenes || {}; AP.scenes[cfg.scene] = { inst: inst, st: st, setMode: setMode, render: render };
  }
  function init() { [].forEach.call(D.querySelectorAll(".ap-scene"), mount); }
  if (D.readyState === "loading") D.addEventListener("DOMContentLoaded", init); else init();
})();
