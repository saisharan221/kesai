// The page people search in "Spot the tells": an invented product drawn with ten tells from the
// playbook on purpose, plus a few parts that are fine. Static HTML for a shadow root, like the
// examples on /design/tells, so /design's own audit never scores it as the page's design.
// `data-t` is a tell's id in @cc/core TELLS; `data-ok` is a decoy.

/** What a screen reader hears for each spot: the thing itself, without giving the answer away. */
export const SPOTS: Record<string, string> = {
  eyebrow: "Small capitals above the headline: Introducing Brightloop 2.0",
  glow: "Headline in a purple to pink gradient: Work that flows itself",
  "hype-copy": "Intro line: Seamlessly supercharge every workflow and unlock your team's potential",
  "sentence-button": "Button: Click here to get started with your free workspace",
  "fake-specificity": "Line under the button: Trusted by 10,000+ teams worldwide",
  "icon-tiles": "Emoji in a tinted square, on the first card",
  "card-row": "Row of three cards: Lightning fast, Always secure, AI powered",
  "accent-stripe": "Callout with a coloured left edge: Heads up, your trial ends in 9 days",
  dots: "Status line: green dot, Live, dot, updated 2m ago, dot, v2.0",
  "bare-delta": "Green arrow and 12.4% beside the revenue figure",
};

/** Parts that are fine, and why. */
export const DECOYS: Record<string, { label: string; why: string }> = {
  nav: { label: "Navigation: Product, Pricing, Docs", why: "Plain words for real places." },
  signin: { label: "Button: Sign in", why: "Two words that say what it does." },
  figure: {
    label: "Revenue figure: $48,210",
    why: "A number with its label. Nothing wrong there.",
  },
};

export const SPECIMEN_HTML = `
<style>
:host{display:block;container-type:inline-size;color:#18181b;font-family:inherit}
*{box-sizing:border-box;margin:0;padding:0}
.p{background:#fff;padding:20px 28px 32px;font-size:15px;line-height:1.5}
.r{display:flex;align-items:center;gap:20px}
nav{display:flex;gap:20px;color:#52525b}
.logo{font-weight:700;letter-spacing:-.02em;margin-right:auto;font-size:17px}
.in{border:1px solid #d4d4d8;border-radius:8px;padding:7px 14px;font-weight:500}
.hero{text-align:center;padding:52px 0 40px;display:flex;flex-direction:column;align-items:center;gap:18px;background:radial-gradient(420px 220px at 50% 34%,rgb(168 85 247/.16),transparent)}
.eb{font-size:12px;font-weight:600;letter-spacing:.18em;color:#9333ea}
.h{font-size:clamp(34px,7.4cqi,60px);line-height:1.04;font-weight:800;letter-spacing:-.045em;padding-bottom:.08em;background:linear-gradient(90deg,#6366f1,#a855f7 50%,#ec4899);-webkit-background-clip:text;background-clip:text;color:transparent}
.s{max-width:44ch;color:#52525b;font-size:17px}
.cta{background:linear-gradient(90deg,#6366f1,#a855f7);color:#fff;font-weight:600;border-radius:12px;padding:13px 22px;box-shadow:0 12px 32px -8px rgb(168 85 247/.6)}
.tr{color:#71717a;font-size:14px}
.cards{display:grid;grid-template-columns:repeat(3,1fr);gap:14px}
.c{border:1px solid #e4e4e7;border-radius:14px;padding:18px}
.i{width:42px;height:42px;border-radius:12px;display:grid;place-items:center;background:#f3e8ff;font-size:19px;margin-bottom:14px}
.c b{display:block;font-size:16px}.c p{color:#71717a;font-size:14px}
.b{display:grid;grid-template-columns:1.25fr 1fr;gap:14px;margin-top:14px;align-items:stretch}
.w{border-left:4px solid #a855f7;background:#faf5ff;border-radius:8px;padding:16px 18px;display:flex;align-items:center}
.k{border:1px solid #e4e4e7;border-radius:14px;padding:16px 18px}
.k small{font-size:14px;color:#71717a;display:block}
.v{font-size:28px;font-weight:700;letter-spacing:-.03em;font-variant-numeric:tabular-nums}
.u{color:#16a34a;font-weight:600}
.st{margin-top:20px;display:inline-flex;align-items:center;gap:8px;color:#71717a;font-size:14px}
.d{width:9px;height:9px;border-radius:50%;background:#22c55e;box-shadow:0 0 0 4px rgb(34 197 94/.2)}
@container (max-width:560px){
.p{padding:16px 16px 24px}nav span:nth-child(n+3){display:none}nav{gap:14px}.r{gap:14px}
.hero{padding:36px 0 32px}.s{font-size:16px}
.cards{gap:8px}.c{padding:12px 10px}.c p{display:none}.c b{font-size:14px;line-height:1.25}.i{width:36px;height:36px;margin-bottom:10px}
.b{grid-template-columns:1fr}}
</style>
<div class="p">
  <div class="r"><span class="logo">Brightloop</span><nav data-ok="nav"><span>Product</span><span>Pricing</span><span>Docs</span></nav><span class="in" data-ok="signin">Sign in</span></div>
  <div class="hero">
    <span class="eb" data-t="eyebrow">INTRODUCING BRIGHTLOOP 2.0</span>
    <span class="h" data-t="glow">Work that flows itself</span>
    <span class="s" data-t="hype-copy">Seamlessly supercharge every workflow and unlock your team's true potential.</span>
    <span class="cta" data-t="sentence-button">Click here to get started with your free workspace</span>
    <span class="tr" data-t="fake-specificity">Trusted by 10,000+ teams worldwide</span>
  </div>
  <div class="cards" data-t="card-row">
    <div class="c"><div class="i" data-t="icon-tiles">⚡</div><b>Lightning fast</b><p>Built for modern speed</p></div>
    <div class="c"><div class="i">🔒</div><b>Always secure</b><p>Safety you can trust</p></div>
    <div class="c"><div class="i">✨</div><b>AI powered</b><p>Smarter every day</p></div>
  </div>
  <div class="b">
    <div class="w" data-t="accent-stripe"><span><b>Heads up:</b> your trial ends in 9 days.</span></div>
    <div class="k"><small>Revenue</small><div class="r" style="gap:10px"><span class="v" data-ok="figure">$48,210</span><span class="u" data-t="bare-delta">↑ 12.4%</span></div></div>
  </div>
  <span class="st" data-t="dots"><i class="d"></i>Live · Updated 2m ago · v2.0</span>
</div>`;
