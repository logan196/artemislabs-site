/* Artemis DTI Workspace — briefing / loading screen controller.
   Owns the #boot overlay: progress, the two real brain slices, and the finding.
   Every number shown here is passed in from data/mice.json at run time;
   none of them is written into this file. */
(function () {
  "use strict";
  var el = document.getElementById("boot");
  if (!el) return;

  var qs = new URLSearchParams(location.search);
  var $ = function (id) { return document.getElementById(id); };
  var bar = $("bfFill"), stat = $("bfStat"), go = $("bfGo"), esc = $("bfEsc");
  var app = $("app");

  /* aria-modal is only honest if the workspace behind really is out of reach. */
  function seal(on) { if (app) { if (on) app.setAttribute("inert", ""); else app.removeAttribute("inert"); } }
  seal(true);
  var done = false, resolveDone, pct = 0;
  var whenDone = new Promise(function (r) { resolveDone = r; });

  function setPct(p) { pct = Math.max(pct, p); bar.style.width = pct + "%"; }

  function say(text, isErr) {
    stat.textContent = text;
    stat.classList.toggle("err", !!isErr);
  }

  function arm(label) {
    go.classList.add("on");
    go.disabled = false;
    if (label) go.textContent = label;
    esc.classList.add("on");
    // only take focus if nothing else has it, so we never interrupt a reader
    if (document.activeElement === document.body || document.activeElement === null) go.focus();
  }

  function dismiss() {
    if (done) return;
    done = true;
    el.classList.add("gone");
    seal(false);
    setTimeout(function () { el.hidden = true; }, 560);
    resolveDone();
  }

  go.addEventListener("click", dismiss);
  document.addEventListener("keydown", function (e) {
    if (!done && (e.key === "Escape" || (e.key === "Enter" && go.classList.contains("on")))) dismiss();
  });

  /* ---- number formatting (values always come from the caller) ---- */
  function f(v, d) { return Number(v).toFixed(d); }
  function sgn(v, d) { return (v >= 0 ? "+" : "−") + Math.abs(v).toFixed(d); }
  function pfmt(p) {
    if (p == null || !isFinite(p)) return "";
    if (p >= 0.001) return "p = " + f(p, 3);
    var e = Math.floor(Math.log10(p)), m = p / Math.pow(10, e);
    var sup = String(Math.abs(e)).split("").map(function (c) { return "⁰¹²³⁴⁵⁶⁷⁸⁹"[+c]; }).join("");
    return "p = " + f(m, 1) + "\u00d710\u207b" + sup;
  }

  /* ---- public API, called from dti.js ---- */
  window.__boot = {
    whenDone: whenDone,
    dismissed: function () { return done; },

    step: function (p, text) { setPct(p); if (text) say(text); },

    /* which: "ctrl" | "btbr"; src/ol are <canvas> drawn by dti.js */
    brain: function (which, src, ol, caption) {
      var fig = el.querySelector('.bf-brain[data-g="' + which + '"]');
      if (!fig) return;
      var box = fig.querySelector(".bf-cv");
      var paint = function (from, to) {
        if (!from || !to) return;
        to.width = from.width; to.height = from.height;
        to.getContext("2d").drawImage(from, 0, 0);
      };
      paint(src, fig.querySelector(".bf-main"));
      paint(ol, fig.querySelector(".bf-ol"));
      if (caption) fig.querySelector(".bf-meta").innerHTML = caption;
      box.classList.add("sweep");
      requestAnimationFrame(function () { box.classList.add("on"); });
    },

    /* d: {roi, measure, ctrl, btbr, pct, g, ci:[lo,hi], p, nC, nB, below,
           redPct, redSep, redP} — all read from data/mice.json */
    finding: function (d) {
      var box = $("bfFind");
      if (!box) return;
      var big = box.querySelector(".big"), sub = box.querySelector(".sub");

      big.innerHTML =
        d.roi + " · " + d.measure + "&nbsp; " +
        '<span class="v">' + f(d.ctrl, 3) + "</span> → " +
        '<span class="v">' + f(d.btbr, 3) + "</span>&nbsp; " +
        '<span class="d">' + sgn(d.pct, 1) + "%</span>";

      var parts = [
        "Hedges g " + sgn(d.g, 2) + " [" + sgn(d.ci[0], 2) + ", " + sgn(d.ci[1], 2) + "]",
        "Welch t, Holm across 5 ROIs · " + pfmt(d.p),
        "n = " + d.nB + " BTBR vs " + d.nC + " C57BL/6J"
      ];
      var lines = [parts.join("  ·  ")];
      if (d.below != null) {
        lines.push(
          d.below === d.nB
            ? "<i>Every BTBR mouse sits below every control.</i>"
            : "<i>" + d.below + " of " + d.nB + " BTBR mice sit below the whole control range</i> — one overlaps it."
        );
      }
      if (d.redPct != null) {
        lines.push(
          "Left–right (commissural) signal in the same window: <i>" + sgn(d.redPct, 0) + "%</i>" +
          (d.redSep ? ", separating the groups completely" : "") +
          " — provisional, the gradient table was recovered blindly."
        );
      }
      sub.innerHTML = lines.join("<br>");
      box.hidden = false;
      requestAnimationFrame(function () { box.classList.add("on"); });
    },

    ready: function (text) {
      setPct(100);
      say(text || "Ready");
      arm("Enter the workspace →");
    },

    reopen: function () {
      done = false;
      el.hidden = false;
      seal(true);
      requestAnimationFrame(function () { el.classList.remove("gone"); go.focus(); });
    },

    fail: function (msg) {
      say("Could not stage the brains: " + msg, true);
      arm("Continue anyway →");
    }
  };

  /* Never trap anyone behind a stalled load. */
  setTimeout(function () {
    if (!done && !go.classList.contains("on")) {
      say("Still staging — you can go in now");
      arm("Enter the workspace →");
    }
  }, 20000);

  /* Internal/embed escape hatch. */
  if (qs.has("nobrief") || qs.has("embed")) { el.hidden = true; done = true; seal(false); resolveDone(); }
})();
