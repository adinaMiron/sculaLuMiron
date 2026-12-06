/* Equations — LaTeX written in the chapter, drawn as MathML in the preview
   and in the exported HTML (docs/FEATURES.md § X). No library: the browser
   draws MathML itself, so this works offline and from file://.

     $E = mc^2$            in the line (also \(…\))
     $$\frac{a}{b}$$       on a line of its own, centred (also \[…\])
     $$  …lines…  $$       several lines between two "$$" (or "\[" / "\]")
     ```math               a fenced block

   A "$" opens an equation only when a non-space follows it and closes one
   only after a non-space and before a non-digit, so "costă $5 sau $10" stays
   text; "\$" is a plain dollar sign. Inside `inline code` nothing changes.
   The converter covers the everyday subset of LaTeX — fractions, roots,
   powers and indices, Greek letters, operators and relations, sums,
   integrals and limits, functions, \left…\right, accents, \text, fonts
   (\mathbb, \mathcal, …), matrices, cases and aligned rows. An unknown
   command shows in red as written; nothing is ever lost from the text. */

const MATH_GREEK = {
  alpha:'α', beta:'β', gamma:'γ', delta:'δ', epsilon:'ϵ', varepsilon:'ε', zeta:'ζ', eta:'η',
  theta:'θ', vartheta:'ϑ', iota:'ι', kappa:'κ', lambda:'λ', mu:'μ', nu:'ν', xi:'ξ', omicron:'ο',
  pi:'π', varpi:'ϖ', rho:'ρ', varrho:'ϱ', sigma:'σ', varsigma:'ς', tau:'τ', upsilon:'υ',
  phi:'ϕ', varphi:'φ', chi:'χ', psi:'ψ', omega:'ω',
  Gamma:'Γ', Delta:'Δ', Theta:'Θ', Lambda:'Λ', Xi:'Ξ', Pi:'Π', Sigma:'Σ', Upsilon:'Υ',
  Phi:'Φ', Psi:'Ψ', Omega:'Ω'
};
// Ordinary symbols, drawn like a letter.
const MATH_IDENT = {
  infty:'∞', partial:'∂', nabla:'∇', emptyset:'∅', varnothing:'∅', ell:'ℓ', hbar:'ℏ',
  Re:'ℜ', Im:'ℑ', aleph:'ℵ', wp:'℘', imath:'ı', jmath:'ȷ', prime:'′', degree:'°',
  top:'⊤', bot:'⊥', angle:'∠', triangle:'△', square:'□', checkmark:'✓', dagger:'†'
};
// Operators, relations, arrows and punctuation.
const MATH_OP = {
  pm:'±', mp:'∓', times:'×', div:'÷', cdot:'⋅', ast:'∗', star:'⋆', circ:'∘', bullet:'∙',
  oplus:'⊕', ominus:'⊖', otimes:'⊗', odot:'⊙', setminus:'∖', wedge:'∧', land:'∧', vee:'∨', lor:'∨',
  cap:'∩', cup:'∪', sqcup:'⊔', uplus:'⊎', neg:'¬', lnot:'¬',
  leq:'≤', le:'≤', geq:'≥', ge:'≥', neq:'≠', ne:'≠', approx:'≈', equiv:'≡', sim:'∼', simeq:'≃',
  cong:'≅', propto:'∝', ll:'≪', gg:'≫', leqslant:'⩽', geqslant:'⩾', prec:'≺', succ:'≻',
  doteq:'≐', asymp:'≍', perp:'⊥', parallel:'∥', mid:'∣', nmid:'∤',
  in:'∈', notin:'∉', ni:'∋', subset:'⊂', supset:'⊃', subseteq:'⊆', supseteq:'⊇',
  subsetneq:'⊊', supsetneq:'⊋', forall:'∀', exists:'∃', nexists:'∄',
  to:'→', rightarrow:'→', leftarrow:'←', gets:'←', leftrightarrow:'↔', Rightarrow:'⇒',
  Leftarrow:'⇐', Leftrightarrow:'⇔', implies:'⟹', impliedby:'⟸', iff:'⟺', mapsto:'↦',
  longrightarrow:'⟶', longleftarrow:'⟵', Longrightarrow:'⟹', Longleftarrow:'⟸',
  uparrow:'↑', downarrow:'↓', updownarrow:'↕', nearrow:'↗', searrow:'↘',
  hookrightarrow:'↪', rightleftharpoons:'⇌',
  therefore:'∴', because:'∵', ldots:'…', dots:'…', cdots:'⋯', vdots:'⋮', ddots:'⋱',
  colon:':', vert:'|', Vert:'‖', lvert:'|', rvert:'|', lVert:'‖', rVert:'‖',
  langle:'⟨', rangle:'⟩', lceil:'⌈', rceil:'⌉', lfloor:'⌊', rfloor:'⌋',
  lbrace:'{', rbrace:'}', lbrack:'[', rbrack:']', backslash:'∖'
};
const MATH_BIGOP = {
  sum:'∑', prod:'∏', coprod:'∐', bigcup:'⋃', bigcap:'⋂', bigoplus:'⨁', bigotimes:'⨂',
  bigvee:'⋁', bigwedge:'⋀', bigsqcup:'⨆',
  int:'∫', iint:'∬', iiint:'∭', oint:'∮'
};
const MATH_INTEGRAL = /^(?:int|iint|iiint|oint)$/;
const MATH_FUNC = new Set(('sin cos tan cot sec csc arcsin arccos arctan sinh cosh tanh coth ' +
  'log ln lg exp arg deg dim hom ker sgn tg ctg').split(' '));
const MATH_LIMFUNC = new Set('lim limsup liminf max min sup inf det gcd lcm Pr'.split(' '));
const MATH_ACCENT = {
  hat:['^', false], widehat:['^', true], check:['ˇ', false], tilde:['~', false],
  widetilde:['~', true], bar:['¯', false], overline:['‾', true], vec:['→', false],
  overrightarrow:['→', true], overleftarrow:['←', true], dot:['˙', false], ddot:['¨', false],
  acute:['´', false], grave:['`', false], breve:['˘', false], overbrace:['⏞', true]
};
const MATH_UNDER = { underline:'_', underbrace:'⏟', underrightarrow:'→' };
const MATH_FONT = {
  mathbb:'double-struck', mathbf:'bold', boldsymbol:'bold-italic', bm:'bold-italic',
  mathcal:'script', mathscr:'script', mathfrak:'fraktur', mathsf:'sans-serif',
  mathtt:'monospace', mathrm:'normal', mathit:'italic', mathnormal:'italic'
};
const MATH_SPACE = { ',':'0.1667em', ':':'0.2222em', '>':'0.2222em', ';':'0.2778em', ' ':'0.25em',
  '!':'0', quad:'1em', qquad:'2em', enspace:'0.5em', thinspace:'0.1667em' };
const MATH_BIG = { big:'1.2em', Big:'1.8em', bigg:'2.4em', Bigg:'3em' };
// [opening, closing, column alignment] of each environment.
const MATH_ENV = {
  matrix:['', '', 'c'], smallmatrix:['', '', 'c'], pmatrix:['(', ')', 'c'], bmatrix:['[', ']', 'c'],
  Bmatrix:['{', '}', 'c'], vmatrix:['|', '|', 'c'], Vmatrix:['‖', '‖', 'c'],
  cases:['{', '', 'l'], array:['', '', 'c'],
  aligned:['', '', 'rl'], align:['', '', 'rl'], 'align*':['', '', 'rl'], split:['', '', 'rl'],
  alignat:['', '', 'rl'], 'alignat*':['', '', 'rl'], eqnarray:['', '', 'rcl'], 'eqnarray*':['', '', 'rcl'],
  gathered:['', '', 'c'], gather:['', '', 'c'], 'gather*':['', '', 'c'], equation:['', '', 'c'], 'equation*':['', '', 'c']
};

const mathEsc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/* A letter or digit in one of the Unicode mathematical alphabets — MathML
   Core draws only "normal" from mathvariant, so the font is in the letter. */
const MATH_ALPHA = {
  bold:[0x1D400, 0x1D41A, 0x1D7CE], 'bold-italic':[0x1D468, 0x1D482, 0x1D7CE],
  script:[0x1D49C, 0x1D4B6], fraktur:[0x1D504, 0x1D51E], 'double-struck':[0x1D538, 0x1D552, 0x1D7D8],
  'sans-serif':[0x1D5A0, 0x1D5BA, 0x1D7E2], monospace:[0x1D670, 0x1D68A, 0x1D7F6]
};
const MATH_ALPHA_HOLES = {
  script:{ B:'ℬ', E:'ℰ', F:'ℱ', H:'ℋ', I:'ℐ', L:'ℒ', M:'ℳ', R:'ℛ', e:'ℯ', g:'ℊ', o:'ℴ' },
  fraktur:{ C:'ℭ', H:'ℌ', I:'ℑ', R:'ℜ', Z:'ℨ' },
  'double-struck':{ C:'ℂ', H:'ℍ', N:'ℕ', P:'ℙ', Q:'ℚ', R:'ℝ', Z:'ℤ' }
};
function mathStyled(ch, font) {
  const base = MATH_ALPHA[font];
  if (!base) return ch;
  const hole = MATH_ALPHA_HOLES[font] && MATH_ALPHA_HOLES[font][ch];
  if (hole) return hole;
  const c = ch.charCodeAt(0);
  if (c >= 65 && c <= 90) return String.fromCodePoint(base[0] + c - 65);
  if (c >= 97 && c <= 122) return String.fromCodePoint(base[1] + c - 97);
  if (c >= 48 && c <= 57 && base[2]) return String.fromCodePoint(base[2] + c - 48);
  return ch;
}

/* LaTeX → the inside of a <math> element. Never throws: what it cannot
   read becomes a red <merror> holding the text as written. */
function mathParse(src, display, outerFont) {
  let i = 0;
  const n = src.length;
  const fonts = [];                                // \mathbb{…} and friends, innermost last
  const font = () => fonts[fonts.length - 1] || '';
  const err = text => ({ h: `<merror><mtext>${mathEsc(text)}</mtext></merror>` });
  const mo = (ch, attrs) => `<mo${attrs || ''}>${mathEsc(ch)}</mo>`;
  const row = nodes => nodes.length === 1 && !nodes[0].after ? nodes[0].h : `<mrow>${join(nodes)}</mrow>`;
  const join = nodes => nodes.map(x => x.h + (x.after || '')).join('');

  function skipSpace() { while (i < n && /\s/.test(src[i])) i++; }
  function readName() {                            // after the backslash
    if (/[A-Za-z]/.test(src[i] || '')) {
      const m = /^[A-Za-z]+\*?/.exec(src.slice(i));
      i += m[0].length;
      return m[0];
    }
    return src[i++] || '';
  }
  function peekCommand() {
    if (src[i] !== '\\') return null;
    const m = /^\\([A-Za-z]+\*?|.)/.exec(src.slice(i));
    return m ? m[1] : null;
  }
  // The raw text of a {…} argument (or of one character).
  function readRaw() {
    skipSpace();
    if (src[i] !== '{') return src[i++] || '';
    let depth = 0, start = ++i;
    for (; i < n; i++) {
      if (src[i] === '\\') { i++; continue; }
      if (src[i] === '{') depth++;
      else if (src[i] === '}') { if (!depth) break; depth--; }
    }
    return src.slice(start, i++);
  }
  function readOptional() {                        // [n] in \sqrt[n]{x}
    skipSpace();
    if (src[i] !== '[') return null;
    let depth = 0, start = ++i;
    for (; i < n; i++) {
      if (src[i] === '{') depth++;
      else if (src[i] === '}') depth--;
      else if (src[i] === ']' && depth <= 0) break;
    }
    return src.slice(start, i++);
  }
  // One argument: a {group} or a single token (\frac12 is 1 over 2).
  function arg() {
    skipSpace();
    if (i >= n || src[i] === '}' || src[i] === '&') return { h: '<mrow></mrow>' };
    return atom(true) || { h: '<mrow></mrow>' };
  }
  function argRow() { const a = arg(); return a.h + (a.after || ''); }
  // A delimiter after \left, \right, \big…: "(", "\{", "\langle", "." …
  function delimiter() {
    skipSpace();
    if (src[i] === '\\') {
      i++;
      const name = readName();
      if (name === '{' || name === '}' || name === '|') return name === '|' ? '‖' : name;
      return MATH_OP[name] || '';
    }
    const ch = src[i++] || '';
    return ch === '.' ? '' : ch;
  }

  function seq(stopAtRight) {
    const nodes = [];
    for (;;) {
      skipSpace();
      if (i >= n) break;
      const ch = src[i];
      if (ch === '}' || ch === '&') break;
      const cmd = peekCommand();
      if (cmd === '\\' || cmd === 'end' || cmd === 'cr') break;
      if (cmd === 'right' && stopAtRight) break;
      if (cmd === 'right') { i += 6; delimiter(); continue; }   // a \right with no \left
      if (cmd === 'displaystyle' || cmd === 'textstyle') {
        i += cmd.length + 1;
        nodes.push({ h: `<mstyle displaystyle="${cmd === 'displaystyle'}">${row(seq(stopAtRight))}</mstyle>` });
        break;
      }
      if (cmd === 'color') {
        i += 6;
        const color = readRaw().trim();
        const rest = row(seq(stopAtRight));
        nodes.push({ h: /^#?[A-Za-z0-9]+$/.test(color) ? `<mstyle mathcolor="${mathEsc(color)}">${rest}</mstyle>` : rest });
        break;
      }
      const a = atom(false);
      if (!a) continue;
      nodes.push(scripts(a));
    }
    return nodes;
  }

  // x^2, a_i, x_i^2, f', \sum_{i=1}^n … after an atom.
  function scripts(base) {
    let lower = null, upper = null, primes = '', limits = null;
    for (;;) {
      skipSpace();
      const cmd = peekCommand();
      if (cmd === 'limits' || cmd === 'nolimits') { i += cmd.length + 1; limits = cmd === 'limits'; continue; }
      const ch = src[i];
      if (ch === '^' && upper === null) { i++; upper = argRow(); continue; }
      if (ch === '_' && lower === null) { i++; lower = argRow(); continue; }
      if (ch === "'") { while (src[i] === "'") { primes += '′'; i++; } continue; }
      break;
    }
    if (primes) upper = upper === null ? mo(primes) : `<mrow>${mo(primes)}${upper}</mrow>`;
    if (lower === null && upper === null) return base;
    const under = limits === null ? base.limits : limits;
    const b = base.h;
    let h;
    if (under) {
      h = lower !== null && upper !== null ? `<munderover>${b}${lower}${upper}</munderover>`
        : lower !== null ? `<munder>${b}${lower}</munder>` : `<mover>${b}${upper}</mover>`;
    } else {
      h = lower !== null && upper !== null ? `<msubsup>${b}${lower}${upper}</msubsup>`
        : lower !== null ? `<msub>${b}${lower}</msub>` : `<msup>${b}${upper}</msup>`;
    }
    return { h, after: base.after };
  }

  // One element: a number, a letter, an operator, a {group} or a command.
  function atom(single) {
    const ch = src[i];
    if (ch === '{') {
      i++;
      const inner = seq(false);
      if (src[i] === '}') i++;
      return { h: `<mrow>${join(inner)}</mrow>` };
    }
    if (ch === '\\') { i++; return command(readName()); }
    if (ch === '^' || ch === '_') return { h: '<mrow></mrow>' };   // x^ at the very start: empty base
    if (/[0-9]/.test(ch)) {
      if (single) { i++; return { h: `<mn>${mathStyled(ch, font())}</mn>` }; }
      // 3.14 and the Romanian 3,14 are one number
      const m = /^[0-9]+(?:[.,][0-9]+)*/.exec(src.slice(i));
      i += m[0].length;
      return { h: `<mn>${mathEsc(m[0].replace(/[0-9]/g, d => mathStyled(d, font())))}</mn>` };
    }
    if (/[A-Za-z]/.test(ch)) {
      i++;
      const f = font();
      if (f === 'normal') return { h: `<mi mathvariant="normal">${ch}</mi>` };
      if (f && f !== 'italic') return { h: `<mi>${mathStyled(ch, f)}</mi>` };
      return { h: `<mi>${ch}</mi>` };
    }
    // a character outside the BMP (𝔸 pasted in) is one atom, not two halves
    const cp = src.codePointAt(i);
    const c = String.fromCodePoint(cp);
    i += c.length;
    if (c === '~') return { h: '<mspace width="0.25em"></mspace>' };
    if (c === '-') return { h: mo('−') };
    if (c === '*') return { h: mo('∗') };
    if (c === "'") return { h: mo('′') };
    if (/\p{L}/u.test(c)) return { h: `<mi>${mathEsc(c)}</mi>` };
    // brackets and |x| sit close to what they hold, wherever they are in the row
    if (c === '(' || c === ')' || c === '[' || c === ']' || c === '|') return { h: mo(c, ' stretchy="false" lspace="0" rspace="0"') };
    return { h: mo(c) };
  }

  function command(name) {
    if (MATH_GREEK[name]) {
      const g = MATH_GREEK[name];
      return { h: /[Α-Ω]/.test(g) ? `<mi mathvariant="normal">${g}</mi>` : `<mi>${g}</mi>` };
    }
    if (MATH_SPACE[name] !== undefined) return { h: `<mspace width="${MATH_SPACE[name]}"></mspace>` };
    if ('{}$%&#_'.includes(name) && name.length === 1) return { h: mo(name) };
    if (name === '|') return { h: mo('‖') };
    if (MATH_IDENT[name]) return { h: `<mi>${MATH_IDENT[name]}</mi>` };
    if (MATH_OP[name]) return { h: mo(MATH_OP[name]) };
    if (MATH_BIGOP[name]) {
      return MATH_INTEGRAL.test(name)
        ? { h: mo(MATH_BIGOP[name], ' largeop="true" movablelimits="false"'), limits: false }
        : { h: mo(MATH_BIGOP[name], ' largeop="true" movablelimits="true"'), limits: true };
    }
    if (MATH_FUNC.has(name)) return { h: `<mi>${name}</mi>`, after: '<mo>&#x2061;</mo>' };
    if (MATH_LIMFUNC.has(name)) {
      return { h: `<mo movablelimits="true" form="prefix" lspace="0" rspace="0">${name}</mo>`, limits: true, after: '<mo>&#x2061;</mo>' };
    }
    if (name === 'operatorname' || name === 'operatorname*') {
      const t = readRaw().trim();
      const ident = t.length === 1 ? `<mi mathvariant="normal">${mathEsc(t)}</mi>` : `<mi>${mathEsc(t)}</mi>`;
      return { h: ident, limits: name.endsWith('*'), after: '<mo>&#x2061;</mo>' };
    }
    if (name === 'frac' || name === 'dfrac' || name === 'tfrac' || name === 'cfrac') {
      const num = argRow(), den = argRow();
      const f = `<mfrac>${num}${den}</mfrac>`;
      if (name === 'dfrac' || name === 'cfrac') return { h: `<mstyle displaystyle="true">${f}</mstyle>` };
      if (name === 'tfrac') return { h: `<mstyle displaystyle="false">${f}</mstyle>` };
      return { h: f };
    }
    if (name === 'binom' || name === 'dbinom' || name === 'tbinom') {
      const a = argRow(), b = argRow();
      return { h: `<mrow>${mo('(')}<mfrac linethickness="0">${a}${b}</mfrac>${mo(')')}</mrow>` };
    }
    if (name === 'sqrt') {
      const index = readOptional();
      const body = argRow();
      return index === null ? { h: `<msqrt>${body}</msqrt>` }
        : { h: `<mroot>${body}${mathParse(index, display, font())}</mroot>` };
    }
    if (name === 'text' || name === 'textrm' || name === 'textnormal' || name === 'mbox' ||
        name === 'textit' || name === 'textbf' || name === 'mathop') {
      // MathML trims the ends of <mtext>; "\text{ dacă }" keeps its spaces
      const t = readRaw().replace(/\\([{}$%&#_ ])/g, '$1').replace(/^\s+|\s+$/g, '\u00a0');
      if (name === 'mathop') return { h: `<mi>${mathEsc(t.trim())}</mi>`, limits: true };
      const style = name === 'textit' ? ' style="font-style:italic"' : name === 'textbf' ? ' style="font-weight:bold"' : '';
      return { h: `<mtext${style}>${mathEsc(t)}</mtext>` };
    }
    if (MATH_FONT[name]) {
      fonts.push(MATH_FONT[name]);
      const body = argRow();
      fonts.pop();
      return { h: body };
    }
    if (MATH_ACCENT[name]) {
      const [mark, stretchy] = MATH_ACCENT[name];
      const body = argRow();
      return { h: `<mover accent="true">${body}${mo(mark, ` stretchy="${stretchy}"`)}</mover>` };
    }
    if (MATH_UNDER[name]) {
      const body = argRow();
      return { h: `<munder accentunder="true">${body}${mo(MATH_UNDER[name], ' stretchy="true"')}</munder>` };
    }
    if (name === 'overset' || name === 'stackrel' || name === 'underset') {
      const over = argRow(), base = argRow();
      return { h: name === 'underset' ? `<munder>${base}${over}</munder>` : `<mover>${base}${over}</mover>` };
    }
    if (name === 'left') {
      const open = delimiter();
      const inner = seq(true);
      let close = '';
      if (peekCommand() === 'right') { i += 6; close = delimiter(); }
      return { h: `<mrow>${open ? mo(open, ' fence="true" stretchy="true"') : ''}${join(inner)}${close ? mo(close, ' fence="true" stretchy="true"') : ''}</mrow>` };
    }
    if (name === 'middle') return { h: mo(delimiter(), ' stretchy="true"') };
    const big = /^(big|Big|bigg|Bigg)([lrm]?)$/.exec(name);
    if (big) {
      const d = delimiter(), size = MATH_BIG[big[1]];
      return { h: d ? mo(d, ` stretchy="true" minsize="${size}" maxsize="${size}"`) : '<mrow></mrow>' };
    }
    if (name === 'not') {
      skipSpace();
      const next = atom(true);
      const m = next && /^<mo>([\s\S]*)<\/mo>$/.exec(next.h);
      if (m) {
        const negated = { '=':'≠', '∈':'∉', '⊂':'⊄', '⊃':'⊅', '⊆':'⊈', '⊇':'⊉', '≡':'≢', '∼':'≁', '≈':'≉', '&lt;':'≮', '&gt;':'≯', '≤':'≰', '≥':'≱', '∣':'∤', '∃':'∄' }[m[1]];
        return { h: negated ? mo(negated) : `<mo>${m[1]}̸</mo>` };
      }
      return next || { h: '' };
    }
    if (name === 'pmod') {
      const body = argRow();
      return { h: `<mrow><mspace width="0.4em"></mspace>${mo('(')}<mo lspace="0">mod</mo><mspace width="0.3em"></mspace>${body}${mo(')')}</mrow>` };
    }
    if (name === 'bmod' || name === 'mod') return { h: '<mo lspace="0.3em" rspace="0.3em">mod</mo>' };
    if (name === 'boxed' || name === 'fbox') {
      const body = name === 'fbox' ? `<mtext>${mathEsc(readRaw())}</mtext>` : argRow();
      return { h: `<mrow style="border:1px solid;padding:0.15em 0.3em">${body}</mrow>` };
    }
    if (name === 'phantom') return { h: `<mphantom>${argRow()}</mphantom>` };
    if (name === 'textcolor') {
      const color = readRaw().trim();
      const body = argRow();
      return { h: /^#?[A-Za-z0-9]+$/.test(color) ? `<mstyle mathcolor="${mathEsc(color)}">${body}</mstyle>` : body };
    }
    if (name === 'begin') return environment(readRaw().trim());
    if (name === 'label') { readRaw(); return null; }
    if (name === 'hline' || name === 'nonumber' || name === 'notag') return null;
    if (name === 'tag') return { h: `<mspace width="2em"></mspace><mtext>(${mathEsc(readRaw())})</mtext>` };
    return err('\\' + name);
  }

  // Rows split by \\ and cells by &, until \end{name} (or the end of the text).
  function rows(endName) {
    const out = [[]];
    for (;;) {
      out[out.length - 1].push(join(seq(false)));
      if (i >= n) break;
      const cmd = peekCommand();
      if (src[i] === '&') { i++; continue; }
      if (cmd === '\\' || cmd === 'cr') {
        i += cmd.length + 1;
        readOptional();                            // \\[4pt]
        out.push([]);
        continue;
      }
      if (cmd === 'end') {
        const save = i;
        i += 4;
        const name = readRaw().trim();
        if (endName !== null) break;
        i = save + 4;                              // a stray \end at the top level
        out[out.length - 1].push(err('\\end{' + name + '}').h);
        continue;
      }
      if (src[i] === '}') { i++; continue; }       // a stray } at the top level
      break;
    }
    // "a \\" at the end leaves an empty last row
    const last = out[out.length - 1];
    if (out.length > 1 && last.length === 1 && last[0] === '') out.pop();
    return out;
  }

  // Aligned rows (align "rl…") meet at the "&" and keep display size;
  // matrices and cases are centred or left cells with room between them.
  function table(grid, align, small) {
    const width = Math.max(...grid.map(r => r.length));
    const aligned = align.length > 1 && /^r(c?l)?/.test(align) && align !== 'r';
    const body = grid.map(cells => {
      const tds = [];
      for (let c = 0; c < width; c++) {
        const a = align[c % align.length] || 'c';
        const pad = !aligned ? 'padding:0.2em 0.5em;'
          : a === 'r' ? `padding:0.2em 0 0.2em ${c ? '1em' : '0'};` : 'padding:0.2em 0;';
        const style = `text-align:${a === 'l' ? 'left' : a === 'r' ? 'right' : 'center'};${pad}${aligned ? 'math-style:normal;' : ''}`;
        tds.push(`<mtd style="${style}">${cells[c] || ''}</mtd>`);
      }
      return `<mtr>${tds.join('')}</mtr>`;
    }).join('');
    return `<mtable${small ? ' style="font-size:70%"' : ''}>${body}</mtable>`;
  }

  function environment(name) {
    const env = MATH_ENV[name];
    let align = env ? env[2] : 'c';
    if (name === 'array') {
      const spec = readRaw().replace(/[^lcr]/g, '');
      if (spec) align = spec;
    }
    if (name === 'alignat' || name === 'alignat*') readRaw();
    const grid = rows(name);
    const t = table(grid, align, name === 'smallmatrix');
    if (!env) return { h: `<mrow>${err('\\begin{' + name + '}').h}${t}</mrow>` };
    const [open, close] = env;
    return { h: `<mrow>${open ? mo(open, ' fence="true" stretchy="true"') : ''}${t}${close ? mo(close, ' fence="true" stretchy="true"') : ''}</mrow>` };
  }

  // The top level: several rows ("a &= b \\ c &= d") line up like aligned.
  if (outerFont) fonts.push(outerFont);
  const grid = rows(null);
  if (grid.length === 1 && grid[0].length === 1) return `<mrow>${grid[0][0]}</mrow>`;
  return table(grid, grid.some(r => r.length > 1) ? 'rl' : 'c', false);
}

/* A whole <math> element. tex is the source as written (not HTML-escaped);
   it travels along as an annotation, so copying the equation keeps it. */
function mathToMathML(tex, display) {
  const src = String(tex).trim();
  let body;
  try { body = mathParse(src, display); }
  catch (e) { body = `<merror><mtext>${mathEsc(src)}</mtext></merror>`; }
  return `<math${display ? ' display="block"' : ''}><semantics>${body}` +
    `<annotation encoding="application/x-tex">${mathEsc(src)}</annotation></semantics></math>`;
}

/* A display equation on its own: "$$…$$" lines or a ```math fence. The
   parser hands over HTML-escaped lines. */
function mathBlockHtml(escapedLines) {
  return `<div class="md-math">${mathToMathML(mdUnescape(escapedLines.join('\n')), true)}</div>`;
}

/* applyInline() sends its text here first, so no other inline rule (bold,
   #tags, @dates, ">=") reaches inside an equation. Each equation is set
   aside as a <wbr data-math> placeholder — one tag, which mdEmphasis()
   already counts as one character — and mathRestore() swaps the MathML in
   at the end. Backticked code is skipped. */
const MATH_INLINE_RE = /\\\$|\$\$((?:\\[\s\S]|[^\\$])+?)\$\$|\\\(([\s\S]+?)\\\)|\$(?![\s$])((?:\\[\s\S]|[^\\$])+?)(?<!\s)\$(?!\d)/g;
function mathExtractInline(text, store) {
  if (!/[$]|\\\(/.test(text)) return text;
  return text.split(/(`[^`]+`)/).map((part, k) => k % 2 ? part : part.replace(MATH_INLINE_RE,
    (m, block, paren, inline) => {
      if (m === '\\$') return '&#36;';
      const tex = block !== undefined ? block : paren !== undefined ? paren : inline;
      store.push(mathToMathML(mdUnescape(tex), block !== undefined));
      return `<wbr data-math="${store.length - 1}">`;
    })).join('');
}
function mathRestore(html, store) {
  return html.replace(/<wbr data-math="(\d+)">/g, (m, k) => store[+k] || '');
}
