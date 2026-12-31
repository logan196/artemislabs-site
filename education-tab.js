// Education tab under "Try our product". Add-on for the exported site; move into the app source when available.
(() => {
  const find = (root, text) => [...root.querySelectorAll('a')].find(a => a.textContent.trim() === text && a.offsetParent);
  const place = () => {
    const nav = document.querySelector('nav [aria-controls="mobile-nav"]')?.closest('nav');
    if (nav) {
      let tab = document.getElementById('edu-tab');
      const anchor = find(nav, 'Try our product') || find(nav, 'Book a demo');
      const wide = window.innerWidth >= 768;
      if (wide && anchor) {
        if (!tab) {
          tab = document.createElement('a');
          tab.id = 'edu-tab';
          tab.href = 'education/';
          tab.textContent = 'Education \u00b7 coming soon';
          tab.style.cssText = 'position:absolute;white-space:nowrap;font-size:12px;letter-spacing:.04em;color:#5eead4;padding:5px 4px;text-align:center';
          nav.appendChild(tab);
        }
        const a = anchor.getBoundingClientRect(), n = nav.getBoundingClientRect();
        const left = Math.min(a.left - n.left + a.width / 2 - tab.offsetWidth / 2, n.width - tab.offsetWidth - 8);
        tab.style.left = left + 'px';
        tab.style.top = (a.bottom - n.top + 2) + 'px';
      } else if (tab) tab.remove();
    }
    const menu = document.getElementById('mobile-nav');
    if (menu && !menu.querySelector('#edu-item')) {
      const after = find(menu, 'Try our product');
      if (after) {
        const item = after.cloneNode(false);
        item.id = 'edu-item';
        item.href = 'education/';
        item.removeAttribute('target');
        item.textContent = 'Education \u00b7 coming soon';
        after.after(item);
      }
    }
  };
  let queued = false;
  const queue = () => { if (!queued) { queued = true; requestAnimationFrame(() => { queued = false; place(); }); } };
  const start = () => {
    queue();
    new MutationObserver(queue).observe(document.body, {childList: true, subtree: true});
    addEventListener('resize', queue);
    document.fonts.ready.then(queue);
  };
  // wait until the app has hydrated before adding anything
  if (document.readyState === 'complete') setTimeout(start, 300); else addEventListener('load', () => setTimeout(start, 300), {once: true});
})();
