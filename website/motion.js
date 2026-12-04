/* Motion is bundled locally. Application state and persistence never wait for it. */
const motion = (() => {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const preferenceKey = 'qingxing-motion-preference';
  let followSystem = false;
  try { followSystem = localStorage.getItem(preferenceKey) === 'system'; } catch {}
  const prefersReducedMotion = () => followSystem && matchMedia(reduced.media).matches;
  const ease = [.22, .72, .22, 1];
  const milliseconds = { feedback: 150, step: 190, route: 210, surface: 270 };
  const running = new Map();
  const outgoing = new Map();
  let snapshotSheet;
  let snapshotCss;
  let surface = null;

  function stop(node) {
    const current = running.get(node);
    if (!current) return;
    running.delete(node);
    current.controls.cancel();
    current.cleanup?.();
  }

  function play(node, frames, time, { spring = false, cleanup, opacityTiming } = {}) {
    stop(node);
    if (prefersReducedMotion() || !node.animate) {
      cleanup?.();
      return;
    }
    let controls;
    const native = () => {
      const timing = { duration: time, easing: 'cubic-bezier(.22,.72,.22,1)', fill: 'both' };
      if (!opacityTiming) return node.animate(frames, timing);
      const movement = node.animate({ transform: frames.transform }, timing);
      const fade = node.animate(opacityTiming.map((offset, i) => ({ offset, opacity: frames.opacity[i] })), {
        ...timing, easing: 'linear'
      });
      return {
        cancel() { movement.cancel(); fade.cancel(); },
        finished: Promise.all([movement.finished, fade.finished])
      };
    };
    try {
      const engine = window.ClearStepMotion;
      controls = engine ? engine.animate(node, frames, {
        duration: time / 1000,
        ease,
        ...(spring && { type: engine.spring, bounce: 0 }),
        ...(opacityTiming && { opacity: { type: 'keyframes', duration: time / 1000, times: opacityTiming, ease: 'linear' } })
      }) : native();
    } catch {
      try {
        controls = native();
      } catch {
        cleanup?.();
        return;
      }
    }
    const current = { controls, cleanup };
    running.set(node, current);
    Promise.resolve(controls.finished ?? controls).then(
      () => { if (running.get(node) === current) stop(node); },
      () => { if (running.get(node) === current) stop(node); }
    );
  }

  function boxes(...nodes) {
    return prefersReducedMotion() ? [] : nodes.filter(node => node?.getClientRects().length)
      .map(node => [node, node.getBoundingClientRect()]);
  }

  // Measure the visible pose before cancelling the previous animation.
  function settle(measured, time = milliseconds.step, spring = false, minOffset = -Infinity) {
    for (const [node, before] of measured) {
      stop(node);
      if (!node.getClientRects().length) continue;
      const after = node.getBoundingClientRect();
      const change = before.top - after.top;
      const dy = Math.max(change, node.tagName === 'FOOTER' ? Math.max(minOffset, -22) : minOffset);
      if (Math.abs(dy) > 1 && (spring || Math.abs(dy) < 180)) {
        play(node, { transform: [`translateY(${dy}px)`, 'none'] }, time, { spring });
      }
    }
  }

  function pose(node) {
    if (!running.has(node)) return null;
    const { transform, opacity } = getComputedStyle(node);
    return { transform, opacity };
  }

  function reveal(node, { x = 0, y = 7, time = milliseconds.feedback, alpha = .9, from = pose(node) } = {}) {
    if (!node?.getClientRects().length) return;
    const transform = from?.transform || `translate(${x}px, ${y}px)`;
    const opacity = from?.opacity || alpha;
    play(node, { transform: [transform, 'none'], opacity: [opacity, 1] }, time);
  }

  function prepareSnapshotStyles() {
    if (snapshotCss !== undefined) return;
    const sheet = document.querySelector('link[rel="stylesheet"]')?.sheet;
    if (!sheet) return;
    try {
      snapshotCss = Array.from(sheet.cssRules, rule => rule.cssText).join('\n') + `
        *, *::before, *::after {
          animation: none !important; transition: none !important;
          pointer-events: none !important; outline: none !important;
        }`;
      if (typeof CSSStyleSheet.prototype.replaceSync === 'function') {
        snapshotSheet = new CSSStyleSheet();
        snapshotSheet.replaceSync(snapshotCss);
      }
    } catch {
      snapshotSheet = undefined;
    }
  }
  addEventListener('load', () => {
    if ('requestIdleCallback' in window) requestIdleCallback(prepareSnapshotStyles);
    else setTimeout(prepareSnapshotStyles, 0);
  }, { once: true });

  // Capture the outgoing pixels as a styled, isolated DOM copy. The copy's
  // controls, IDs and handlers never enter the document or tab order.
  function capture(node) {
    if (prefersReducedMotion() || !node?.animate || !node.attachShadow || !('inert' in HTMLElement.prototype)) return null;
    const rect = node.getBoundingClientRect();
    if (!rect.width || !rect.height || rect.bottom <= 0 || rect.top >= innerHeight) return null;
    prepareSnapshotStyles();
    if (!snapshotCss) return null;
    const host = document.createElement('div');
    host.className = 'motion-ghost';
    host.setAttribute('aria-hidden', 'true');
    host.setAttribute('inert', '');
    host.style.willChange = 'transform, opacity';
    const shadow = host.attachShadow({ mode: 'closed' });
    if (snapshotSheet && 'adoptedStyleSheets' in shadow) shadow.adoptedStyleSheets = [snapshotSheet];
    else {
      const style = document.createElement('style');
      style.textContent = snapshotCss;
      shadow.append(style);
    }
    const copy = node.cloneNode(true);
    copy.classList.remove('motion-surface-target');
    copy.querySelectorAll('.motion-surface-target').forEach(child => child.classList.remove('motion-surface-target'));
    copy.style.cssText += ';position:static!important;margin:0!important;transform:none!important;opacity:1!important';
    copy.style.width = `${rect.width}px`;
    copy.style.maxWidth = 'none';
    const fields = node.querySelectorAll('input,textarea,select');
    copy.querySelectorAll('input,textarea,select').forEach((field, i) => {
      field.value = fields[i].value;
      if (field.type === 'radio' || field.type === 'checkbox') field.checked = fields[i].checked;
    });
    let branch = copy;
    for (let parent = node.parentElement; parent && parent !== document.body; parent = parent.parentElement) {
      const scope = parent.cloneNode(false);
      scope.removeAttribute('hidden');
      scope.style.cssText = 'display:contents!important';
      branch = scope.appendChild(branch).parentNode;
    }
    shadow.append(branch);
    Object.assign(host.style, {
      top: `${rect.top}px`, left: `${rect.left}px`,
      width: `${rect.width}px`, height: `${rect.height}px`
    });
    return { node, host, rect, opacity: getComputedStyle(node).opacity };
  }

  function depart(snapshot, { channel, x = 0, y = -6, time = milliseconds.feedback, paired = false } = {}) {
    if (channel && outgoing.has(channel)) stop(outgoing.get(channel).host);
    if (!snapshot) return;
    const { host, opacity } = snapshot;
    if (channel === 'scene') host.classList.add('motion-ambient');
    snapshot.scroll = scrollY;
    document.body.append(host);
    if (channel) outgoing.set(channel, snapshot);
    play(host, {
      transform: ['none', `translate(${x}px,${y}px)`],
      opacity: paired ? [opacity, opacity, 0, 0] : [opacity, 0]
    }, time, {
      opacityTiming: paired ? [0, .22, .46, 1] : null,
      cleanup: () => {
        host.remove();
        if (outgoing.get(channel) === snapshot) outgoing.delete(channel);
      }
    });
  }

  function exit(node, options) {
    depart(capture(node), options);
  }

  function swap(previous, node, { channel, x = 0, y = 8, time = milliseconds.step } = {}) {
    const earlier = outgoing.get(channel);
    const returning = earlier?.node === node;
    const rect = returning ? earlier.host.getBoundingClientRect() : null;
    const alpha = returning ? getComputedStyle(earlier.host).opacity : .55;
    stop(node);
    const end = rect && node.getBoundingClientRect();
    const transform = end ? `translate(${rect.left - end.left}px,${rect.top - end.top}px)` : null;
    depart(previous, { channel, x: -x, y: -y, paired: Boolean(previous) });
    if (previous && !returning) {
      play(node, {
        transform: [`translate(${x}px,${y}px)`, 'none'],
        opacity: [.04, .04, 1, 1]
      }, time, { opacityTiming: [0, 60 / time, 112 / time, 1] });
    } else reveal(node, { x, y, time, from: transform && { transform, opacity: alpha }, alpha });
  }

  function track(marker, anchor, before) {
    stop(marker);
    const host = marker.parentElement.getBoundingClientRect();
    const end = anchor.getBoundingClientRect();
    Object.assign(marker.style, {
      left: `${end.left - host.left}px`, top: `${end.top - host.top}px`,
      width: `${end.width}px`, height: `${end.height}px`
    });
    marker.hidden = false;
    if (!before || !before.width) return;
    play(marker, {
      transform: [`translateX(${before.left - end.left}px) scaleX(${before.width / end.width})`, 'none']
    }, milliseconds.route, { spring: true });
  }

  function source(pane) {
    return surface?.pane === pane ? surface.layer.getBoundingClientRect() : pane.getBoundingClientRect();
  }

  function morph(before, pane, time = milliseconds.surface) {
    if (surface) stop(surface.layer);
    if (!before?.width || !before.height || prefersReducedMotion() || !pane.animate) return;
    const end = pane.getBoundingClientRect();
    if (!end.width || !end.height) return;
    if ([before.left - end.left, before.top - end.top, before.width - end.width, before.height - end.height]
      .every(delta => Math.abs(delta) < 1)) return;
    const style = getComputedStyle(pane);
    const layer = document.createElement('div');
    layer.className = 'motion-surface';
    layer.setAttribute('aria-hidden', 'true');
    Object.assign(layer.style, {
      left: `${end.left}px`, top: `${end.top}px`,
      width: `${end.width}px`, height: `${end.height}px`,
      background: style.backgroundColor, border: style.border,
      borderRadius: style.borderRadius, boxShadow: style.boxShadow
    });
    const y = Math.max(-before.height / 2, Math.min(before.top, innerHeight - 36));
    const transform = `translate(${before.left - end.left}px,${y - end.top}px) scale(${before.width / end.width},${before.height / end.height})`;
    document.body.append(layer);
    pane.classList.add('motion-surface-target');
    surface = { layer, pane, scroll: scrollY };
    play(layer, { transform: [transform, 'none'] }, time, {
      spring: true,
      cleanup: () => {
        layer.remove();
        pane.classList.remove('motion-surface-target');
        surface = null;
      }
    });
  }

  function travel(content, before, pane, previous, channel) {
    const end = pane.getBoundingClientRect();
    const delta = (before.left + before.width / 2) - (end.left + end.width / 2);
    const bounds = content.getBoundingClientRect();
    const x = Math.max(10 - bounds.left, Math.min(delta, innerWidth - bounds.right - 10));
    const sourceTop = Math.max(-before.height / 2, Math.min(before.top, innerHeight - 36));
    const y = sourceTop - end.top;
    const transform = `translate(${x}px,${y}px)`;
    depart(previous, { channel, x: -x * .55, y: -y * .55, paired: Boolean(previous) });
    play(content, {
      transform: [transform, 'none'],
      opacity: previous ? [.05, .05, 1, 1] : [.55, 1]
    }, milliseconds.surface, { spring: true, opacityTiming: previous ? [0, .24, .46, 1] : null });
  }

  function changingSurface(pane) {
    return surface?.pane === pane ? source(pane) : null;
  }

  function clear({ keepExit } = {}) {
    const exempt = outgoing.get(keepExit)?.host;
    for (const node of running.keys()) if (node !== exempt) stop(node);
  }

  const preference = document.getElementById('motionFollowSystem');
  function syncPreference() {
    if (preference) preference.checked = followSystem;
    document.documentElement.toggleAttribute('data-motion-enabled', !prefersReducedMotion());
    if (prefersReducedMotion()) clear();
  }
  preference?.addEventListener('change', () => {
    followSystem = preference.checked;
    syncPreference();
    try { localStorage.setItem(preferenceKey, followSystem ? 'system' : 'full'); } catch {}
  });
  reduced.addEventListener?.('change', syncPreference);
  syncPreference();
  addEventListener('resize', clear);
  addEventListener('scroll', () => {
    if (surface && surface.scroll !== scrollY) stop(surface.layer);
    for (const snapshot of outgoing.values()) {
      if (snapshot.scroll !== scrollY) stop(snapshot.host);
    }
  }, { passive: true });

  return { boxes, settle, reveal, source, morph, changingSurface, clear, milliseconds, stop, track, travel, capture, depart, exit, swap };
})();
