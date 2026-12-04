/* The #HEX and HSL codes of a colour as two buttons beside a picker; a click
   copies the text shown. Loaded by index.html and editor.html, whose markup is
   a .colorCodes box holding the two buttons, inside the panel wrap() opens. */

/* "#3f6b52" or "#fff" -> {h, s, l}, or null. */
function hexToHsl(str){
  const m = /^#?([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.exec(String(str).trim());
  if (!m) return null;
  let h = m[1];
  if (h.length === 3) h = h[0]+h[0]+h[1]+h[1]+h[2]+h[2];
  const r = parseInt(h.slice(0,2),16)/255,
        g = parseInt(h.slice(2,4),16)/255,
        b = parseInt(h.slice(4,6),16)/255;
  const max = Math.max(r,g,b), min = Math.min(r,g,b), d = max - min;
  let H = 0;
  if (d){
    if (max === r) H = ((g - b) / d) % 6;
    else if (max === g) H = (b - r) / d + 2;
    else H = (r - g) / d + 4;
    H = Math.round(H * 60); if (H < 0) H += 360;
  }
  const L = (max + min) / 2;
  const S = d ? d / (1 - Math.abs(2 * L - 1)) : 0;
  return { h: H, s: Math.round(S * 100), l: Math.round(L * 100) };
}

window.ScuLaColorCodes = (function () {
  'use strict';
  let probe = null;

  // Any opaque CSS colour (an imported SVG may say "red" or "rgb(…)") as
  // #RRGGBB; null for no fill, transparency and anything that is not a colour.
  function toHex(color) {
    if (typeof color !== 'string' || !color) return null;
    probe = probe || document.createElement('canvas').getContext('2d');
    // an assignment the canvas rejects leaves the previous value standing
    const read = base => { probe.fillStyle = base; probe.fillStyle = color; return probe.fillStyle; };
    const hex = read('#000000');
    return /^#[0-9a-f]{6}$/.test(hex) && hex === read('#ffffff') ? hex.toUpperCase() : null;
  }

  function paint(box, color) {
    const hex = toHex(color);
    box.hidden = !hex;
    if (!hex) return;
    const c = hexToHsl(hex), buttons = box.querySelectorAll('button');
    buttons[0].textContent = hex;
    buttons[1].textContent = `hsl(${c.h}, ${c.s}%, ${c.l}%)`;
  }

  async function copy(text) {
    try { await navigator.clipboard.writeText(text); return true; }
    catch (e) { /* denied or missing, as on plain http: the old way below */ }
    const active = document.activeElement;
    const area = document.createElement('textarea');
    area.value = text;
    area.setAttribute('readonly', '');
    area.style.cssText = 'position:fixed;opacity:0;pointer-events:none';
    document.body.appendChild(area);
    area.select();
    let copied = false;
    try { copied = document.execCommand('copy'); } catch (e) {}
    area.remove();
    if (active) active.focus({ preventScroll: true });
    return copied;
  }

  // report(copied, text) is the page's own message, in its language
  function bind(box, report) {
    box.addEventListener('click', async e => {
      const button = e.target.closest('button');
      if (!button) return;
      const text = button.textContent;
      report(await copy(text), text);
    });
  }

  // A panel around the browser's own palette. A click on `control` opens the
  // panel (the #HEX / HSL copy buttons over the colour input) and the palette
  // together; a second click with nothing else pressed in between closes both
  // and applies the colour shown, which the native picker never does for an
  // unchanged colour. A .tb-color-swatch or .colorSwatch inside `control`
  // shows the colour. current(), if given, names the colour the panel opens
  // on (a selected shape's); the returned refresh() repaints after a script
  // set input.value itself.
  function wrap(control, pop, report, current) {
    const input = pop.querySelector('input[type="color"]');
    const box = pop.querySelector('.colorCodes');
    const swatch = control.querySelector('.tb-color-swatch, .colorSwatch');
    let armed = false;
    const show = () => {
      paint(box, input.value);
      if (swatch) swatch.style.background = input.value;
    };
    const setOpen = open => {
      pop.hidden = !open;
      armed = open;
      control.setAttribute('aria-expanded', String(open));
    };
    function place() {
      const r = control.getBoundingClientRect(), w = pop.offsetWidth, h = pop.offsetHeight;
      pop.style.left = Math.max(4, Math.min(r.left, window.innerWidth - w - 4)) + 'px';
      // Under the button; above it when a short screen (a phone with its
      // keyboard up) has no room below; else as low as still fits on screen.
      let top = r.bottom + 4;
      if (top + h > window.innerHeight - 4) {
        top = r.top - 4 - h >= 4 ? r.top - 4 - h : Math.max(4, window.innerHeight - h - 4);
      }
      pop.style.top = top + 'px';
    }
    ['input', 'change'].forEach(type => input.addEventListener(type, show));
    bind(box, report);
    show();

    control.addEventListener('click', () => {
      if (armed) {
        setOpen(false);
        input.dispatchEvent(new Event('input', { bubbles: true }));
        input.dispatchEvent(new Event('change', { bubbles: true }));
        return;
      }
      const hex = current && toHex(current());
      if (hex) { input.value = hex.toLowerCase(); show(); }
      setOpen(true);
      place();
      // Chrome anchors the palette where the input was last painted, so wait
      // until the panel has been drawn in place; the click's activation lasts.
      requestAnimationFrame(() => requestAnimationFrame(() => {
        if (pop.hidden) return;
        try { input.showPicker(); } catch (e) { /* no showPicker: the input is right there */ }
      }));
    });
    // Pressing or focusing anything but the control makes its next click a
    // first one; only a press outside closes the panel, since applying a
    // colour focuses the page's editor and the codes must stay to be copied.
    const elsewhere = e => !pop.hidden && !control.contains(e.target);
    document.addEventListener('pointerdown', e => {
      if (!elsewhere(e)) return;
      armed = false;
      if (!pop.contains(e.target)) setOpen(false);
    }, true);
    document.addEventListener('focusin', e => {
      if (elsewhere(e) && !pop.contains(e.target)) armed = false;
    }, true);
    document.addEventListener('keydown', e => {
      if (e.key !== 'Escape' || pop.hidden) return;
      setOpen(false);
      control.focus();
    });
    window.addEventListener('resize', () => setOpen(false));
    return { refresh: show };
  }

  return { paint, bind, toHex, wrap };
})();
