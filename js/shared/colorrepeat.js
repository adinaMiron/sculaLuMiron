/* A second click on a colour picker takes the colour it already shows.
   The first click opens the palette as usual. A click on the same picker (or
   its label) with nothing else touched in between does not reopen it: it sends
   input + change with the current value, which the native picker never does for
   a colour that did not change. Loaded by index.html and editor.html. */
(function () {
  'use strict';
  let armed = null; // the picker whose palette the last click opened

  const control = input => input.closest('label') || input;
  function forgetOutside(e) {
    if (armed && !control(armed).contains(e.target)) armed = null;
  }
  document.addEventListener('pointerdown', forgetOutside, true);
  document.addEventListener('focusin', forgetOutside, true);

  document.addEventListener('click', e => {
    const input = e.target;
    if (!(input instanceof HTMLInputElement) || input.type !== 'color') return;
    if (armed !== input) { armed = input; return; }
    armed = null;
    e.preventDefault(); // keeps the palette closed
    input.dispatchEvent(new Event('input', { bubbles: true }));
    input.dispatchEvent(new Event('change', { bubbles: true }));
  }, true);
})();
