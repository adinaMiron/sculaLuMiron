/* The #HEX and HSL codes of a colour as two buttons beside a picker; a click
   copies the text shown. Loaded by index.html and editor.html, whose markup is
   a .colorCodes box holding the two buttons. */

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

  return { paint, bind, toHex };
})();
