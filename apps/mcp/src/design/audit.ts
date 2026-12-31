// The dependency-free DOM audit the agent runs on its own rendered page (Playwright
// `page.evaluate`, Chrome DevTools, any console). A Worker cannot render pages, so measuring
// happens in the agent's browser and `check_design` only scores the JSON string this returns.
//
// Authored as a plain string (not a TS function + `.toString()`) so no bundler can inject helpers
// like `__name()` into code that runs in someone else's browser. It lives inside String.raw: no
// template literals, no `${`. Bump AUDIT_VERSION whenever the output shape changes; checks.ts
// reads the same shape (AuditReport).

export const AUDIT_VERSION = "kesai-audit/14";

const SOURCE = String.raw`(() => {
  const VERSION = "kesai-audit/14";
  for (const an of (document.getAnimations ? document.getAnimations() : [])) {
    const it = an.effect && an.effect.getComputedTiming && an.effect.getComputedTiming().iterations;
    if (it !== Infinity) { try { an.finish(); } catch {} }
  }
  const W = innerWidth, H = innerHeight;
  const root = document.documentElement;
  // What the browser skips until it nears the screen (content-visibility: auto) has no innerText, so
  // the page is measured as it is for somebody who has scrolled through it.
  const SHOW = "data-kesai-show", showAll = document.createElement("style");
  const skippedEls = Array.from(document.querySelectorAll("body *")).slice(0, 8000).filter((el) => getComputedStyle(el).contentVisibility === "auto");
  if (skippedEls.length) {
    showAll.textContent = "[" + SHOW + "]{content-visibility:visible!important}";
    (document.head || root).appendChild(showAll);
    for (const el of skippedEls) el.setAttribute(SHOW, "");
  }
  const scopeSel = typeof globalThis.__kesaiAuditRoot === "string" && globalThis.__kesaiAuditRoot.trim() ? globalThis.__kesaiAuditRoot.trim() : null;
  const scopeEl = (scopeSel && document.querySelector(scopeSel)) || document.body;
  const MAX_EX = Math.min(20, Math.max(3, Number(globalThis.__kesaiAuditMaxExamples) || 8));
  const pageW = Math.max(root.scrollWidth, W), pageH = Math.max(root.scrollHeight, H);
  const pageArea = pageW * pageH;
  const all = Array.from(scopeEl ? scopeEl.getElementsByTagName("*") : []);
  const MAX = 8000;
  const styles = new Map();
  const st = (el) => { let s = styles.get(el); if (!s) { s = getComputedStyle(el); styles.set(el, s); } return s; };
  const px = (v) => { const n = parseFloat(v); return Number.isFinite(n) ? n : 0; };
  const r1 = (n) => Math.round(n * 10) / 10;
  const per = (a, b) => Math.min(1000, Math.max(0, r1((a / Math.max(b, 1)) * 1000)));
  const bump = (m, k, by) => m.set(k, (m.get(k) || 0) + (by === undefined ? 1 : by));
  const top = (m, n) => Array.from(m.entries()).sort((a, b) => b[1] - a[1]).slice(0, n).map(([k, c]) => [k, Math.round(c)]);
  const clip = (t, n) => (t || "").trim().replace(/\s+/g, " ").slice(0, n);
  const desc = (el) => {
    if (!el) return "";
    const t = clip(el.innerText || el.getAttribute("aria-label"), 36);
    const cls = typeof el.className === "string" && el.className.trim() ? "." + el.className.trim().split(/\s+/)[0].slice(0, 24) : "";
    return el.tagName.toLowerCase() + (el.id ? "#" + el.id : cls) + (t ? " " + JSON.stringify(t) : "");
  };
  const ex = (arr, el) => { if (arr.length < MAX_EX) arr.push(typeof el === "string" ? el : desc(el)); };
  const esc = (v) => (window.CSS && CSS.escape ? CSS.escape(v) : v);
  const sel = (el) => {
    const parts = [];
    for (let n = el; n && n.nodeType === 1 && n !== document.body && n !== root && parts.length < 4; n = n.parentElement) {
      let p = n.tagName.toLowerCase();
      if (n.id) { parts.unshift(p + "#" + esc(n.id).slice(0, 32)); break; }
      const c = typeof n.className === "string" && n.className.trim() ? n.className.trim().split(/\s+/)[0] : "";
      if (c) p += "." + esc(c).slice(0, 28);
      else if (n.parentElement) { const same = Array.from(n.parentElement.children).filter((k) => k.tagName === n.tagName); if (same.length > 1) p += ":nth-of-type(" + (same.indexOf(n) + 1) + ")"; }
      parts.unshift(p);
    }
    return parts.join(" > ") || el.tagName.toLowerCase();
  };
  const box = (r) => "[" + Math.round(r.left + scrollX) + "," + Math.round(r.top + scrollY) + " " + Math.round(r.width) + "×" + Math.round(r.height) + "]";
  const at = (el) => sel(el) + " " + box(el.getBoundingClientRect());
  const ex2 = (arr, s) => { if (arr.length < 3) arr.push(s.slice(0, 220)); };

  // Colour: normalise any CSS colour syntax (oklch, color-mix, hsl...) through a 1px canvas.
  const cv = document.createElement("canvas"); cv.width = cv.height = 1;
  const cx = cv.getContext("2d", { willReadFrequently: true });
  const ccache = new Map();
  const rgba = (s) => {
    if (!s || s === "transparent" || s === "none") return null;
    if (ccache.has(s)) return ccache.get(s);
    cx.clearRect(0, 0, 1, 1); cx.fillStyle = "rgba(0,0,0,0)"; cx.fillStyle = s; cx.fillRect(0, 0, 1, 1);
    const d = cx.getImageData(0, 0, 1, 1).data;
    const c = d[3] === 0 ? null : { r: d[0], g: d[1], b: d[2], a: d[3] / 255 };
    ccache.set(s, c); return c;
  };
  const hsl = (c) => {
    const r = c.r / 255, g = c.g / 255, b = c.b / 255;
    const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, d = mx - mn;
    let h = 0;
    if (d) { h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; h = (h * 60 + 360) % 360; }
    return { h, s: d ? d / (1 - Math.abs(2 * l - 1)) : 0, l, chroma: d };
  };
  const FAM = [[15, "red"], [40, "orange"], [65, "yellow"], [90, "lime"], [165, "green"], [200, "teal"], [235, "blue"], [262, "indigo"], [300, "violet"], [345, "pink"], [361, "red"]];
  const family = (c) => {
    if (!c || c.a < 0.15) return null;
    const x = hsl(c);
    if (x.chroma < 0.14 || x.s < 0.22 || x.l < 0.1 || x.l > 0.93) return null;
    for (const [lim, name] of FAM) if (x.h < lim) return name;
    return "red";
  };
  const tint = (c) => c && hsl(c).s >= 0.15 && hsl(c).chroma >= 0.03;
  const lum = (c) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }; return 0.2126 * f(c.r) + 0.7152 * f(c.g) + 0.0722 * f(c.b); };
  const over = (fg, bg) => ({ r: fg.r * fg.a + bg.r * (1 - fg.a), g: fg.g * fg.a + bg.g * (1 - fg.a), b: fg.b * fg.a + bg.b * (1 - fg.a), a: 1 });
  // APCA (W3 0.0.98G-4g): perceptual lightness contrast, Lc ±0–106. Unlike the WCAG ratio it
  // weights dark-mode pairs correctly (light text on near-black reads weaker than the ratio says).
  const apcaY = (c) => { const f = (v) => Math.pow(v / 255, 2.4); return 0.2126729 * f(c.r) + 0.7151522 * f(c.g) + 0.072175 * f(c.b); };
  const apca = (fg, bg) => {
    const clampY = (y) => (y > 0.022 ? y : y + Math.pow(0.022 - y, 1.414));
    const t = clampY(apcaY(fg)), b = clampY(apcaY(bg));
    if (Math.abs(b - t) < 0.0005) return 0;
    if (b > t) { const v = (Math.pow(b, 0.56) - Math.pow(t, 0.57)) * 1.14; return v < 0.1 ? 0 : (v - 0.027) * 100; }
    const v = (Math.pow(b, 0.65) - Math.pow(t, 0.62)) * 1.14; return v > -0.1 ? 0 : (v + 0.027) * 100;
  };
  const ratio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
  // A tooltip waiting for its hover is there, but nobody sees it.
  const pseudoShown = (ps) => ps.content !== "none" && ps.content !== "normal" && ps.visibility !== "hidden" && parseFloat(ps.opacity) >= 0.35;
  const effBg = (el) => {
    const layers = [];
    for (let n = el; n && n.nodeType === 1; n = n.parentElement) {
      const s = st(n);
      if (s.backgroundImage && s.backgroundImage !== "none" && n !== el) return null;
      const c = rgba(s.backgroundColor);
      if (c) { layers.push(c); if (c.a >= 0.99) break; }
      const nr = rects.get(n);
      for (const pe of ["::before", "::after"]) {
        const ps = getComputedStyle(n, pe);
        if (!pseudoShown(ps)) continue;
        if (ps.position !== "absolute" && ps.position !== "fixed") continue;
        if (nr && px(ps.width) > 0 && px(ps.width) < 0.5 * nr.width) continue;
        if (ps.backgroundImage && ps.backgroundImage !== "none") return null;
        const pc = rgba(ps.backgroundColor);
        if (pc && pc.a >= 0.35) { layers.push(pc); if (pc.a >= 0.99) break; }
      }
      if (layers.length && layers[layers.length - 1].a >= 0.99) break;
    }
    let bg = { r: 255, g: 255, b: 255, a: 1 };
    for (let i = layers.length - 1; i >= 0; i--) bg = over(layers[i], bg);
    return bg;
  };
  const colorRe = /(rgba?\([^)]*\)|hsla?\([^)]*\)|oklch\([^)]*\)|oklab\([^)]*\)|lab\([^)]*\)|lch\([^)]*\)|color\([^)]*\)|#[0-9a-fA-F]{3,8}\b)/g;

  // Visible elements -----------------------------------------------------------------------------
  const skipTag = /^(SCRIPT|STYLE|NOSCRIPT|TEMPLATE|META|LINK|BR|WBR|IMG|VIDEO|CANVAS|IFRAME|PICTURE|SOURCE|OPTION)$/;
  const QUOTED = "code,pre,samp,kbd,q";
  const visible = [], rects = new Map(), largestCands = [];
  let revealHidden = 0, shadowRoots = 0, textElsTotal = 0;
  // Reproduction surfaces (a demo or proof that clones an original to be scored against it) copy
  // the original's density and type on purpose: they're left out of every check, and reported.
  const REPRO = "[data-kesai-reproduction]";
  const reproRoots = Array.from(document.querySelectorAll(REPRO)).filter((el) => !el.parentElement?.closest(REPRO) && el.getBoundingClientRect().width >= 1);
  let reproChars = 0;
  // What is marked data-kesai-ignore is left out like that too, but not reported.
  const OUT = REPRO + ",[data-kesai-ignore]", anyOut = !!document.querySelector(OUT);
  const mine = (sel) => Array.from((scopeEl || document).querySelectorAll(sel)).filter((el) => !anyOut || !el.closest(OUT));
  // Visually hidden (sr-only: a skip link, a table caption, a list in words of what a picture shows):
  // read by assistive tech, not seen, and neither is anything inside it.
  const unseen = new Set();
  const directText = (el) => { let t = ""; for (const n of el.childNodes) if (n.nodeType === 3) t += n.nodeValue; return t.replace(/\s+/g, " ").trim(); };
  for (const el of all.slice(0, MAX)) {
    if (el.shadowRoot) shadowRoots++;
    if (skipTag.test(el.tagName) || el instanceof SVGElement) continue;
    if (el.closest("[data-kesai-ignore]")) continue;
    if (unseen.has(el.parentElement)) { unseen.add(el); continue; }
    const r = el.getBoundingClientRect();
    if (r.width < 1 || r.height < 1) continue;
    if (reproRoots.length && el.closest(REPRO)) { for (const n of el.childNodes) if (n.nodeType === 3) reproChars += n.nodeValue.trim().length; continue; }
    if (r.width <= 1 && r.height <= 1) { if (st(el).overflow !== "visible") unseen.add(el); continue; }
    // Inside a closed <details> (but not its summary): laid out by Chrome, never shown.
    if (el.closest("details:not([open]) > :not(summary)")) continue;
    const s = st(el);
    if (s.visibility === "hidden") continue;
    const dt = directText(el);
    if (dt && !el.closest("[aria-hidden=true],[hidden],dialog:not([open])")) {
      textElsTotal++;
      largestCands.push([r1(px(s.fontSize)), clip(dt, 60)]);
    }
    if (px(s.opacity) < 0.05) { if (r.width >= 100 && r.height >= 30 && clip(el.textContent, 40).length > 10 && !el.closest("[aria-hidden=true],[hidden],dialog:not([open])")) revealHidden++; continue; }
    visible.push(el); rects.set(el, r);
  }
  const absTop = (el) => rects.get(el).top + scrollY;
  const inFold = (el) => { const r = rects.get(el); return r && r.top + scrollY < H && r.bottom + scrollY > 0; };
  // An element's own content width: an absolutely/fixed positioned ::before/::after (a tooltip)
  // is out of flow, so it can't overflow the element; page-level widening is measured separately.
  const PSEUDO_OFF = "data-kesai-measure";
  const pseudoOff = document.createElement("style");
  pseudoOff.textContent = "[" + PSEUDO_OFF + "]::before,[" + PSEUDO_OFF + "]::after{display:none!important;transition:none!important}";
  const floatsPseudo = (el) => ["::before", "::after"].some((p) => { const ps = getComputedStyle(el, p); return ps.content !== "none" && ps.display !== "none" && /absolute|fixed/.test(ps.position); });
  // The tooltip may hang off a descendant (a link inside a paragraph), so switch off every floater inside.
  let floaterList = null;
  const ownScrollW = (el) => {
    if (!floaterList) floaterList = [...document.querySelectorAll("body *")].filter(floatsPseudo);
    const inside = floaterList.filter((f) => f === el || el.contains(f));
    if (!inside.length) return el.scrollWidth;
    if (!pseudoOff.isConnected) (document.head || root).appendChild(pseudoOff);
    for (const f of inside) f.setAttribute(PSEUDO_OFF, "");
    const w = el.scrollWidth;
    for (const f of inside) f.removeAttribute(PSEUDO_OFF);
    return w;
  };
  const isHeading = (el) => el && (/^H[1-3]$/.test(el.tagName) || (rects.has(el) && px(st(el).fontSize) >= 24 && px(st(el).fontWeight) >= 500));
  const inTabs = (el) => !!el.closest("[role=tab],[role=tablist],[aria-selected=true],[aria-current],progress,meter,[role=progressbar],[role=slider],nav");
  const words = (t) => (t || "").toLowerCase().match(/[a-z0-9]+/g) || [];
  const inScrollX = (el) => { for (let a = el.parentElement; a && a !== document.body; a = a.parentElement) if (/auto|scroll/.test(st(a).overflowX)) return true; return false; };
  const mqC = new Map();
  const marqueeRoot = (el) => {
    if (mqC.has(el)) return mqC.get(el);
    let res = null;
    for (let i = 0, n = el; i <= 5 && n && n.nodeType === 1 && n !== document.body && n !== root; i++, n = n.parentElement) {
      if (n.hasAttribute("data-marquee") || /marquee|ticker/i.test((typeof n.className === "string" ? n.className : "") + " " + (n.getAttribute("aria-roledescription") || ""))) { res = n; break; }
      const ns = st(n);
      if ((ns.overflowX === "hidden" || ns.overflowX === "clip") && n !== el) {
        const nr = rects.get(n) || n.getBoundingClientRect();
        if (nr.width >= 120 && Array.from(n.children).some((k) => { const ks = st(k), kr = rects.get(k) || k.getBoundingClientRect(); return ks.animationName !== "none" && ks.animationIterationCount === "infinite" && (kr.width > nr.width + 20 || k.scrollWidth > nr.width + 20); })) { res = n; break; }
      }
    }
    mqC.set(el, res); return res;
  };
  const inMarquee = (el) => !!marqueeRoot(el);

  // Text: type roles, colour, contrast, copy marks -------------------------------------------------
  const SERIF = /serif|playfair|fraunces|garamond|cormorant|lora|newsreader|baskerville|crimson|tiempos|sectra|canela|instrument serif|dm serif|merriweather|caslon|georgia|times|recoleta|ivar|editorial/i;
  const sizes = new Map(), weights = new Map(), fams = new Map();
  const famUse = new Map(), famArea = new Map(), famText = new Map();
  let apcaLow = 0, apcaChars = 0; const apcaEx = [];
  let textChars = 0, smallChars = 0, upperChars = 0, monoChars = 0, headChars = 0, serifHead = 0, tightBody = 0;
  let centered = 0, flush = 0, tightLeading = 0, greyOnTint = 0, italicDisplay = 0, titleCase = 0, titleCands = 0, slogans = 0, arrowLinks = 0;
  let checked = 0, fails = 0, longLines = 0, sepDots = 0, bareDeltas = 0, emoji = 0, eyebrows = 0, indices = 0, paragraphs = 0;
  const worst = [], smallEx = [], eyebrowEx = [], deltaEx = [], emojiEx = [], longLineEx = [];
  const emojiRe = /\p{Extended_Pictographic}/u;
  const deltaRe = /^[↑↓▲▼↗↘⬆⬇]\s?[+−-]?\d|^[+−-]\d+(?:[.,]\d+)?\s?%$/;
  for (const el of visible) {
    const t = directText(el);
    if (!t) continue;
    const s = st(el), n = t.length, size = r1(px(s.fontSize)), weight = Number(s.fontWeight) || 400;
    const fam0 = (s.fontFamily.split(",")[0] || "").replace(/["']/g, "").trim();
    textChars += n; bump(sizes, size, n); bump(weights, weight, n); bump(fams, fam0, n);
    if (size < 12 && !el.closest("sup,sub,kbd,code,pre,svg")) { smallChars += n; ex(smallEx, size + "px " + JSON.stringify(t.slice(0, 24))); }
    if (/mono|menlo|consolas|courier/i.test(fam0) && !el.closest("code,pre,kbd,samp,table,[role=grid],[role=table]")) monoChars += n;
    if (isHeading(el)) { headChars += n; if (SERIF.test(fam0) && !/sans/i.test(fam0)) serifHead += n; }
    else if (size <= 18 && px(s.letterSpacing) < -0.2 && n > 40) tightBody++;
    const fg = rgba(s.color), f = family(fg);
    if (f) { bump(famText, f, n); bump(famUse, f); }
    const upper = s.textTransform === "uppercase" || (t.length >= 4 && t === t.toUpperCase() && /[A-Z]{3}/.test(t));
    if (upper) upperChars += n;
    // eyebrow / kicker: short label right above a heading
    const next = el.nextElementSibling || (el.parentElement && el.parentElement.children.length <= 2 ? el.parentElement.nextElementSibling : null);
    if (n <= 40 && !isHeading(el) && next && isHeading(next)) {
      const kicker = upper || px(s.letterSpacing) >= 0.05 * px(s.fontSize) || /^(\d{1,2}\s*[\/.)—–-]|[—–-]\s|\(\d)/.test(t);
      if (kicker) { eyebrows++; ex(eyebrowEx, el); }
    }
    if (/^0\d(\s|$|\s*[\/.—–-])/.test(t) && n <= 40) indices++;
    if (!el.closest(QUOTED)) { const u = t.replace(/[·•∙]{2,}/g, ""); sepDots += Math.max(0, (u.match(/[·•∙]/g) || []).length - (/^[·•∙]/.test(u) ? 1 : 0)); }
    if (deltaRe.test(t) && f && !rgba(s.backgroundColor) && !(el.parentElement && rgba(st(el.parentElement).backgroundColor) && rects.get(el.parentElement).height <= 32)) { bareDeltas++; ex(deltaEx, el); }
    if (emojiRe.test(t) && el.closest("h1,h2,h3,h4,h5,h6,button,a,label,th,summary,legend,nav,[role=button],[role=tab]")) { emoji++; ex(emojiEx, el); }
    if (el.tagName === "P" && words(t).length >= 20) paragraphs++;
    if (s.textAlign === "center" && n > 20) centered += n;
    const rr = rects.get(el);
    if (n > 20 && (rr.left < 6 || rr.right > W - 6) && rr.width < W - 12 && !inScrollX(el) && !inMarquee(el)) flush++;
    if (el.tagName === "P" && n > 80 && px(s.lineHeight) > 0 && px(s.lineHeight) / px(s.fontSize) < 1.3) tightLeading++;
    if (isHeading(el) && s.fontStyle === "italic") italicDisplay++;
    if (el.closest("h1,h2,h3,button,[role=button]")) {
      const ws = t.split(/\s+/).filter((w) => /^[A-Za-z]{3,}/.test(w));
      if (ws.length >= 3) { titleCands++; if (ws.every((w) => /^[A-Z]/.test(w))) titleCase++; }
    }
    if (isHeading(el) && /^[A-Z][\w' ]{2,24}\.\s+[A-Z][\w' ]{2,24}\.?$/.test(t)) slogans++;
    if (el.closest("a,button") && /(→|›|»|->)\s*$/.test(t)) arrowLinks++;
    if ((el.tagName === "P" || el.tagName === "LI") && !/flex|grid/.test(s.display) && n >= 120) {
      const ch = rects.get(el).width / (px(s.fontSize) * 0.5);
      if (ch > 90) { longLines++; ex2(longLineEx, at(el) + " ~" + Math.round(ch) + "ch"); }
    }
    if (fg && !el.closest("[disabled],[aria-disabled=true]")) {
      const bg = effBg(el);
      if (bg) {
        checked++;
        const v = ratio(over(fg, bg), bg);
        if (v < (size >= 24 || (size >= 18.6 && weight >= 700) ? 3 : 4.5)) { fails++; worst.push({ t: t.slice(0, 28), r: r1(v), px: size }); }
        // APCA floor by size: Lc 45 for body-size text, 30 for large/bold (well under the
        // recommended 60/45, so only clearly weak text counts).
        const lc = Math.abs(apca(over(fg, bg), bg));
        if (lc < (size >= 24 || (size >= 16 && weight >= 600) ? 30 : 45)) { apcaLow++; apcaChars += n; if (apcaEx.length < 4) apcaEx.push(JSON.stringify(t.slice(0, 28)) + " Lc " + Math.round(lc) + " at " + size + "px"); }
        if (!f && tint(bg) && hsl(fg).s < 0.12 && hsl(bg).l > 0.15 && hsl(bg).l < 0.97) greyOnTint++;
      }
    }
  }
  worst.sort((a, b) => a.r - b.r);

  // Heading blocks: subtitle stacks and echoes ---------------------------------------------------
  let subStacks = 0, echoes = 0, twoTone = 0, accentWord = 0, explainers = 0; const subEx = [], explEx = [];
  for (const h of visible.filter((el) => /^H[1-3]$/.test(el.tagName))) {
    if (!h.closest("tr,[role=row],li,[role=listitem]")) {
      const hw = new Set(words(h.innerText).filter((w) => w.length > 3));
      let subs = 0;
      for (let sib = h.nextElementSibling; sib && !/^H[1-6]$/.test(sib.tagName) && subs < 4; sib = sib.nextElementSibling) {
        if (!rects.has(sib) || sib.matches("button,a[href],input,table,ul,ol,img,svg,canvas,figure") || sib.querySelector("button,a[href],input,table,ul,ol,img,svg,canvas")) break;
        const tw = words(sib.innerText);
        if (!tw.length || tw.length > 60) break;
        if (!subs && h.tagName !== "H1" && tw.length >= 5 && tw.length <= 30 && Array.from(sib.children).every((c) => st(c).display.startsWith("inline"))) { explainers++; ex(explEx, h); }
        subs++;
        if (hw.size >= 2 && tw.filter((w) => hw.has(w)).length / hw.size >= 0.6) { echoes++; ex(subEx, h); }
      }
      if (subs >= 2) { subStacks++; ex(subEx, h); }
    }
    const spans = Array.from(h.querySelectorAll("span,em,strong,mark")).filter((c) => rects.has(c) && directText(c));
    if (spans.length && spans.some((c) => st(c).color !== st(h).color) && !spans.some((c) => family(rgba(st(c).color)))) twoTone++;
    const accSpans = spans.filter((c) => !rgba(st(c).backgroundColor) && ((family(rgba(st(c).color)) && st(c).color !== st(h).color) || (st(c).fontStyle === "italic" && st(h).fontStyle !== "italic") || /gradient/.test(st(c).backgroundImage)));
    accentWord += accSpans.length;
  }

  // CSSOM scan: declared :focus-visible/:focus rules & fluid clamp()/vw spacing rules ------------
  const fvSels = [], fluidSp = [];
  const SP_KEYS = ["paddingTop", "paddingRight", "paddingBottom", "paddingLeft", "marginTop", "marginBottom", "rowGap", "columnGap"];
  const SP_CSS = { paddingTop: /padding(?:-top|-block)?/, paddingRight: /padding(?:-right|-inline)?/, paddingBottom: /padding(?:-bottom|-block)?/, paddingLeft: /padding(?:-left|-inline)?/, marginTop: /margin(?:-top|-block)?/, marginBottom: /margin(?:-bottom|-block)?/, rowGap: /(?:row-)?gap/, columnGap: /(?:column-)?gap/ };
  const FLUID_RE = /clamp\(|min\(|max\(|\d(?:\.\d+)?(?:vw|vh|vi|vb|vmin|vmax|cqi|cqw)/i;
  // What a rule applies to. In a nested one & stands for the rule around it (alone it would fit every
  // element), and what is declared in there without a selector belongs to that rule.
  const SEL = /(?:[^,()]|\((?:[^()]|\((?:[^()]|\([^()]*\))*\))*\))+/g;
  const selsOf = (u, outer) => {
    if (!u.selectorText) return outer;
    const own = u.selectorText.match(SEL) || [], is = ":is(" + outer.join() + ")";
    return outer.length ? own.map((s) => s.includes("&") ? s.split("&").join(is) : is + " " + s) : own;
  };
  const FOCUS = /(^|[^\\]):focus(?:-visible)?(?![\w-])/g;
  const scanStyleRules = (rules, outer = []) => {
    if (!rules) return;
    for (const u of Array.from(rules)) {
      const sels = selsOf(u, outer);
      if (sels.length && u.style) {
        const decl = u.style.cssText;
        if (sels.some((s) => s.search(FOCUS) >= 0) && !/outline\s*:\s*(?:none|0)\b/.test(u.style.outline || "") && ((u.style.outline && u.style.outline !== "none") || (u.style.outlineStyle && u.style.outlineStyle !== "none") || (u.style.boxShadow && u.style.boxShadow !== "none") || u.style.borderColor || u.style.backgroundColor || u.style.textDecoration)) {
          for (const part of sels) {
            if (part.search(FOCUS) < 0) continue;
            const base = part.replace(FOCUS, "$1").trim();
            if (base && fvSels.length < 120) fvSels.push(base);
          }
        }
        if (FLUID_RE.test(decl)) {
          for (const k of SP_KEYS) {
            if (new RegExp(SP_CSS[k].source + "\\s*:[^;]*(?:" + FLUID_RE.source + ")", "i").test(decl) && fluidSp.length < 160) fluidSp.push([sels.join(), k]);
          }
        }
      }
      if (u.cssRules && u.cssRules.length) scanStyleRules(u.cssRules, sels);
    }
  };
  try { for (const sh of Array.from(document.styleSheets || [])) { try { scanStyleRules(sh.cssRules); } catch {} } } catch {}
  const isFluidSp = (el, k) => fluidSp.some(([s, fk]) => fk === k && (() => { try { return el.matches(s); } catch { return false; } })());

  // Surfaces: colour, gradients, effects, radius, spacing, frames, marks -------------------------
  const radii = new Map(), radEx = new Map(), spacing = new Map(), shadowSet = new Set(), gradFams = new Set();
  const glowEx = [], spOffEx = [];
  let surfaces = 0, pills = 0, shadows = 0, glows = 0, glass = 0, textGlow = 0, blobs = 0, patternBg = 0, gradN = 0, gradArea = 0, gradText = 0, gradPurple = false;
  let borderShadow = 0, hardShadows = 0, loops = 0;
  let infinite = 0, entrance = 0, slowT = 0, statusDots = 0, bareDots = 0, stripes = 0, hairlines = 0, iconTiles = 0, steppers = 0, badges = 0, rowBadges = 0, hypePills = 0, bulletIcons = 0;
  const badgeFams = new Set(), dotEx = [], stripeEx = [], tileEx = [], badgeEx = [];
  const frames = new Set(), marqueeSet = new Set(), mAnim = [];
  const shapeEls = new Map();
  const HYPE = /^(new|beta|alpha|pro|hot|soon|coming soon|preview|v\d[\w.]*|ai|✨.*)$/i;
  for (const el of visible) {
    const s = st(el), r = rects.get(el), area = r.width * r.height;
    const bg = rgba(s.backgroundColor), bgF = family(bg);
    if (bgF) { bump(famArea, bgF, area); bump(famUse, bgF); }
    const bw = [px(s.borderTopWidth), px(s.borderRightWidth), px(s.borderBottomWidth), px(s.borderLeftWidth)];
    const bc = [s.borderTopColor, s.borderRightColor, s.borderBottomColor, s.borderLeftColor].map(rgba);
    const side = (i) => bw[i] >= 1 && bc[i] && bc[i].a >= 0.08 && s.borderStyle !== "none";
    const allSides = side(0) && side(1) && side(2) && side(3);
    const ring = /(^|,\s*)(rgba?\([^)]*\)\s+)?0px 0px 0px [0-9.]+px/.test(s.boxShadow);
    for (let i = 0; i < 4; i++) if (side(i)) { const f = family(bc[i]); if (f) bump(famUse, f); }
    // one coloured side (left/right/top) thicker than the rest: the accent stripe
    for (const [i, j] of [[3, 1], [1, 3], [0, 2]]) {
      if (bw[i] >= 2 && bw[i] <= 8 && family(bc[i]) && (!side(j) || bw[j] < bw[i]) && r.height >= 20 && r.width >= 40 && !inTabs(el)) { stripes++; ex(stripeEx, el); break; }
    }
    if (r.height <= 3 && r.width >= 24 && (bgF || /gradient/.test(s.backgroundImage)) && !inTabs(el) && el.tagName !== "HR") hairlines++;
    const rad = px(s.borderTopLeftRadius);
    const surface = !!(bg || allSides || ring || s.boxShadow !== "none");
    if (surface && r.width >= 24 && r.height >= 16) {
      surfaces++;
      const pill = rad >= Math.min(r.width, r.height) / 2 - 1;
      const rInt = Math.round(rad);
      if (pill) pills++; else { bump(radii, rInt); if (rInt > 0) { const arr = radEx.get(rInt) || []; if (arr.length < 2) { arr.push(at(el)); radEx.set(rInt, arr); } } }
      // Role (full-width bars are structure; buttons/links/table cells are never containers)
      const isCtl = el.matches("a,button,input,select,textarea,[role=button],[role=tab]");
      const ctl = isCtl && r.height <= 96 && r.width <= 420;
      const role = r.width >= 0.9 * W ? "" : ctl ? "control" : (!isCtl && !/^(TH|TD)$/.test(el.tagName) && r.width >= 120 && r.height >= 48) ? "container" : "";
      shapeEls.set(el, [rInt, pill, role]);
    }
    const dataEl = el.matches("table,[role=table],[role=grid],ul,ol,[role=list]");
    if ((allSides || ring || (s.boxShadow !== "none" && bg)) && r.width >= 160 && r.height >= (dataEl ? 36 : 64) && !/^(INPUT|TEXTAREA|SELECT|BUTTON|A)$/.test(el.tagName)) frames.add(el);
    const txt = clip(el.innerText, 60);
    // tiny filled circles: status dots
    if (r.width >= 4 && r.width <= 12 && Math.abs(r.width - r.height) <= 1 && rad >= r.width / 2 - 1 && bg && !el.textContent.trim() && !el.children.length) {
      statusDots++;
      const label = clip(el.parentElement && el.parentElement.innerText, 40);
      if (!label && !el.getAttribute("aria-label") && !el.getAttribute("title")) bareDots++;
      ex(dotEx, el.parentElement || el);
    }
    if (r.width >= 18 && r.width <= 44 && Math.abs(r.width - r.height) <= 2 && rad >= r.width / 2 - 1 && /^\d{1,2}$/.test(txt) && (bg || allSides)) steppers++;
    // icon in a tinted square / ringed circle
    if (r.width >= 26 && r.width <= 64 && Math.abs(r.width - r.height) <= 2 && rad >= 6 && !txt && el.querySelector("svg,img,i,[class*=icon]") && (tint(bg) || (allSides && family(bc[0])))) {
      const pbg = el.parentElement ? effBg(el.parentElement) : null;
      if (!bg || !pbg || Math.abs(lum(over(bg, pbg)) - lum(pbg)) > 0.003 || allSides) { iconTiles++; ex(tileEx, el.parentElement || el); }
    }
    if (el.tagName === "LI" && Array.from(el.children).some((c) => { const cr = rects.get(c); return cr && cr.width <= 28 && Math.abs(cr.width - cr.height) <= 2 && rgba(st(c).backgroundColor) && c.querySelector("svg"); })) bulletIcons++;
    // badges / pills with short static text
    if (r.height <= 28 && r.height >= 14 && r.width > r.height + 6 && txt && txt.length <= 24 && (bg || allSides) && rad >= 4 && !el.matches("button,a,[role=button],input") && !el.querySelector("button,input")) {
      badges++;
      const bf = bgF || family(rgba(s.color)) || (allSides && family(bc[0]));
      if (bf) badgeFams.add(bf);
      if (el.closest("tr,[role=row],li")) rowBadges++;
      if (HYPE.test(txt)) hypePills++;
      ex(badgeEx, el);
    }
    // gradients, patterns, glow
    if (s.backgroundImage && s.backgroundImage.indexOf("gradient(") >= 0) {
      const size0 = px((s.backgroundSize || "").split(" ")[0]);
      if ((/radial-gradient/.test(s.backgroundImage) && size0 > 0 && size0 <= 48) || (/linear-gradient/.test(s.backgroundImage) && size0 > 0 && size0 <= 80 && /repeat/.test(s.backgroundRepeat))) patternBg++;
      else {
        gradN++; gradArea += area;
        const clipText = s.backgroundClip === "text" || s.webkitBackgroundClip === "text";
        if (clipText) gradText++;
        const fs = new Set();
        for (const m of s.backgroundImage.match(colorRe) || []) { const f = family(rgba(m)); if (f) { fs.add(f); gradFams.add(f); } }
        for (const f of fs) { bump(famUse, f); bump(famArea, f, area / fs.size); }
        if ((fs.has("indigo") || fs.has("violet") || (fs.has("pink") && fs.has("blue"))) && fs.size >= 2 && (clipText || area >= 4000)) gradPurple = true;
      }
    }
    if (s.boxShadow && s.boxShadow !== "none") {
      shadows++; shadowSet.add(s.boxShadow);
      const blurs = s.boxShadow.split(/,(?![^(]*\))/).map((part) => (part.replace(colorRe, "").match(/-?\d+(?:\.\d+)?px/g) || []).map(px));
      if (allSides && r.width >= 120 && blurs.some((b) => (b[2] || 0) >= 16)) borderShadow++;
      if (blurs.some((b) => (b[2] || 0) === 0 && (Math.abs(b[0] || 0) >= 3 || Math.abs(b[1] || 0) >= 3) && !(b[3] > 0 && !b[0] && !b[1]))) hardShadows++;
      for (const part of s.boxShadow.split(/,(?![^(]*\))/)) {
        const c = rgba((part.match(colorRe) || [])[0]);
        const nums = (part.replace(colorRe, "").match(/-?\d+(?:\.\d+)?px/g) || []).map(px);
        if (c && family(c) && c.a >= 0.2 && (nums[2] || 0) >= 8) { glows++; ex2(glowEx, at(el)); break; }
      }
    }
    if (/blur\((\d+)/.test(s.filter) && px(s.filter.split("blur(")[1]) >= 16 && area >= 10000 && (bgF || /gradient/.test(s.backgroundImage))) blobs++;
    if (s.textShadow && s.textShadow !== "none" && family(rgba((s.textShadow.match(colorRe) || [])[0]))) textGlow++;
    if (/blur\(/.test(s.backdropFilter || s.webkitBackdropFilter || "")) glass++;
    if (s.animationName !== "none") {
      if (s.animationIterationCount === "infinite") {
        const mRoot = marqueeRoot(el);
        const busy = el.closest("[aria-busy=true],[role=progressbar],[role=status]") || /spin|rotat|loader|progress/i.test(s.animationName);
        if (mRoot) { marqueeSet.add(mRoot); mAnim.push(el); }
        else if (!busy) { loops++; if (r.width > 48) infinite++; }
      }
      else entrance++;
    }
    if (/^(A|BUTTON)$/.test(el.tagName) && Math.max(0, ...s.transitionDuration.split(",").map((d) => px(d) * (d.indexOf("ms") >= 0 ? 1 : 1000))) > 400) slowT++;
    for (const k of SP_KEYS) {
      const v = Math.round(px(s[k]));
      if (v > 0 && v < 200 && !isFluidSp(el, k)) {
        bump(spacing, v);
        if (v > 2 && v % 4 !== 0) ex2(spOffEx, at(el) + " " + k + "=" + v + "px");
      }
    }
  }

  // Frames: frame inside a frame, carded share, one field per card -------------------------------
  let nested = 0, nestedData = 0, fieldCards = 0, cardedArea = 0; const nestedEx = [];
  const frameParent = (el) => { let a = el.parentElement; while (a && !frames.has(a)) a = a.parentElement; return a; };
  for (const el of frames) {
    const a = frameParent(el), re = rects.get(el);
    if (!a) { if (re.width * re.height < 0.85 * pageW * H) cardedArea += re.width * re.height; }
    if (el.querySelectorAll("input,select,textarea,[role=switch],[role=checkbox]").length === 1 && re.height <= 200) fieldCards++;
    if (!a) continue;
    const ra = rects.get(a);
    if (ra.width * ra.height > 0.85 * pageW * H || re.width < 0.5 * ra.width) continue;
    const data = el.matches("table,[role=table],[role=grid],ul,ol,[role=list]") || !!el.querySelector(":scope > table, :scope > [role=table], :scope > [role=grid], :scope > ul, :scope > ol, :scope > div > table");
    nested++; if (data) nestedData++;
    ex(nestedEx, desc(el) + " in " + desc(a));
  }
  const mainEl = document.querySelector("main,[role=main]") || document.body;
  const mr = mainEl.getBoundingClientRect();

  // Rows of same-size cards, and dead bands inside them ----------------------------------------
  const grids = []; let deadBand = 0, deadPx = 0;
  for (const p of visible) {
    const kids = Array.from(p.children).filter((k) => rects.has(k));
    if (kids.length < 3) continue;
    // A pill to press is no card, however wide it is.
    const cards = kids.filter((k) => { const s = st(k), r = rects.get(k); return r.width * r.height >= 8000 && !(r.height < 64 && k.matches("button,a,[role=button],[role=tab]")) && px(s.borderTopLeftRadius) >= 4 && (frames.has(k) || rgba(s.backgroundColor) || s.boxShadow !== "none"); });
    if (cards.length < 3) continue;
    const r0 = rects.get(cards[0]);
    const same = cards.filter((k) => { const r = rects.get(k); return Math.abs(r.width - r0.width) <= 4 && Math.abs(r.height - r0.height) <= 4; });
    if (same.length < 3) continue;
    const icon = same.filter((k) => k.querySelector("svg,img")).length >= same.length - 1;
    const big = same.filter((k) => Array.from(k.querySelectorAll("*")).some((d) => rects.has(d) && (px(st(d).fontSize) >= 20 || /^H[2-4]$/.test(d.tagName)) && /\d/.test(directText(d)) && /^[\s$€£¥%+\-−0-9.,:kKmMbB]+$/.test(directText(d)))).length >= same.length - 1;
    for (const k of same) {
      const kr = rects.get(k); if (kr.height < 120) continue;
      const spans = Array.from(k.querySelectorAll("*")).filter((d) => rects.has(d) && d.children.length === 0 && (directText(d) || d.tagName === "svg")).map((d) => [rects.get(d).top, rects.get(d).bottom]).sort((a, b) => a[0] - b[0]);
      let cur = kr.top + px(st(k).paddingTop), gap = 0;
      for (const [a, b] of spans) { gap = Math.max(gap, a - cur); cur = Math.max(cur, b); }
      gap = Math.max(gap, kr.bottom - px(st(k).paddingBottom) - cur);
      if (gap / kr.height > deadBand) { deadBand = gap / kr.height; deadPx = gap; }
    }
    grids.push({ el: p, n: same.length, w: Math.round(r0.width), h: Math.round(r0.height), kind: big ? "kpi" : icon ? "feature" : "card", fold: inFold(p) });
    if (grids.length >= 8) break;
  }

  // Buttons -------------------------------------------------------------------------------------
  const btns = visible.filter((el) => {
    if (el.matches("button,[role=button],input[type=submit],input[type=button]")) return true;
    if (el.tagName !== "A") return false;
    const s = st(el);
    return !!(rgba(s.backgroundColor) || px(s.borderTopWidth) >= 1) && px(s.paddingLeft) >= 8 && s.display !== "inline";
  });
  let maxWords = 0, unnamed = 0, pairs = 0; const long = [];
  // The name a screen reader says: another element's text, its own, or that of a picture in it.
  const named = (b) => (b.getAttribute("aria-labelledby") || "").split(/\s+/).map((id) => { const n = id && document.getElementById(id); return n ? n.textContent : ""; }).join(" ").trim();
  const pictured = (b) => Array.from(b.querySelectorAll("img[alt],[role=img][aria-label],svg > title")).map((k) => k.getAttribute("alt") || k.getAttribute("aria-label") || k.textContent).join(" ").trim();
  const label = (b) => clip(named(b) || b.getAttribute("aria-label") || b.innerText || b.value || pictured(b) || b.title, 60);
  // A card that is one control (a link to a page, a plan to pick) holds lines of text, not a label.
  const isCard = (b) => rects.get(b).height >= 64 && new Set(Array.from(b.querySelectorAll("*")).filter((k) => rects.has(k) && directText(k)).map((k) => Math.round(rects.get(k).top))).size > 1;
  for (const b of btns) {
    const l = label(b);
    if (!l) { unnamed++; continue; }
    if (isCard(b)) continue;
    // Key hints (⌘ K) and the count on a chip aren't words of the label.
    let shown = b.innerText || b.value || "";
    for (const k of b.querySelectorAll("*")) if (k.tagName === "KBD" || /^\d[\d,.]*[kKmM+]?$/.test(directText(k))) shown = shown.replace(k.innerText, " ");
    const vis = clip(shown, 80);
    const n = vis ? vis.split(" ").length : 0;
    maxWords = Math.max(maxWords, n);
    if (n > 4 || /[.!]$/.test(vis)) { if (long.length < 4) long.push(l); }
  }
  const generic = /^(get started|learn more|try (it )?(for )?free|start (for )?free|book a demo|see how it works)$/i;
  const btnText = btns.map((b) => clip(b.innerText, 30).toLowerCase());
  if (btnText.filter((t) => generic.test(t)).length >= 2) pairs = btnText.filter((t) => generic.test(t)).length;

  // Numeric table cells -------------------------------------------------------------------------
  let numeric = 0, tabular = 0, mixedCols = 0;
  const numRe = /^[-+−]?[$€£¥]?\s?\d[\d,.\s]*\s?(?:%|[kKmMbB]|ms|s|x)?$/;
  for (const t of mine("table,[role=table],[role=grid]")) {
    const cols = new Map();
    const rows = t.matches("table") ? t.querySelectorAll("tr") : t.querySelectorAll("[role=row]");
    for (const row of rows) {
      const cells = row.matches("tr") ? Array.from(row.children) : Array.from(row.querySelectorAll("[role=cell],[role=gridcell],[role=columnheader],[role=rowheader]"));
      cells.forEach((c, i) => {
        const txt = clip(c.innerText, 30);
        if (!txt || txt.length > 20 || !numRe.test(txt)) return;
        numeric++;
        const s = st(c), inner = c.querySelector("*") ? st(c.querySelector("*")) : s;
        if (/tabular-nums/.test(s.fontVariantNumeric + " " + inner.fontVariantNumeric) || /tnum/.test(s.fontFeatureSettings + inner.fontFeatureSettings) || /mono|menlo|consolas|courier/i.test(s.fontFamily)) tabular++;
        const ta = s.textAlign, al = ta === "start" || ta === "left" ? "start" : ta === "end" || ta === "right" ? "end" : ta;
        const set = cols.get(i) || new Set(); set.add(s.display.indexOf("flex") >= 0 ? al + ":" + s.justifyContent : al); cols.set(i, set);
      });
    }
    for (const set of cols.values()) if (set.size > 1) mixedCols++;
  }

  // Targets -------------------------------------------------------------------------------------
  const interactive = visible.filter((el) => el.matches("a[href],button,input:not([type=hidden]),select,textarea,summary,[role=button],[role=link],[role=checkbox],[role=switch],[role=tab],[role=menuitem],[tabindex]:not([tabindex='-1'])"));
  let under24 = 0, under44 = 0; const targetEx = [], target44Ex = [];
  // Where a press on it lands: its own box, and that of a ::before or ::after laid over more than
  // that (the name in a row or a card whose ::after covers all of it).
  const hits = new Map();
  for (const el of interactive) {
    const r = rects.get(el); let l = r.left, t = r.top, rr = r.right, b = r.bottom;
    for (const p of ["::before", "::after"]) {
      const ps = getComputedStyle(el, p);
      if (ps.content === "none" || ps.display === "none" || ps.position !== "absolute" || ps.pointerEvents === "none" || ps.visibility === "hidden") continue;
      let n = el; while (n && n !== root && st(n).position === "static" && st(n).transform === "none") n = n.parentElement;
      if (!n || n === root) continue;
      const q = n.getBoundingClientRect(), x = q.left + n.clientLeft + px(ps.left) + px(ps.marginLeft), y = q.top + n.clientTop + px(ps.top) + px(ps.marginTop);
      l = Math.min(l, x); t = Math.min(t, y); rr = Math.max(rr, x + px(ps.width)); b = Math.max(b, y + px(ps.height));
    }
    hits.set(el, { left: l, top: t, width: rr - l, height: b - t });
  }
  for (const el of interactive) {
    const r = hits.get(el), s = st(el);
    // WCAG 2.5.8 inline exception: a link inside a sentence (any inline-level display, e.g. an
    // inline-flex link with an icon) is sized by the line it sits in.
    const block = el.parentElement && el.parentElement.closest("p,li,dd,td,figcaption,blockquote,span,div");
    const around = block ? words(block.innerText).length - words(el.innerText).length : 0;
    const inline = (el.tagName === "A" || el.getAttribute("role") === "link") && s.display.startsWith("inline") && around >= 3;
    if (inline || ((el.type === "checkbox" || el.type === "radio") && el.closest("label"))) continue;
    // WCAG 2.2 target size (minimum): an undersized target passes when its 24px circle clears every other target.
    const cxy = (q) => [q.left + q.width / 2, q.top + q.height / 2];
    if (r.width < 24 || r.height < 24) { const [x, y] = cxy(r); if (interactive.some((o) => o !== el && !o.contains(el) && !el.contains(o) && Math.hypot(cxy(hits.get(o))[0] - x, cxy(hits.get(o))[1] - y) < 24)) { under24++; ex(targetEx, Math.round(r.width) + "×" + Math.round(r.height) + " " + desc(el)); continue; } }
    // The 44px touch size is for controls (a spaced 20px icon button too); links and chips in
    // running content follow the 24px rule.
    if ((r.width < 44 || r.height < 44) && el.matches("button,input,select,textarea,summary,[role=button],[role=checkbox],[role=switch],[role=tab],[role=menuitem]")) { under44++; ex(target44Ex, Math.round(r.width) + "×" + Math.round(r.height) + " " + desc(el)); }
  }

  // Copy ----------------------------------------------------------------------------------------
  // The page's own voice: quoted or literal text (q, code, samp, kbd, pre) is left out, so a page
  // that quotes examples of generated copy isn't scored as writing it. Neither is a marked copy.
  let text = (scopeEl ? scopeEl.innerText : "").slice(0, 200000);
  const NOT_OWN = QUOTED + "," + OUT;
  for (const q of (scopeEl || document).querySelectorAll(NOT_OWN)) {
    if (q.parentElement && q.parentElement.closest(NOT_OWN)) continue;
    const qt = q.innerText;
    if (qt) text = text.replace(qt, " ");
  }
  const low = text.toLowerCase();
  const HYPEW = ["unlock", "supercharge", "seamless", "effortless", "elevate", "revolutioniz", "game-changer", "game changer", "all-in-one", "next-level", "streamline", "empower", "cutting-edge", "harness the power", "to the next level", "blazing fast", "lightning fast", "transform your", "robust", "delve", "world-class", "reimagin", "in today's", "fast-paced", "not just", "look no further", "say goodbye to"];
  const FAKE = ["lorem ipsum", "john doe", "jane doe", "acme", "your company", "company name", "$xx", "xx%", "welcome back", "trusted by", "loved by", "join thousands", "10,000+", "10k+", "99.9%"];
  const wordCount = Math.max(1, (low.match(/[a-z]+/g) || []).length);
  // Ignore decorative aria-hidden em-dashes, standalone empty-value placeholders ("—") in leaf cells/dd/spans, and header/title separators.
  let ignoredDashes = 0;
  const pageTitle = (document.title || "").trim();
  for (const d of visible) {
    const dt = (d.innerText || "").trim();
    if (!dt || dt.indexOf("—") < 0) continue;
    const hasTextChild = Array.from(d.children).some((c) => (c.innerText || "").trim());
    if (d.getAttribute("aria-hidden") === "true") {
      if (!d.parentElement || !d.parentElement.closest("[aria-hidden=true]")) ignoredDashes += (dt.match(/—/g) || []).length;
    } else if (!hasTextChild && dt === "—") {
      ignoredDashes++;
    } else if (!hasTextChild && ((pageTitle && dt === pageTitle) || d.closest("header,nav,[role=banner]"))) {
      ignoredDashes += (dt.match(/—/g) || []).length;
    }
  }
  const emDashCount = Math.max(0, (text.match(/—/g) || []).length - ignoredDashes);
  const copy = {
    hype: HYPEW.filter((p) => low.indexOf(p) >= 0),
    fake: FAKE.filter((p) => low.indexOf(p) >= 0),
    emDash: per(emDashCount, wordCount),
    words: wordCount,
  };

  // Icons, imagery, page templates --------------------------------------------------------------
  const svgs = Array.from(mine("svg")).filter((g) => { const r = g.getBoundingClientRect(); return r.width > 0 && r.width <= 40; });
  const cls = (g) => (g.getAttribute("class") || "") + " " + (g.getAttribute("data-icon") || "");
  const sparkles = svgs.filter((g) => /sparkle|wand|magic/i.test(cls(g))).length + (text.match(/✨|🪄/g) || []).length;
  const bigImages = Array.from(mine("img,picture,video")).filter((m) => { const r = m.getBoundingClientRect(); return r.width * r.height >= 0.15 * W * H; }).length;
  const bodyBg = effBg(document.body) || { r: 255, g: 255, b: 255, a: 1 };
  const bx = hsl(bodyBg);
  const warmNeutral = bx.h >= 20 && bx.h <= 60 && bx.s >= 0.12 && bx.l >= 0.84 && bx.l <= 0.97;
  const heads = Array.from(mine("h1,h2,h3")).map((h) => h.innerText.toLowerCase());
  const has = (re) => re.test(low);
  const logoStrip = visible.some((p) => { const k = Array.from(p.children).filter((c) => rects.has(c) || c.tagName === "IMG" || c.tagName === "svg"); return k.length >= 5 && k.every((c) => c.tagName === "IMG" || c.tagName === "svg" || c.querySelector("img,svg")) && k.every((c) => !clip(c.innerText, 2)); });
  const firstFold = visible.filter(inFold);
  const pillEl = firstFold.find((el) => { const r = rects.get(el), s = st(el); return r.height <= 34 && px(s.borderTopLeftRadius) >= r.height / 2 - 1 && (rgba(s.backgroundColor) || px(s.borderTopWidth) >= 1) && clip(el.innerText, 80).length > 6 && !el.matches("button,a,[role=button],input"); }), heroPill = !!pillEl;
  const landing = [
    heroPill, btns.filter(inFold).length >= 2, logoStrip, grids.some((g) => g.kind === "feature"),
    has(/most popular|best value/) || (has(/per month|\/mo\b/) && grids.some((g) => g.n >= 3)),
    heads.some((h) => /\bfaq\b|frequently asked/.test(h)),
    has(/testimonial|what (our )?(customers|users) say|trusted by \d/), gradText > 0 || gradPurple,
  ].filter(Boolean).length;
  const dashboard = [
    has(/welcome back/), grids.some((g) => g.kind === "kpi" && g.n === 4), iconTiles >= 3 && grids.some((g) => g.kind === "kpi"),
    bareDeltas >= 2, heads.some((h) => /recent activity/.test(h)), has(/upgrade to pro|upgrade plan/), has(/john doe|jane doe/),
  ].filter(Boolean).length;

  // First viewport: does the main job show up before decoration? ---------------------------------
  const isChrome = (el) => !!el.closest("nav,header,footer,aside,[role=navigation],[role=banner],[role=complementary]");
  const foldBtns = btns.filter(inFold);
  // Anchor-to-action: a first-viewport "#section" link and the buttons in the section it jumps to.
  const anchors = visible.filter((a) => a.matches("a[href^='#']") && inFold(a) && a.getAttribute("href").length > 1).slice(0, 6).map((a) => { const tg = document.getElementById(decodeURIComponent(a.getAttribute("href").slice(1))); return [clip(a.innerText, 40), tg ? Array.from(tg.querySelectorAll("button,a,[role=button]")).slice(0, 6).map((b) => clip(b.innerText || b.getAttribute("aria-label"), 40)).join(" | ") : ""]; });
  const foldBtnLabels = Array.from(new Set([...foldBtns.filter((b) => !isChrome(b)), ...foldBtns.filter(isChrome)].map(label).filter(Boolean))).slice(0, 24);
  const filled = foldBtns.filter((b) => { const c = rgba(st(b).backgroundColor); return c && c.a > 0.5 && !!(family(c) || lum(c) < 0.06 || lum(c) > 0.9); });
  let summaryH = 0, gradFold = 0;
  for (const g of grids) if (g.fold && g.kind !== "card") { const r = rects.get(g.el); summaryH = Math.max(summaryH, Math.min(r.bottom + scrollY, H) - Math.max(r.top + scrollY, 0)); }
  const foldMedia = Array.from((scopeEl || document).querySelectorAll("video,img,picture")).map((m) => m.getBoundingClientRect()).filter((r) => r.width >= W * 0.35 && r.height >= H * 0.25 && r.top + scrollY < H && r.bottom + scrollY > 0);
  for (const el of firstFold) {
    if (st(el).backgroundImage.indexOf("gradient(") >= 0) {
      const r = rects.get(el);
      // Discount contrast scrims that sit directly over fold video/hero media.
      const isMediaScrim = foldMedia.some((m) => Math.min(r.right, m.right) - Math.max(r.left, m.left) > r.width * 0.5 && Math.min(r.bottom, m.bottom) - Math.max(r.top, m.top) > r.height * 0.5);
      if (isMediaScrim) continue;
      gradFold = Math.max(gradFold, (Math.min(r.bottom + scrollY, H) - Math.max(r.top + scrollY, 0)) * Math.min(r.width, W));
    }
  }
  const work = interactive.filter((el) => !el.closest("nav,header,footer,aside,[role=navigation],[role=banner],[role=complementary]"));
  const firstControlY = Math.round(Math.min(pageH, ...work.map(absTop)));

  // Focus visibility (last: it moves focus) ------------------------------------------------------
  const snap = (el) => { const s = getComputedStyle(el); return [s.outlineStyle, s.outlineWidth, s.outlineColor, s.boxShadow, s.borderTopColor, s.backgroundColor, s.textDecorationLine].join("|"); };
  // The ring may also be on something in the control or right after it, as on a switch drawn beside its
  // own checkbox, or around the row or the card the control is the only one in. On each of them it can
  // be the outline of a ::before or ::after.
  const ringOf = (el) => ["::before", "::after"].map((p) => { const s = getComputedStyle(el, p); return s.outlineStyle === "none" ? "" : [s.outlineStyle, s.outlineWidth, s.outlineColor].join(" "); }).join("|");
  const around = (el) => { const up = []; for (let p = el.parentElement; p && p !== document.body && up.length < 4; p = p.parentElement) { if (up.length && interactive.some((o) => o !== el && p.contains(o) && !el.contains(o))) break; up.push(p); } return up; };
  const partsOf = (el) => { const own = [el, ...Array.from(el.querySelectorAll("*")).slice(0, 20)]; for (let n = el.nextElementSibling; n && own.length < 24 && !interactive.some((o) => n.contains(o)); n = n.nextElementSibling) own.push(n); return own; };
  const look = (els) => els.map((e) => snap(e) + ringOf(e)).join("/");
  const hasCssFocus = (els) => fvSels.some((q) => { try { return els.some((e) => e.matches(q)); } catch { return false; } });
  const prev = document.activeElement, sx = scrollX, sy = scrollY;
  let tested = 0, noRing = 0, unv = 0, fv = false; const focusEx = [], unvEx = [];
  for (const el of interactive.slice(0, 40)) {
    const own = partsOf(el), els = [...own, ...around(el)], before = look(els);
    try { el.focus({ preventScroll: true, focusVisible: true }); } catch { el.focus({ preventScroll: true }); }
    if (document.activeElement !== el) continue;
    tested++;
    const matchedFv = el.matches(":focus-visible");
    if (matchedFv) fv = true;
    if (look(els) === before) {
      if (hasCssFocus(own)) { fv = true; }
      else if (!matchedFv) { unv++; ex2(unvEx, at(el)); }
      else { noRing++; ex(focusEx, el); }
    }
    el.blur();
  }
  if (prev && prev.focus) prev.focus({ preventScroll: true });
  scrollTo(sx, sy);

  // Overlap, occlusion and clipping ---------------------------------------------------------------
  // Evidence uses short CSS paths and page-coordinate rects [x,y w×h] so the agent can find the node.
  const LAYER = "dialog[open],[role=dialog],[role=alertdialog],[aria-modal=true],[role=menu],[role=menubar] [aria-expanded=true]+*,[role=listbox],[role=tooltip],[popover],[data-state=open],[data-open],[data-headlessui-state~=open],[class*=dropdown],[class*=popover],[class*=tooltip],[class*=toast],[class*=menu-panel]";
  const layerSet = new Set();
  for (const t of mine("[aria-expanded=true]")) {
    for (const id of ((t.getAttribute("aria-controls") || "") + " " + (t.getAttribute("aria-owns") || "")).split(/\s+/)) { const n = id && document.getElementById(id); if (n) layerSet.add(n); }
    const sib = t.nextElementSibling; if (sib && /absolute|fixed/.test(st(sib).position)) layerSet.add(sib);
  }
  const layered = (el) => { for (let n = el; n && n.nodeType === 1; n = n.parentElement) if (layerSet.has(n)) return true; return !!el.closest(LAYER); };
  const pinned = (el) => { for (let n = el; n && n.nodeType === 1 && n !== root; n = n.parentElement) { const p = st(n).position; if (p === "fixed" || p === "sticky") return n; } return null; };
  const rotated = (el, stop) => { for (let n = el; n && n !== stop && n.nodeType === 1; n = n.parentElement) { const t = st(n).transform; if (/matrix3d/.test(t)) return true; const m = /matrix\(([^)]+)\)/.exec(t); if (m) { const v = m[1].split(",").map(Number); if (Math.abs(v[1]) > 0.01 || Math.abs(v[2]) > 0.01) return true; } } return false; };
  const placed = (el, stop) => { for (let n = el; n && n !== stop && n.nodeType === 1; n = n.parentElement) if (/absolute|fixed/.test(st(n).position)) return true; return false; };
  const circle = (el) => { const r = el.getBoundingClientRect(); return px(st(el).borderTopLeftRadius) >= Math.min(r.width, r.height) / 2 - 1 && Math.abs(r.width - r.height) <= 4; };
  const pseudoPaint = (el) => { for (const p of ["::before", "::after"]) { const ps = getComputedStyle(el, p); if (pseudoShown(ps)) { const c = rgba(ps.backgroundColor); if ((c && c.a >= 0.35) || ps.backgroundImage !== "none") return true; } } return false; };
  const paints = (el) => {
    if (el instanceof SVGElement || /^(IMG|VIDEO|CANVAS|IFRAME|INPUT|SELECT|TEXTAREA|PICTURE)$/.test(el.tagName)) return true;
    const s = st(el), c = rgba(s.backgroundColor);
    return !!((c && c.a >= 0.35) || (s.backgroundImage && s.backgroundImage !== "none") || pseudoPaint(el));
  };
  // Anchored to an edge of the screen, or hanging from a bar that is (a toolbar under the header).
  const anchoredTo = (bar, depth) => {
    const r = bar.getBoundingClientRect();
    if (r.top <= 8 || r.bottom >= H - 8 || r.height >= H * 0.6) return true;
    return depth < 3 && [r.top - 2, r.bottom + 2].some((y) => { const h = document.elementFromPoint(r.left + r.width / 2, y), next = h && pinned(h); return !!next && next !== bar && anchoredTo(next, depth + 1); });
  };
  // The part of an element that can show: its box cut by every overflow-clipping ancestor.
  const vrCache = new Map();
  const visRect = (el) => {
    if (vrCache.has(el)) return vrCache.get(el);
    const r = el.getBoundingClientRect();
    let l = r.left, t = r.top, rr = r.right, b = r.bottom;
    for (let n = el.parentElement; n && n !== root && n !== document.body; n = n.parentElement) {
      const ns = st(n);
      if (ns.overflowX === "visible" && ns.overflowY === "visible" && ns.clipPath === "none") continue;
      const q = n.getBoundingClientRect();
      if (ns.overflowX !== "visible" || ns.clipPath !== "none") { l = Math.max(l, q.left); rr = Math.min(rr, q.right); }
      if (ns.overflowY !== "visible" || ns.clipPath !== "none") { t = Math.max(t, q.top); b = Math.min(b, q.bottom); }
    }
    const out = rr - l >= 1 && b - t >= 1 ? { left: l, top: t, right: rr, bottom: b, width: rr - l, height: b - t, whole: l === r.left && t === r.top && rr === r.right && b === r.bottom } : null;
    vrCache.set(el, out); return out;
  };
  const lineRects = new Map();
  const glyphs = (el) => {
    let out = lineRects.get(el);
    if (out) return out;
    out = [];
    for (const n of el.childNodes) {
      if (n.nodeType !== 3 || !n.nodeValue.trim()) continue;
      const rg = document.createRange(); rg.selectNodeContents(n);
      for (const q of rg.getClientRects()) if (q.width >= 4 && q.height >= 4 && out.length < 12) out.push(q);
    }
    lineRects.set(el, out); return out;
  };

  // 1) Text covered by something else: sample points on each text line with elementFromPoint,
  // scrolling in half-viewport steps. Pointer-events are forced on so decorative overlays count.
  const occl = new Map(), occlEx = [], floatingBars = new Set();
  let sampled = 0;
  const shown = (el) => !el.checkVisibility || el.checkVisibility({ visibilityProperty: true, opacityProperty: true });
  const textEls = visible.filter((el) => directText(el).length >= 2 && shown(el) && visRect(el) && !pinned(el) && !layered(el)).slice(0, 1500);
  const trueEndY = Math.max(0, pageH - H);
  const maxY = Math.max(0, Math.min(trueEndY, H * 8));
  const steps = []; for (let y = 0; y < maxY; y += Math.round(H / 2)) steps.push(y); steps.push(maxY);
  if (trueEndY > maxY) steps.push(trueEndY);
  const stepOf = (el) => { const y = absTop(el); let best = 0, d = Infinity; steps.forEach((s, i) => { const k = y - s; if (k >= 0 && k < H) { const dd = Math.abs(k - H * 0.4); if (dd < d) { d = dd; best = i; } } }); return d === Infinity ? -1 : best; };
  const byStep = steps.map(() => []);
  for (const el of textEls) { const i = stepOf(el); if (i >= 0) byStep[i].push(el); }
  const force = document.createElement("style");
  force.textContent = "*,*::before,*::after{pointer-events:auto!important;scroll-behavior:auto!important}";
  (document.head || root).appendChild(force);
  const sx0 = scrollX, sy0 = scrollY;
  try {
    steps.forEach((y, i) => {
      if (!byStep[i].length) return;
      scrollTo(0, y);
      lineRects.clear();
      for (const el of byStep[i]) {
        let pts = 0, hit = 0, by = null;
        // Only sample where the text can show: inside every clipping ancestor (ellipsis, line-clamp).
        let cl = 0, ct = 0, cr = W, cb = H;
        for (let n = el; n && n !== root && n !== document.body; n = n.parentElement) {
          const ns = st(n);
          if (ns.overflowX !== "visible" || ns.overflowY !== "visible") { const b = n.getBoundingClientRect(); if (ns.overflowX !== "visible") { cl = Math.max(cl, b.left); cr = Math.min(cr, b.right); } if (ns.overflowY !== "visible") { ct = Math.max(ct, b.top); cb = Math.min(cb, b.bottom); } }
        }
        for (const q of glyphs(el).slice(0, 4)) {
          for (const f of [0.2, 0.5, 0.8]) {
            const x = q.left + q.width * f, yy = q.top + q.height / 2;
            if (x < Math.max(1, cl + 1) || yy < Math.max(1, ct + 1) || x > Math.min(W, cr) - 1 || yy > Math.min(H, cb) - 1) continue;
            pts++;
            const h = document.elementFromPoint(x, yy);
            if (!h || h === el || el.contains(h) || h.contains(el)) continue;
            // Walk from the hit up to the shared ancestor: does anything on that path paint here?
            let o = null;
            for (let n = h; n && !n.contains(el); n = n.parentElement) {
              if (paints(n)) { o = n; break; }
              if (directText(n) && glyphs(n).some((g) => x >= g.left && x <= g.right && yy >= g.top && yy <= g.bottom)) { o = n; break; }
            }
            if (!o || layered(o)) continue;
            let op = 1; for (let n = o; n && n.nodeType === 1; n = n.parentElement) op *= px(st(n).opacity);
            // a faint wash, text still reads
            if (op < 0.3) continue;
            const pin = pinned(o);
            if (pin) {
              const pr = pin.getBoundingClientRect(), mid = (pr.top + pr.bottom) / 2;
              // A bar anchored to a viewport edge only hides what can never scroll out from under it
              // (first or last screen); a bar floating mid-screen covers whatever passes under it.
              const anchored = anchoredTo(pin, 0);
              const atTrueBottom = y >= trueEndY - 2;
              if (anchored && !((i === 0 && mid < H / 2) || (atTrueBottom && mid >= H / 2))) continue;
              if (!anchored) floatingBars.add(pin);
            }
            let host = el; while (host && !paints(host)) host = host.parentElement;
            // stacked avatars
            if (host && circle(host) && circle(o)) continue;
            hit++; by = o;
          }
        }
        sampled += pts;
        if (hit && pts && hit / pts >= 0.25) occl.set(el, by);
      }
    });
  } finally {
    force.remove();
    scrollTo(sx0, sy0);
    lineRects.clear();
  }
  for (const [el, o] of occl) ex2(occlEx, sel(el) + " " + JSON.stringify(clip(directText(el), 30)) + " covered by " + at(o) + (pinned(o) ? " (" + st(pinned(o)).position + ")" : ""));

  // 2) Blocks that collide: cards and controls whose boxes intersect without being nested.
  const block = (el) => {
    const r = rects.get(el);
    // full-bleed bands are backdrops; aria-hidden is decoration
    if (!r || (r.left <= 1 && r.right >= W - 1) || pinned(el) || layered(el) || !shown(el) || el.closest("[aria-hidden=true],[inert]")) return false;
    if (el.matches("button,input,select,textarea,[role=button]")) return r.width >= 12 && r.height >= 12;
    // empty boxes are decoration
    if (r.width * r.height < 2500 || !(clip(el.textContent, 2) || el.querySelector("img,svg,video,canvas,input,button,select,textarea"))) return false;
    const s = st(el), c = rgba(s.backgroundColor);
    const bordered = px(s.borderTopWidth) >= 1 && px(s.borderBottomWidth) >= 1 && px(s.borderLeftWidth) >= 1 && px(s.borderRightWidth) >= 1;
    return !!((c && c.a >= 0.35) || bordered || s.boxShadow !== "none");
  };
  const blocks = visible.filter(block).slice(0, 700).map((el) => { const r = visRect(el); return r && { el, l: r.left, t: r.top + scrollY, r: r.right, b: r.bottom + scrollY }; }).filter(Boolean).sort((a, b) => a.l - b.l);
  let collisions = 0; const collEx = [];
  for (let i = 0; i < blocks.length; i++) {
    const A = blocks[i];
    for (let j = i + 1; j < blocks.length && blocks[j].l < A.r - 3; j++) {
      const B = blocks[j];
      const ix = Math.min(A.r, B.r) - Math.max(A.l, B.l), iy = Math.min(A.b, B.b) - Math.max(A.t, B.t);
      if (ix < 3 || iy < 3 || A.el.contains(B.el) || B.el.contains(A.el)) continue;
      const aa = (A.r - A.l) * (A.b - A.t), ba = (B.r - B.l) * (B.b - B.t), small = Math.min(aa, ba);
      const inside = (P, Q) => P.l >= Q.l - 1 && P.r <= Q.r + 1 && P.t >= Q.t - 1 && P.b <= Q.b + 1;
      // placed on top on purpose / avatar stack / deliberate stack / rotated / placed / same grid cell
      if ((inside(A, B) || inside(B, A)) && Math.max(aa, ba) >= 3 * small) continue;
      if (circle(A.el) && circle(B.el)) continue;
      const ra = rects.get(A.el), rb = rects.get(B.el);
      if (Math.abs(ra.width - rb.width) <= 4 && Math.abs(ra.height - rb.height) <= 4 && Math.abs(ra.left - rb.left) >= 3 && Math.abs(ra.top - rb.top) >= 3) continue;
      let common = A.el.parentElement; while (common && !common.contains(B.el)) common = common.parentElement;
      if (rotated(A.el, common) || rotated(B.el, common)) continue;
      if (placed(A.el, common) || placed(B.el, common)) continue;
      const sa = st(A.el), sb = st(B.el);
      if (sa.gridRowStart !== "auto" && sa.gridRowStart === sb.gridRowStart && sa.gridColumnStart === sb.gridColumnStart) continue;
      collisions++;
      ex2(collEx, at(A.el) + " overlaps " + at(B.el) + " by " + Math.round(ix) + "×" + Math.round(iy));
    }
  }

  // 3) Joined surfaces with offset edges: neighbours that share an edge (no gap, square seam) but
  // one sticks out 3–48px past the other. It reads as one card lying on top of the next.
  let seams = 0; const seamEx = [];
  const square = (s, side) => side === "r" ? px(s.borderTopRightRadius) + px(s.borderBottomRightRadius) === 0 : side === "l" ? px(s.borderTopLeftRadius) + px(s.borderBottomLeftRadius) === 0 : side === "b" ? px(s.borderBottomLeftRadius) + px(s.borderBottomRightRadius) === 0 : px(s.borderTopLeftRadius) + px(s.borderTopRightRadius) === 0;
  const rounded = (s) => px(s.borderTopLeftRadius) + px(s.borderTopRightRadius) + px(s.borderBottomLeftRadius) + px(s.borderBottomRightRadius) > 0;
  const surf = (el) => { const r = rects.get(el); if (!r || r.width * r.height < 8000 || (r.left <= 1 && r.right >= W - 1) || !shown(el) || !(visRect(el) || {}).whole) return false; const s = st(el), c = rgba(s.backgroundColor); return !!((c && c.a >= 0.35) || px(s.borderTopWidth) >= 1 || px(s.borderLeftWidth) >= 1 || s.boxShadow !== "none"); };
  for (const p of visible) {
    const kids = Array.from(p.children).filter(surf);
    if (kids.length < 2 || kids.length > 12) continue;
    for (let i = 0; i < kids.length; i++) for (let j = 0; j < kids.length; j++) {
      if (i === j) continue;
      const a = kids[i], b = kids[j], ra = rects.get(a), rb = rects.get(b), sa = st(a), sb = st(b);
      let off = 0;
      if (Math.abs(ra.right - rb.left) <= 1) {
        const ov = Math.min(ra.bottom, rb.bottom) - Math.max(ra.top, rb.top);
        if (ov < 0.6 * Math.min(ra.height, rb.height)) continue;
        if (!(square(sa, "r") && (rounded(sa) || px(sa.borderRightWidth) === 0)) && !(square(sb, "l") && (rounded(sb) || px(sb.borderLeftWidth) === 0))) continue;
        off = Math.max(Math.abs(ra.top - rb.top), Math.abs(ra.bottom - rb.bottom));
      } else if (Math.abs(ra.bottom - rb.top) <= 1) {
        const ov = Math.min(ra.right, rb.right) - Math.max(ra.left, rb.left);
        if (ov < 0.6 * Math.min(ra.width, rb.width)) continue;
        if (!(square(sa, "b") && (rounded(sa) || px(sa.borderBottomWidth) === 0)) && !(square(sb, "t") && (rounded(sb) || px(sb.borderTopWidth) === 0))) continue;
        off = Math.max(Math.abs(ra.left - rb.left), Math.abs(ra.right - rb.right));
      } else continue;
      if (off >= 3 && off <= 48) { seams++; ex2(seamEx, at(a) + " joins " + at(b) + " with edges offset " + Math.round(off) + "px"); }
    }
  }

  // 4) Text cut off by an overflow:hidden/clip box (not ellipsis or line-clamp, not a carousel).
  const cutText = new Set(); const cutEx = [];
  const CAROUSEL = /carousel|slider|swiper|marquee|ticker|splide|embla|slick|glide|flickity|keen-slider/i;
  for (const el of visible) {
    const s = st(el);
    const hx = s.overflowX === "hidden" || s.overflowX === "clip", hy = (s.overflowY === "hidden" || s.overflowY === "clip") && el !== document.body;
    if (!hx && !hy) continue;
    const r = rects.get(el);
    // visually-hidden helpers / faded on purpose
    if (r.width < 24 || r.height < 12) continue;
    if ((!hx || el.scrollWidth <= el.clientWidth + 1) && (!hy || el.scrollHeight <= el.clientHeight + 1)) continue;
    if (s.textOverflow === "ellipsis" || (s.webkitLineClamp && s.webkitLineClamp !== "none")) continue;
    if (/gradient/.test((s.maskImage || "") + (s.webkitMaskImage || "")) || pseudoPaint(el)) continue;
    if (CAROUSEL.test((typeof el.className === "string" ? el.className : "") + " " + (el.getAttribute("aria-roledescription") || "")) || s.scrollSnapType !== "none" || Array.from(el.children).some((k) => st(k).transform !== "none" && Array.from(k.children).length >= 2)) continue;
    const more = el.parentElement && Array.from(el.parentElement.querySelectorAll("button,[aria-expanded=false],summary,a")).some((b) => b.getAttribute("aria-expanded") === "false" || /show more|read more|see more|show all|expand/i.test(clip(b.innerText || b.getAttribute("aria-label"), 40)));
    if (more) continue;
    const cl = r.left + px(s.borderLeftWidth), cr = r.right - px(s.borderRightWidth), ct = r.top + px(s.borderTopWidth), cb = r.bottom - px(s.borderBottomWidth);
    const kids = [el, ...Array.from(el.querySelectorAll("*")).slice(0, 1500)];
    for (const t of kids) {
      if (cutText.has(t) || !rects.has(t) || !directText(t) || !shown(t)) continue;
      // Only text that belongs to this box: a surface or absolutely placed layer in between means a
      // mock or composition cropped by a frame (deliberate), unless it is an open popover/menu.
      let scroller = false, ell = false, nested = false;
      for (let n = t; n && n !== el; n = n.parentElement) {
        const ns = st(n);
        if (/auto|scroll/.test(ns.overflowX + ns.overflowY)) scroller = true;
        if (ns.textOverflow === "ellipsis" || (ns.webkitLineClamp && ns.webkitLineClamp !== "none")) ell = true;
        if (n !== t && (paints(n) || /absolute|fixed/.test(ns.position))) nested = true;
        if (ns.pointerEvents === "none" || n.getAttribute("aria-hidden") === "true") nested = true;
      }
      if (scroller || ell || (nested && !layered(t)) || rotated(t, el)) continue;
      let inside = 0, cut = 0, gone = 0, lost = 0;
      for (const q of glyphs(t)) {
        const outX = hx ? Math.max(0, q.right - cr, cl - q.left) : 0, outY = hy ? Math.max(0, q.bottom - cb, ct - q.top) : 0;
        if ((hx && (q.left >= cr || q.right <= cl)) || (hy && (q.top >= cb || q.bottom <= ct))) gone++;
        else if (outX > 2 || outY > q.height * 0.5) { cut++; lost = Math.max(lost, outX); }
        else inside++;
      }
      if (cut || (inside && gone)) {
        cutText.add(t);
        ex2(cutEx, sel(t) + " " + JSON.stringify(clip(directText(t), 30)) + " cut by " + at(el) + " overflow:" + (hx ? s.overflowX : s.overflowY) + (lost ? ", " + Math.round(lost) + "px hidden" : gone ? ", " + gone + " lines hidden" : ""));
      }
    }
  }

  // 5) Horizontal scrollers holding a table with no visible sign that they scroll.
  let scrollNoCue = 0, scrollCued = 0; const scrollEx = [];
  const fade = (n) => {
    if (!n || n.nodeType !== 1) return false;
    const s = st(n);
    if (/gradient/.test((s.maskImage || "") + (s.webkitMaskImage || ""))) return true;
    if (/inset/.test(s.boxShadow) || /local/.test(s.backgroundAttachment)) return true;
    for (const p of ["::before", "::after"]) { const ps = getComputedStyle(n, p); if (ps.content !== "none" && ps.content !== "normal" && (/gradient/.test(ps.backgroundImage) || /absolute|sticky|fixed/.test(ps.position) && ps.boxShadow !== "none")) return true; }
    return false;
  };
  const HINT = /scroll|swipe|drag|slide|→|⟶|⇢|›|more columns/i;
  for (const el of visible) {
    const s = st(el);
    if (!/auto|scroll/.test(s.overflowX)) continue;
    const hidden = el.scrollWidth - el.clientWidth;
    if (hidden < 16 || !(el.matches("table,[role=table],[role=grid]") || el.querySelector("table,[role=table],[role=grid]"))) continue;
    const bar = el.offsetHeight - el.clientHeight - px(s.borderTopWidth) - px(s.borderBottomWidth) > 2;
    const par = el.parentElement;
    const sibs = par ? Array.from(par.children).filter((k) => k !== el) : [];
    const overlay = sibs.some((k) => /absolute|sticky/.test(st(k).position) && (/gradient/.test(st(k).backgroundImage) || st(k).boxShadow !== "none"));
    const stickyCol = Array.from(el.querySelectorAll("th,td,[role=rowheader],[role=cell]")).some((c) => st(c).position === "sticky");
    const nearby = [...sibs];
    for (let anc = par, depth = 0; anc && anc.parentElement && depth < 3; anc = anc.parentElement, depth++) {
      for (const k of Array.from(anc.parentElement.children)) if (k !== anc) nearby.push(k);
    }
    const hint = nearby.some((k) => { const t = clip(k.innerText || k.getAttribute("aria-label"), 90); return t && t.length <= 80 && HINT.test(t); }) || !!el.querySelector("[aria-label*=scroll i]") || HINT.test(el.getAttribute("aria-label") || "");
    if (bar || fade(el) || fade(par) || overlay || stickyCol || hint) { scrollCued++; continue; }
    scrollNoCue++;
    const r = rects.get(el), edge = r.right - px(s.borderRightWidth);
    const cell = Array.from(el.querySelectorAll("th,td,[role=cell],[role=gridcell],[role=columnheader]")).find((c) => { const q = c.getBoundingClientRect(); return q.left < edge - 4 && q.right > edge + 2 && clip(c.innerText, 2); });
    ex2(scrollEx, at(el) + " hides " + Math.round(hidden) + " of " + el.scrollWidth + "px (" + Math.round((hidden / el.scrollWidth) * 100) + "%) with no scroll cue" + (cell ? "; cut at the edge: " + JSON.stringify(clip(cell.innerText, 24)) : ""));
  }

  // 6) Truncated text with no way to read it: ellipsis or line-clamp that actually cuts, with no
  // title, aria-label, tooltip or link to the full value. In a row's first column (the name that
  // identifies the row) it fails; elsewhere it warns.
  let truncated = 0, truncatedIdentity = 0; const truncEx = [];
  const CELL = "td,th,[role=cell],[role=gridcell],[role=rowheader]";
  for (const el of visible) {
    const s = st(el);
    const ellipsis = s.textOverflow === "ellipsis" && el.scrollWidth > el.clientWidth + 1;
    const clamp = s.webkitLineClamp && s.webkitLineClamp !== "none" && el.scrollHeight > el.clientHeight + 1;
    if ((!ellipsis && !clamp) || !clip(el.textContent, 2) || !shown(el)) continue;
    const row = el.closest("tr,[role=row],li,[role=listitem],[role=option]");
    let full = !!el.querySelector("[title],a[href]");
    for (let n = el; n && n.nodeType === 1 && !full; n = n.parentElement) {
      if (n.getAttribute("title") || n.getAttribute("aria-label") || n.getAttribute("aria-describedby") || n.hasAttribute("data-tip") || n.hasAttribute("data-tooltip") || (n.tagName === "A" && n.getAttribute("href"))) full = true;
      if (n === row || n === document.body) break;
    }
    if (full) continue;
    truncated++;
    const cell = el.closest(CELL), first = row && row.querySelector(CELL);
    const identity = !!row && (!cell || cell === first);
    if (identity) truncatedIdentity++;
    ex2(truncEx, at(el) + " " + JSON.stringify(clip(el.textContent, 40)) + " truncated" + (identity ? " in the row's first column" : "") + ", no title or tooltip");
  }
  // Chart labels: SVG text cut by the chart's bounds (fails) or within 2px of its edge (warns).
  let chartCut = 0, chartEdge = 0; const chartEx = [];
  for (const t of mine("svg text")) {
    if (!clip(t.textContent, 1)) continue;
    const r = t.getBoundingClientRect();
    if (r.width < 2 || r.height < 2) continue;
    const svg = t.ownerSVGElement; if (!svg) continue;
    const sr = svg.getBoundingClientRect(), v = visRect(t);
    if (!v || r.width - v.width > 1 || r.height - v.height > 1) { chartCut++; ex2(chartEx, at(svg) + " label " + JSON.stringify(clip(t.textContent, 20)) + " cut by the chart edge"); continue; }
    const gap = Math.min(r.left - sr.left, sr.right - r.right, r.top - sr.top, sr.bottom - r.bottom);
    if (gap < 2 && st(svg).overflow !== "visible") { chartEdge++; ex2(chartEx, at(svg) + " label " + JSON.stringify(clip(t.textContent, 20)) + " " + Math.max(0, Math.round(gap * 10) / 10) + "px from the chart edge"); }
  }
  // Chart labels that collide: two labels overlapping, or a label sitting on a plotted data line.
  let chartCollide = 0, chartOnLine = 0;
  for (const svg of mine("svg")) {
    const ts = Array.from(svg.querySelectorAll("text")).filter((t) => clip(t.textContent, 1)).map((t) => [t, t.getBoundingClientRect()]).filter(([, r]) => r.width > 2);
    for (let i = 0; i < ts.length; i++) for (let j = i + 1; j < ts.length; j++) {
      const a = ts[i][1], b = ts[j][1], w = Math.min(a.right, b.right) - Math.max(a.left, b.left), h = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
      if (w > 2 && h > 2) { chartCollide++; ex2(chartEx, at(svg) + " labels " + JSON.stringify(clip(ts[i][0].textContent, 16)) + " and " + JSON.stringify(clip(ts[j][0].textContent, 16)) + " overlap"); }
    }
    const lines = Array.from(svg.querySelectorAll("path,polyline")).filter((l) => l.isPointInStroke && st(l).stroke !== "none" && px(st(l).strokeWidth) >= 1);
    if (!lines.length) continue;
    const pt = svg.createSVGPoint();
    for (const [t] of ts) {
      let b; try { b = t.getBBox(); } catch { continue; }
      let hit = false;
      for (let x = 1; x < 5 && !hit; x++) for (let y = 1; y < 3 && !hit; y++) { pt.x = b.x + b.width * x / 5; pt.y = b.y + b.height * y / 3; hit = lines.some((l) => l.isPointInStroke(pt)); }
      if (hit) { chartOnLine++; ex2(chartEx, at(svg) + " label " + JSON.stringify(clip(t.textContent, 20)) + " sits on a plotted line"); }
    }
  }
  // Chart graphics (bars, axes, labels) drawn past their card: an SVG or canvas wider than the
  // box that holds it. Measured on what shows: SVG shapes clipped to the SVG unless it overflows.
  let chartSpill = 0;
  for (const g of mine("svg,canvas")) {
    const gr = g.getBoundingClientRect();
    if (gr.width < 40 || gr.height < 24 || g.parentElement.closest("svg")) continue;
    let p = g.parentElement;
    while (p && !(shapeEls.has(p) && rects.get(p).width < 0.98 * W)) p = p.parentElement;
    if (!p) continue;
    const pr = rects.get(p), open = st(g).overflow === "visible";
    let l = 1e9, r = -1e9;
    for (const k of g.tagName === "CANVAS" ? [g] : g.querySelectorAll("rect,line,path,circle,polyline,polygon,text")) {
      const b = k.getBoundingClientRect();
      if (b.width || b.height) { l = Math.min(l, open ? b.left : Math.max(b.left, gr.left)); r = Math.max(r, open ? b.right : Math.min(b.right, gr.right)); }
    }
    const d = Math.max(r - pr.right, pr.left - l);
    if (d > 2) { chartSpill++; ex2(chartEx, at(g) + " drawn " + Math.round(d) + "px past its card " + at(p)); }
  }
  // Lists of entities (customers, channels, apps, people) with no visual mark on any row.
  const ENT = /customer|client|compan|account|integration|\bapps?\b|channel|member|agent|assignee|people|vendor|merchant|supplier/i;
  const isBadge = (k) => { const b = rects.get(k); return b && b.width >= 16 && b.width <= 48 && Math.abs(b.width - b.height) <= 2 && rgba(st(k).backgroundColor) && /^[A-Z0-9]{1,3}$/.test(clip(k.innerText, 4)); };
  // Initials badges anywhere: 6+ in only 1-2 colours read as placeholders, not marks.
  const allBadges = visible.filter(isBadge), badgeCols = new Set(allBadges.map((k) => st(k).backgroundColor));
  const sameMarks = allBadges.length >= 6 && badgeCols.size <= 2 ? allBadges.length : 0;
  let unmarked = 0; const unmarkedEx = [];
  for (const box of visible.filter((el) => el.matches("table,ul,ol,[role=list],[role=table],[role=grid]") && !el.closest("footer,nav,[role=navigation],[role=contentinfo]"))) {
    const rows = Array.from(box.querySelectorAll("tbody > tr, :scope > li, [role=row], [role=listitem]")).filter((r) => rects.has(r) && !r.querySelector("th"));
    if (rows.length < 4) continue;
    // Skip plain navigation/link lists where every item is just an anchor.
    if (box.matches("ul,ol,[role=list]") && rows.every((r) => { const a = r.querySelector("a[href]"); return a && clip(r.innerText, 80) === clip(a.innerText, 80); })) continue;
    const isTbl = box.matches("table,[role=table],[role=grid]");
    if (rows.filter((r) => { const t = clip(r.innerText, 80); if (!/\d/.test(t) || words(t).length > 6) return false; if (!isTbl) return true; const cs = r.matches("tr") ? r.children : r.querySelectorAll("[role=cell],[role=gridcell],[role=rowheader]"); return cs.length < 2 || /\d/.test(clip(cs[0] && cs[0].innerText, 60)); }).length / rows.length >= 0.75) continue;
    let h = box, head = "";
    for (let i = 0; i < 4 && h && !head; i++, h = h.parentElement) { const x = h.querySelector("h1,h2,h3,h4,caption,thead"); head = x ? x.innerText : ""; }
    if (!ENT.test((box.getAttribute("aria-label") || "") + " " + head)) continue;
    if (!rows.some((r) => r.querySelector("img,svg,canvas,[role=img]") || Array.from(r.querySelectorAll("*")).some(isBadge))) { unmarked++; ex(unmarkedEx, desc(box) + " " + rows.length + " rows"); }
  }
  // Price figures (a currency amount at ≥22px, or a large number next to a currency sign), with
  // their page position and size, for checking that pricing plans sit side by side.
  const prices = [];
  const PRICE = /^[$€£¥]\s?\d[\d,.]*$/, NUMBER = /^\d[\d,.]*$/;
  for (const el of visible) {
    const t = clip(directText(el), 16);
    if (!t || prices.length >= 12) continue;
    const size = px(st(el).fontSize);
    if (size < 22 || !shown(el)) continue;
    const ctx = clip(el.parentElement && el.parentElement.innerText, 24);
    if (!PRICE.test(t) && !(NUMBER.test(t) && /[$€£¥]\s?\d/.test(ctx))) continue;
    const r = rects.get(el);
    prices.push([Math.round(r.left), Math.round(r.top + scrollY), r1(size), clip(ctx || t, 16)]);
  }

  // The largest type on the page and what it says (includes scroll-animated text regardless of opacity).
  const largest = largestCands.sort((a, b) => b[0] - a[0]).slice(0, 5);

  // 7) Page overflow source, images, failed requests.
  const offScr = (el, r) => !!el.closest("[aria-hidden=true],[inert]") || r.right <= 0 || r.left < -1000 || (r.width <= 2 && r.height <= 2);
  const overXEx = [];
  if (root.scrollWidth > W + 1) {
    for (const el of visible) {
      const r = rects.get(el);
      if (r.right <= W + 1 || pinned(el) || offScr(el, r)) continue;
      const p = el.parentElement, pr = p && rects.get(p);
      if (pr && pr.right > W + 1 && p !== document.body) continue;
      let inScroller = false; for (let n = p; n && n !== document.body; n = n.parentElement) if (/auto|scroll|hidden|clip/.test(st(n).overflowX)) inScroller = true;
      if (inScroller) continue;
      ex2(overXEx, at(el) + " ends at x=" + Math.round(r.right) + " (viewport " + W + ")");
    }
    // A shown tooltip (positioned ::before/::after) can widen the page too: name its owner.
    if (!overXEx.length) for (const el of visible.filter(floatsPseudo).slice(0, 200)) {
      const before = root.scrollWidth;
      if (!pseudoOff.isConnected) (document.head || root).appendChild(pseudoOff);
      el.setAttribute(PSEUDO_OFF, ""); const after = root.scrollWidth; el.removeAttribute(PSEUDO_OFF);
      if (after < before) ex2(overXEx, at(el) + "::after/::before (tooltip) widens the page by " + (before - after) + "px");
    }
  }
  const overTextEx = [];
  let overflowText = 0;
  const tail = (u) => (u || "").split(/[?#]/)[0].split("/").slice(-2).join("/").slice(-60);
  const brokenEx = [], distortEx = [], cropEx = [];
  let brokenImages = 0, distorted = 0, cropped = 0;
  for (const im of mine("img")) {
    const r = im.getBoundingClientRect();
    if (r.width < 1 || st(im).visibility === "hidden") continue;
    if (im.complete && im.naturalWidth === 0) { brokenImages++; ex2(brokenEx, sel(im) + " " + box(r) + " src " + tail(im.currentSrc || im.src)); continue; }
    if (!im.complete || !im.naturalWidth || r.width < 24 || r.height < 24 || /\.svg(\?|$)/i.test(im.currentSrc || im.src)) continue;
    const s = st(im);
    const cw = r.width - px(s.paddingLeft) - px(s.paddingRight) - px(s.borderLeftWidth) - px(s.borderRightWidth);
    const ch = r.height - px(s.paddingTop) - px(s.paddingBottom) - px(s.borderTopWidth) - px(s.borderBottomWidth);
    if (cw < 8 || ch < 8) continue;
    const nr = im.naturalWidth / im.naturalHeight, rr = cw / ch;
    if (s.objectFit === "fill" && Math.abs(Math.log(rr / nr)) > 0.06) { distorted++; ex2(distortEx, sel(im) + " " + box(r) + " drawn " + r1(rr) + ":1, image " + r1(nr) + ":1"); }
    else if (s.objectFit === "cover" && Math.min(rr / nr, nr / rr) < 0.4) { cropped++; ex2(cropEx, sel(im) + " " + box(r) + " shows " + Math.round(Math.min(rr / nr, nr / rr) * 100) + "% of the image"); }
  }
  const failedRes = (performance.getEntriesByType ? performance.getEntriesByType("resource") : []).filter((e) => e.responseStatus >= 400 && !/favicon/i.test(e.name));
  const resEx = failedRes.slice(0, 3).map((e) => e.responseStatus + " " + e.initiatorType + " " + tail(e.name));

  const sumSp = Array.from(spacing.values()).reduce((a, c) => a + c, 0);
  const famRows = Array.from(new Set([...famUse.keys(), ...famArea.keys(), ...famText.keys()]))
    .map((f) => ({ f, uses: famUse.get(f) || 0, area: per(famArea.get(f) || 0, pageArea), text: per(famText.get(f) || 0, textChars) }))
    .sort((a, b) => b.uses - a.uses);
  const radiusTop = top(radii, 8);
  // Radius by role; children in a parent's tight corner with a non-concentric radius.
  const roleR = { control: new Map(), container: new Map() }, roleN = { control: [0, 0], container: [0, 0] }, cornerEx = [];
  let offCorner = 0;
  for (const [el, [rad, pill, role]] of shapeEls) {
    if (role) { roleN[role][0]++; if (pill) roleN[role][1]++; else bump(roleR[role], rad); }
    let p = el.parentElement;
    while (p && !shapeEls.has(p)) p = p.parentElement;
    if (!p || pill || rad < 2) continue;
    const [prad, ppill] = shapeEls.get(p), r = rects.get(el), pr = rects.get(p);
    const d = Math.min(r.left - pr.left, pr.right - r.right, r.top - pr.top, pr.bottom - r.bottom);
    if (!ppill && d >= 0 && d <= prad / 2 && rad > prad - d + 4) { offCorner++; ex(cornerEx, desc(el) + " " + rad + "px in " + prad + "px"); }
  }
  // Headings: level skips, rhythm, stragglers; polish details -------------------------------------
  let skipped = 0, rhythm = 0, stragglers = 0, prevLevel = 0;
  const headEx = [];
  // The levels are for who listens to the page: a heading hidden from sight alone is one of them.
  const heard = (el) => rects.has(el) || (unseen.has(el) && !el.closest("[aria-hidden=true]"));
  for (const h of all.slice(0, MAX).filter((el) => /^H[1-6]$/.test(el.tagName) && heard(el))) {
    const lvl = Number(h.tagName[1]);
    if (prevLevel && lvl > prevLevel + 1) { skipped++; ex2(headEx, at(h) + " skipped H" + prevLevel + "→H" + lvl); }
    prevLevel = lvl;
    if (lvl <= 3 && rects.has(h)) {
      const prevEl = h.previousElementSibling, nextEl = h.nextElementSibling, hr = rects.get(h);
      if (prevEl && nextEl && rects.has(prevEl) && rects.has(nextEl)) {
        const above = hr.top - rects.get(prevEl).bottom, below = rects.get(nextEl).top - hr.bottom;
        if (above >= 0 && below > 0 && above < below) rhythm++;
      }
      const tn = Array.from(h.childNodes).filter((n) => n.nodeType === 3 && n.nodeValue.trim()).pop();
      if (tn) { const rg = document.createRange(); rg.selectNodeContents(tn); const lines = Array.from(rg.getClientRects()); const last = lines[lines.length - 1]; if (lines.length >= 2 && last && last.width < 0.18 * hr.width && !/\s/.test(tn.nodeValue.trim().slice(-Math.ceil(tn.nodeValue.trim().length * 0.25)).trim())) { stragglers++; ex2(headEx, at(h) + " straggler"); } }
    }
  }
  let crushed = 0; const crushedEx = [], crampedEx = [];
  let justified = 0, cramped = 0, bounce = 0, wideTrack = 0, halos = 0, blobShapes = 0, flushCards = 0;
  for (const el of visible) {
    const s = st(el), r = rects.get(el);
    if (s.textAlign === "justify" && directText(el).length > 40) justified++;
    if (el.scrollWidth > el.clientWidth + 1 && el.clientWidth < 56 && (s.textOverflow === "ellipsis" || s.overflow !== "visible") && clip(el.textContent, 40).length >= 4 && !offScr(el, r)) { crushed++; ex(crushedEx, el); }
    // icon buttons with a count badge aren't cramped text
    if (/^(BUTTON|A)$/.test(el.tagName) && rgba(s.backgroundColor) && (px(s.paddingLeft) < 8 || r.height < 26) && clip(el.innerText, 2) && !(el.querySelector("svg,img") && /^\d{1,3}\+?$/.test(clip(el.innerText, 8)))) { cramped++; ex2(crampedEx, at(el) + " pad=" + Math.round(px(s.paddingLeft)) + "px h=" + Math.round(r.height) + "px"); }
    if (/cubic-bezier\([^)]*,\s*(1\.[1-9]|[2-9])/.test(s.transitionTimingFunction + s.animationTimingFunction)) bounce++;
    if (s.textTransform !== "uppercase" && px(s.letterSpacing) > 0.1 * px(s.fontSize) && directText(el).length > 12) wideTrack++;
    if (directText(el) && s.overflow === "visible" && el.clientWidth > 0 && ownScrollW(el) > el.clientWidth + 2 && !/^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName) && !offScr(el, r)) {
      let textFits = false;
      if (el.querySelector("svg")) {
        let maxW = 0;
        for (const tn of el.childNodes) if (tn.nodeType === 3 && tn.nodeValue.trim()) { const rg = document.createRange(); rg.selectNodeContents(tn); maxW = Math.max(maxW, rg.getBoundingClientRect().width); }
        if (maxW <= el.clientWidth + 2) textFits = true;
      }
      if (!textFits) { overflowText++; ex2(overTextEx, at(el) + " content " + ownScrollW(el) + "px in " + el.clientWidth + "px"); }
    }
    if (/radial-gradient/.test(s.backgroundImage) && r.width * r.height >= 40000 && (s.backgroundImage.match(colorRe) || []).some((m) => family(rgba(m)))) halos++;
    if (/path\(|polygon\(.{40,}/.test(s.clipPath) || /%.*%.*\/.*%/.test(s.borderRadius)) blobShapes++;
    if (frames.has(el) && (r.left < 2 || r.right > W - 2) && r.width < W - 4 && !inMarquee(el)) flushCards++;
  }

  // Readability (v8): line length, label columns, repeated text, contradicted empty states, media fill, crammed side panels.
  let measOver = 0, measMax = 0, nMeas = 0, gapRows = 0, gapWide = 0, gapMax = 0, emptyLies = 0, bands = 0, blurFill = 0, crammed = 0;
  const measEx = [], gapEx = [], repEx = [], emptyEx = [], mediaEx = [], panelEx = [], reps = new Map(), panelSet = new Set();
  // Measure in ch, as CSS does: the widest line over the width of "0" in the element's font.
  const measureCh = (el, s) => { const rg = document.createRange(); rg.selectNodeContents(el); let w = 0; const tops = new Set(); for (const q of rg.getClientRects()) if (q.width > 2) { tops.add(Math.round(q.top)); w = Math.max(w, q.width); } cx.font = s.fontWeight + " " + s.fontSize + " " + s.fontFamily; const ch = cx.measureText("0").width; return tops.size >= 2 && ch ? Math.round(w / ch) : 0; };
  const COMPARE = /\b(vs\.?|versus|before|after|compared|was|now)\b|→|\d+\s*(of|\/)\s*\d+\D+\d+\s*(of|\/)\s*\d+/i;
  const EMPTY = /^(no\s+(\w+\s+){0,3}(yet|found|results?|matches?|items?|data|parts?)|nothing\s+(here|yet|to show|found)|0\s+(results|items|matches)|none\s+yet)\b/i;
  for (const el of visible) {
    const t = directText(el); if (!t) continue;
    if (t.length >= 120 && nMeas < 300 && !el.closest("pre,code,table,[role=grid]")) { nMeas++; const cpl = measureCh(el, st(el)); measMax = Math.max(measMax, cpl); if (cpl > 75) { measOver++; ex(measEx, cpl + "ch " + desc(el)); } }
    if (t.length >= 24 && words(t).length >= 4 && !COMPARE.test(t) && !el.closest("nav,header,footer,table,[role=grid],[role=navigation],button,a,option,select,code,pre,[aria-hidden=true]")) { const k = t.toLowerCase(), prev = reps.get(k); if (!prev) reps.set(k, [el]); else if (!prev.some((q) => q.contains(el) || el.contains(q))) prev.push(el); }
    if (t.length <= 80 && EMPTY.test(t)) {
      const box = el.closest("section,article,[role=region],[role=tabpanel],dialog,aside") || (el.parentElement && el.parentElement.parentElement);
      const rows = box ? Array.from(box.querySelectorAll("tbody tr,li,[role=row],[role=listitem],[role=option]")).filter((q) => rects.has(q) && !q.contains(el) && !q.closest("[aria-hidden=true]") && clip(q.innerText, 4)).length : 0;
      if (rows) { emptyLies++; ex(emptyEx, desc(el) + " beside " + rows + " items"); }
    }
    if (/blur\(/.test(st(el).filter) && st(el).backgroundImage !== "none" && rects.get(el).width >= 80) { blurFill++; ex(mediaEx, "blurred backdrop " + desc(el)); }
  }
  const siblingCardOf = (el) => {
    const item = el.closest("li,[role=listitem],article");
    if (item && item.parentElement) {
      const sibs = Array.from(item.parentElement.children).filter((c) => c.tagName === item.tagName && rects.has(c));
      if (sibs.length >= 2) return item;
    }
    for (let p = el.parentElement, d = 0; p && d < 6 && p !== document.body && p.tagName !== "MAIN"; p = p.parentElement, d++) {
      if (!frames.has(p) || !p.parentElement) continue;
      const sibs = Array.from(p.parentElement.children).filter((c) => c.tagName === p.tagName && frames.has(c));
      if (sibs.length >= 2) return p;
    }
    return null;
  };
  const repeated = Array.from(reps.entries()).filter((e) => {
    const els = e[1];
    if (els.length < 2) return false;
    const cards = els.map(siblingCardOf);
    if (cards.every(Boolean)) {
      const parent = cards[0].parentElement;
      if (cards.every((c) => c.parentElement === parent) && new Set(cards).size === els.length) return false;
    }
    return true;
  });
  for (const [k, els] of repeated) ex(repEx, els.length + "x " + JSON.stringify(k.slice(0, 50)));
  // Label columns: rows of label + value whose columns line up (2+ rows), with a wide gap between.
  // The entries of a menu, with their counts or keys at the far edge, are none.
  const MENU = "nav,[role=navigation],[role=menu],[role=listbox]", CTRL = "input,select,textarea,button,[role=button],[role=switch],kbd";
  const gapCands = [], gapCols = new Map();
  for (const row of visible) {
    const kids = Array.from(row.children).filter((c) => rects.has(c));
    if (kids.length !== 2 || !(row.tagName === "TR" || /flex|grid/.test(st(row).display))) continue;
    const a = kids[0], b = kids[1], ra = rects.get(a), rb = rects.get(b), lt = clip(a.innerText, 40);
    if (!lt || lt.length > 32 || directText(row) || a.getAttribute("aria-hidden") === "true" || a.querySelector("img,svg,input,button,select") || rb.left <= ra.right - 1 || Math.abs(ra.top - rb.top) > 12 || !clip(b.innerText, 2) || b.matches(CTRL) || b.querySelector(CTRL) || row.closest(MENU)) continue;
    const rg = document.createRange(); rg.selectNodeContents(a);
    const key = Math.round(ra.left) + ":" + Math.round(rb.left);
    gapCands.push({ gap: Math.round(rb.left - rg.getBoundingClientRect().right), w: rects.get(row).width, lt, key }); bump(gapCols, key);
  }
  for (const g of gapCands) {
    if (gapCols.get(g.key) < 2) continue;
    gapRows++; gapMax = Math.max(gapMax, g.gap);
    if (g.gap >= 80 && g.gap > 0.12 * g.w) { gapWide++; ex(gapEx, g.gap + "px after " + JSON.stringify(g.lt)); }
  }
  for (const m of Array.from(mine("img,video")).slice(0, 300)) {
    const r = m.getBoundingClientRect(); if (r.width < 80 || r.height < 60) continue;
    // A specimen (a whole part shown on a mat) is fitted uncropped on purpose.
    if (m.closest("[data-kesai-specimen]")) continue;
    const s = st(m), nw = m.naturalWidth || m.videoWidth, nh = m.naturalHeight || m.videoHeight, bl = /blur\(([\d.]+)px/.exec(s.filter);
    if (nw && nh && /contain|scale-down/.test(s.objectFit) && Math.abs(nw / nh - r.width / r.height) / (r.width / r.height) > 0.06) { bands++; ex(mediaEx, "letterboxed " + desc(m)); }
    if (bl && px(bl[1]) >= 6) { blurFill++; ex(mediaEx, "blurred " + desc(m)); }
  }
  if (W >= 1000) for (const p of visible) {
    const r = rects.get(p), par = p.parentElement;
    if (r.width < 200 || r.width > 360 || r.height < 300 || p.closest("nav,[role=navigation]")) continue;
    if (!(p.matches("aside,[role=complementary]") || (par && rects.has(par) && rects.get(par).width >= 2.2 * r.width && /flex|grid/.test(st(par).display)))) continue;
    if (Array.from(panelSet).some((q) => q.contains(p))) continue;
    let facts = 0; for (const el of p.getElementsByTagName("*")) if (rects.has(el) && directText(el) && !el.closest("a,button,nav,[role=navigation],option,label")) facts++;
    if (facts >= 14) { panelSet.add(p); crammed++; ex(panelEx, facts + " facts in " + Math.round(r.width) + "px " + desc(p)); }
  }

  // Disclosures whose summary doesn't state the conclusion; command pills that wrap or can't be copied.
  let discN = 0, discVague = 0, cmdN = 0, cmdWrap = 0, cmdNoCopy = 0; const discEx = [], cmdEx = [];
  for (const sm of visible.filter((el) => el.tagName === "SUMMARY")) { discN++; const t = clip(sm.innerText, 60); if (/^(details?|more|show (more|all|details)|see more|advanced|expand|info|more info|read more|other)$/i.test(t.replace(/[▸▾›»]/g, "").trim())) { discVague++; ex(discEx, t); } }
  for (const el of visible.filter((q) => q.matches("code,pre,kbd,samp,[class*=mono]") && /^\s*(\$\s*)?(npx|bunx|npm|pnpm|yarn|bun|curl|git|brew|pip|uv|cargo|go)\s+\S/.test(q.innerText || "")).slice(0, 40)) {
    if (el.parentElement && el.parentElement.closest("code,pre,kbd,samp,[class*=mono]") && el.parentElement.closest("code,pre,kbd,samp,[class*=mono]") !== el) continue;
    cmdN++; const rg = document.createRange(); rg.selectNodeContents(el); const tops = new Set(Array.from(rg.getClientRects()).filter((q) => q.width > 2).map((q) => Math.round(q.top)));
    if (tops.size >= 2 && !/\n/.test((el.innerText || "").trim())) { cmdWrap++; ex(cmdEx, "wraps: " + desc(el)); }
    let box = el; for (let i = 0; i < 2 && box.parentElement && box.parentElement.getBoundingClientRect().height <= rects.get(el).height + 80; i++) box = box.parentElement;
    if (!Array.from(box.querySelectorAll("button,[role=button]")).some((b) => /copy/i.test((b.innerText || "") + (b.getAttribute("aria-label") || "") + (b.getAttribute("title") || "")))) { cmdNoCopy++; ex(cmdEx, "no copy: " + desc(el)); }
  }

  // Visuals: canvases, videos, large SVGs, medium images, marquees, reduced-motion, section media
  const rs = scopeEl || document, isVis = (el) => { const s = st(el); return s.visibility !== "hidden" && px(s.opacity) >= 0.05 && !el.closest("[data-kesai-ignore]"); };
  let canvases = 0, cPx = 0, videos = 0, largeSvgs = 0, mediumImages = 0, rmSafe = null, rmUnk = false;
  for (const m of rs.querySelectorAll("canvas,video,svg,img,picture")) {
    if (!isVis(m)) continue;
    const t = m.tagName, r = m.getBoundingClientRect();
    if (t === "CANVAS" && r.width >= 64 && r.height >= 48) { canvases++; cPx += r.width * r.height; }
    else if (t === "VIDEO" && r.width >= 64 && r.height >= 48) videos++;
    else if (m instanceof SVGElement && !(m.parentElement && m.parentElement.closest("svg")) && r.width >= 120 && r.height >= 80) largeSvgs++;
    else if ((t === "IMG" || t === "PICTURE") && !(t === "IMG" && m.parentElement && m.parentElement.tagName === "PICTURE") && r.width >= 120 && r.height >= 80) mediumImages++;
  }
  if (mAnim.length) {
    const cov = new Set();
    const stops = (z) => z && (z.animationName === "none" || z.animation === "none" || z.animationPlayState === "paused" || /^0(?:\.0+)?m?s$/.test((z.animationDuration || "").trim()));
    const scanRM = (rules, hit, outer = []) => {
      if (!rules) return;
      for (const u of Array.from(rules)) {
        const sels = selsOf(u, outer);
        const rm = hit || /prefers-reduced-motion\s*:\s*reduce/i.test(u.conditionText || (u.media && u.media.mediaText) || "");
        if (rm && sels.length && stops(u.style)) for (const el of mAnim) { try { if (el.matches(sels.join())) cov.add(el); } catch {} }
        if (u.cssRules && u.cssRules.length) scanRM(u.cssRules, rm, sels);
      }
    };
    try { for (const sh of Array.from(document.styleSheets || [])) { try { scanRM(sh.cssRules, false); } catch { rmUnk = true; } } } catch { rmUnk = true; }
    rmSafe = cov.size === mAnim.length ? true : (rmUnk ? null : false);
  }
  const rawSec = Array.from(rs.querySelectorAll("section")).filter((el) => rects.has(el) && rects.get(el).height >= 160);
  const mKids = Array.from(mainEl.children).filter((el) => rects.has(el) && rects.get(el).height >= 160 && !/^(HEADER|FOOTER|NAV|ASIDE)$/.test(el.tagName));
  const secEls = rawSec.length >= 2 ? rawSec : (mKids.length ? mKids : rawSec);
  const totalSections = secEls.length;
  const mediaSections = secEls.filter((sec) => Array.from(sec.querySelectorAll("img,canvas,video,svg,table")).some((m) => {
    if (!isVis(m)) return false;
    const t = m.tagName, r = m.getBoundingClientRect();
    return (t === "TABLE" && r.width >= 120 && r.height >= 48) || (t === "IMG" && r.width >= 96 && r.height >= 64) || ((t === "CANVAS" || t === "VIDEO") && r.width >= 64 && r.height >= 48) || (m instanceof SVGElement && !(m.parentElement && m.parentElement.closest("svg")) && r.width >= 120 && r.height >= 80);
  })).length;

  const h1 = document.querySelector("h1");
  const h1Share = h1 && rects.has(h1) ? per(rects.get(h1).height, H) : 0;
  const pillText = pillEl ? clip(pillEl.innerText, 40) : null;

  // Visual quality (audit/12) ---------------------------------------------------------------------
  // A region-scoped audit (__kesaiAuditRoot) measures that region's sections, not the page's main.
  const qMain = scopeSel && scopeEl !== document.body ? scopeEl : mainEl;
  // Borders that disappear: a card, field or divider whose border is within 1.12:1 of both its own
  // fill and the surface behind it, when the fill doesn't separate it either (dark themes).
  let ghostBorders = 0, ghostFields = 0; const ghostEx = [];
  for (const el of visible) {
    const r = rects.get(el); if (r.width < 40 || r.height < 20) continue;
    const s = st(el), top = px(s.borderTopWidth) > 0, w = top ? px(s.borderTopWidth) : px(s.borderBottomWidth);
    if (!w || w > 3 || (top ? s.borderTopStyle : s.borderBottomStyle) !== "solid") continue;
    const bc = rgba(top ? s.borderTopColor : s.borderBottomColor); if (!bc || bc.a < 0.02) continue;
    const inner = effBg(el), outer = el.parentElement ? effBg(el.parentElement) : inner;
    if (!inner || !outer || ratio(inner, outer) >= 1.12) continue;
    const b = over(bc, inner);
    if (ratio(b, inner) < 1.12 && ratio(b, outer) < 1.12) {
      ghostBorders++; if (el.matches("input,select,textarea,[role=textbox],[role=combobox]")) ghostFields++;
      if (ghostEx.length < 3) ghostEx.push(desc(el) + " border " + r1(ratio(b, inner)) + ":1");
    }
  }
  // Vertical rhythm: the visible gap between consecutive top-level blocks of main, from the last
  // content of one to the first content of the next. Near-misses (48 vs 52) read as sloppy;
  // deliberately different gaps (a hero's 96 vs 48 between sections) don't.
  const contentBox = (sec) => { let t = Infinity, b = -Infinity; for (const el of visible) { if (!sec.contains(el) || pinned(el)) continue; if (!(directText(el).length >= 2 || /^(IMG|VIDEO|CANVAS|svg|INPUT|BUTTON)$/.test(el.tagName))) continue; const q = rects.get(el); t = Math.min(t, q.top); b = Math.max(b, q.bottom); } return t < b ? { t, b } : null; };
  const secs = Array.from(qMain.children).filter((c) => rects.has(c) && !pinned(c)).map((c) => ({ c, box: contentBox(c) })).filter((x) => x.box);
  const gaps = [];
  for (let i = 1; i < secs.length; i++) { const g = Math.round(secs[i].box.t - secs[i - 1].box.b); if (g >= 16 && g <= 400) gaps.push(g); }
  let gapNear = 0; const qGapEx = [];
  const snap4 = (g) => Math.round(g / 4) * 4, uniq = [...new Set(gaps.map(snap4))].sort((a, b) => a - b);
  for (let i = 1; i < uniq.length; i++) { const a = uniq[i - 1], b = uniq[i]; if (b - a <= Math.max(8, a * 0.12)) { gapNear++; if (qGapEx.length < 3) qGapEx.push(a + "px vs " + b + "px"); } }
  // Image scale: a large landscape screenshot shown as a thumbnail of its text, not linked to a
  // bigger view and not a specimen.
  let thumbs = 0; const thumbEx = [];
  for (const im of mine("img")) {
    const r = im.getBoundingClientRect(), nw = im.naturalWidth, nh = im.naturalHeight;
    if (r.width < 80 || nw < 1000 || nw / Math.max(1, nh) < 1.2 || im.closest("a[href],button,[data-kesai-specimen]")) continue;
    const col = (im.closest("section,article,main") || document.body).getBoundingClientRect().width;
    if (r.width / nw < 0.35 && r.width < 0.5 * col) { thumbs++; if (thumbEx.length < 3) thumbEx.push(desc(im) + " at " + Math.round((r.width / nw) * 100) + "% (" + Math.round(r.width) + " of " + nw + "px) in a " + Math.round(col) + "px column"); }
  }
  // Alignment: text that starts 3–8px from a neighbour's start in the same section reads as a
  // mistake. Display type (≥32px) is left out: its side bearing shifts the glyphs by a few px.
  let nearAlign = 0; const alignEx = [];
  const textStart = (el) => { for (const n of el.childNodes) if (n.nodeType === 3 && n.nodeValue.trim()) { const rg = document.createRange(); rg.selectNodeContents(n); const q = rg.getClientRects()[0]; return q ? q.left : null; } return null; };
  for (const sec of Array.from(qMain.querySelectorAll(":scope > *, section, article"))) {
    if (!rects.has(sec)) continue;
    const starts = [];
    for (const el of visible) {
      if (!sec.contains(el) || el === sec || !/^(H[1-6]|P|FIGCAPTION|BLOCKQUOTE|DT|DD|LABEL)$/.test(el.tagName)) continue;
      const s = st(el); if (s.textAlign === "center" || s.textAlign === "right" || px(s.fontSize) >= 32 || el.closest("nav,table,ul,ol,button,a,pre,code,[role=tablist]")) continue;
      const x = textStart(el); if (x !== null) starts.push({ x: Math.round(x), el });
    }
    const xs = [...new Set(starts.map((q) => q.x))].sort((a, b) => a - b);
    for (let i = 1; i < xs.length; i++) if (xs[i] - xs[i - 1] >= 3 && xs[i] - xs[i - 1] <= 8) { nearAlign++; if (alignEx.length < 3) { const a = starts.find((q) => q.x === xs[i - 1]), b = starts.find((q) => q.x === xs[i]); alignEx.push(desc(a.el) + " at x=" + xs[i - 1] + " vs " + desc(b.el) + " at x=" + xs[i]); } }
  }
  // Headings: a last line holding one short word (widow), or a heading with nothing after it.
  let widows = 0, orphanHeads = 0; const headBreakEx = [];
  const isBox = (el) => el === qMain || el === document.body || shapeEls.has(el) || el.matches("section,article,aside,li,td,figure,details");
  for (const h of visible.filter((el) => /^H[1-4]$/.test(el.tagName))) {
    const rg = document.createRange(); rg.selectNodeContents(h);
    const lines = new Map(); for (const q of Array.from(rg.getClientRects())) { if (q.width < 1) continue; const k = Math.round(q.top / 4); lines.set(k, (lines.get(k) || 0) + q.width); }
    const ws = Array.from(lines.values());
    if (ws.length >= 2 && words(h.innerText).length >= 4 && ws[ws.length - 1] < 0.2 * Math.max(...ws)) { widows++; if (headBreakEx.length < 3) headBreakEx.push("widow in " + desc(h)); }
    if (h.tagName === "H1") continue;
    // What it names can follow the row or stand beside the column it is in. It is alone in a box that
    // holds nothing else, or in the last row of the page.
    let row = h, next;
    for (;;) {
      next = row.nextElementSibling; while (next && !rects.has(next)) next = next.nextElementSibling;
      if (next || !row.parentElement || isBox(row.parentElement)) break;
      row = row.parentElement;
    }
    const box = row.parentElement;
    if (!next && box && (box === qMain ? row !== h : !Array.from(box.querySelectorAll("*")).some((c) => rects.has(c) && !c.contains(h) && !h.contains(c)))) { orphanHeads++; if (headBreakEx.length < 3) headBreakEx.push("nothing after " + desc(h)); }
  }
  // Focus order in the DOM: positive tabindex, and focusables a container reorders visually.
  const posTab = mine("[tabindex]").filter((el) => Number(el.getAttribute("tabindex")) > 0).length;
  let reordered = 0; const reorderEx = [];
  for (const el of visible) {
    const s = st(el); if (!/flex|grid/.test(s.display)) continue;
    const kids = Array.from(el.children).filter((c) => rects.has(c) && c.matches("a[href],button,input,select,textarea,[tabindex]:not([tabindex='-1'])") || (rects.has(c) && c.querySelector("a[href],button,input,select,textarea")));
    if (kids.length < 2) continue;
    if (/reverse/.test(s.flexDirection) || kids.some((c) => st(c).order !== "0")) { reordered++; if (reorderEx.length < 3) reorderEx.push(desc(el) + (/reverse/.test(s.flexDirection) ? " (" + s.flexDirection + ")" : " (order)")); }
  }
  // Gate (audit/12, design-lead gaps) --------------------------------------------------------------
  const gBody = (top(sizes, 1)[0] || [16])[0] || 16;
  // Section headings the size of body text: an h2 needs 1.25× body, or heavier and 2px larger.
  // same: no larger than body at all, or regular weight under 1.25× (flat even in a dense app).
  let flatN = 0, sameN = 0, h2N = 0; const flatEx = [];
  for (const h of visible.filter((el) => el.tagName === "H2" && clip(el.innerText, 2) && !el.closest("footer,nav,[role=contentinfo],[role=navigation]"))) {
    h2N++; const s = st(h), sz = px(s.fontSize), wt = Number(s.fontWeight) || 400;
    if (!(sz >= gBody * 1.25 || (wt >= 600 && sz >= gBody + 2))) { flatN++; ex(flatEx, r1(sz) + "px " + wt + " " + desc(h)); if (sz <= gBody + 0.5 || wt < 600) sameN++; }
  }
  // Every run of text under 13px, with where it is (the house floor; kbd counts, sup/sub don't).
  let sub13 = 0; const sub13Ex = [];
  for (const el of visible) { const t = directText(el); if (!t || el.closest("sup,sub,svg")) continue; const sz = px(st(el).fontSize); if (sz < 12.99) { sub13 += t.length; if (sub13Ex.length < 8) sub13Ex.push(r1(sz) + "px " + at(el) + " " + JSON.stringify(clip(t, 24))); } }
  // Copyable text that's cut: code, or text beside a Copy control, wider than its box and clipped.
  // A title doesn't help: on touch it never shows, and the reader came to read this.
  let cutCopyN = 0, cutCapN = 0; const cutCopyEx = [], cutCapEx = [], cutSeen = [];
  const COPY_RE = /\bcopy\b/i;
  for (const el of visible) {
    // One to three lines of text in a leaf box; a card that clips its contents is not cut copy.
    if (el.clientWidth < 20 || rects.get(el).height > 3 * (px(st(el).lineHeight) || 20) + 8 || el.querySelector("p,div,li,img,button") || !clip(el.textContent, 2) || cutSeen.some((q) => q.contains(el) || el.contains(q))) continue;
    const s = st(el), wide = el.scrollWidth > el.clientWidth + 1 && (s.textOverflow === "ellipsis" || /hidden|clip/.test(s.overflowX));
    const tall = s.webkitLineClamp && s.webkitLineClamp !== "none" && el.scrollHeight > el.clientHeight + 1;
    if (!wide && !tall) continue;
    const host = el.parentElement && el.parentElement.parentElement;
    const copyable = el.matches("code,pre,samp,kbd") || !!el.closest("code,pre,samp") || (!!host && Array.from(host.querySelectorAll("button,[role=button]")).some((b) => COPY_RE.test(b.getAttribute("aria-label") || b.title || b.innerText || "")));
    if (copyable) { cutCopyN++; cutSeen.push(el); ex2(cutCopyEx, at(el) + " " + JSON.stringify(clip(el.textContent, 48)) + " cut at " + el.clientWidth + " of " + el.scrollWidth + "px"); }
    else if (el.closest("figcaption")) { cutCapN++; cutSeen.push(el); ex2(cutCapEx, at(el) + " " + JSON.stringify(clip(el.textContent, 48)) + " cut"); }
  }
  // A pair of renders shown side by side (original and kit) whose natural sizes differ by over 1%:
  // one of them is cropped or padded differently, so the comparison isn't like for like.
  let pairN = 0; const pairEx = [];
  const pairImgs = mine("img").filter((im) => im.getBoundingClientRect().width >= 200 && im.naturalWidth > 0 && shown(im));
  for (let i = 0; i < pairImgs.length; i++) for (let j = i + 1; j < pairImgs.length; j++) {
    const a = pairImgs[i], b = pairImgs[j]; let host = a.parentElement;
    for (let k = 0; k < 8 && host && !host.contains(b); k++) host = host.parentElement;
    if (!host || !host.contains(b) || pairImgs.filter((q) => host.contains(q)).length !== 2 || a.currentSrc === b.currentSrc) continue;
    const dw = Math.abs(a.naturalWidth - b.naturalWidth) / Math.max(a.naturalWidth, b.naturalWidth), dh = Math.abs(a.naturalHeight - b.naturalHeight) / Math.max(a.naturalHeight, b.naturalHeight);
    if ((dw > 0.01 || dh > 0.01) && dw < 0.3 && dh < 0.3) { pairN++; ex2(pairEx, desc(a) + " " + a.naturalWidth + "×" + a.naturalHeight + " beside " + desc(b) + " " + b.naturalWidth + "×" + b.naturalHeight); }
  }
  // Surfaces with no edge: a panel whose own fill is within 0.04 OKLCH lightness of what's behind
  // it and has no visible border, ring or shadow (dark stages that melt into the page).
  const okL = (c) => { const f = (v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }; const r = f(c.r), g = f(c.g), b = f(c.b); return 0.2104542553 * Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b) + 0.793617785 * Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b) - 0.0040720468 * Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b); };
  let surfN = 0; const surfEx = [], surfSeen = [];
  for (const el of visible) {
    const r = rects.get(el); if (r.width < 160 || r.height < 80 || surfSeen.some((q) => q.contains(el))) continue;
    const s = st(el), own = rgba(s.backgroundColor); if (!own || own.a < 0.05 || !el.parentElement) continue;
    const inner = effBg(el), outer = effBg(el.parentElement); if (!inner || !outer) continue;
    // Dark only: on a light page a white card on a grey ground still reads; on a dark one it melts.
    const d = Math.abs(okL(inner) - okL(outer)); if (d < 0.004 || d >= 0.04 || okL(outer) >= 0.4) continue;
    const bw = px(s.borderTopWidth) || px(s.borderLeftWidth), bc = bw && s.borderTopStyle !== "none" ? rgba(s.borderTopColor) : null;
    // An edge shows when it moves lightness: a hairline or border by 0.04, a soft shadow by 0.06
    // (a black shadow on a near-black page moves almost nothing, which is the dark-theme failure).
    const lift = (c) => Math.abs(okL(over(c, outer)) - okL(outer));
    let edge = !!bc && lift(bc) >= 0.04;
    if (!edge && s.boxShadow !== "none") for (const part of s.boxShadow.split(/,(?![^(]*\))/)) { const c = rgba((part.match(colorRe) || [])[0]); const n = (part.replace(colorRe, "").match(/-?[\d.]+px/g) || []).map(px); if (c && n.length >= 3 && lift(c) >= (n[2] === 0 && (n[3] || 0) >= 0.5 ? 0.04 : n[2] > 0 ? 0.06 : 9)) edge = true; }
    if (edge) continue;
    surfN++; surfSeen.push(el); ex2(surfEx, at(el) + " fill " + Math.round(okL(inner) * 1000) / 1000 + " on " + Math.round(okL(outer) * 1000) / 1000 + " OKLCH L, no edge");
  }
  // The first viewport's only filled calls to action jump to content more than a screen below.
  // Primary fills only (an accent, or far from the page: black on white); grey header buttons aren't calls to action.
  const gPrimary = filled.filter((b) => { const c = rgba(st(b).backgroundColor); return c && (family(c) || Math.abs(lum(c) - lum(bodyBg)) > 0.5); });
  const gJumps = gPrimary.filter((b) => b.matches("a[href^='#']") && b.getAttribute("href").length > 1).map((b) => { const tg = document.getElementById(decodeURIComponent(b.getAttribute("href").slice(1))); return [label(b), tg ? Math.round(tg.getBoundingClientRect().top - rects.get(b).top) : 0]; });
  // Controls out of view of what they change: the control and the top of its region can't share a screen.
  let farN = 0; const farEx = [];
  for (const c of visible.filter((el) => el.matches("[aria-controls],[role=toolbar],[role=tablist],[role=radiogroup]") && !(el.parentElement && el.parentElement.closest("[role=toolbar],[role=tablist],[role=radiogroup]")))) {
    const id = c.getAttribute("aria-controls"); let region = id ? document.getElementById(id.split(/\s+/)[0]) : null;
    if (!region) { const hostEl = c.closest("figure") || (c.parentElement && c.parentElement.parentElement); region = hostEl ? Array.from(hostEl.querySelectorAll("img,video,canvas,picture,[role=img]")).filter((m) => !c.contains(m) && m.getBoundingClientRect().height >= 200).sort((p, q) => q.getBoundingClientRect().height - p.getBoundingClientRect().height)[0] || null : null; }
    if (!region || region.contains(c)) continue;
    const a = rects.get(c), b = region.getBoundingClientRect(); if (b.height < 1) continue;
    const span = Math.max(a.bottom, b.top + 40) - Math.min(a.top, b.top);
    if (span > H) { farN++; ex2(farEx, desc(c) + " and the top of " + desc(region) + " span " + Math.round(span) + "px (viewport " + H + ")"); }
  }
  // Label lists in one column whose value columns start at different x.
  const dlCols = [];
  for (const d of mine("dl")) {
    if (!rects.has(d)) continue;
    const dts = Array.from(d.querySelectorAll(":scope > dt, :scope > div > dt")).filter((q) => rects.has(q)), dds = Array.from(d.querySelectorAll(":scope > dd, :scope > div > dd")).filter((q) => rects.has(q));
    if (dts.length < 2 || dds.length < 2) continue;
    const x = Math.min(...dds.map((q) => rects.get(q).left)); if (x - rects.get(dts[0]).left < 24) continue;
    dlCols.push({ l: Math.round(rects.get(d).left), x: Math.round(x) });
  }
  const colXs = []; let colLists = 0;
  for (const p of dlCols) { const same = dlCols.filter((q) => Math.abs(q.l - p.l) <= 8); const xs = [...new Set(same.map((q) => q.x))]; if (same.length >= 2 && Math.max(...xs) - Math.min(...xs) > 4 && !colXs.length) { colLists = same.length; colXs.push(...same.map((q) => q.x)); } }
  // The same fact twice: a label repeated as its value's first word, and two lines in a section
  // that share a phrase and both give a percentage.
  let twiceN = 0; const twiceEx = [];
  for (const dd of mine("dd")) { const dt = dd.previousElementSibling; if (!dt || dt.tagName !== "DT" || !rects.has(dd)) continue; const lw = words(dt.innerText), vw = words(dd.innerText); if (lw.length && lw[0].length >= 3 && vw[0] === lw[0]) { twiceN++; ex2(twiceEx, JSON.stringify(clip(dt.innerText, 20)) + " then " + JSON.stringify(clip(dd.innerText, 40))); } }
  const STOP = new Set(["the", "a", "an", "of", "to", "in", "on", "and", "or", "is", "are", "at", "by", "for", "with", "this", "that", "it"]);
  const pctRows = [];
  for (const el of mine("dd,p,li,figcaption")) { if (!rects.has(el) || el.closest("table,[role=grid],nav")) continue; const dt = el.tagName === "DD" && el.previousElementSibling && el.previousElementSibling.tagName === "DT" ? el.previousElementSibling.innerText + " " : ""; const t = clip(dt + el.innerText, 200); if (/\d\s?%/.test(t)) pctRows.push({ el, sec: el.closest("section,article,[role=region]") || document.body, w: words(t) }); }
  const tri = (w) => { const out = new Set(); for (let i = 2; i < w.length; i++) if (![w[i - 2], w[i - 1], w[i]].every((x) => STOP.has(x) || /^\d+$/.test(x))) out.add(w[i - 2] + " " + w[i - 1] + " " + w[i]); return out; };
  for (let i = 0; i < pctRows.length; i++) for (let j = i + 1; j < pctRows.length; j++) {
    const p = pctRows[i], q = pctRows[j]; if (p.sec !== q.sec || p.el.contains(q.el) || q.el.contains(p.el)) continue;
    const tq = tri(q.w), hit = [...tri(p.w)].find((x) => tq.has(x));
    if (hit) { twiceN++; ex2(twiceEx, JSON.stringify(hit) + " with a percentage in " + desc(p.el) + " and " + desc(q.el)); }
  }
  // Filled calls to action under 44px tall (the primary action on a touch screen): an accent fill,
  // or a fill far from the page's (black on white); a white secondary button on white isn't one.
  let primary44 = 0; const primary44Ex = [];
  for (const b of btns) { const c = rgba(st(b).backgroundColor), r = rects.get(b); if (r && c && c.a > 0.5 && (family(c) || Math.abs(lum(c) - lum(bodyBg)) > 0.5) && r.height < 44 && r.height >= 8) { primary44++; ex2(primary44Ex, Math.round(r.width) + "×" + Math.round(r.height) + " " + desc(b)); } }
  // Claims a page makes about its own data, for the cross-page pass: empty states, counts, rows shown.
  const claimEmpty = [], claimCounts = [];
  for (const el of visible) { const t = directText(el); if (!t || t.length > 80) continue; if (EMPTY.test(t) && claimEmpty.length < 6) claimEmpty.push(clip(t, 80)); const m = t.match(/\b(\d[\d,]*)\s+(comparisons?|libraries|components?|parts?|kits?|sites?|teardowns?|items?|results?|previews?|patterns?)\b/i); if (m && claimCounts.length < 12) claimCounts.push([Number(m[1].replace(/,/g, "")), m[2].toLowerCase()]); }
  const claimItems = qMain.querySelectorAll("li,tbody tr,article,[role=listitem],[role=row]").length;
  pseudoOff.remove(); showAll.remove(); for (const el of skippedEls) el.removeAttribute(SHOW);
  const cleanUrl = ((location.origin && location.origin !== "null" ? location.origin : "") + (location.pathname || "")).slice(0, 160);
  return JSON.stringify({
    v: VERSION, shareUnit:"permille", url: cleanUrl, title: document.title.slice(0, 80),
    vp: { w: W, h: H }, page: { h: pageH }, theme: lum(bodyBg) < 0.18 ? "dark" : "light",
    elements: all.length, truncated: all.length > MAX, textChars,
    type: { sizes: top(sizes, 16), weights: top(weights, 6), families: top(fams, 5), bodyPx: (top(sizes, 1)[0] || [null])[0], h1Px: h1 && rects.has(h1) ? r1(px(st(h1).fontSize)) : null,
      small: per(smallChars, textChars), smallExamples: smallEx, upper: per(upperChars, textChars), mono: per(monoChars, textChars), serifHeadings: per(serifHead, headChars), italicDisplay, tightBody, tightLeading, twoTone, accentWord, h1Share, titleCase: per(titleCase, titleCands), largest },
    text: { centered: per(centered, textChars), flush, slogans, arrowLinks, heroPill: pillText, eyebrows, eyebrowExamples: eyebrowEx, indices, subStacks, subExamples: subEx, echoes, explainers, explainerExamples: explEx, paragraphs, longLines, longLineExamples: longLineEx, ...copy },
    color: { families: famRows.slice(0, 10) },
    gradients: { n: gradN, area: per(gradArea, pageArea), text: gradText, purple: gradPurple, families: Array.from(gradFams) },
    effects: { borderShadow, hardShadows, loops, shadows, distinctShadows: shadowSet.size, glows, glowExamples: glowEx, glass, textGlow, blobs, patternBg, infinite, entrance, revealHidden, slowTransitions: slowT },
    shape: { surfaces, pills, radius: radiusTop, topRadiusShare: surfaces ? per(radiusTop.length ? radiusTop[0][1] : 0, surfaces - pills) : 0,
      roles: { controls: top(roleR.control, 5), containers: top(roleR.container, 5), ctl: roleN.control, box: roleN.container }, offCorner, cornerEx, radiusExamples: Object.fromEntries(Array.from(radEx.entries()).slice(0, 10)) },
    spacing: { values: top(spacing, 14), distinct: spacing.size, off4: per(Array.from(spacing.entries()).filter(([v]) => v > 2 && v % 4 !== 0).reduce((a, [, c]) => a + c, 0), sumSp), off: Array.from(spacing.entries()).filter(([v]) => v > 2 && v % 4 !== 0).sort((a, b) => b[1] - a[1]).slice(0, 5), total: sumSp, all: top(spacing, 40), off4Examples: spOffEx },
    frames: { n: frames.size, nested, nestedData, examples: nestedEx, cardedShare: per(cardedArea, Math.max(mr.width * Math.max(mr.height, H), 1)), fieldCards },
    marks: { sepDots, statusDots, bareDots, dotExamples: dotEx, stripes, stripeExamples: stripeEx, hairlines, iconTiles, tileExamples: tileEx, bulletIcons, steppers, bareDeltas, deltaExamples: deltaEx, emoji, emojiExamples: emojiEx, sparkles },
    badges: { n: badges, hues: badgeFams.size, inRows: rowBadges, hype: hypePills, examples: badgeEx },
    grids: grids.map(({ el, ...g }) => g), deadBand: { share: Math.round(deadBand * 100) / 100, px: Math.round(deadPx) },
    buttons: { n: btns.length, maxWords, long, unnamed, genericCtas: pairs },
    tables: { numeric, tabular, mixedCols },
    contrast: { checked, fails, greyOnTint, worst: worst.slice(0, 4), apca: { low: apcaLow, share: per(apcaChars, textChars), examples: apcaEx } },
    targets: { n: interactive.length, under24, under44, examples: targetEx, examples44: target44Ex },
    focus: { tested, none: noRing, fv, unverified: unv, examples: focusEx, unverifiedExamples: unvEx },
    fold: { buttons: foldBtnLabels, anchors, filled: filled.length, headings: firstFold.filter((el) => /^H[1-3]$/.test(el.tagName)).slice(0, 4).map((el) => clip(el.innerText, 60)), firstControlY, summaryCardsH: Math.round(summaryH), gradientShare: per(gradFold, W * H) },
    style: { warmNeutralBg: warmNeutral, bigImages, lucide: svgs.filter((g) => /lucide/.test(cls(g))).length, svgIcons: svgs.length, landingTemplate: landing, dashboardTemplate: dashboard },
    visuals: { canvases, canvasArea: per(cPx, W * H), videos, largeSvgs, mediumImages, mediaCount: bigImages + canvases + videos + largeSvgs, marqueeTracks: marqueeSet.size, reducedMotionSafe: rmSafe, totalSections, mediaSections },
    layout: { overflowX: root.scrollWidth > W + 1, overflowXBy: Math.max(0, root.scrollWidth - W), overflowXExamples: overXEx, overflowText, overflowTextExamples: overTextEx, flushCards, brokenImages, brokenImageExamples: brokenEx, distorted, distortedExamples: distortEx, cropped, croppedExamples: cropEx, crushed, crushedExamples: crushedEx },
    overlap: { sampled, text: occl.size, textExamples: occlEx, floatingBars: floatingBars.size, boxes: collisions, boxExamples: collEx, seams, seamExamples: seamEx },
    clip: { text: cutText.size, textExamples: cutEx, scrollNoCue, scrollCued, scrollExamples: scrollEx, chartCut, chartEdge, chartSpill, chartCollide, chartOnLine, chartExamples: chartEx },
    entities: { unmarked, same: sameMarks, colours: badgeCols.size, examples: unmarkedEx },
    truncation: { n: truncated, identity: truncatedIdentity, examples: truncEx },
    prices,
    resources: { failed: failedRes.length, examples: resEx },
    headings: { skipped, rhythm, stragglers, examples: headEx },
    polish: { justified, cramped, crampedExamples: crampedEx, bounce, wideTrack, halos, blobShapes },
    read: { measure: { over: measOver, max: measMax, examples: measEx }, labelGap: { rows: gapRows, wide: gapWide, max: gapMax, examples: gapEx }, repeats: { n: repeated.length, examples: repEx },
      emptyClaims: { n: emptyLies, examples: emptyEx }, media: { bands, blur: blurFill, examples: mediaEx }, panels: { crammed, examples: panelEx },
      disclosure: { n: discN, vague: discVague, examples: discEx }, commands: { n: cmdN, wraps: cmdWrap, noCopy: cmdNoCopy, examples: cmdEx } },
    gate: { flatHeads: { n: flatN, same: sameN, h2: h2N, body: gBody, examples: flatEx }, sub13: { chars: sub13, examples: sub13Ex }, cutCopy: { n: cutCopyN, examples: cutCopyEx }, cutCaptions: { n: cutCapN, examples: cutCapEx }, pairs: { n: pairN, examples: pairEx }, surfaces: { n: surfN, examples: surfEx }, jumps: gJumps, filled: gPrimary.length, farControls: { n: farN, examples: farEx }, labelCols: { lists: colLists, xs: colXs }, twice: { n: twiceN, examples: twiceEx }, primary44: { n: primary44, examples: primary44Ex }, claims: { empty: claimEmpty, counts: claimCounts, items: claimItems } },
    quality: { ghostBorders, ghostFields, ghostExamples: ghostEx, rhythm: { gaps, near: gapNear, examples: qGapEx }, thumbs, thumbExamples: thumbEx, align: { near: nearAlign, examples: alignEx }, headings: { widows, orphans: orphanHeads, examples: headBreakEx }, focusDom: { positiveTabindex: posTab, reordered, examples: reorderEx } },
    scope: { reproduction: { regions: reproRoots.length, names: reproRoots.slice(0, 4).map((el) => clip(el.getAttribute("data-kesai-reproduction") || el.getAttribute("aria-label") || el.id || el.tagName.toLowerCase(), 40)), share: per(reproChars, reproChars + textChars) } },
    coverage: { textElements: textElsTotal, contrastChecked: checked },
    shadowRoots,
  });
})()`;

/** Compact JS whitespace outside string and regex literals while preserving operator readability. */
function compactJs(code: string): string {
  let out = "";
  let i = 0;
  let prev = "";
  while (i < code.length) {
    const ch = code[i] ?? "";
    // String literals ("..." or '...')
    if (ch === '"' || ch === "'") {
      const q = ch;
      out += ch;
      i++;
      while (i < code.length) {
        const c = code[i] ?? "";
        out += c;
        i++;
        if (c === "\\" && i < code.length) {
          out += code[i] ?? "";
          i++;
        } else if (c === q) break;
      }
      prev = q;
      continue;
    }
    // Regex literals (/.../) when preceded by an expression-starting token
    if (
      ch === "/" &&
      code[i + 1] !== "/" &&
      code[i + 1] !== "*" &&
      /[(=,:[!&|?;{+\-~*%^<>]|\breturn$/.test(prev)
    ) {
      out += ch;
      i++;
      let inClass = false;
      while (i < code.length) {
        const c = code[i] ?? "";
        out += c;
        i++;
        if (c === "\\" && i < code.length) {
          out += code[i] ?? "";
          i++;
        } else if (c === "[") inClass = true;
        else if (c === "]") inClass = false;
        else if (c === "/" && !inClass) break;
      }
      prev = "/";
      continue;
    }
    // Drop redundant spaces around punctuation/operators outside strings & regexes
    // (preserving `+=` and `if (` spacing for readability/assertions).
    if (ch === " ") {
      const next = code[i + 1] ?? "";
      const prev2 = out.slice(-2);
      const next2 = code.slice(i + 1, i + 3);
      const preserve =
        prev2 === "+=" ||
        next2 === "+=" ||
        (next === "(" && /\bif$/.test(out)) ||
        (prev === ")" && next !== ")" && next !== ";" && next !== "," && next !== "}");
      if (
        !preserve &&
        (/[,;:{([?=&|<>!]/.test(prev) || /[,;:})\]]/.test(next) || /[=&|<>?]/.test(next))
      ) {
        i++;
        continue;
      }
    }
    out += ch;
    if (ch !== " " && ch !== "\n" && ch !== "\t") prev = ch;
    i++;
  }
  return out;
}

/** The audit as served: indentation and excess punctuation whitespace stripped, still readable. */
export const AUDIT_SCRIPT = compactJs(
  SOURCE.split("\n")
    .map((l) => l.trim())
    .filter((l) => l && !l.startsWith("//"))
    .join("\n"),
);

/** Public URL path of the script on the MCP origin (see app.ts). */
export const AUDIT_PATH = "/design/audit.js";
