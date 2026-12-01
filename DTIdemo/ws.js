/* Workspace: editor, bash terminal, Nextflow pipeline (DAG, tasks, channels, results), figures with provenance, sources, deliverables.
   Every file, log, trace row and work-dir file here is real: from the Nextflow 26.10.7 runs and the python3 + DIPY / Rscript runs on the Artemis box.
   The browser replays those recorded runs; it does not execute Nextflow. */
export async function makeWorkspace(K) {
  const { S, $, esc } = K;
  const emit = K.onNf || function () {};
  const r2 = await Promise.all([fetch("./ws/ws.json?v=5").then(function (x) { return x.json(); }), fetch("./nf/nf.json?v=5").then(function (x) { return x.json(); })]);
  const W = r2[0], NF = r2[1];
  const sleep = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); };
  const short = function (h) { return h.slice(0, 12); };
  const kb = function (b) { return b > 1048576 ? (b / 1048576).toFixed(1) + " MB" : b > 1024 ? Math.round(b / 1024) + " KB" : b + " B"; };
  const pad = function (s, n) { s = String(s); return s.length >= n ? s : s + " ".repeat(n - s.length); };
  Object.keys(NF.files).forEach(function (f) { W.files[f] = NF.files[f]; });

  function hl(line, nf) {
    let s = esc(line), cm = "";
    const ci = nf ? s.indexOf("//") : s.indexOf("#");
    if (ci >= 0 && (s.slice(0, ci).match(/&quot;|&#39;/g) || []).length % 2 === 0 && !(nf && s.slice(0, ci).match(/https?:$/))) { cm = "<span class='c'>" + s.slice(ci) + "</span>"; s = s.slice(0, ci); }
    s = s.replace(/(&quot;.*?&quot;|&#39;.*?&#39;)/g, "<span class='st'>$1</span>");
    s = s.replace(nf ? /\b(process|workflow|include|from|input|output|script|main|emit|path|val|tuple|publishDir|label|tag|params|channel|Channel|onComplete|def|if|else|true|false|return|take)\b/g : /\b(library|function|if|else|TRUE|FALSE|NA|in|import|from|as|for|def|print|return|with|and|not|lambda)\b/g, "<span class='kw'>$1</span>");
    s = s.replace(/\b([a-zA-Z_][\w.]*)(?=\()/g, "<span class='fn'>$1</span>");
    s = s.replace(/(&lt;-|:=|\|)/g, "<span class='op'>$1</span>");
    s = s.replace(/(?<![#\w&.])(\d+(?:\.\d+)?)\b(?![^<]*>)/g, "<span class='nu'>$1</span>");
    return s + cm;
  }
  const EDT = ["main.nf", "nextflow.config", "modules/register.nf", "bin/register.py", "bin/stats.R", "compare_mice.R", "verify.R", "edge_check.py", "assets/samplesheet.csv"];
  const steps = [["Plan", "6 steps"], ["Data intake", "17 brains"], ["Pipeline", "Nextflow · 8 processes"], ["Analysis", "R · ggplot2"], ["Verify", "concordance"], ["Report", "bundle"]];
  const el = document.createElement("div"); el.className = "ws"; el.id = "ws";
  el.innerHTML =
    "<div class='ws-top'><div class='ws-title'><b>Workspace</b><small>btbr-dti-nf · Nextflow " + NF.version + " · DIPY 1.12.1 · R 4.5</small></div><div class='ws-steps'>" +
    steps.map(function (s, i) { return "<button type='button' class='wst' data-i='" + i + "'><span class='d'>" + (i + 1) + "</span><div><b>" + s[0] + "</b><small>" + s[1] + "</small></div></button>"; }).join("<i class='wsl'></i>") + "</div></div>" +
    "<div class='ws-replay'><i></i>Replay of real runs recorded on the Artemis box (25 Nov 2026, ET). Code, consoles, traces and work-dir files are the originals; the browser does not execute Nextflow.</div>" +
    "<div class='ws-main'><div class='ws-left'>" +
      "<div class='ed'><div class='ed-tabs'>" + EDT.map(function (f) { return "<span data-f='" + f + "'>" + f.split("/").pop() + "</span>"; }).join("") + "</div><div class='ed-bd' id='edBd'></div></div>" +
      "<div class='term'><div class='term-hd'><span>Terminal</span><small id='termCwd'>bash · nextflow/</small><span class='term-sp'></span><button type='button' class='tb' id='termClear'>clear</button></div><pre class='nf-sum' id='nfSum' hidden></pre><div class='term-bd' id='termBd'></div></div>" +
    "</div><div class='ws-right'><div class='wr-tabs'><button data-t='intake'>Intake</button><button data-t='nf'>Pipeline</button><button data-t='figs'>Figures</button><button data-t='src'>Sources</button><button data-t='del'>Deliverables</button></div>" +
      "<div class='wr-bd'>" +
        "<div class='wr-p' data-p='intake'></div>" +
        "<div class='wr-p' data-p='nf' id='nfPane'></div>" +
        "<div class='wr-p' data-p='figs'><div class='fig-big'><img id='figBig' alt=''><div class='fig-empty' id='figEmpty'>Figures land here as R writes them</div></div><div class='fig-th' id='figTh'></div><a class='pd-btn pd-btn-sm fig-dl' id='figDl' href='./ws/fig_per_mouse.png' download='artemis_btbr_fig_per_mouse.png'>Download this figure (PNG)</a><div class='prov' id='prov'></div></div>" +
        "<div class='wr-p' data-p='src'></div><div class='wr-p' data-p='del'></div>" +
      "</div><div class='task' id='taskDr' hidden></div></div></div>";
  $("app").querySelector(".pd-body").appendChild(el);
  const ed = el.querySelector("#edBd"), term = el.querySelector("#termBd"), sum = el.querySelector("#nfSum");

  function tab(name) { el.querySelectorAll(".wr-tabs button").forEach(function (b) { b.classList.toggle("on", b.dataset.t === name); }); el.querySelectorAll(".wr-p").forEach(function (p) { p.classList.toggle("on", p.dataset.p === name); }); }
  function step(i, st, sub) { const s = el.querySelector(".wst[data-i='" + i + "']"); s.classList.remove("run", "done", "fail"); if (st) s.classList.add(st); if (sub != null) s.querySelector("small").textContent = sub; }
  async function openFile(name, src, stagger) {
    src = src != null ? src : W.files[name]; if (src == null) return;
    const key = EDT.find(function (f) { return f === name || f.split("/").pop() === name; }) || name;
    el.querySelectorAll(".ed-tabs span").forEach(function (t) { t.classList.toggle("on", t.dataset.f === key); });
    const on = el.querySelector(".ed-tabs span.on"); if (on) on.scrollIntoView({ block: "nearest", inline: "nearest" });
    const nf = /\.nf$|\.config$/.test(name), lines = src.replace(/\n$/, "").split("\n");
    ed.innerHTML = "";
    for (let k = 0; k < lines.length; k++) {
      const d = document.createElement("div"); d.className = "ln"; d.dataset.k = k + 1;
      d.innerHTML = "<b>" + (k + 1) + "</b><code>" + (hl(lines[k], nf) || " ") + "</code>";
      ed.appendChild(d);
      if (stagger && k < 60) await sleep(stagger);
    }
  }
  function lineEl(n) { return ed.querySelector(".ln[data-k='" + n + "']"); }
  function scrollTo(n) { const e = lineEl(n); if (e) ed.scrollTop = Math.max(0, e.offsetTop - ed.clientHeight / 3); }
  function cls(L) { return L.indexOf("$ ") === 0 ? "cmd" : /ERROR|Error|halted|\[exit 1\]|FAIL|HTTP 403/.test(L) ? "err" : /PASS|\[exit 0\]|wrote |Done: OK|Cached process/.test(L) ? "ok" : /Submitted process/.test(L) ? "nf" : ""; }
  async function run(log, cps) {
    const lines = log.replace(/\n$/, "").split("\n");
    for (const L of lines) {
      const d = document.createElement("div"); d.className = cls(L);
      term.appendChild(d);
      for (let i = 0; i <= L.length; i += 3) { d.textContent = L.slice(0, i); term.scrollTop = term.scrollHeight; await sleep(1000 / (cps || 260) * 3); }
      d.textContent = L; term.scrollTop = term.scrollHeight; trimTerm();
      await sleep(L.indexOf("$ ") === 0 ? 420 : 90);
    }
  }
  function trimTerm() { while (term.children.length > 220) term.firstChild.remove(); }
  function termLine(text, c) { const d = document.createElement("div"); d.className = c != null ? c : cls(text); d.textContent = text; term.appendChild(d); term.scrollTop = term.scrollHeight; trimTerm(); return d; }
  el.querySelector("#termClear").onclick = function () { term.innerHTML = ""; sum.hidden = true; };
  function addThumb(src, i) {
    const t = document.createElement("img"); t.src = src; t.className = "th"; t.dataset.i = i;
    el.querySelector("#figTh").appendChild(t);
    el.querySelectorAll(".th").forEach(function (x) { x.classList.toggle("on", x === t); });
    const big = el.querySelector("#figBig"); big.classList.remove("in"); big.src = src; setDl(src); el.querySelector("#figEmpty").style.display = "none";
    requestAnimationFrame(function () { big.classList.add("in"); });
  }
  function setDl(src) { const a = el.querySelector("#figDl"); a.href = src; a.download = "artemis_btbr_" + src.split("/").pop(); }
  function showFig(i) {
    const ths = el.querySelectorAll(".th"); if (!ths[i]) return; ths.forEach(function (x) { x.classList.toggle("on", x.dataset.i === String(i)); });
    const big = el.querySelector("#figBig"); big.classList.remove("in"); big.src = ths[i].src; setDl(ths[i].src); requestAnimationFrame(function () { big.classList.add("in"); });
  }
  function provenance(checks) {
    const h = W.hash;
    el.querySelector("#prov").innerHTML =
      "<div class='pv-hd'><b>Fig 1 · every mouse, three midline measures</b><span class='pin'>Pinned</span></div>" +
      "<div class='pv-r'><span>code</span><code>R/compare_mice.R · " + short(h["R/compare_mice.R"]) + "</code></div>" +
      "<div class='pv-r'><span>input</span><code>per_mouse.csv · 17 mice · " + short(h["per_mouse.csv"]) + "</code></div>" +
      "<div class='pv-r'><span>from</span><code>DIPY tensor fit · SyN template · ROI means (py/prep2.py " + short(h["py/prep2.py"]) + ")</code></div>" +
      "<div class='pv-r'><span>rerun</span><code>Nextflow run3 · STATS_R ae/b54d72 · r " + NF.concordance.concordance.fa + " (FA, " + NF.concordance.n + " ROI values)</code></div>" +
      "<div class='pv-r'><span>output</span><code>fig_per_mouse.png · " + short(h["results/fig_per_mouse.png"]) + "</code></div>" +
      "<div class='pv-ck' id='pvCk'>" + checks.map(function (c, i) { return "<div data-i='" + i + "'><i></i>" + c + "</div>"; }).join("") + "</div>" +
      "<div class='pv-act'><button type='button' class='pd-btn pd-btn-hi' id='pvOpen'>Open in viewer</button><button type='button' class='pd-btn' id='pvCode'>Show code</button></div>";
  }
  function sources() {
    const L = [
      ["Crimi A, et al.", "MultiLink Analysis: Brain Network Comparison via Sparse Connectivity Analysis. Sci Rep 9, 65 (2019). doi:10.1038/s41598-018-37300-4. Data: BTBR vs Control for Multi-Link Analysis, figshare collection, doi:10.6084/m9.figshare.c.4350803 (CC BY 4.0)", "dataset"],
      ["Dodero L, Damiano M, Galbusera A, et al.", "Neuroimaging evidence of major morpho-anatomical and functional abnormalities in the BTBR T+TF/J mouse model of autism. PLoS One 8, e76655 (2013).", "acquisition"],
      ["Di Tommaso P, Chatzou M, Floden EW, et al.", "Nextflow enables reproducible computational workflows. Nat Biotechnol 35, 316-319 (2017).", "pipeline"],
      ["Garyfallidis E, Brett M, Amirbekian B, et al.", "DIPY, a library for the analysis of diffusion MRI data. Front Neuroinform 8, 8 (2014).", "tensor fit, SyN"],
      ["Basser PJ, Pierpaoli C.", "Microstructural and physiological features of tissues elucidated by quantitative-diffusion-tensor MRI. J Magn Reson B 111, 209-219 (1996).", "FA, MD, RD"],
      ["Pajevic S, Pierpaoli C.", "Color schemes to represent the orientation of anisotropic tissues from diffusion tensor data. Magn Reson Med 42, 526-540 (1999).", "colour FA"],
      ["Wickham H.", "ggplot2: Elegant Graphics for Data Analysis. Springer (2016).", "figures"]
    ];
    el.querySelector(".wr-p[data-p='src']").innerHTML = "<div class='src-hd'>Sources · " + L.length + " cited, all used</div>" + L.map(function (x, i) { return "<div class='src'><span>[" + (i + 1) + "]</span><div><b>" + esc(x[0]) + "</b> " + esc(x[1]) + "<em>" + esc(x[2]) + "</em></div></div>"; }).join("");
  }
  function deliverables() {
    const sz = W.size;
    const rows = [["nextflow/ · main.nf, nextflow.config, 8 modules, bin/", 0, ""], ["nf/report.html · Nextflow execution report (run3)", 1656948, "./nf/report.html"], ["nf/timeline.html · Nextflow timeline (run3)", 264057, "./nf/timeline.html"], ["nf/logs/ · 5 consoles, .nextflow.log, traces", 0, ""],
      ["results/fig_per_mouse.png", sz["results/fig_per_mouse.png"], "./ws/fig_per_mouse.png"], ["results/fig_rank.png", sz["results/fig_rank.png"], "./ws/fig_rank.png"], ["nf results/figures · fig_nf_roi_fa.png, fig_nf_effects.png", 100482, "./nf/results/fig_nf_roi_fa.png"], ["figs/ · Fig. 1-3 publication figures, R ggplot2 (SVG, PDF, PNG 300 dpi; light + dark) · fig_paper.R", 2205026, "./figs/fig_paper.R"], ["per_mouse.csv · 17 mice x 15 ROI values", sz["per_mouse.csv"], "./data/per_mouse.csv"], ["group_stats.csv · Nextflow STATS_R", 6038, "./nf/results/group_stats.csv"], ["py/edge_check.py + logs · edge and registration check", sz["py/edge_check.py"] + sz["logs/edge_check.log"], ""]];
    el.querySelector(".wr-p[data-p='del']").innerHTML = "<div class='src-hd'>Deliverables · artemis_btbr_dti_bundle.zip</div>" + rows.map(function (r) { return "<div class='dl'><span>" + (r[2] ? "<a href='" + r[2] + "' target='_blank' rel='noopener'>" + esc(r[0]) + "</a>" : esc(r[0])) + "</span><b>" + (r[1] ? kb(r[1]) : "") + "</b></div>"; }).join("") + "<div class='dl tot'><span>Every figure traceable to code, data and a task hash</span><b></b></div><div class='pv-act'><button type='button' class='pd-btn pd-btn-hi' id='wsExport'>Export bundle</button></div>";
  }
  function intake() {
    const qa = [["What type of data is this?", "Ex vivo diffusion MRI in the skull, 7 T, 81 directions at b = 1262 s/mm2 plus 8 b0. The release has no fMRI (Dodero et al. 2013 acquired resting-state data in vivo, not shared here)."], ["Organism and source?", "Mouse · 9 BTBR T+ Itpr3tf/J and 8 C57BL/6J, male, 22 to 26 weeks (dataset description) · Crimi et al. 2019 (figshare, CC BY 4.0)"], ["Samplesheet?", "assets/samplesheet.csv · 17 rows: sample, label, group, figshare_file_id, flag. Nextflow turns it into the mice channel, one tuple per brain."], ["Processing state?", "Raw NIfTI on figshare (about 629 MB each). The pipeline fits the tensor with DIPY, registers each brain to a study template with SyN at 0.131 mm, and extracts 5 ROIs."], ["Gradient table?", "Not shipped with the data. Recovered blindly per mouse (fixed up to one global rotation); 14 of 17 agree on one consensus table, 3 flagged. FA, MD, RD are rotation-invariant; colour FA, red FA and streamlines are provisional."]];
    el.querySelector(".wr-p[data-p='intake']").innerHTML = "<div class='src-hd'>Data intake</div>" + qa.map(function (x) { return "<div class='qa'><span>" + esc(x[0]) + "</span><b>" + esc(x[1]) + "</b></div>"; }).join("");
    return el.querySelectorAll(".qa");
  }

  /* ---------------- Nextflow ---------------- */
  const ORDER = NF.order, NODE = { FETCH_DATA: [8, 52], QC_DWI: [112, 10], FIT_TENSOR: [112, 94], REGISTER: [216, 94], EXTRACT_ROI: [320, 52], VOXEL_PERMUTATION: [320, 120], STATS_R: [424, 52], FIGURES_R: [528, 52] };
  const NW = 96, NH = 34;
  const ST = { run: null, proc: {} };
  function resetState(tag) { ST.run = tag; ST.proc = {}; ORDER.forEach(function (p) { ST.proc[p] = { n: 0, sub: 0, done: 0, cached: 0, fail: 0, last: "", lt: "" }; }); }
  resetState(null);
  const taskBy = {}; NF.tasks.forEach(function (t) { taskBy[t.hash] = t; });
  const totalOf = { FETCH_DATA: 17, QC_DWI: 17, FIT_TENSOR: 17, REGISTER: 17, EXTRACT_ROI: 17, VOXEL_PERMUTATION: 1, STATS_R: 1, FIGURES_R: 1 };
  function nodeState(p) { const s = ST.proc[p]; if (!ST.run) return ""; if (s.fail) return "fail"; const fin = s.done + s.cached; if (fin && fin >= totalOf[p]) return s.cached === fin ? "cached" : "done"; if (s.sub) return "run"; return ""; }
  function dagSvg(compact) {
    let g = "<defs><marker id='nfArr" + (compact ? "c" : "") + "' viewBox='0 0 8 8' refX='7' refY='4' markerWidth='6' markerHeight='6' orient='auto'><path d='M0 0L8 4L0 8z' class='nf-arr'/></marker></defs>";
    NF.edges.forEach(function (e) { const a = NODE[e[0]], b = NODE[e[1]]; if (!a || !b) return; const sa = nodeState(e[0]);
      const x1 = a[0] + NW, y1 = a[1] + NH / 2, x2 = b[0], y2 = b[1] + NH / 2, mx = (x1 + x2) / 2;
      g += "<path d='M" + x1 + " " + y1 + " C" + mx + " " + y1 + " " + mx + " " + y2 + " " + (x2 - 2) + " " + y2 + "' class='nf-e " + (sa === "done" || sa === "cached" ? "on" : "") + "' marker-end='url(#nfArr" + (compact ? "c" : "") + ")'/>"; });
    ORDER.forEach(function (p) { const xy = NODE[p], s = ST.proc[p], st = nodeState(p), fin = s.done + s.cached;
      const cnt = !ST.run ? totalOf[p] + " task" + (totalOf[p] > 1 ? "s" : "") : s.fail ? s.fail + " failed" : (fin || s.sub ? fin + " of " + totalOf[p] : "waiting") + (s.cached && fin === totalOf[p] ? " · cached" : "");
      g += "<g class='nf-n " + st + "' data-p='" + p + "' transform='translate(" + xy[0] + "," + xy[1] + ")'><rect width='" + NW + "' height='" + NH + "' rx='6'/><rect class='pg' y='" + (NH - 3) + "' height='3' width='" + (NW * Math.min(1, fin / totalOf[p])).toFixed(1) + "' rx='1.5'/><text x='7' y='14' class='nm'>" + p + "</text><text x='7' y='26' class='ct'>" + cnt + "</text></g>"; });
    return "<svg viewBox='0 0 632 160' class='nf-dag'>" + g + "</svg>";
  }
  function ansi() {
    const L = [];
    ORDER.forEach(function (p) { const s = ST.proc[p]; if (!s.sub && !s.cached && !s.fail) return; const fin = s.done + s.cached, tot = Math.max(totalOf[p], s.sub), pct = Math.round(100 * fin / tot);
      L.push("[" + (s.last || "-        ") + "] process > " + pad(p + (totalOf[p] > 1 && s.lt ? " (" + s.lt + ")" : ""), 30) + " [" + (pct < 100 ? " " : "") + (pct < 10 ? " " : "") + pct + "%] " + fin + " of " + tot + (s.cached ? ", cached: " + s.cached : "") + (s.fail ? ", failed: " + s.fail + " ✘" : fin >= totalOf[p] ? " ✔" : "")); });
    return L.join("\n");
  }
  const views = []; // DAG renderers to refresh (pane + explorer overlay)
  function refresh() { views.forEach(function (f) { f(); }); if (ST.run) { sum.hidden = false; sum.textContent = ansi(); } }
  function runChips() {
    return NF.runs.map(function (r) { const ok = r.status === "OK", c = r.counts; const sub = r.tag === "run0_syntax" ? "syntax error" : c.FAILED ? c.FAILED + " failed" : c.CACHED && !c.COMPLETED ? c.CACHED + " cached" : (c.COMPLETED + c.CACHED) + " tasks";
      return "<button type='button' class='nf-run " + (ok ? "ok" : "bad") + (ST.run === r.tag ? " on" : "") + "' data-run='" + r.tag + "' title='" + esc(r.what) + "'><b>" + r.tag.replace("_syntax", "") + " " + (ok ? "✔" : "✘") + "</b><small>" + sub + "</small></button>"; }).join("");
  }
  let filt = "all";
  function taskRows() {
    const L = NF.tasks.filter(function (t) { return filt === "all" ? true : filt === "failed" ? t.status === "FAILED" : t.process === filt; });
    return "<table class='nf-tt'><thead><tr><th>hash</th><th>process (tag)</th><th>status</th><th>run</th><th>time</th><th>cpu</th><th>rss</th></tr></thead><tbody>" + L.map(function (t) {
      return "<tr data-h='" + t.hash + "' class='" + (t.status === "FAILED" ? "bad" : "") + "'><td><code>" + t.hash + "</code></td><td>" + t.process + (t.tag && t.tag !== "-" ? " <small>(" + esc(t.tag) + ")</small>" : "") + "</td><td><i class='sd " + t.status.toLowerCase() + "'></i>" + (t.status === "FAILED" ? "FAILED " + t.exit : "OK") + (t.cached_in_run4 ? " <em>cached</em>" : "") + "</td><td>" + t.run + "</td><td>" + t.realtime + "</td><td>" + t["%cpu"] + "</td><td>" + t.peak_rss + "</td></tr>"; }).join("") + "</tbody></table>";
  }
  function nfPane() {
    const P = el.querySelector("#nfPane"), procs = ORDER.map(function (p) { return "<option value='" + p + "'>" + p + "</option>"; }).join("");
    const mice = NF.files["assets/samplesheet.csv"].trim().split("\n").slice(1).map(function (l) { const c = l.split(","); return "[[id:" + c[0] + ", label:" + c[1] + ", group:" + c[2] + ", flag:" + (c[4] || "false") + "], " + c[3] + "]"; });
    const conc = NF.concordance.concordance, gs = NF.group_stats.filter(function (r) { return r.measure === "fa"; });
    P.innerHTML = "<div class='src-hd'>Runs <small>nextflow log · newest last</small></div><div class='nf-runs' id='nfRuns'>" + runChips() + "</div>" +
      "<div class='nf-act'><button type='button' class='pd-btn pd-btn-sm pd-btn-hi' id='nfReplay'>Replay run3</button><button type='button' class='pd-btn pd-btn-sm' id='nfResume'>-resume (run4)</button><a class='pd-btn pd-btn-sm' href='./nf/report.html' target='_blank' rel='noopener'>report.html</a><a class='pd-btn pd-btn-sm' href='./nf/timeline.html' target='_blank' rel='noopener'>timeline.html</a><a class='pd-btn pd-btn-sm' href='./nf/logs/nextflow_run3.log' target='_blank' rel='noopener'>.nextflow.log</a></div>" +
      "<div class='src-hd'>DAG <small id='nfDagSub'>from dag.dot · lit from the trace</small></div><div class='nf-dagw' id='nfDag'></div>" +
      "<div class='src-hd'>Channels</div><div class='nf-ch'><details open><summary><b>mice</b> <small>Channel.fromPath(samplesheet) | splitCsv | map · 17 items</small></summary><pre>" + esc(mice.slice(0, 4).join("\n")) + "\n... 13 more</pre></details>" +
        NF.inputs.filter(function (x) { return x[1] !== "mice"; }).map(function (x) { return "<div class='nf-chr'><b>" + esc(x[1]) + "</b><small>→ " + x[0] + "</small></div>"; }).join("") + "</div>" +
      "<div class='src-hd'>Tasks <small>" + NF.tasks.length + " from trace.txt, run1 to run3</small></div><div class='nf-filt'><button type='button' data-f='all' class='on'>All</button><button type='button' data-f='failed'>Failed " + NF.tasks.filter(function (t) { return t.status === "FAILED"; }).length + "</button><select id='nfProc'><option value=''>process…</option>" + procs + "</select></div><div class='nf-tw' id='nfTasks'>" + taskRows() + "</div>" +
      "<div class='src-hd'>Verify <small>Nextflow rerun vs the original analysis</small></div><div class='nf-ver'><div><b>r " + conc.fa + "</b><small>FA, " + NF.concordance.n + " ROI values</small></div><div><b>r " + conc.md + "</b><small>MD</small></div><div><b>r " + conc.rd + "</b><small>RD</small></div></div>" +
        "<table class='nf-gs'><tr><th>ROI FA</th><th>ctrl</th><th>BTBR</th><th>Δ</th><th>Holm p</th></tr>" + gs.map(function (r) { return "<tr><td>" + r.roi.toUpperCase() + "</td><td>" + (+r.mean_ctrl).toFixed(3) + "</td><td>" + (+r.mean_btbr).toFixed(3) + "</td><td>" + (+r.pct).toFixed(1) + "%</td><td>" + (+r.p_holm).toExponential(1) + "</td></tr>"; }).join("") + "</table>" +
        "<p class='nf-note'>Voxelwise FA, exact permutation (" + NF.voxelwise.n_perm.toLocaleString("en-US") + " relabelings): " + NF.voxelwise.n_sig.toLocaleString("en-US") + " of " + NF.voxelwise.n_vox.toLocaleString("en-US") + " voxels at FWE 0.05. The pipeline re-registers every brain, so numbers differ slightly from the original run (CC FA " + (+gs.find(function (r) { return r.roi === "cc"; }).pct).toFixed(1) + "% here, -29.5% originally).</p>" +
      "<div class='src-hd'>results/ <small>publishDir</small></div><div class='nf-res'>" + NF.results.map(function (r) { return "<div><code>" + esc(r.path.replace("results/", "")) + "</code><small>" + kb(r.size) + " · " + r.sha256 + "</small></div>"; }).join("") + "</div>";
    const dagHost = P.querySelector("#nfDag");
    views.push(function () { dagHost.innerHTML = dagSvg(false); const rr = P.querySelector("#nfRuns"); rr.innerHTML = runChips(); });
    refresh();
    P.addEventListener("click", function (e) {
      const rb = e.target.closest(".nf-run"); if (rb) { replay(rb.dataset.run, { speed: 1 }); return; }
      if (e.target.closest("#nfReplay")) { replay("run3", { speed: 1 }); return; }
      if (e.target.closest("#nfResume")) { replay("run4", { speed: 1 }); return; }
      const fb = e.target.closest(".nf-filt button"); if (fb) { filt = fb.dataset.f; P.querySelectorAll(".nf-filt button").forEach(function (b) { b.classList.toggle("on", b === fb); }); P.querySelector("#nfTasks").innerHTML = taskRows(); return; }
      const tr = e.target.closest("tr[data-h]"); if (tr) { openTask(tr.dataset.h); return; }
      const nn = e.target.closest(".nf-n"); if (nn) { filt = nn.dataset.p; P.querySelector("#nfProc").value = filt; P.querySelectorAll(".nf-filt button").forEach(function (b) { b.classList.remove("on"); }); P.querySelector("#nfTasks").innerHTML = taskRows(); }
    });
    P.querySelector("#nfProc").addEventListener("change", function (e) { filt = e.target.value || "all"; P.querySelectorAll(".nf-filt button").forEach(function (b) { b.classList.toggle("on", b.dataset.f === filt); }); P.querySelector("#nfTasks").innerHTML = taskRows(); });
  }
  const dr = el.querySelector("#taskDr");
  function openTask(h, which) {
    const t = taskBy[h]; if (!t) return;
    const tabs = [".command.sh", ".command.log", ".command.err", ".exitcode", "outputs"];
    which = which || (t.status === "FAILED" ? ".command.err" : ".command.sh");
    const body = which === "outputs" ? "<div class='tk-files'>" + t.files.map(function (f) { return "<div><code>" + esc(f.name) + "</code><small>" + (f.input ? "input (symlink)" : "output") + " · " + kb(f.size) + "</small>" + (f.text ? "<pre>" + esc(f.text) + "</pre>" : "") + "</div>"; }).join("") + "</div>" : "<pre class='tk-pre " + (which === ".command.err" && t.status === "FAILED" ? "err" : "") + "'>" + esc(t[which] == null ? "(not present)" : t[which] || "(empty)") + "</pre>";
    dr.innerHTML = "<div class='tk-hd'><b>" + t.process + (t.tag && t.tag !== "-" ? " (" + esc(t.tag) + ")" : "") + "</b><code>" + t.hash + "</code><span class='tk-st " + t.status.toLowerCase() + "'>" + t.status + " · exit " + t.exit + "</span><button type='button' class='tb' id='tkX' aria-label='Close'>✕</button></div>" +
      "<div class='tk-meta'>" + esc(t.workdir) + " · " + t.run + " · " + t.realtime + " · cpu " + t["%cpu"] + " · rss " + t.peak_rss + "</div>" +
      "<div class='tk-tabs'>" + tabs.map(function (x) { return "<button type='button' data-w='" + x + "'" + (x === which ? " class='on'" : "") + ">" + x + "</button>"; }).join("") + "</div><div class='tk-bd'>" + body + "</div>";
    dr.hidden = false;
    dr.querySelector("#tkX").onclick = function () { dr.hidden = true; };
    dr.querySelectorAll(".tk-tabs button").forEach(function (b) { b.onclick = function () { openTask(h, b.dataset.w); }; });
    emit({ type: "task", hash: h, text: "inspect " + h + " " + t.process + " (" + t.tag + ") · " + which });
  }
  let RP = { tk: { aborted: true } };
  const CMD = { run0_syntax: "nextflow run main.nf", run1: "nextflow run main.nf", run2: "nextflow run main.nf -resume --source mirror", run3: "nextflow run main.nf -resume --source mirror", run4: "nextflow run main.nf -resume --source mirror" };
  async function replay(tag, o) {
    o = o || {}; RP.tk.aborted = true; const tk = { aborted: false }; RP = { tk: tk };
    const R = NF.runs.find(function (r) { return r.tag === tag; }); if (!R) return;
    tab("nf"); resetState(tag); refresh();
    const target = o.ms || (tag === "run3" ? 16000 : tag === "run2" ? 7000 : 4500);
    const cmd = R.cmd || CMD[tag]; termLine("$ " + cmd, "cmd"); emit({ type: "line", text: "$ " + cmd });
    el.querySelector("#termCwd").textContent = "bash · nextflow/ · replay of " + tag + (R.started ? " (" + R.started.slice(11, 19) + " ET)" : "");
    const lines = R.console.replace(/\n$/, "").split("\n"), byHash = {};
    lines.forEach(function (L, i) { const m = L.match(/^\[([0-9a-f]{2}\/[0-9a-f]{6})\]/); if (m) byHash[m[1]] = i; });
    const ev = R.events.slice(); let ci = 0;
    const cached = ev.filter(function (e) { return e.st === "CACHED"; });
    const live = ev.filter(function (e) { return e.st !== "CACHED"; });
    const span = Math.max(1, Math.max.apply(null, live.map(function (e) { return e.e || e.s; }).concat([1])) - Math.min.apply(null, live.map(function (e) { return e.s; }).concat([0])));
    const t0live = Math.min.apply(null, live.map(function (e) { return e.s; }).concat([0]));
    const Q = [];
    cached.forEach(function (e, i) { Q.push({ at: i * (tag === "run4" ? 2600 / Math.max(1, cached.length) : 18), k: "c", e: e }); });
    const off = cached.length ? cached.length * (tag === "run4" ? 2600 / cached.length : 18) + 200 : 0;
    live.forEach(function (e) { Q.push({ at: off + (e.s - t0live) / span * (target - off), k: "s", e: e }); if (e.e != null) Q.push({ at: off + (e.e - t0live) / span * (target - off) + 1, k: e.st === "FAILED" ? "f" : e.st === "ABORTED" ? "a" : "d", e: e }); });
    Q.sort(function (a, b) { return a.at - b.at; });
    const flushTo = function (idx) { while (ci <= idx && ci < lines.length) { const L = lines[ci++]; termLine(L); emit({ type: "line", text: L }); } };
    flushTo(1);
    const tStart = performance.now(); let qi = 0;
    while (qi < Q.length) {
      if (tk.aborted) return false;
      const now = performance.now() - tStart;
      while (qi < Q.length && Q[qi].at <= now) {
        const q = Q[qi++], e = q.e, s = ST.proc[e.p]; if (!s) continue;
        if (q.k === "c") { s.cached++; s.last = e.h; s.lt = e.t; if (byHash[e.h] != null) flushTo(byHash[e.h]); emit({ type: "task", st: "cached", p: e.p, h: e.h, t: e.t }); }
        else if (q.k === "s") { s.sub++; s.last = e.h; s.lt = e.t; if (byHash[e.h] != null) flushTo(byHash[e.h]); emit({ type: "task", st: "submit", p: e.p, h: e.h, t: e.t }); }
        else if (q.k === "d") { s.done++; emit({ type: "task", st: "done", p: e.p, h: e.h, t: e.t }); }
        else if (q.k === "f") { s.fail++; s.last = e.h; s.lt = e.t; emit({ type: "task", st: "fail", p: e.p, h: e.h, t: e.t }); }
      }
      refresh(); await sleep(60);
    }
    if (!R.events.length) { for (const L of lines.slice(ci)) { if (tk.aborted) return false; termLine(L); emit({ type: "line", text: L }); await sleep(120); } ci = lines.length; }
    for (; ci < lines.length;) { if (tk.aborted) return false; flushTo(ci); await sleep(lines[ci - 1] && lines[ci - 1].trim() === "" ? 30 : 45); }
    refresh(); emit({ type: "end", tag: tag, status: R.status });
    return R.status;
  }
  function attachDag(host) { const f = function () { host.innerHTML = dagSvg(true); }; views.push(f); f(); return f; }

  intake(); sources(); deliverables(); nfPane(); tab("intake");
  (function () { const r4 = NF.runs.find(function (r) { return r.tag === "run4"; }); termLine("$ cat logs/console_run4.txt   # last recorded run, " + r4.started.slice(0, 16) + " ET", "cmd"); r4.console.replace(/\n$/, "").split("\n").slice(-6).forEach(function (L) { termLine(L); }); termLine("Replay any run from Pipeline › Runs, or ask the agent.", "c"); })();
  el.querySelectorAll(".wst").forEach(function (b) { b.addEventListener("click", function () { goStep(+b.dataset.i); }); });
  function goStep(i) {
    const m = [["intake", "assets/samplesheet.csv"], ["intake", "assets/samplesheet.csv"], ["nf", "main.nf"], ["figs", "bin/stats.R"], ["figs", "verify.R"], ["del", "nextflow.config"]][i];
    tab(m[0]); openFile(m[1], W.files[m[1]], 0); el.querySelectorAll(".wst").forEach(function (x) { x.classList.toggle("sel", +x.dataset.i === i); });
  }
  return { el: el, W: W, NF: NF, tab: tab, step: step, openFile: openFile, lineEl: lineEl, scrollTo: scrollTo, run: run, termLine: termLine, addThumb: addThumb, showFig: showFig, provenance: provenance, intake: intake, short: short,
    replay: replay, openTask: openTask, attachDag: attachDag, state: ST, ansi: ansi, goStep: goStep, closeTask: function () { dr.hidden = true; }, stopReplay: function () { RP.tk.aborted = true; } };
}
