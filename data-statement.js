(function () {
  function build() {
    if (document.getElementById("data-statement")) return;
    var anchor = document.getElementById("contact");
    if (!anchor || !anchor.parentNode) return false;
    var css = document.createElement("style");
    css.textContent =
      "#data-statement{padding:72px 24px;border-top:1px solid rgba(255,255,255,0.08)}" +
      "#data-statement .ds-wrap{max-width:1080px;margin:0 auto;display:grid;grid-template-columns:1.05fr 1fr;gap:48px;align-items:center}" +
      "#data-statement .ds-eyebrow{font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:11px;letter-spacing:.3em;color:#14b8a6;text-transform:uppercase;margin:0 0 14px}" +
      "#data-statement h2{font-size:clamp(26px,3.4vw,38px);line-height:1.15;font-weight:600;color:#f8fafc;margin:0 0 16px}" +
      "#data-statement p.ds-body{color:#cbd5e1;font-size:16px;line-height:1.65;margin:0 0 12px;max-width:520px}" +
      "#data-statement p.ds-fine{color:#94a3b8;font-size:13px;line-height:1.6;margin:0;max-width:520px}" +
      "#data-statement svg{width:100%;height:auto;display:block}" +
      "#data-statement .ds-box{fill:rgba(20,184,166,0.05);stroke:#14b8a6;stroke-width:1.5;stroke-dasharray:5 6}" +
      "#data-statement .ds-lbl{font:11px ui-monospace,Menlo,monospace;letter-spacing:.18em;fill:#94a3b8}" +
      "#data-statement .ds-lbl-t{fill:#14b8a6}" +
      "#data-statement .ds-dot{fill:#46ecd5;opacity:0}" +
            "@keyframes ds-in{0%{transform:translateX(0);opacity:0}8%{opacity:1}34%{transform:translateX(var(--dx));opacity:1}72%{transform:translateX(var(--dx));opacity:1}88%{transform:translateX(var(--dx));opacity:0}100%{opacity:0;transform:translateX(var(--dx))}}" +
      "@keyframes ds-box{0%,70%{stroke-opacity:1}80%{stroke-opacity:.35}100%{stroke-opacity:1}}" +
            "#data-statement .ds-dot{animation:ds-in 9s ease-in-out infinite}" +
      "#data-statement .ds-box{animation:ds-box 9s ease-in-out infinite}" +
            "@media (prefers-reduced-motion:reduce){#data-statement .ds-dot{animation:none;opacity:1;transform:translateX(var(--dx))}#data-statement .ds-box{animation:none}}" +
      "@media (max-width:820px){#data-statement{padding:56px 20px}#data-statement .ds-wrap{grid-template-columns:1fr;gap:28px}}";
    var dots = "";
    var rows = [58, 90, 122, 154];
    for (var i = 0; i < rows.length; i++) {
      for (var j = 0; j < 2; j++) {
        var d = (i * 2 + j) * 0.55;
        dots += '<circle class="ds-dot" cx="' + (36 + j * 22) + '" cy="' + rows[i] + '" r="5" style="--dx:' + (200 + j * 40 + (i % 2) * 30) + 'px;animation-delay:' + d.toFixed(2) + 's"/>';
      }
    }
    var sec = document.createElement("section");
    sec.id = "data-statement";
    sec.setAttribute("aria-label", "Data and compliance");
    sec.innerHTML =
      '<div class="ds-wrap"><div>' +
      '<p class="ds-eyebrow">Data and compliance</p>' +
      "<h2>Your data stays in your project.</h2>" +
      '<p class="ds-body">We work with public and non-PHI research data. Every project runs in its own isolated storage and compute, encrypted in transit and at rest. We never train shared models on client data, and we delete it when the project ends or when you ask in writing.</p>' +
      '<p class="ds-fine">We do not accept PHI today. We hold no SOC 2 report and make no HIPAA claim.</p>' +
      "</div>" +
      '<div><svg viewBox="0 0 440 210" role="img" aria-label="Data enters an isolated project boundary and is deleted when the project ends">' +
      '<rect class="ds-box" x="190" y="24" width="230" height="162" rx="14"/>' +
      '<text class="ds-lbl" x="28" y="30">YOUR DATA</text>' +
      '<text class="ds-lbl ds-lbl-t" x="206" y="46">ISOLATED PROJECT</text>' +
      '<text class="ds-lbl" x="206" y="176">DELETED AT THE END</text>' +
      dots + "</svg></div></div>";
    anchor.parentNode.insertBefore(sec, anchor);
    anchor.parentNode.insertBefore(css, sec);
    return true;
  }
  function go() {
    var tries = 0;
    (function t() {
      if (build() !== false || ++tries > 40) return;
      setTimeout(t, 250);
    })();
  }
  if (document.readyState === "complete") setTimeout(go, 600);
  else window.addEventListener("load", function () { setTimeout(go, 600); });
})();
