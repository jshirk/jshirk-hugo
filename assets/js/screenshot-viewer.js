// Keep real image links for feed readers, modified clicks and browsers without dialog.
(() => {
  const viewer = document.querySelector('.screen-viewer');
  if (!viewer || !viewer.showModal) return;

  const stage = viewer.querySelector('.screen-stage');
  const frame = viewer.querySelector('.screen-frame');
  const smaller = viewer.querySelector('[data-zoom="out"]');
  const larger = viewer.querySelector('[data-zoom="in"]');
  let trigger, aspect, zoom;

  function resize(next, opening = false) {
    const pad = 2 * parseFloat(getComputedStyle(stage).paddingLeft);
    // Measure the frame before scrollbars, so zooming back out always restores Fit.
    const fit = Math.max(1, Math.min(stage.offsetWidth - pad, (stage.offsetHeight - pad) * aspect));
    const limit = Math.max(1, Number(frame.firstChild.getAttribute('width')) / fit);
    // On a phone a wide image already fills the column. Open one step closer.
    if (opening && fit <= trigger.offsetWidth * 1.1) next = 2;
    zoom = Math.max(1, Math.min(next, limit));
    const x = opening ? .5 : (stage.scrollLeft + stage.clientWidth / 2) / stage.scrollWidth;
    const y = opening ? .5 : (stage.scrollTop + stage.clientHeight / 2) / stage.scrollHeight;
    frame.style.width = fit * zoom + 'px';
    stage.scrollLeft = x * stage.scrollWidth - stage.clientWidth / 2;
    stage.scrollTop = y * stage.scrollHeight - stage.clientHeight / 2;
    smaller.disabled = zoom === 1;
    larger.disabled = zoom === limit;
  }

  for (const image of document.querySelectorAll('.post-content a > img[data-product="screen"]')) {
    const link = image.parentElement;
    if (link.href !== image.src) continue;
    link.setAttribute('aria-haspopup', 'dialog');
    link.addEventListener('click', event => {
      if (event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      trigger = link;
      const bounds = link.getBoundingClientRect();
      aspect = bounds.width / bounds.height;
      const copy = image.cloneNode();
      copy.loading = 'eager';
      copy.draggable = false;
      frame.replaceChildren(copy);
      viewer.showModal();
      resize(1, true);
    });
  }

  smaller.addEventListener('click', () => resize(zoom / 2));
  larger.addEventListener('click', () => resize(zoom * 2));
  viewer.querySelector('[data-zoom="fit"]').addEventListener('click', () => resize(1));
  window.addEventListener('resize', () => { if (viewer.open) resize(zoom); });
  viewer.addEventListener('click', event => {
    if (!event.target.closest('form')) viewer.close();
  });
  viewer.addEventListener('close', () => {
    if (viewer.open) return;
    frame.replaceChildren();
    trigger.focus({ preventScroll: true });
  });
})();
