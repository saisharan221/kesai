// The dependency-free DOM audit the agent runs on its own rendered page (Playwright
// `page.evaluate`, Chrome DevTools, any console). A Worker cannot render pages, so measuring
// happens in the agent's browser and `check_design` only scores the JSON string this returns.
//
// Authored as a plain string (not a TS function + `.toString()`) so no bundler can inject helpers
// like `__name()` into code that runs in someone else's browser. It lives inside String.raw: no
// template literals, no `${`. Bump AUDIT_VERSION whenever the output shape changes; checks.ts
// reads the same shape (AuditReport).

export const AUDIT_VERSION = "kesai-audit/8";

const SOURCE = String.raw`(() => {
  const VERSION = "kesai-audit/8";
  for (const an of (document.getAnimations ? document.getAnimations() : [])) {
    const it = an.effect && an.effect.getComputedTiming && an.effect.getComputedTiming().iterations;
    if (it !== Infinity) { try { an.finish(); } catch {} }
  }
  const W = innerWidth, H = innerHeight;
  const root = document.documentElement;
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
  // A colour strong enough to read as a glow: a hue family, bright, and not faint.
  const vivid = (c) => { if (!c || !family(c) || c.a < 0.2) return false; const x = hsl(c); return x.chroma >= 0.3 && x.l >= 0.4 && c.a * x.chroma >= 0.12; };
  const lum = (c) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }; return 0.2126 * f(c.r) + 0.7152 * f(c.g) + 0.0722 * f(c.b); };
  const over = (fg, bg) => ({ r: fg.r * fg.a + bg.r * (1 - fg.a), g: fg.g * fg.a + bg.g * (1 - fg.a), b: fg.b * fg.a + bg.b * (1 - fg.a), a: 1 });
  const ratio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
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
        if (ps.content === "none" || ps.content === "normal") continue;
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
  const directText = (el) => { let t = ""; for (const n of el.childNodes) if (n.nodeType === 3) t += n.nodeValue; return t.replace(/\s+/g, " ").trim(); };
  for (const el of all.slice(0, MAX)) {
    if (el.shadowRoot) shadowRoots++;
    if (skipTag.test(el.tagName) || el instanceof SVGElement) continue;
    if (el.closest("[data-kesai-ignore]")) continue;
    const r = el.getBoundingClientRect();
    if (r.width < 1 || r.height < 1) continue;
    // Visually hidden (sr-only: a skip link, a table caption): read by assistive tech, not seen.
    if (r.width <= 1 && r.height <= 1) continue;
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
  const isHeading = (el) => el && (/^H[1-3]$/.test(el.tagName) || (rects.has(el) && px(st(el).fontSize) >= 24 && px(st(el).fontWeight) >= 500));
  const inTabs = (el) => !!el.closest("[role=tab],[role=tablist],[aria-selected=true],[aria-current],progress,meter,[role=progressbar],[role=slider],nav");
  const words = (t) => (t || "").toLowerCase().match(/[a-z0-9]+/g) || [];
  const inScrollX = (el) => { for (let a = el.parentElement; a && a !== document.body; a = a.parentElement) if (/auto|scroll/.test(st(a).overflowX)) return true; return false; };
  // A declared signature visual (data-signature): one decorative layer (shader, glow, rendered
  // object, line field) that the landing plan asks for. Its glows, halos, blur, glass, loops and
  // fold gradient aren't slop, but its colours still count for the purple check. Only the first two
  // roots qualify, and only when they hold almost no text, so a wrapper around content can't hide it.
  const sigRoots = Array.from(document.querySelectorAll("[data-signature]")).filter((e) => clip(e.innerText, 60).length < 40).slice(0, 2);
  const inSig = (el) => sigRoots.length > 0 && sigRoots.some((g) => g.contains(el));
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
  // Product mocks: UI drawn in code: a figure / role=img / aria-hidden composition, or a framed
  // window (border, ring, or its own fill) whose first child is a full-width title bar with a
  // divider: an app window, a terminal, a code pane. Outermost only.
  const mockEls = [];
  for (const el of visible) {
    const r = rects.get(el);
    if (r.width < Math.min(300, 0.6 * W) || r.height < 120 || /^(SECTION|MAIN|HEADER|FOOTER|NAV|ARTICLE|FORM)$/.test(el.tagName) || mockEls.some((m) => m.contains(el))) continue;
    const s = st(el), bar = el.firstElementChild, br = bar && rects.get(bar), bc = rgba(s.backgroundColor), kids = el.getElementsByTagName("*").length;
    const win = (px(s.borderTopWidth) >= 1 || s.boxShadow !== "none" || (bc && bc.a >= 0.35)) && br && br.height <= Math.min(96, 0.3 * r.height) && br.width >= 0.9 * r.width && px(st(bar).borderBottomWidth) >= 1 && kids >= 4;
    if (win || (el.matches("figure,[role=img],[aria-hidden=true],[data-mock]") && r.height >= 160 && kids >= 8)) mockEls.push(el);
  }
  const inMock = (el) => mockEls.some((m) => m.contains(el));

  // Text: type roles, colour, contrast, copy marks -------------------------------------------------
  const SERIF = /serif|playfair|fraunces|garamond|cormorant|lora|newsreader|baskerville|crimson|tiempos|sectra|canela|instrument serif|dm serif|merriweather|caslon|georgia|times|recoleta|ivar|editorial/i;
  const sizes = new Map(), weights = new Map(), fams = new Map(), pageSizes = new Map();
  const famUse = new Map(), famArea = new Map(), famText = new Map();
  let textChars = 0, smallChars = 0, upperChars = 0, monoChars = 0, headChars = 0, serifHead = 0, tightBody = 0, mockChars = 0, mockMin = 0, pageSmall = 0;
  let centered = 0, flush = 0, tightLeading = 0, greyOnTint = 0, italicDisplay = 0, titleCase = 0, titleCands = 0, slogans = 0, arrowLinks = 0;
  let checked = 0, fails = 0, longLines = 0, sepDots = 0, bareDeltas = 0, emoji = 0, eyebrows = 0, indices = 0, paragraphs = 0, secBrows = 0, itemIdx = 0;
  // A label is an item label (not a section kicker) when it heads an h3+ / small heading, or sits
  // in a mock, tab, list item, figure or tab panel.
  const itemish = (el, h) => !h || /^H[3-6]$/.test(h.tagName) || (!/^H[12]$/.test(h.tagName) && px(st(h).fontSize) < 28) || inMock(el) || inTabs(el) || !!el.closest("li,figure,[role=tabpanel]");
  const worst = [], smallEx = [], eyebrowEx = [], deltaEx = [], emojiEx = [], longLineEx = [];
  const emojiRe = /\p{Extended_Pictographic}/u;
  const deltaRe = /^[↑↓▲▼↗↘⬆⬇]\s?[+−-]?\d|^[+−-]\d+(?:[.,]\d+)?\s?%$/;
  for (const el of visible) {
    const t = directText(el);
    if (!t) continue;
    const s = st(el), n = t.length, size = r1(px(s.fontSize)), weight = Number(s.fontWeight) || 400;
    const fam0 = (s.fontFamily.split(",")[0] || "").replace(/["']/g, "").trim();
    textChars += n; bump(sizes, size, n); bump(weights, weight, n); bump(fams, fam0, n);
    const mk = inMock(el);
    if (mk) { mockChars += n; mockMin = mockMin ? Math.min(mockMin, size) : size; } else bump(pageSizes, size, n);
    if (size < 12 && !el.closest("sup,sub,kbd,code,pre,svg")) { smallChars += n; if (!mk) pageSmall += n; ex(smallEx, size + "px " + JSON.stringify(t.slice(0, 24))); }
    if (/mono|menlo|consolas|courier/i.test(fam0) && !el.closest("code,pre,kbd,samp,table,[role=grid],[role=table]")) monoChars += n;
    if (isHeading(el)) { headChars += n; if (SERIF.test(fam0) && !/sans/i.test(fam0)) serifHead += n; }
    else if (size <= 18 && px(s.letterSpacing) < -0.2 && n > 40) tightBody++;
    const fg = rgba(s.color), f = family(fg);
    if (f) { bump(famText, f, n); bump(famUse, f); }
    const upper = s.textTransform === "uppercase" || (t.length >= 4 && t === t.toUpperCase() && /[A-Z]{3}/.test(t));
    if (upper) upperChars += n;
    // eyebrow / kicker: short label right above a heading
    const next = el.nextElementSibling || (el.parentElement && el.parentElement.children.length <= 2 ? el.parentElement.nextElementSibling : null);
    // A time stamp over a row ("09:41", "Tue 07:00") is data, not a kicker.
    if (n <= 40 && !isHeading(el) && next && isHeading(next) && !/^\W*(?:[A-Za-z]{2,9}\.?,?\s+)?\d{1,2}:\d{2}\b/.test(t)) {
      const kicker = upper || px(s.letterSpacing) >= 0.05 * px(s.fontSize) || /^(\d{1,2}\s*[\/.)—–-]|[—–-]\s|\(\d)/.test(t);
      if (kicker) { eyebrows++; ex(eyebrowEx, el); if (!itemish(el, next)) secBrows++; }
    }
    if (/^0\d(\s|$|\s*[\/.—–-])/.test(t) && n <= 40) { indices++; if (!next || !isHeading(next) || itemish(el, next)) itemIdx++; }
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
        // grey = unsaturated mid-tone as it shows: white/near-white on a brand fill and near-black ink are not grey
        if (!f && tint(bg) && hsl(bg).l > 0.15 && hsl(bg).l < 0.97) { const g = hsl(over(fg, bg)); if (g.s < 0.12 && g.l > 0.15 && g.l < 0.88) greyOnTint++; }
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
  const fadeSels = []; let rmRule = false;
  const scanStyleRules = (rules, rm) => {
    if (!rules) return;
    for (const u of Array.from(rules)) {
      if (u.selectorText && u.style) {
        const stxt = u.cssText || "";
        if (!rm && u.style.opacity !== "" && px(u.style.opacity) <= 0.5 && fadeSels.length < 60) fadeSels.push(u.selectorText);
        if (/:focus(?:-visible)?\b/.test(u.selectorText) && !/outline\s*:\s*(?:none|0)\b/.test(u.style.outline || "") && ((u.style.outline && u.style.outline !== "none") || (u.style.outlineStyle && u.style.outlineStyle !== "none") || (u.style.boxShadow && u.style.boxShadow !== "none") || u.style.borderColor || u.style.backgroundColor || u.style.textDecoration)) {
          for (const part of u.selectorText.split(",")) {
            if (!/:focus(?:-visible)?\b/.test(part)) continue;
            const base = part.replace(/:focus(?:-visible)?\b/g, "").trim();
            if (base && fvSels.length < 120) fvSels.push(base);
          }
        }
        if (FLUID_RE.test(stxt)) {
          const decl = stxt.slice(stxt.indexOf("{"));
          for (const k of SP_KEYS) {
            if (new RegExp(SP_CSS[k].source + "\\s*:[^;]*(?:" + FLUID_RE.source + ")", "i").test(decl) && fluidSp.length < 160) fluidSp.push([u.selectorText, k]);
          }
        }
      }
      const rmq = /prefers-reduced-motion/.test(u.conditionText || (u.media && u.media.mediaText) || "");
      if (rmq) rmRule = true;
      if (u.cssRules && u.cssRules.length) scanStyleRules(u.cssRules, rm || rmq);
    }
  };
  try { for (const sh of Array.from(document.styleSheets || [])) { try { scanStyleRules(sh.cssRules); } catch {} } } catch {}
  // Scroll reveals: in-flow blocks with text that a rule fades (opacity <= .5) and that animate
  // opacity. Fallbacks: a prefers-reduced-motion rule or script check, and a JS gate on the hidden
  // state (.js .reveal) or a <noscript>, so the page reads without motion or without JS.
  let reveals = 0, revealNoJs = false; const revealEx = [];
  const JSGATE = /(^|[\s>(])(html|body|:root)?(\.(has-|no-)?js\b|\[data-js)/;
  const flowed = (el) => { for (let n = el; n && n !== root; n = n.parentElement) if (/fixed|sticky/.test(st(n).position)) return false; return true; };
  for (const fs of fadeSels) {
    let m = []; try { m = Array.from(document.querySelectorAll(fs)); } catch {}
    m = m.filter((el) => { const r = el.getBoundingClientRect(), s = st(el); return r.width >= 0.3 * W && r.height >= 80 && px(s.opacity) >= 0.9 && s.visibility !== "hidden" && !el.closest("[role=tabpanel],[role=dialog],[role=tooltip],[popover]") && clip(el.textContent, 60).length >= 40 && ((/opacity|all/.test(s.transitionProperty) && /[1-9]/.test(s.transitionDuration)) || s.animationName !== "none") && flowed(el); });
    if (!m.length) continue;
    reveals += m.length;
    if (!JSGATE.test(fs) && !document.querySelector("noscript")) { revealNoJs = true; ex2(revealEx, fs + " fades " + at(m[0])); }
  }
  const revealNoRm = reveals > 0 && !rmRule && !Array.from(document.scripts).some((x) => /prefers-reduced-motion/.test(x.textContent || ""));
  const isFluidSp = (el, k) => fluidSp.some(([s, fk]) => fk === k && (() => { try { return el.matches(s); } catch { return false; } })());

  // Surfaces: colour, gradients, effects, radius, spacing, frames, marks -------------------------
  const radii = new Map(), radEx = new Map(), spacing = new Map(), shadowSet = new Set(), gradFams = new Set();
  const glowEx = [], spOffEx = [];
  let surfaces = 0, pills = 0, shadows = 0, glows = 0, glass = 0, textGlow = 0, blobs = 0, patternBg = 0, gradN = 0, gradArea = 0, gradText = 0, gradPurple = false;
  let borderShadow = 0, hardShadows = 0, loops = 0, heroIn = 0;
  const entG = new Map(), pageSp = new Map();
  let infinite = 0, slowT = 0, statusDots = 0, bareDots = 0, stripes = 0, hairlines = 0, iconTiles = 0, steppers = 0, badges = 0, rowBadges = 0, hypePills = 0, bulletIcons = 0;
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
    const surface = !!(bg || allSides || ring || s.boxShadow !== "none") && !inSig(el);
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
        const sig = inSig(el);
        if (!sig) { gradN++; gradArea += area; }
        const clipText = s.backgroundClip === "text" || s.webkitBackgroundClip === "text";
        if (clipText) gradText++;
        const fs = new Set();
        for (const m of s.backgroundImage.match(colorRe) || []) { const f = family(rgba(m)); if (f) { fs.add(f); gradFams.add(f); } }
        if (!sig) for (const f of fs) { bump(famUse, f); bump(famArea, f, area / fs.size); }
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
        if (vivid(c) && (nums[2] || 0) >= 8 && !inSig(el)) { glows++; ex2(glowEx, at(el)); break; }
      }
    }
    if (/blur\((\d+)/.test(s.filter) && px(s.filter.split("blur(")[1]) >= 16 && area >= 10000 && (bgF || /gradient/.test(s.backgroundImage)) && !inSig(el)) blobs++;
    // A signature layer in indigo or violet is still the generic purple look.
    if (inSig(el) && (bgF === "indigo" || bgF === "violet") && area >= 4000) { gradPurple = true; gradFams.add(bgF); }
    if (s.textShadow && s.textShadow !== "none" && family(rgba((s.textShadow.match(colorRe) || [])[0]))) textGlow++;
    if (/blur\(/.test(s.backdropFilter || s.webkitBackdropFilter || "") && !inSig(el)) glass++;
    if (s.animationName !== "none") {
      if (s.animationIterationCount === "infinite") {
        const mRoot = marqueeRoot(el);
        const busy = el.closest("[aria-busy=true],[role=progressbar],[role=status]") || /spin|rotat|loader|progress/i.test(s.animationName);
        if (mRoot) { marqueeSet.add(mRoot); mAnim.push(el); }
        else if (!busy && !inSig(el)) { loops++; if (r.width > 48) infinite++; }
      }
      else {
        // Entrances group by parent (staggered words or cards are one entrance); a first-screen
        // entrance of 600ms or less is the hero appear recipe and is counted apart.
        const d = Math.max(0, ...s.animationDuration.split(",").map((x) => px(x) * (x.indexOf("ms") >= 0 ? 1 : 1000)));
        if (d <= 600 && r.top + scrollY < H) heroIn++;
        else { const k = el.parentElement; const g = entG.get(k) || new Set(); g.add(s.animationName); entG.set(k, g); }
      }
    }
    if (/^(A|BUTTON)$/.test(el.tagName) && Math.max(0, ...s.transitionDuration.split(",").map((d) => px(d) * (d.indexOf("ms") >= 0 ? 1 : 1000))) > 400) slowT++;
    for (const k of SP_KEYS) {
      const v = Math.round(px(s[k]));
      if (v > 0 && v < 200 && !isFluidSp(el, k)) {
        bump(spacing, v); if (!inMock(el)) bump(pageSp, v);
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
    const cards = kids.filter((k) => { const s = st(k), r = rects.get(k); return r.width * r.height >= 8000 && px(s.borderTopLeftRadius) >= 4 && (frames.has(k) || rgba(s.backgroundColor) || s.boxShadow !== "none"); });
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
  let maxWords = 0, unnamed = 0, pairs = 0, pageWords0 = 0; const long = [], pageLong = [];
  const label = (b) => clip(b.getAttribute("aria-label") || b.innerText || b.value || b.title, 60);
  for (const b of btns) {
    // Key hints (⌘ K) aren't words of the label.
    let shown = b.innerText || b.value || "";
    for (const k of b.querySelectorAll("kbd")) shown = shown.replace(k.innerText, " ");
    const l = label(b), vis = clip(shown, 80);
    if (!l) { unnamed++; continue; }
    // A disclosure (FAQ question, <summary>) and a composite row (time, name, status) are not CTAs.
    if (b.closest("summary") || (b.hasAttribute("aria-expanded") && (b.closest("h1,h2,h3,h4,h5,h6,dt") || /\?$/.test(vis))) || Array.from(b.querySelectorAll("*")).filter((k) => directText(k)).length >= 3) continue;
    const n = vis ? vis.split(" ").length : 0;
    maxWords = Math.max(maxWords, n);
    const bad = n > 4 || /[.!]$/.test(vis);
    if (bad && long.length < 4) long.push(l);
    // A button drawn inside a product mock is part of the illustration; landing pages judge the rest.
    if (!inMock(b)) { pageWords0 = Math.max(pageWords0, n); if (bad && pageLong.length < 4) pageLong.push(l); }
  }
  const generic = /^(get started|learn more|try (it )?(for )?free|start (for )?free|book a demo|see how it works)$/i;
  const btnText = btns.map((b) => clip(b.innerText, 30).toLowerCase());
  if (btnText.filter((t) => generic.test(t)).length >= 2) pairs = btnText.filter((t) => generic.test(t)).length;

  // Numeric table cells -------------------------------------------------------------------------
  let numeric = 0, tabular = 0, mixedCols = 0;
  const numRe = /^[-+−]?[$€£¥]?\s?\d[\d,.\s]*\s?(?:%|[kKmMbB]|ms|s|x)?$/;
  for (const t of document.querySelectorAll("table,[role=table],[role=grid]")) {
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
  let under24 = 0, under44 = 0; const targetEx = [];
  for (const el of interactive) {
    const r = rects.get(el), s = st(el);
    const inline = el.tagName === "A" && s.display === "inline" && clip(el.parentElement && el.parentElement.innerText, 400).length > clip(el.innerText, 400).length + 10;
    if (inline || ((el.type === "checkbox" || el.type === "radio") && el.closest("label"))) continue;
    if (r.width < 24 || r.height < 24) { under24++; ex(targetEx, Math.round(r.width) + "×" + Math.round(r.height) + " " + desc(el)); }
    else if (r.width < 44 || r.height < 44) under44++;
  }

  // Copy ----------------------------------------------------------------------------------------
  // The page's own voice: quoted or literal text (q, code, samp, kbd, pre) is left out, so a page
  // that quotes examples of generated copy isn't scored as writing it.
  let text = (scopeEl ? scopeEl.innerText : "").slice(0, 200000);
  for (const q of (scopeEl || document).querySelectorAll(QUOTED)) {
    if (q.parentElement && q.parentElement.closest(QUOTED)) continue;
    const qt = q.innerText;
    if (qt) text = text.replace(qt, " ");
  }
  const low = text.toLowerCase();
  const HYPEW = ["unlock", "supercharge", "seamless", "effortless", "elevate", "revolutioniz", "game-changer", "game changer", "all-in-one", "next-level", "streamline", "empower", "cutting-edge", "harness the power", "to the next level", "blazing fast", "lightning fast", "transform your", "robust", "delve", "world-class", "reimagin", "in today's", "fast-paced", "not just", "look no further", "say goodbye to"];
  const FAKE = ["lorem ipsum", "john doe", "jane doe", "acme", "your company", "company name", "$xx", "xx%", "welcome back", "trusted by", "loved by", "join thousands", "10,000+", "10k+", "99.9%"];
  const wordCount = Math.max(1, (low.match(/[a-z]+/g) || []).length);
  // Ignore decorative aria-hidden em-dashes and lone table-cell placeholder dashes ("—").
  let ignoredDashes = 0;
  for (const d of (scopeEl || document).querySelectorAll("[aria-hidden=true],td,th,[role=cell],[role=gridcell]")) {
    const dt = (d.innerText || "").trim();
    if (dt === "—") ignoredDashes++;
    else if (d.getAttribute("aria-hidden") === "true" && dt.indexOf("—") >= 0) ignoredDashes += (dt.match(/—/g) || []).length;
  }
  const emDashCount = Math.max(0, (text.match(/—/g) || []).length - ignoredDashes);
  const copy = {
    hype: HYPEW.filter((p) => low.indexOf(p) >= 0),
    fake: FAKE.filter((p) => low.indexOf(p) >= 0),
    emDash: per(emDashCount, wordCount),
    words: wordCount,
  };

  // Icons, imagery, page templates --------------------------------------------------------------
  const svgs = Array.from(document.querySelectorAll("svg")).filter((g) => { const r = g.getBoundingClientRect(); return r.width > 0 && r.width <= 40; });
  const cls = (g) => (g.getAttribute("class") || "") + " " + (g.getAttribute("data-icon") || "");
  const sparkles = svgs.filter((g) => /sparkle|wand|magic/i.test(cls(g))).length + (text.match(/✨|🪄/g) || []).length;
  const bigImages = Array.from(document.querySelectorAll("img,picture,video")).filter((m) => { const r = m.getBoundingClientRect(); return r.width * r.height >= 0.15 * W * H; }).length;
  const bodyBg = effBg(document.body) || { r: 255, g: 255, b: 255, a: 1 };
  const bx = hsl(bodyBg);
  const warmNeutral = bx.h >= 20 && bx.h <= 60 && bx.s >= 0.12 && bx.l >= 0.84 && bx.l <= 0.97;
  const heads = Array.from(document.querySelectorAll("h1,h2,h3")).map((h) => h.innerText.toLowerCase());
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
  const foldBtnLabels = Array.from(new Set([...foldBtns.filter((b) => !isChrome(b)), ...foldBtns.filter(isChrome)].map(label).filter(Boolean))).slice(0, 24);
  const filled = foldBtns.filter((b) => { const c = rgba(st(b).backgroundColor); return c && c.a > 0.5 && !!(family(c) || lum(c) < 0.06 || lum(c) > 0.9); });
  let summaryH = 0, gradFold = 0;
  for (const g of grids) if (g.fold && g.kind !== "card") { const r = rects.get(g.el); summaryH = Math.max(summaryH, Math.min(r.bottom + scrollY, H) - Math.max(r.top + scrollY, 0)); }
  const foldMedia = Array.from((scopeEl || document).querySelectorAll("video,img,picture")).map((m) => m.getBoundingClientRect()).filter((r) => r.width >= W * 0.35 && r.height >= H * 0.25 && r.top + scrollY < H && r.bottom + scrollY > 0);
  for (const el of firstFold) {
    if (st(el).backgroundImage.indexOf("gradient(") >= 0 && !inSig(el)) {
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
  const hasCssFocus = (el) => fvSels.some((q) => { try { return el.matches(q); } catch { return false; } });
  const prev = document.activeElement, sx = scrollX, sy = scrollY;
  let tested = 0, noRing = 0, unv = 0, fv = false; const focusEx = [], unvEx = [];
  for (const el of interactive.slice(0, 40)) {
    const parent = el.parentElement, b0 = snap(el), p0 = parent ? snap(parent) : "";
    try { el.focus({ preventScroll: true, focusVisible: true }); } catch { el.focus({ preventScroll: true }); }
    if (document.activeElement !== el) continue;
    tested++;
    const matchedFv = el.matches(":focus-visible");
    if (matchedFv) fv = true;
    if (snap(el) === b0 && (!parent || snap(parent) === p0)) {
      if (hasCssFocus(el)) { fv = true; }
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
  for (const t of document.querySelectorAll("[aria-expanded=true]")) {
    for (const id of ((t.getAttribute("aria-controls") || "") + " " + (t.getAttribute("aria-owns") || "")).split(/\s+/)) { const n = id && document.getElementById(id); if (n) layerSet.add(n); }
    const sib = t.nextElementSibling; if (sib && /absolute|fixed/.test(st(sib).position)) layerSet.add(sib);
  }
  const layered = (el) => { for (let n = el; n && n.nodeType === 1; n = n.parentElement) if (layerSet.has(n)) return true; return !!el.closest(LAYER); };
  const pinned = (el) => { for (let n = el; n && n.nodeType === 1 && n !== root; n = n.parentElement) { const p = st(n).position; if (p === "fixed" || p === "sticky") return n; } return null; };
  const rotated = (el, stop) => { for (let n = el; n && n !== stop && n.nodeType === 1; n = n.parentElement) { const ro = st(n).rotate; if (ro && ro !== "none" && Math.abs(parseFloat(ro.trim().split(/\s+/).pop())) > 0.5) return true; const t = st(n).transform; if (/matrix3d/.test(t)) return true; const m = /matrix\(([^)]+)\)/.exec(t); if (m) { const v = m[1].split(",").map(Number); if (Math.abs(v[1]) > 0.01 || Math.abs(v[2]) > 0.01) return true; } } return false; };
  const placed = (el, stop) => { for (let n = el; n && n !== stop && n.nodeType === 1; n = n.parentElement) if (/absolute|fixed/.test(st(n).position)) return true; return false; };
  const circle = (el) => { const r = el.getBoundingClientRect(); return px(st(el).borderTopLeftRadius) >= Math.min(r.width, r.height) / 2 - 1 && Math.abs(r.width - r.height) <= 4; };
  const pseudoPaint = (el) => { for (const p of ["::before", "::after"]) { const ps = getComputedStyle(el, p); if (ps.content !== "none" && ps.content !== "normal") { const c = rgba(ps.backgroundColor); if ((c && c.a >= 0.35) || ps.backgroundImage !== "none") return true; } } return false; };
  const paints = (el) => {
    if (el instanceof SVGElement || /^(IMG|VIDEO|CANVAS|IFRAME|INPUT|SELECT|TEXTAREA|PICTURE)$/.test(el.tagName)) return true;
    const s = st(el), c = rgba(s.backgroundColor);
    return !!((c && c.a >= 0.35) || (s.backgroundImage && s.backgroundImage !== "none") || /blur\(/.test(s.backdropFilter || s.webkitBackdropFilter || "") || pseudoPaint(el));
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
              const anchored = pr.top <= 8 || pr.bottom >= H - 8 || pr.height >= H * 0.6;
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
        // A header or nav on a first-screen headline is a defect even where it hides one line.
        if (hit && pts && (hit / pts >= 0.25 || (i === 0 && el.closest("h1,h2") && by.closest("header,nav,[role=banner],[role=navigation]")))) occl.set(el, by);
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
      if (rotated(A.el, null) || rotated(B.el, null)) continue;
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
  const surf = (el) => { const r = rects.get(el); if (!r || inSig(el) || r.width * r.height < 8000 || (r.left <= 1 && r.right >= W - 1) || !shown(el) || !(visRect(el) || {}).whole) return false; const s = st(el), c = rgba(s.backgroundColor); return !!((c && c.a >= 0.35) || px(s.borderTopWidth) >= 1 || px(s.borderLeftWidth) >= 1 || s.boxShadow !== "none"); };
  for (const p of visible) {
    const kids = Array.from(p.children).filter(surf);
    if (kids.length < 2 || kids.length > 12) continue;
    for (let i = 0; i < kids.length; i++) for (let j = 0; j < kids.length; j++) {
      if (i === j) continue;
      const a = kids[i], b = kids[j], ra = rects.get(a), rb = rects.get(b), sa = st(a), sb = st(b);
      if (rotated(a, null) || rotated(b, null)) continue;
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
  for (const t of document.querySelectorAll("svg text")) {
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
  for (const svg of document.querySelectorAll("svg")) {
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
  for (const g of document.querySelectorAll("svg,canvas")) {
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
  }
  const overTextEx = [];
  let overflowText = 0;
  const tail = (u) => (u || "").split(/[?#]/)[0].split("/").slice(-2).join("/").slice(-60);
  const brokenEx = [], distortEx = [], cropEx = [];
  let brokenImages = 0, distorted = 0, cropped = 0;
  for (const im of Array.from(document.images)) {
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
  for (const h of visible.filter((el) => /^H[1-6]$/.test(el.tagName))) {
    const lvl = Number(h.tagName[1]);
    if (prevLevel && lvl > prevLevel + 1) { skipped++; ex2(headEx, at(h) + " skipped H" + prevLevel + "→H" + lvl); }
    prevLevel = lvl;
    if (lvl <= 3) {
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
    if (directText(el) && s.overflow === "visible" && el.scrollWidth > el.clientWidth + 2 && el.clientWidth > 0 && !/^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName) && !offScr(el, r)) {
      let textFits = false;
      if (el.querySelector("svg")) {
        let maxW = 0;
        for (const tn of el.childNodes) if (tn.nodeType === 3 && tn.nodeValue.trim()) { const rg = document.createRange(); rg.selectNodeContents(tn); maxW = Math.max(maxW, rg.getBoundingClientRect().width); }
        if (maxW <= el.clientWidth + 2) textFits = true;
      }
      if (!textFits) { overflowText++; ex2(overTextEx, at(el) + " content " + el.scrollWidth + "px in " + el.clientWidth + "px"); }
    }
    if (/radial-gradient/.test(s.backgroundImage) && r.width * r.height >= 40000 && !inSig(el) && (s.backgroundImage.match(colorRe) || []).some((m) => family(rgba(m)))) halos++;
    if (/path\(|polygon\(.{40,}/.test(s.clipPath) || /%.*%.*\/.*%/.test(s.borderRadius)) blobShapes++;
    if (frames.has(el) && (r.left < 2 || r.right > W - 2) && r.width < W - 4 && !inMarquee(el)) flushCards++;
  }

  // Visuals: canvases, videos, large SVGs, medium images, marquees, reduced-motion, section media
  const rs = scopeEl || document, isVis = (el) => { const s = st(el); return s.visibility !== "hidden" && px(s.opacity) >= 0.05 && !el.closest("[data-kesai-ignore]"); };
  let canvases = 0, cPx = 0, videos = 0, largeSvgs = 0, mediumImages = 0, rmSafe = null, rmUnk = false;
  for (const m of rs.querySelectorAll("canvas,video,svg,img,picture")) {
    if (!isVis(m)) continue;
    const t = m.tagName, r = m.getBoundingClientRect();
    if (t === "CANVAS" && r.width >= 64 && r.height >= 48) { canvases++; cPx += r.width * r.height; }
    else if (t === "VIDEO" && r.width >= 64 && r.height >= 48) videos++;
    else if (m instanceof SVGElement && !(m.parentElement && m.parentElement.closest("svg")) && r.width >= 96 && r.height >= 64) largeSvgs++;
    else if ((t === "IMG" || t === "PICTURE") && !(t === "IMG" && m.parentElement && m.parentElement.tagName === "PICTURE") && r.width >= 120 && r.height >= 80) mediumImages++;
  }
  // Composed figures: a visual drawn in HTML/CSS (an envelope, a parcel label, a product mock of
  // divs): a box of 5+ painted parts with little text, marked as a figure/decoration or laid out
  // by hand (2+ absolutely placed parts, or a tilted part). Outermost only.
  const composedEls = [];
  const painted = (n) => { const s = st(n), c = rgba(s.backgroundColor); return !!((c && c.a >= 0.35) || (s.backgroundImage && s.backgroundImage !== "none") || px(s.borderTopWidth) + px(s.borderLeftWidth) >= 1 || s.boxShadow !== "none"); };
  for (const el of visible) {
    const r = rects.get(el);
    if (r.width < 160 || r.height < 100 || r.width > 0.95 * W || r.height > 1.5 * H || !isVis(el)) continue;
    if (composedEls.some((c) => c.contains(el)) || el.matches("section,main,header,footer,nav,form,ul,ol,table") || el.querySelector("img,video,canvas,input,select,textarea,h1,h2")) continue;
    if (clip(el.textContent, 300).length > 240) continue;
    let paint = 0, placedN = 0, tilted = 0;
    for (const k of Array.from(el.querySelectorAll("*")).slice(0, 400)) {
      if (!rects.has(k) || !painted(k)) continue;
      paint++; const ks = st(k);
      if (ks.position === "absolute") placedN++;
      if (rotated(k, el)) tilted++;
    }
    if (paint >= 5 && (el.matches("figure,[role=img],[aria-hidden=true]") || placedN >= 2 || tilted >= 1)) composedEls.push(el);
  }
  const composed = composedEls.length;
  // Small cards floating on a photo: absolutely placed toasts, pills, badges or glass cards sitting
  // straight on a large <img> or background-image photo in the first screens.
  const photos = [];
  for (const m of document.querySelectorAll("img,picture")) {
    if (m.tagName === "IMG" && m.parentElement && m.parentElement.tagName === "PICTURE") continue;
    const r = m.getBoundingClientRect(), src = m.tagName === "IMG" ? m.currentSrc || m.src : "";
    if (r.width >= 0.3 * W && r.height >= 240 && r.top + scrollY < 1.5 * H && isVis(m) && !/\.svg(\?|$)/i.test(src)) photos.push({ el: m, r });
  }
  for (const el of visible) {
    const r = rects.get(el), bi = st(el).backgroundImage || "";
    if (/url\(/.test(bi) && !/\.svg/i.test(bi) && r.width >= 0.3 * W && r.height >= 240 && r.top + scrollY < 1.5 * H) photos.push({ el, r });
  }
  const floatEls = [], floatEx = [];
  for (const el of photos.length ? visible : []) {
    const s = st(el);
    if (s.position !== "absolute" || floatEls.some((f) => f.contains(el)) || el.closest("nav,header,dialog,[role=dialog]") || el.matches("button,a,[role=button]")) continue;
    const r = rects.get(el), c = rgba(s.backgroundColor);
    if (r.width < 24 || r.height < 16 || r.width > 360 || r.height > 200) continue;
    if (!((c && c.a >= 0.35) || /blur\(/.test(s.backdropFilter || s.webkitBackdropFilter || ""))) continue;
    if (!(clip(el.innerText, 2) || el.querySelector("svg")) || el.querySelector("h1,h2")) continue;
    if (el.children.length === 1 && el.children[0].matches("button,a,[role=button]") && clip(el.innerText, 80) === clip(el.children[0].innerText, 80)) continue;
    const hit = photos.find((p) => {
      if (el.contains(p.el) || r.width * r.height > 0.12 * p.r.width * p.r.height) return false;
      const ix = Math.min(r.right, p.r.right) - Math.max(r.left, p.r.left), iy = Math.min(r.bottom, p.r.bottom) - Math.max(r.top, p.r.top);
      if (ix <= 0 || iy <= 0 || ix * iy < 0.8 * r.width * r.height) return false;
      // sits on the photo itself, not on a panel laid over it
      for (let n = el.parentElement; n && n !== p.el && !n.contains(p.el); n = n.parentElement) if (painted(n) && !(n.tagName === "A" || n.tagName === "BUTTON")) return false;
      return true;
    });
    if (hit) { floatEls.push(el); ex2(floatEx, at(el) + " on " + at(hit.el)); }
  }
  if (mAnim.length) {
    const cov = new Set();
    const stops = (z) => z && (z.animationName === "none" || z.animation === "none" || z.animationPlayState === "paused" || /^0(?:\.0+)?m?s$/.test((z.animationDuration || "").trim()));
    const scanRM = (rules, hit) => {
      if (!rules) return;
      for (const u of Array.from(rules)) {
        const rm = hit || /prefers-reduced-motion\s*:\s*reduce/i.test(u.conditionText || (u.media && u.media.mediaText) || "");
        if (rm && u.selectorText && stops(u.style)) for (const el of mAnim) { try { if (el.matches(u.selectorText)) cov.add(el); } catch {} }
        if (u.cssRules && u.cssRules.length) scanRM(u.cssRules, rm);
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
    return (t === "TABLE" && r.width >= 120 && r.height >= 48) || (t === "IMG" && r.width >= 96 && r.height >= 64) || ((t === "CANVAS" || t === "VIDEO") && r.width >= 64 && r.height >= 48) || (m instanceof SVGElement && !(m.parentElement && m.parentElement.closest("svg")) && r.width >= 96 && r.height >= 64);
  }) || composedEls.some((c) => sec.contains(c)) || mockEls.some((c) => sec.contains(c))).length;

  // Landing craft (core landing-craft.ts): hero type and visual, hero copy, loose display type,
  // and copy words per top-level section.
  const secs = secEls.filter((s) => !s.closest("footer") && !secEls.some((o) => o !== s && o.contains(s)));
  const heroH = Array.from(rs.querySelectorAll("h1")).find((h) => rects.has(h) && absTop(h) < H);
  const inFirst = (r) => r.top + scrollY < H && r.bottom + scrollY > 0;
  let heroVis = composedEls.some((c) => inFirst(rects.get(c)));
  for (const m of rs.querySelectorAll("img,picture,video,canvas,svg")) {
    if (heroVis) break;
    if (m instanceof SVGElement && m.parentElement && m.parentElement.closest("svg")) continue;
    const r = m.getBoundingClientRect();
    if (isVis(m) && inFirst(r) && r.width * r.height >= 0.06 * W * H) heroVis = true;
  }
  for (const el of heroVis ? [] : visible) {
    const r = rects.get(el), s = st(el);
    if (!inFirst(r) || r.width > 0.9 * W || r.width * r.height < 0.1 * W * H || (heroH && el.contains(heroH))) continue;
    if (/url\(/.test(s.backgroundImage) || ((rgba(s.backgroundColor) || s.boxShadow !== "none" || px(s.borderTopWidth) >= 1) && el.querySelectorAll("*").length >= 6)) { heroVis = true; break; }
  }
  const hs = heroH && st(heroH), hpx = hs ? px(hs.fontSize) : 0;
  // Hero copy: the h1's text column, grown until the next ancestor would take in a visual or mock.
  const hasVis = (p) => Array.from(p.querySelectorAll("*")).slice(0, 600).some((d) => { const dr = rects.get(d) || d.getBoundingClientRect(); if (dr.width * dr.height < 0.04 * W * H) return false; if (/^(IMG|VIDEO|CANVAS|svg)$/.test(d.tagName)) return true; const ds = st(d); return !d.matches("a,button") && d.querySelectorAll("*").length >= 6 && !d.contains(heroH) && !!(rgba(ds.backgroundColor) || ds.boxShadow !== "none" || px(ds.borderTopWidth) >= 1 || /url\(/.test(ds.backgroundImage)); });
  let col = heroH;
  while (col && col.parentElement && col.parentElement !== document.body && !/^(SECTION|MAIN|HEADER)$/.test(col.tagName) && !hasVis(col.parentElement)) col = col.parentElement;
  const heroWords = col ? words(Array.from(col.querySelectorAll("*")).concat(col).filter((d) => rects.has(d) && !d.closest("nav")).map(directText).join(" ")).length : 0;
  const hero = hs ? [r1(hpx), Number(hs.fontWeight) || 400, (hs.fontFamily.split(",")[0] || "").replace(/["']/g, "").trim().slice(0, 40), r1((px(hs.lineHeight) || 1.2 * hpx) / hpx * 100) / 100, Math.round(px(hs.letterSpacing) / hpx * 1000) / 1000, heroVis ? 1 : 0] : null;
  let loose = 0; const looseEx = [];
  const secW = secs.map(() => 0); let pageWords = 0;
  const mockOf = (el) => el.closest("code,pre,kbd,samp,figure,table,nav,footer,header,[aria-hidden=true],[role=img],[role=table],[role=grid],[data-kesai-ignore]") || composedEls.some((c) => c.contains(el));
  for (const el of visible) {
    const t = directText(el);
    if (!t) continue;
    const s = st(el), z = px(s.fontSize), fam = s.fontFamily.split(",")[0] || "";
    if (z >= 60 && !(SERIF.test(fam) && !/sans/i.test(fam)) && (px(s.lineHeight) || 1.2 * z) / z > 1.15 && px(s.letterSpacing) >= 0) { loose++; ex2(looseEx, at(el) + " " + Math.round(z) + "px lh " + r1((px(s.lineHeight) || 1.2 * z) / z)); }
    if (z < 13 || mockOf(el)) continue;
    const n = words(t).length;
    pageWords += n;
    const i = secs.findIndex((x) => x.contains(el));
    if (i >= 0) secW[i] += n;
  }
  const sections = secs.map((sec, i) => { const h = sec.querySelector("h1,h2,h3"); return [secW[i], heroH && sec.contains(heroH) ? 1 : 0, clip(h && h.innerText, 32)]; });
  // Caliber (the landing gate, checks.ts): how strongly the signature paints the first screen
  // outside text and product (gradients, masks, canvas pixels and SVG strokes are rasterised at
  // sample points), where it comes back, how much of the first screen and of each section below
  // it is visual, empty or collapsed sections, walls of text, grounds and full-bleed moments.
  const caliber = (() => {
  const PR = (r) => ({ l: r.left + scrollX, t: r.top + scrollY, r: r.right + scrollX, b: r.bottom + scrollY });
  const cd = (a, b) => Math.sqrt(((a.r - b.r) * (a.r - b.r) + (a.g - b.g) * (a.g - b.g) + (a.b - b.b) * (a.b - b.b)) / 3) / 255;
  const groundOf = (el) => { const ls = []; for (let n = el; n && n.nodeType === 1; n = n.parentElement) { const c = rgba(st(n).backgroundColor); if (c) { ls.push(c); if (c.a >= 0.99) break; } } let g = { r: 255, g: 255, b: 255, a: 1 }; for (let i = ls.length - 1; i >= 0; i--) g = over(ls[i], g); return g; };
  const opOf = (el, stop) => { let o = 1; for (let n = el; n && n.nodeType === 1 && n !== stop; n = n.parentElement) { const v = parseFloat(st(n).opacity); o *= Number.isFinite(v) ? v : 1; } return o; };
  const pcol = (s) => { const k = "c:" + s; if (ccache.has(k)) return ccache.get(k); cx.fillStyle = "#010203"; cx.fillStyle = s; let c = null; if (cx.fillStyle !== "#010203" || /^#010203$/i.test(s)) { cx.clearRect(0, 0, 1, 1); cx.fillRect(0, 0, 1, 1); const d = cx.getImageData(0, 0, 1, 1).data; c = { r: d[0], g: d[1], b: d[2], a: d[3] / 255 }; } ccache.set(k, c); return c; };
  const splitTop = (s) => { const out = []; let d = 0, cur = ""; for (const ch of s) { if (ch === "(") d++; else if (ch === ")") d--; if (ch === "," && d === 0) { out.push(cur.trim()); cur = ""; } else cur += ch; } if (cur.trim()) out.push(cur.trim()); return out; };
  const len1 = (v, ref) => /%$/.test(v) ? parseFloat(v) / 100 * ref : parseFloat(v);
  const gcache = new Map();
  const parseGrad = (g) => {
    if (gcache.has(g)) return gcache.get(g);
    let G = null;
    const m = /^(repeating-)?(linear|radial|conic)-gradient\(([\s\S]*)\)$/.exec(g.trim());
    if (m) {
      const args = splitTop(m[3]), stops = [];
      let desc = "";
      args.forEach((a, i) => {
        let ct, rest;
        if (/^[a-z-]+\(/i.test(a)) { let d = 0, j = 0; for (; j < a.length; j++) { if (a[j] === "(") d++; else if (a[j] === ")") { d--; if (!d) break; } } ct = a.slice(0, j + 1); rest = a.slice(j + 1); }
        else { const sp = a.split(/\s+/); ct = sp[0]; rest = sp.slice(1).join(" "); }
        const c = pcol(ct);
        if (!c) { if (i === 0) desc = a; return; }
        const ps = rest.match(/-?[\d.]+(%|px)?/g) || [];
        if (!ps.length) stops.push({ c, p: null });
        for (const v of ps) stops.push({ c, p: v });
      });
      if (stops.length) G = { rep: !!m[1], kind: m[2], desc, stops };
    }
    gcache.set(g, G); return G;
  };
  const evalGrad = (G, x, y, w, h) => {
    let t = 0, L = Math.max(1, Math.hypot(w, h) / 2);
    if (G.kind === "linear") {
      let a = Math.PI;
      const am = /(-?[\d.]+)(deg|rad|turn|grad)/.exec(G.desc);
      if (am) { const v = parseFloat(am[1]); a = am[2] === "deg" ? v * Math.PI / 180 : am[2] === "rad" ? v : am[2] === "turn" ? v * 2 * Math.PI : v * Math.PI / 200; }
      else if (/\bto\b/.test(G.desc)) { const top = /top/.test(G.desc), bot = /bottom/.test(G.desc), lf = /left/.test(G.desc), rt = /right/.test(G.desc); const dx = rt ? 1 : lf ? -1 : 0, dy = bot ? 1 : top ? -1 : 0; a = Math.atan2(dx * h, -dy * w); }
      const sx = Math.sin(a), sy = -Math.cos(a);
      L = Math.max(1, Math.abs(w * sx) + Math.abs(h * sy));
      t = ((x - w / 2) * sx + (y - h / 2) * sy) / L + 0.5;
    } else {
      const d = G.desc, atM = /\bat\s+(.+)$/.exec(d), pos = atM ? atM[1].trim().split(/\s+/) : [];
      const kw = { left: "0%", center: "50%", right: "100%", top: "0%", bottom: "100%" };
      let px0 = pos[0] || "50%", py0 = pos[1] || "50%";
      if (pos.length === 1 && /top|bottom/.test(pos[0])) { py0 = pos[0]; px0 = "50%"; }
      if (/top|bottom/.test(px0) && /left|right/.test(py0)) { const tmp = px0; px0 = py0; py0 = tmp; }
      const cxp = len1(kw[px0] || px0, w), cyp = len1(kw[py0] || py0, h);
      if (G.kind === "conic") { t = ((Math.atan2(x - cxp, -(y - cyp)) + 2 * Math.PI) % (2 * Math.PI)) / (2 * Math.PI); L = 1; }
      else {
        const sz = (atM ? d.slice(0, atM.index) : d).replace(/circle|ellipse/g, "").trim().split(/\s+/).filter(Boolean), circle = /circle/.test(d) || (sz.length === 1 && !/%/.test(sz[0]) && /\d/.test(sz[0]));
        const sides = [cxp, w - cxp, cyp, h - cyp].map(Math.abs);
        let rx, ry;
        if (sz.length && /\d/.test(sz[0])) { rx = len1(sz[0], w); ry = sz[1] ? len1(sz[1], h) : rx; }
        else {
          const k = sz[0] || "farthest-corner", far = /farthest/.test(k), corner = /corner/.test(k), pick = far ? Math.max : Math.min;
          rx = pick(sides[0], sides[1]); ry = pick(sides[2], sides[3]);
          if (circle) { rx = ry = corner ? (far ? Math.max : Math.min)(Math.hypot(sides[0], sides[2]), Math.hypot(sides[1], sides[3]), Math.hypot(sides[0], sides[3]), Math.hypot(sides[1], sides[2])) : pick(rx, ry); }
          else if (corner) { rx *= Math.SQRT2; ry *= Math.SQRT2; }
        }
        rx = Math.max(rx, 0.5); ry = Math.max(ry, 0.5);
        t = Math.hypot((x - cxp) / rx, (y - cyp) / ry); L = rx;
      }
    }
    const S = G.stops, n = S.length, pos = S.map((s) => s.p === null ? null : /%$/.test(s.p) ? parseFloat(s.p) / 100 : parseFloat(s.p) / L);
    if (pos[0] === null) pos[0] = 0;
    if (pos[n - 1] === null) pos[n - 1] = Math.max(1, ...pos.filter((p) => p !== null));
    for (let i = 1; i < n; i++) { if (pos[i] === null) { let j = i; while (pos[j] === null) j++; for (let k = i; k < j; k++) pos[k] = pos[i - 1] + (pos[j] - pos[i - 1]) * (k - i + 1) / (j - i + 1); } if (pos[i] < pos[i - 1]) pos[i] = pos[i - 1]; }
    if (G.rep) { const per = pos[n - 1] - pos[0]; if (per > 0) t = pos[0] + ((((t - pos[0]) % per) + per) % per); }
    if (t <= pos[0]) return S[0].c;
    if (t >= pos[n - 1]) return S[n - 1].c;
    let i = 0; while (i < n - 2 && t > pos[i + 1]) i++;
    const f = pos[i + 1] > pos[i] ? (t - pos[i]) / (pos[i + 1] - pos[i]) : 1, A = S[i].c, B = S[i + 1].c, a = A.a + (B.a - A.a) * f;
    if (a <= 0) return { r: 0, g: 0, b: 0, a: 0 };
    return { r: (A.r * A.a + (B.r * B.a - A.r * A.a) * f) / a, g: (A.g * A.a + (B.g * B.a - A.g * A.a) * f) / a, b: (A.b * A.a + (B.b * B.a - A.b * A.a) * f) / a, a };
  };
  const PHOTO = { r: 128, g: 128, b: 128, a: 1, photo: true };
  // Background layers of a box at local (x, y), bottom first.
  const paintAt = (s, x, y, w, h) => {
    const out = [], bc = rgba(s.backgroundColor);
    if (bc) out.push(bc);
    if (s.backgroundImage && s.backgroundImage !== "none") {
      const ls = splitTop(s.backgroundImage), sizes = splitTop(s.backgroundSize || "auto");
      for (let i = ls.length - 1; i >= 0; i--) {
        if (/^url\(/.test(ls[i])) { out.push(PHOTO); continue; }
        const G = parseGrad(ls[i]); if (!G) continue;
        let bw = w, bh = h, lx = x, ly = y;
        const sz = (sizes[i % sizes.length] || "auto").split(/\s+/);
        if (/px|%/.test(sz[0] || "")) { const v0 = len1(sz[0], w), v1 = /px|%/.test(sz[1] || "") ? len1(sz[1], h) : (sz[1] === "auto" || !sz[1] ? h : v0); if (v0 > 0 && v1 > 0 && (v0 < w - 1 || v1 < h - 1)) { bw = v0; bh = v1; lx = ((x % bw) + bw) % bw; ly = ((y % bh) + bh) % bh; } }
        out.push(evalGrad(G, lx, ly, bw, bh));
      }
    }
    return out;
  };
  const maskAt = (s, x, y, w, h) => { const mi = s.maskImage || s.webkitMaskImage; if (!mi || mi === "none") return 1; const mul = /intersect|source-in/.test((s.maskComposite || "") + " " + (s.webkitMaskComposite || "")); let m = mul ? 1 : 0; for (const L0 of splitTop(mi)) { const G = /^url\(/.test(L0) ? null : parseGrad(L0), a = G ? evalGrad(G, x, y, w, h).a : 1; m = mul ? m * a : Math.max(m, a); } return m; };
  const bmCache = new Map();
  const bitmap = (m, r) => {
    if (bmCache.has(m)) return bmCache.get(m);
    let res = null;
    try {
      const k0 = Math.min(1, 1440 / Math.max(r.width, 1), 1000 / Math.max(r.height, 1)), sw = Math.max(1, Math.round(r.width * k0)), sh = Math.max(1, Math.round(r.height * k0));
      const c2 = document.createElement("canvas"); c2.width = sw; c2.height = sh;
      const x2 = c2.getContext("2d", { willReadFrequently: true }); x2.drawImage(m, 0, 0, sw, sh);
      res = { w: sw, h: sh, d: x2.getImageData(0, 0, sw, sh).data };
    } catch { res = "tainted"; }
    bmCache.set(m, res); return res;
  };
  // Paint parts of a layer: each box (and absolutely placed ::before / ::after), canvas, image and
  // SVG shape inside it, in paint order, with its opacity and any masks on the way up.
  const partsOf = (root, own) => {
    const parts = [], nodes = own ? [root] : [root].concat(Array.from(root.querySelectorAll("*")).slice(0, 400));
    const maskers = (n) => { const ms = []; for (let a = n; a && a.nodeType === 1; a = a.parentElement) { const s = st(a), mi = s.maskImage || s.webkitMaskImage; if (mi && mi !== "none") ms.push([s, a.getBoundingClientRect()]); if (a === root) break; } return ms; };
    for (const n of nodes) {
      const s = st(n);
      if (s.display === "none" || s.visibility === "hidden" || n.closest("[data-kesai-ignore]")) continue;
      const r = n.getBoundingClientRect();
      if (r.width * r.height < 16) continue;
      const op = opOf(n);
      if (op < 0.01) continue;
      const base = { r, op, ms: maskers(n) };
      if (n instanceof SVGElement) {
        if (!/^(path|line|circle|rect|ellipse|polygon|polyline)$/.test(n.tagName)) continue;
        const fc = s.fill && s.fill !== "none" && !/url\(/.test(s.fill) ? rgba(s.fill) : null, sc = s.stroke && s.stroke !== "none" && !/url\(/.test(s.stroke) ? rgba(s.stroke) : null;
        let dens = 1; if (sc) { let L2 = 0; try { L2 = n.getTotalLength ? n.getTotalLength() : 0; } catch {} dens = Math.min(1, (px(s.strokeWidth) || 1) * (L2 || r.width + r.height) / Math.max(r.width * r.height, 1)); }
        if (fc) parts.push({ ...base, solid: { ...fc, a: fc.a * (parseFloat(s.fillOpacity) || 0) } });
        if (sc) parts.push({ ...base, solid: { ...sc, a: sc.a * (parseFloat(s.strokeOpacity) || 0) * dens } });
        continue;
      }
      if (/^(CANVAS|IMG|VIDEO)$/.test(n.tagName)) { parts.push({ ...base, bm: n }); continue; }
      for (const pe of ["::before", null, "::after"]) {
        if (pe === null) { if (rgba(s.backgroundColor) || (s.backgroundImage && s.backgroundImage !== "none")) parts.push({ ...base, s }); continue; }
        if (own) continue;
        const ps = getComputedStyle(n, pe);
        if (ps.content === "none" || ps.content === "normal" || (!rgba(ps.backgroundColor) && (!ps.backgroundImage || ps.backgroundImage === "none"))) continue;
        const pw = px(ps.width) || r.width, ph = px(ps.height) || r.height, pl = ps.left !== "auto" ? px(ps.left) : 0, pt = ps.top !== "auto" ? px(ps.top) : 0;
        const pop = parseFloat(ps.opacity);
        parts.push({ ...base, op: op * (Number.isFinite(pop) ? pop : 1), s: ps, r: { left: r.left + pl, top: r.top + pt, width: pw, height: ph, right: r.left + pl + pw, bottom: r.top + pt + ph } });
      }
    }
    return parts;
  };
  const clipOf = (el) => { let c = { l: -1e9, t: -1e9, r: 1e9, b: 1e9 }; for (let a = el.parentElement; a && a !== document.body && a !== root; a = a.parentElement) { const s = st(a); if (/hidden|clip/.test(s.overflowX + s.overflowY)) { const q = PR(a.getBoundingClientRect()); c = { l: Math.max(c.l, q.l), t: Math.max(c.t, q.t), r: Math.min(c.r, q.r), b: Math.min(c.b, q.b) }; } } return c; };
  // The colour a layer adds at page point (x, y), composited over g.
  const layerAt = (L, x, y, g, rad) => {
    rad = rad || 0;
    let c = g;
    if (x < L.clip.l || x > L.clip.r || y < L.clip.t || y > L.clip.b) return c;
    for (const p of L.parts) {
      const q = p.r, lx = x - scrollX - q.left, ly = y - scrollY - q.top;
      if (lx < 0 || ly < 0 || lx > q.width || ly > q.height) continue;
      let m = p.op; for (const [ms, mr] of p.ms) m *= maskAt(ms, x - scrollX - mr.left, y - scrollY - mr.top, mr.width, mr.height);
      if (m < 0.005) continue;
      if (p.solid) { c = over({ ...p.solid, a: p.solid.a * m }, c); continue; }
      if (p.bm) {
        const b = bitmap(p.bm, q);
        if (b === "tainted") { c = over({ ...PHOTO, a: m }, c); continue; }
        if (!b) continue;
        // A bitmap reads by its strongest pixel near the point (a 1px line is visible), not by its average.
        const bx = lx / q.width * b.w, by = ly / q.height * b.h, rx = rad * b.w / q.width, ry = rad * b.h / q.height, stx = Math.max(1, rx / 6), sty = Math.max(1, ry / 6);
        let pick = null, pd = -1;
        for (let yy = Math.max(0, by - ry); yy <= Math.min(b.h - 1, by + ry); yy += sty) for (let xx = Math.max(0, bx - rx); xx <= Math.min(b.w - 1, bx + rx); xx += stx) {
          const i = (Math.floor(yy) * b.w + Math.floor(xx)) * 4, k = { r: b.d[i], g: b.d[i + 1], b: b.d[i + 2], a: b.d[i + 3] / 255 * m }, d = cd(over(k, c), c);
          if (d > pd) { pd = d; pick = k; }
        }
        if (pick) c = over(pick, c); continue;
      }
      for (const k of paintAt(p.s, lx, ly, q.width, q.height)) c = over({ ...k, a: k.a * m }, c);
    }
    return c;
  };
  const mkLayer = (el, own) => { const parts = partsOf(el, own), rc = PR(el.getBoundingClientRect()); let bb = rc; for (const p of parts) { const q = PR(p.r); bb = { l: Math.min(bb.l, q.l), t: Math.min(bb.t, q.t), r: Math.max(bb.r, q.r), b: Math.max(bb.b, q.b) }; } return { el, own, parts, clip: clipOf(el), g: groundOf(el.parentElement || el), rc, bb }; };
  // What covers the page: text runs, media, drawn mocks, painted boxes (not those that hold a signature).
  const allSig = Array.from(document.querySelectorAll("[data-signature]")).filter((e) => !e.closest("[data-kesai-ignore]") && clip(e.innerText, 60).length < 40);
  const inAnySig = (el) => allSig.some((g) => g.contains(el));
  const clipC = new Map();
  const clipAt = (el) => { if (!el || el === document.body || el === root || el.nodeType !== 1) return null; if (clipC.has(el)) return clipC.get(el); let c = clipAt(el.parentElement); const s = st(el); if (/hidden|clip/.test(s.overflowX + s.overflowY)) { const q = PR(el.getBoundingClientRect()); c = c ? { l: Math.max(c.l, q.l), t: Math.max(c.t, q.t), r: Math.min(c.r, q.r), b: Math.min(c.b, q.b) } : q; } clipC.set(el, c); return c; };
  // A page box cut to what its overflow-hidden ancestors let show; null when nothing shows.
  const shown = (el, q) => { const c = clipAt(el.parentElement); if (c) q = { l: Math.max(q.l, c.l), t: Math.max(q.t, c.t), r: Math.min(q.r, c.r), b: Math.min(q.b, c.b) }; return q.r - q.l >= 2 && q.b - q.t >= 2 ? q : null; };
  const textRect = (el) => { let u = null; for (const n of el.childNodes) { if (n.nodeType !== 3 || !n.nodeValue.trim()) continue; const rg = document.createRange(); rg.selectNodeContents(n); const b = rg.getBoundingClientRect(); if (b.width < 1 || b.height < 1) continue; u = u ? { left: Math.min(u.left, b.left), top: Math.min(u.top, b.top), right: Math.max(u.right, b.right), bottom: Math.max(u.bottom, b.bottom) } : { left: b.left, top: b.top, right: b.right, bottom: b.bottom }; } return u ? PR(u) : null; };
  const textBoxes = [], mediaBoxes = [], paintBoxes = [], visBoxes = [];
  for (const el of visible) { if (!directText(el) || inAnySig(el)) continue; const t = textRect(el), q = t && shown(el, t); if (q) textBoxes.push(q); }
  const media = Array.from(rs.querySelectorAll("img,video,canvas,svg,iframe")).filter((m) => !(m instanceof SVGElement && m.parentElement && m.parentElement.closest("svg")) && isVis(m) && !m.closest("[data-kesai-ignore]") && !inAnySig(m));
  for (const m of media) { const r = m.getBoundingClientRect(), q = shown(m, PR(r)); if (!q) continue; if (r.width >= 24 && r.height >= 24) mediaBoxes.push(q); if (r.width >= 64 && r.height >= 48) visBoxes.push(q); }
  const sigHolder = (el) => allSig.some((g) => el.contains(g));
  for (const el of visible) {
    const r = rects.get(el);
    if (r.width < 8 || r.height < 8 || inAnySig(el) || sigHolder(el) || r.width >= 0.9 * W) continue;
    const s = st(el), c = rgba(s.backgroundColor);
    if (!((c && c.a >= 0.06) || px(s.borderTopWidth) + px(s.borderLeftWidth) + px(s.borderBottomWidth) + px(s.borderRightWidth) >= 1 || s.boxShadow !== "none" || (s.backgroundImage && s.backgroundImage !== "none"))) continue;
    const q = shown(el, PR(r));
    if (q) paintBoxes.push(q);
  }
  // Product-like boxes: a panel holding a panel or a picture, or a data figure of 6+ painted marks
  // (bars, cells, chips). Text cards with an icon tile are not visuals.
  const bigPaint = (k) => { const kr = rects.get(k); if (!kr || kr.width * kr.height < 1200 || (kr.width <= 64 && kr.height <= 64)) return false; const ks = st(k), kc = rgba(ks.backgroundColor); return !!((kc && kc.a >= 0.06) || (ks.backgroundImage && ks.backgroundImage !== "none") || px(ks.borderTopWidth) + px(ks.borderLeftWidth) >= 1 || ks.boxShadow !== "none"); };
  for (const el of visible) {
    const r = rects.get(el);
    if (r.width < 240 || r.height < 120 || r.width >= 0.9 * W || /^(SECTION|MAIN|BODY|HEADER|FOOTER|NAV)$/.test(el.tagName) || inAnySig(el) || sigHolder(el) || (heroH && el.contains(heroH)) || el.querySelector("h1,h2") || words(el.innerText).length >= 90) continue;
    const ds = Array.from(el.getElementsByTagName("*")).slice(0, 400);
    let marks = 0, panel = false;
    for (const k of ds) { if (!bigPaint(k)) continue; marks++; const kr = rects.get(k); if (kr.width >= 120 && kr.height >= 40) panel = true; }
    const pic = ds.some((k) => /^(IMG|CANVAS|VIDEO|svg)$/.test(k.tagName) && (() => { const kr = k.getBoundingClientRect(); return kr.width >= 64 && kr.height >= 48; })());
    const q = (marks >= 6 || (painted(el) && (panel || pic || ds.length >= 16))) && shown(el, PR(r));
    if (q) visBoxes.push(q);
  }
  for (const el of mockEls.concat(composedEls, Array.from(rs.querySelectorAll("figure,[role=img],[data-mock],table")))) { const r = el.getBoundingClientRect(); const q = r.width >= 120 && r.height >= 80 && isVis(el) && !inAnySig(el) && !(heroH && el.contains(heroH)) && shown(el, PR(r)); if (q) visBoxes.push(q); }
  const inBox = (bs, x, y) => { for (const b of bs) if (x >= b.l && x <= b.r && y >= b.t && y <= b.b) return true; return false; };
  const occluded = (x, y) => inBox(textBoxes, x, y) || inBox(mediaBoxes, x, y) || inBox(paintBoxes, x, y) || inBox(visBoxes, x, y);
  const pct = (xs, q) => { if (!xs.length) return 0; const s = xs.slice().sort((a, b) => a - b); return s[Math.min(s.length - 1, Math.floor(q * s.length))]; };
  // Sample a layer set over a page box: [share of points it visibly tints ≥ .06, ≥ .12, p90 tint of free points, free share].
  const sigTint = (layers, box, cols, rows) => {
    const ds = []; let n = 0, free = 0, c6 = 0, c12 = 0;
    for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) {
      const x = box.l + (i + 0.5) * (box.r - box.l) / cols, y = box.t + (j + 0.5) * (box.b - box.t) / rows;
      n++;
      if (occluded(x, y)) continue;
      free++;
      let g0 = null, c = null;
      for (const L of layers) { if (!inBox([L.bb], x, y)) continue; if (!g0) { g0 = L.g; c = g0; } c = layerAt(L, x, y, c, Math.min((box.r - box.l) / cols, (box.b - box.t) / rows) / 2); }
      const d = g0 ? cd(c, g0) : 0;
      ds.push(d); if (d >= 0.06) c6++; if (d >= 0.12) c12++;
    }
    return [per(c6, n), per(c12, n), r1(pct(ds, 0.9) * 100) / 100, per(free, n)];
  };
  const fsBox = { l: 0, t: 0, r: W, b: H };
  const inFs = (e) => { const q = PR(e.getBoundingClientRect()); return q.t < H && q.b > 0 && q.r > 0 && q.l < W; };
  const heroSigEls = allSig.filter(inFs);
  let sigKind = heroSigEls.length ? "declared" : "none", heroLayers = heroSigEls.map((e) => mkLayer(e, false));
  if (!heroLayers.length) {
    // An undeclared equivalent: a large canvas, image, SVG or painted background in the first screen.
    const cands = [];
    for (const m of media) { const r = m.getBoundingClientRect(); if (inFs(m) && r.width * r.height >= 0.15 * W * H && !inMock(m)) cands.push(mkLayer(m, true)); }
    for (const el of visible) { const r = rects.get(el), s = st(el); if (!inFirst(r) || r.width * r.height < 0.25 * W * H || !s.backgroundImage || s.backgroundImage === "none" || inMock(el)) continue; cands.push(mkLayer(el, true)); }
    if (cands.length) { heroLayers = cands.slice(0, 4); sigKind = "detected"; }
  }
  const heroTint = heroLayers.length ? sigTint(heroLayers, fsBox, 48, 30) : [0, 0, 0, 0];
  const sigKey = (e) => e.tagName.toLowerCase() + "." + ((typeof e.className === "string" ? e.className : (e.getAttribute("class") || "")).trim().split(/\s+/)[0] || "");
  const recurEls = sigKind === "declared" ? allSig.filter((e) => !inFs(e)) : sigKind === "detected" ? Array.from(rs.querySelectorAll(Array.from(new Set(heroLayers.map((L) => L.el.tagName.toLowerCase()))).join(","))).filter((e) => !inFs(e) && heroLayers.some((L) => sigKey(L.el) === sigKey(e)) && !heroLayers.some((L) => L.el === e)) : [];
  const recur = [], sigEx = [];
  for (const e of recurEls.slice(0, 12)) {
    const r = e.getBoundingClientRect();
    if (r.width * r.height < 6000) { recur.push([0, 0, 0]); ex2(sigEx, at(e) + " too small to read"); continue; }
    const q = PR(r), t = sigTint([mkLayer(e, sigKind !== "declared")], { l: q.l, t: q.t, r: q.r, b: q.b }, 20, 12);
    recur.push([t[0], t[1], t[2]]);
  }
  const sigStrong = new Map();
  for (const e of allSig.slice(0, 16)) { const r = e.getBoundingClientRect(); if (r.width * r.height < 6000) continue; const q = PR(r), t = sigTint([mkLayer(e, false)], q, 20, 12); sigStrong.set(e, t[1] >= 100 || t[2] >= 0.12); }
  // First screen: visual share, signature share and blank share on a 48 × 30 grid.
  let fsVis = 0, fsBlank = 0, fsN = 0;
  const sigObj = heroLayers.filter((L) => (L.rc.r - L.rc.l) < 0.85 * W).map((L) => L.rc);
  for (let i = 0; i < 48; i++) for (let j = 0; j < 30; j++) {
    const x = (i + 0.5) * W / 48, y = (j + 0.5) * H / 30; fsN++;
    const v = inBox(visBoxes, x, y) || inBox(sigObj, x, y);
    if (v) fsVis++;
    else if (!inBox(textBoxes, x, y) && !inBox(paintBoxes, x, y) && !inBox(mediaBoxes, x, y)) { let d = 0; for (const L of heroLayers) d = Math.max(d, cd(layerAt(L, x, y, L.g), L.g)); if (d < 0.06) fsBlank++; }
  }
  // Sections: visual share of the content box, longest empty band, words in the longest block.
  const meanPaint = (el, g) => { const r = el.getBoundingClientRect(), s = st(el); let acc = { r: 0, g: 0, b: 0 }, n = 0; for (let i = 0; i < 6; i++) for (let j = 0; j < 4; j++) { let c = g; for (const k of paintAt(s, (i + 0.5) * r.width / 6, (j + 0.5) * r.height / 4, r.width, r.height)) c = over(k.photo ? { r: 60, g: 60, b: 60, a: k.a } : k, c); acc.r += c.r; acc.g += c.g; acc.b += c.b; n++; } return { r: acc.r / n, g: acc.g / n, b: acc.b / n, a: 1 }; };
  const groundSec = (sec) => {
    const r = sec.getBoundingClientRect();
    let g = meanPaint(sec, groundOf(sec.parentElement || sec)), src = sec;
    for (const k of Array.from(sec.querySelectorAll("*")).slice(0, 400)) {
      const kr = k.getBoundingClientRect(), ks = st(k);
      if (kr.width < 0.92 * W || kr.height < 0.6 * r.height || ks.visibility === "hidden") continue;
      const kc = rgba(ks.backgroundColor);
      if ((kc && kc.a >= 0.6) || (ks.backgroundImage && ks.backgroundImage !== "none")) { g = meanPaint(k, g); src = k; break; }
      if (/^(CANVAS|IMG|VIDEO)$/.test(k.tagName)) { const b = bitmap(k, kr); if (b && b !== "tainted") { let ar = 0, ag = 0, ab = 0, n = 0; for (let i = 0; i < b.d.length; i += 16) { const c = over({ r: b.d[i], g: b.d[i + 1], b: b.d[i + 2], a: b.d[i + 3] / 255 }, g); ar += c.r; ag += c.g; ab += c.b; n++; } if (n) g = { r: ar / n, g: ag / n, b: ab / n, a: 1 }; } src = k; break; }
    }
    return [g, src];
  };
  const pageG = groundOf(document.body);
  const isFaq = (sec) => sec.querySelectorAll("details").length >= 3 || /faq|frequently|questions|legal|terms|privacy/i.test(clip((sec.querySelector("h1,h2,h3") || {}).innerText, 80));
  const blockSel = "p,li,blockquote,dd,figcaption,td";
  const walls = [], wallEx = [];
  for (const el of visible) {
    if (!(el.matches(blockSel) || (/^(DIV|SPAN)$/.test(el.tagName) && words(directText(el)).length >= 25))) continue;
    if (el.querySelector(blockSel) || px(st(el).fontSize) < 13 || mockOf(el) || el.closest("details,nav,footer,[data-legal],[aria-hidden=true]") || inMock(el)) continue;
    const sec = secs.find((x) => x.contains(el));
    if (sec && isFaq(sec)) continue;
    const n = words(el.innerText).length;
    if (n > 60) { walls.push(n); ex2(wallEx, at(el) + " " + n + " words: " + clip(el.innerText, 60)); }
  }
  const collEx = []; let collapsed = 0;
  const cardish = (k) => k.matches("figure,article,li,[data-mock],[data-card]") || painted(k) || k.getElementsByTagName("*").length >= 3;
  for (const el of visible) {
    const d = st(el).display;
    if (!/flex|grid/.test(d) || el.children.length < 2 || el.closest("nav,footer,[aria-hidden=true],[data-kesai-ignore]") || inMarquee(el)) continue;
    const kids = Array.from(el.children).filter((k) => { const ks = st(k); return ks.display !== "none" && ks.visibility !== "hidden" && ks.position !== "absolute" && ks.position !== "fixed" && !/^(SCRIPT|STYLE|TEMPLATE|BR|SUMMARY|DETAILS)$/.test(k.tagName) && cardish(k); });
    if (kids.length < 2) continue;
    const kr = kids.map((k) => k.getBoundingClientRect());
    kids.forEach((k, i) => {
      const r = kr[i], mates = kr.filter((q, j) => j !== i && Math.abs(q.top - r.top) < 8);
      if (!(k.getElementsByTagName("*").length >= 3 || k.matches("figure,article,[data-mock]"))) return;
      const mw = Math.max(0, ...mates.map((q) => q.width)), mh = Math.max(0, ...mates.map((q) => q.height)), aw = Math.max(...kr.map((q) => q.width));
      const thin = mates.length ? (r.width < 40 && mw >= 160) || (r.height < 40 && mh >= 160 && r.width >= 40) : r.width < 40 && aw >= 160 && r.height >= 40;
      if (thin) { collapsed++; ex2(collEx, at(k) + " beside a " + Math.round(mates.length ? mw : aw) + "px sibling"); }
    });
  }
  // A card sized only by flex-grow (zero basis, no in-flow content, no min size) shows nothing
  // whenever the grow doesn't apply: mid-transition, in a full-page capture, in a narrower parent.
  for (const el of visible) {
    const s = st(el), p0 = el.parentElement, r = rects.get(el);
    if (!p0 || !/flex/.test(st(p0).display) || r.width * r.height < 20000 || !/^0(px|%)?$/.test(s.flexBasis.trim()) || px(s.flexGrow) <= 0) continue;
    const row = !/column/.test(st(p0).flexDirection), minS = px(row ? s.minWidth : s.minHeight);
    const kids = Array.from(el.children).filter((k) => st(k).display !== "none");
    if (minS >= 120 || !kids.length || kids.some((k) => !/absolute|fixed/.test(st(k).position))) continue;
    collapsed++; ex2(collEx, at(el) + " sized only by flex-grow: basis 0, no in-flow content, no min-" + (row ? "width" : "height"));
  }
  const secRows = [];
  const groundEx = []; let bleeds = 0; const bleedEx = [];
  secs.forEach((sec) => {
    if (inMock(sec) || sec.closest("figure,[data-mock],[aria-hidden=true],[role=img]") || composedEls.some((c) => c.contains(sec))) return;
    const R = PR(sec.getBoundingClientRect()), hero = (heroH && sec.contains(heroH)) || R.t < 0.5 * H ? 1 : 0;
    // The content box: the union of what the section holds, minus layers that fill all of it.
    let cb = null;
    for (const d of Array.from(sec.querySelectorAll("*")).slice(0, 1500)) {
      if (!rects.has(d) && !(d instanceof SVGElement && !(d.parentElement && d.parentElement.closest("svg"))) && !/^(IMG|CANVAS|VIDEO)$/.test(d.tagName)) continue;
      if (inAnySig(d) || d.closest("[aria-hidden=true]") && st(d).position === "absolute") continue;
      const q = PR(d.getBoundingClientRect());
      if (q.r - q.l < 2 || q.b - q.t < 2 || ((q.r - q.l) >= 0.97 * (R.r - R.l) && (q.b - q.t) >= 0.9 * (R.b - R.t))) continue;
      cb = cb ? { l: Math.min(cb.l, q.l), t: Math.min(cb.t, q.t), r: Math.max(cb.r, q.r), b: Math.max(cb.b, q.b) } : q;
    }
    cb = cb ? { l: Math.max(cb.l, R.l), t: Math.max(cb.t, R.t), r: Math.min(cb.r, R.r), b: Math.min(cb.b, R.b) } : R;
    const cw = cb.r - cb.l, ch = cb.b - cb.t;
    const sigs = allSig.filter((e) => sec.contains(e) && sigStrong.get(e)).map((e) => PR(e.getBoundingClientRect()));
    const sv = visBoxes.filter((b) => b.r > cb.l && b.l < cb.r && b.b > cb.t && b.t < cb.b).concat(sigs);
    // Filled: what actually paints (text, media, painted boxes, a visible signature); an empty
    // figure or a collapsed card frame doesn't fill its box.
    const fill = sigs.concat(textBoxes.filter((b) => b.b > cb.t && b.t < cb.b), mediaBoxes.filter((b) => b.b > cb.t && b.t < cb.b), paintBoxes.filter((b) => b.b > cb.t && b.t < cb.b && (b.r - b.l) * (b.b - b.t) < 0.9 * cw * ch));
    // A visual counts when what it holds paints at least a quarter of it (an empty figure doesn't).
    const svk = sv.filter((b) => { let f = 0; for (let i = 0; i < 12; i++) for (let j = 0; j < 8; j++) if (inBox(fill, b.l + (i + 0.5) * (b.r - b.l) / 12, b.t + (j + 0.5) * (b.b - b.t) / 8)) f++; return f >= 24; });
    const cols = 32, rows = Math.max(6, Math.min(120, Math.round(ch / 16)));
    let vis = 0, run = 0, best = 0;
    for (let j = 0; j < rows; j++) {
      const y = cb.t + (j + 0.5) * ch / rows; let rowFill = 0;
      for (let i = 0; i < cols; i++) { const x = cb.l + (i + 0.5) * cw / cols; if (inBox(fill, x, y)) rowFill++; if (inBox(svk, x, y)) vis++; }
      if (rowFill / cols < 0.1) { run++; best = Math.max(best, run); } else run = 0;
    }
    const [g, src] = groundSec(sec), gd = cd(g, pageG), lum0 = Math.round(lum(g) * 100) / 100;
    if (gd >= 0.1) ex2(groundEx, at(src) + " ground " + lum0);
    const bleed = !hero && ((gd >= 0.06 && (src.getBoundingClientRect().width >= 0.92 * W)) || Array.from(sec.querySelectorAll("img,canvas,video,svg,[data-signature]")).some((m) => { const r = m.getBoundingClientRect(); return r.width >= 0.92 * W && r.height >= 160 && isVis(m); }));
    if (bleed) { bleeds++; ex2(bleedEx, at(sec)); }
    secRows.push([Math.round(R.t), Math.round(R.b - R.t), hero, per(vis, cols * rows), Math.round(best * ch / rows), isFaq(sec) ? 1 : 0, Math.round(gd * 100) / 100, bleed ? 1 : 0, clip((sec.querySelector("h1,h2,h3") || {}).innerText, 32), Math.round(cw), Math.round(ch), sigs.length ? 1 : 0, words(Array.from(sec.querySelectorAll("*")).filter((d) => rects.has(d) && !mockOf(d) && !inMock(d) && px(st(d).fontSize) >= 13).map(directText).join(" ")).length]);
  });
  return {
    sig: { kind: sigKind, declared: allSig.length, hero: heroTint, recur, examples: sigEx, heroEx: heroLayers.slice(0, 3).map((L) => at(L.el)) },
    first: { h1: heroH ? 1 : 0, visual: per(fsVis, fsN), blank: per(fsBlank, fsN) },
    sections: secRows,
    walls: walls.length, wallMax: walls.length ? Math.max(...walls) : 0, wallExamples: wallEx,
    collapsed, collapsedExamples: collEx,
    page: lum(pageG) < 0.18 ? "dark" : "light", grounds: groundEx.length, groundExamples: groundEx, bleeds, bleedExamples: bleedEx,
  };
  })();
  const h1 = document.querySelector("h1");
  const h1Share =h1 && rects.has(h1) ? per(rects.get(h1).height, H) : 0;
  const pillText = pillEl ? clip(pillEl.innerText, 40) : null;
  const cleanUrl = ((location.origin && location.origin !== "null" ? location.origin : "") + (location.pathname || "")).slice(0, 160);
  return JSON.stringify({
    v: VERSION, shareUnit:"permille", url: cleanUrl, title: document.title.slice(0, 80),
    vp: { w: W, h: H }, page: { h: pageH }, theme: lum(bodyBg) < 0.18 ? "dark" : "light",
    elements: all.length, truncated: all.length > MAX, textChars,
    type: { sizes: top(sizes, 16), weights: top(weights, 6), families: top(fams, 5), bodyPx: (top(sizes, 1)[0] || [null])[0], h1Px: h1 && rects.has(h1) ? r1(px(st(h1).fontSize)) : null,
      small: per(smallChars, textChars), smallExamples: smallEx, upper: per(upperChars, textChars), mono: per(monoChars, textChars), serifHeadings: per(serifHead, headChars), italicDisplay, tightBody, tightLeading, twoTone, accentWord, h1Share, titleCase: per(titleCase, titleCands), largest,
      page: { sizes: top(pageSizes, 16), bodyPx: (top(pageSizes, 1)[0] || [null])[0], small: per(pageSmall, textChars - mockChars), chars: textChars - mockChars }, mock: { chars: mockChars, minPx: mockMin || null } },
    text: { centered: per(centered, textChars), flush, slogans, arrowLinks, heroPill: pillText, eyebrows, sectionEyebrows: secBrows, sectionHeadings: visible.filter((el) => /^H[12]$/.test(el.tagName)).length, eyebrowExamples: eyebrowEx, indices, itemIndices: itemIdx, subStacks, subExamples: subEx, echoes, explainers, explainerExamples: explEx, paragraphs, longLines, longLineExamples: longLineEx, ...copy },
    color: { families: famRows.slice(0, 10) },
    gradients: { n: gradN, area: per(gradArea, pageArea), text: gradText, purple: gradPurple, families: Array.from(gradFams) },
    effects: { borderShadow, hardShadows, loops, shadows, distinctShadows: shadowSet.size, glows, glowExamples: glowEx, glass, textGlow, blobs, patternBg, infinite, entrance: Array.from(entG.values()).reduce((a, g) => a + g.size, 0), heroEntrance: heroIn, revealHidden, reveals, revealNoRm, revealNoJs, revealExamples: revealEx, slowTransitions: slowT },
    shape: { surfaces, pills, radius: radiusTop, topRadiusShare: surfaces ? per(radiusTop.length ? radiusTop[0][1] : 0, surfaces - pills) : 0,
      roles: { controls: top(roleR.control, 5), containers: top(roleR.container, 5), ctl: roleN.control, box: roleN.container }, offCorner, cornerEx, radiusExamples: Object.fromEntries(Array.from(radEx.entries()).slice(0, 10)) },
    spacing: { values: top(spacing, 14), distinct: spacing.size, off4: per(Array.from(spacing.entries()).filter(([v]) => v > 2 && v % 4 !== 0).reduce((a, [, c]) => a + c, 0), sumSp), off4Examples: spOffEx, page: { distinct: pageSp.size, off4: per(Array.from(pageSp.entries()).filter(([v]) => v > 2 && v % 4 !== 0).reduce((a, [, c]) => a + c, 0), Array.from(pageSp.values()).reduce((a, c) => a + c, 0)) } },
    frames: { n: frames.size, nested, nestedData, examples: nestedEx, cardedShare: per(cardedArea, Math.max(mr.width * Math.max(mr.height, H), 1)), fieldCards },
    marks: { sepDots, statusDots, bareDots, dotExamples: dotEx, stripes, stripeExamples: stripeEx, hairlines, iconTiles, tileExamples: tileEx, bulletIcons, steppers, bareDeltas, deltaExamples: deltaEx, emoji, emojiExamples: emojiEx, sparkles },
    badges: { n: badges, hues: badgeFams.size, inRows: rowBadges, hype: hypePills, examples: badgeEx },
    grids: grids.map(({ el, ...g }) => g), deadBand: { share: Math.round(deadBand * 100) / 100, px: Math.round(deadPx) },
    buttons: { n: btns.length, maxWords, long, unnamed, genericCtas: pairs, page: { maxWords: pageWords0, long: pageLong } },
    tables: { numeric, tabular, mixedCols },
    contrast: { checked, fails, greyOnTint, worst: worst.slice(0, 4) },
    targets: { n: interactive.length, under24, under44, examples: targetEx },
    focus: { tested, none: noRing, fv, unverified: unv, examples: focusEx, unverifiedExamples: unvEx },
    fold: { buttons: foldBtnLabels, filled: filled.length, headings: firstFold.filter((el) => /^H[1-3]$/.test(el.tagName)).slice(0, 4).map((el) => clip(el.innerText, 60)), firstControlY, summaryCardsH: Math.round(summaryH), gradientShare: per(gradFold, W * H) },
    style: { warmNeutralBg: warmNeutral, bigImages, lucide: svgs.filter((g) => /lucide/.test(cls(g))).length, svgIcons: svgs.length, landingTemplate: landing, dashboardTemplate: dashboard },
    visuals: { canvases, canvasArea: per(cPx, W * H), videos, largeSvgs, mediumImages, composed, mocks: mockEls.length, mediaCount: bigImages + canvases + videos + largeSvgs + composed, photoFloats: floatEls.length, photoFloatExamples: floatEx, marqueeTracks: marqueeSet.size, signatures: sigRoots.length, reducedMotionSafe: rmSafe, totalSections, mediaSections },
    layout: { overflowX: root.scrollWidth > W + 1, overflowXBy: Math.max(0, root.scrollWidth - W), overflowXExamples: overXEx, overflowText, overflowTextExamples: overTextEx, flushCards, brokenImages, brokenImageExamples: brokenEx, distorted, distortedExamples: distortEx, cropped, croppedExamples: cropEx, crushed, crushedExamples: crushedEx },
    overlap: { sampled, text: occl.size, textExamples: occlEx, floatingBars: floatingBars.size, boxes: collisions, boxExamples: collEx, seams, seamExamples: seamEx },
    clip: { text: cutText.size, textExamples: cutEx, scrollNoCue, scrollCued, scrollExamples: scrollEx, chartCut, chartEdge, chartSpill, chartCollide, chartOnLine, chartExamples: chartEx },
    entities: { unmarked, same: sameMarks, colours: badgeCols.size, examples: unmarkedEx },
    truncation: { n: truncated, identity: truncatedIdentity, examples: truncEx },
    prices,
    resources: { failed: failedRes.length, examples: resEx },
    headings: { skipped, rhythm, stragglers, examples: headEx },
    polish: { justified, cramped, crampedExamples: crampedEx, bounce, wideTrack, halos, blobShapes },
    coverage: { textElements: textElsTotal, contrastChecked: checked },
    craft: { hero, heroWords, loose, looseExamples: looseEx, words: pageWords, sections },
    caliber,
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

/**
 * Run (awaited) before AUDIT_SCRIPT: scrolls the page in steps so IntersectionObserver reveals and
 * lazy content fire, then returns to the top. The audit finishes the transitions this starts, so
 * once-only reveals count as visible and content that never appears still fails `motion`. The
 * hosted runner and `@kesai/audit` scroll the same way.
 */
export const PREPARE_SCRIPT =
  "(async () => { const h = Math.max(document.documentElement.scrollHeight, document.body ? document.body.scrollHeight : 0), step = Math.max(200, Math.floor(innerHeight * 0.85)); for (let y = step, n = 0; y < h && n < 20; y += step, n++) { scrollTo({ top: y, behavior: 'instant' }); await new Promise((r) => setTimeout(r, 80)); } scrollTo({ top: 0, behavior: 'instant' }); await new Promise((r) => setTimeout(r, 120)); })()";
