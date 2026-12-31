// ---------- Brand Astra automatic check (no AI) ----------
// Runs in the browser on the actual design file and decides every rule it can measure exactly:
//   PowerPoint (.pptx): opened with JSZip; fonts, colours, gradients, text styling, positions and pictures read from the slide XML.
//   PDF (also Google Slides and Docs, exported by the server): opened with pdf.js; fonts, colours, gradients and pictures read
//     from the drawing operations, text and positions from the text layer, and every page rendered for pixel checks.
//   Images (PNG, JPG, WEBP): pixels only (size, colours, the social media template: logo artwork, website and strip).
//   Word (.docx): opened with JSZip; fonts, sizes, weights, colours, shading, page size and text from the document XML.
//   HTML: laid out in a sandboxed frame (no scripts run); fonts, colours, gradients, pictures and text from the computed styles.
//   Anything else is kept for the brand team; only pasted copy is checked.
// Rules a computer can't judge reliably (logo artwork, imagery, alignment, proofreading) are marked for the brand team.
// The same file always gets the same result, and every lost point names the measurement behind it.

const BRAND_CHECK = (() => {
  const R = BRAND.ruleById;
  const RATIO = { slide: 16 / 9, landscape: 16 / 9, square: 1, portrait: 1080 / 1350, story: 1080 / 1920, email: 650 / 250, document: 210 / 297 };
  const PX = { slide: [1920, 1080], landscape: [1920, 1080], square: [1080, 1080], portrait: [1080, 1350], story: [1080, 1920], email: [650, 250], document: [1240, 1754] };   // A4 at 150 dpi
  const MARGIN = { square: 50 / 1080, portrait: 50 / 1080, landscape: 60 / 1920, story: 100 / 1080, slide: 0.03, email: 20 / 650, document: 12 / 210 };   // share of the width
  const fits = (ratio, format) => Math.abs(ratio - RATIO[format]) / RATIO[format] < 0.02;
  const LETTER = 8.5 / 11;                                   // brand documents: A4, or US Letter for US partners
  /** The page's shape in everyday words. */
  const shapeWords = (r) => Math.abs(r - 1) < 0.04 ? "a square" : r > 1 ? (r > 1.7 ? "a wide page" : Math.abs(r - 297 / 210) < 0.02 ? "an A4 page turned sideways" : Math.abs(r - 4 / 3) < 0.02 ? "the old 4:3 slide shape" : "a page that isn't wide enough") : (r > 0.7 ? "an upright page" : "a tall page");
  const sizeWords = (format) => format === "document" ? "A4, upright (210 × 297 mm)" : PX[format].join(" × ") + " px" + (format === "email" ? " (or 1300 × 500 px, which looks sharper)" : "");
  const cap = (s) => /^www/.test(s) ? s : s.charAt(0).toUpperCase() + s.slice(1);
  /** The start of a text, cut between words. */
  const snip = (s, n) => { s = String(s || "").replace(/\s+/g, " ").trim(); if (s.length <= n) return s; const c = s.slice(0, n), k = c.lastIndexOf(" "); return (k > n * 0.4 ? c.slice(0, k) : c).replace(/[\s,.;:–-]+$/, "") + "…"; };
  const STOCK = /\b(shutterstock|istock(photo)?|getty ?images|adobe ?stock|depositphotos|dreamstime|123rf|alamy|freepik|vecteezy|stock photo)\b/i;
  // Some fonts and exports join letters into one sign ("Conﬁdential"). Read them as normal letters.
  const plainLetters = (t) => String(t || "").replace(/[\uFB00-\uFB04]/g, (c) => ({ "\uFB00": "ff", "\uFB01": "fi", "\uFB02": "fl", "\uFB03": "ffi", "\uFB04": "ffl" })[c]);
  // Parts of our own template that aren't in the palette: the World Economic Forum logo box and the thin purple rings.
  const TEMPLATE_BOX = "#2D6AAB", TEMPLATE_RING = "#7B3FF2";
  const FOOTER = /private\s*(&|and)\s*confidential|©|all rights reserved/i;
  const ACCENT_GREEN = ["#34AB8B", "#1DC797", "#049769"], ACCENT_PURPLE = ["#6E5CE1", "#6E5CFA", "#8460D4"];
  const plural = (n, w) => n + " " + w + (n === 1 ? "" : "s");
  const pagesLabel = (list, word) => list.length ? (list.length > 1 ? word + "s " : word + " ") + list.slice(0, 12).join(", ") + (list.length > 12 ? "…" : "") : "";
  const toHex = (r, g, b) => "#" + [r, g, b].map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, "0")).join("").toUpperCase();
  const rgb = BRAND.hexRgb;
  const LIN = Array.from({ length: 256 }, (_, v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); });
  const lum = (hex) => { const c = rgb(hex).map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };
  const contrast = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
  const lightness = (hex) => { const [r, g, b] = rgb(hex); return (0.299 * r + 0.587 * g + 0.114 * b) / 2.55; };
  const weightOf = (font, bold) => { const f = String(font || "").toLowerCase(); if (/extrabold|ultrabold|black|heavy/.test(f)) return "extrabold"; if (/semibold|demibold/.test(f)) return "semibold"; if (/bold/.test(f) || bold) return "bold"; if (/medium/.test(f)) return "medium"; if (/light|thin/.test(f)) return "light"; return "regular"; };
  const isBold = (w) => w === "bold" || w === "semibold" || w === "extrabold";
  const cleanFont = (n) => String(n || "").replace(/^[A-Z]{6}\+/, "").replace(/[-,]?(MT|PS|PSMT)$/, "").trim();
  const isPoppins = (n) => /poppins/i.test(n);
  const hasWords = (s) => /[A-Za-z0-9]/.test(s);

  // ---------- libraries (loaded on first use) ----------
  const loaded = {};
  function loadScript(src, global) {
    if (window[global]) return Promise.resolve(window[global]);
    return loaded[src] || (loaded[src] = new Promise((res, rej) => {
      const sc = document.createElement("script"); sc.src = src;
      sc.onload = () => window[global] ? res(window[global]) : (delete loaded[src], rej(new Error(global)));
      sc.onerror = () => { delete loaded[src]; rej(new Error(global)); }; document.head.append(sc);
    }));
  }
  async function pdfjs() {
    const L = await loadScript("https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js", "pdfjsLib");
    L.GlobalWorkerOptions.workerSrc = "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js";
    return L;
  }
  const jszip = () => loadScript("https://cdnjs.cloudflare.com/ajax/libs/jszip/3.10.1/jszip.min.js", "JSZip");

  // ---------- pixels ----------
  function pixelsOf(source, w, h, long) {
    const sc = Math.min(1, long / Math.max(w, h)); const W = Math.max(3, Math.round(w * sc)), H = Math.max(3, Math.round(h * sc));
    const cv = document.createElement("canvas"); cv.width = W; cv.height = H;
    const ctx = cv.getContext("2d", { willReadFrequently: true }); ctx.fillStyle = "#FFFFFF"; ctx.fillRect(0, 0, W, H); ctx.drawImage(source, 0, 0, W, H);
    return { data: ctx.getImageData(0, 0, W, H).data, W, H };
  }
  // One telling phrase from each finished slide of the Recykal Brand Deck Template.
  const READY_SLIDE = /one billion people|three modes of operation|comes back, and gets used again|nominal refundable deposit|cloud-based, ai-powered platform|hardware arm, the physical|compliance, traceability and trust|an ai-powered b2b marketplace|marketplace for refurbished it|infrastructure vertical builds|co-processed in cement kilns|environmental policy approach|reach out to us on|red abby/i;
  /** Share of the page (in %) that is one of these colours, letters included. Finds a coloured headline that is too thin to count as a flat area. */
  function shareOf(px, hexes) {
    const { data: d, W, H } = px, want = hexes.map((x) => BRAND.hexRgb(x)), step = Math.max(1, Math.round(Math.max(W, H) / 700)); let n = 0, total = 0;
    for (let y = 0; y < H; y += step) for (let x = 0; x < W; x += step) { const i = (y * W + x) * 4; total++; if (want.some((c) => Math.abs(d[i] - c[0]) <= 14 && Math.abs(d[i + 1] - c[1]) <= 14 && Math.abs(d[i + 2] - c[2]) <= 14)) n++; }
    return 100 * n / total;
  }
  /** Flat design colours (fills and panels, not photo texture or anti-aliased edges) by share of the page. */
  /** Colours that fill an area. A plain wall or sky in a photo is even too, but it isn't a design colour: no single exact colour leads there, the shade drifts, and the pixels have grain. A real fill is one exact colour. */
  function flatColours(px, where, skip) {
    const { data: d, W, H } = px; const step = Math.max(1, Math.round(Math.max(W, H) / 400)); const row = W * 4 * step; const buckets = new Map(); let total = 0;
    const inSkip = (x, y) => skip && skip.some((r) => x >= r.x * W && x <= (r.x + r.w) * W && y >= r.y * H && y <= (r.y + r.h) * H);
    for (let y = step; y < H - step; y += step) for (let x = step; x < W - step; x += step) {
      const i = (y * W + x) * 4; total++;
      if (inSkip(x, y)) continue;
      let flat = true;
      for (const j of [i - 4 * step, i + 4 * step, i - row, i + row]) if (Math.abs(d[j] - d[i]) > 10 || Math.abs(d[j + 1] - d[i + 1]) > 10 || Math.abs(d[j + 2] - d[i + 2]) > 10) { flat = false; break; }
      if (!flat) continue;
      const k = (d[i] >> 3) << 10 | (d[i + 1] >> 3) << 5 | (d[i + 2] >> 3);
      const b = buckets.get(k) || { n: 0, r: 0, g: 0, b: 0 }; b.n++; b.r += d[i]; b.g += d[i + 1]; b.b += d[i + 2]; buckets.set(k, b);
      const e = d[i] << 16 | d[i + 1] << 8 | d[i + 2]; (b.exact = b.exact || new Map()).set(e, (b.exact.get(e) || 0) + 1);
      let calm = true; for (const j of [i - 4, i + 4, i - W * 4, i + W * 4]) if (Math.abs(d[j] - d[i]) > 1 || Math.abs(d[j + 1] - d[i + 1]) > 1 || Math.abs(d[j + 2] - d[i + 2]) > 1) { calm = false; break; }
      if (calm) b.calm = (b.calm || 0) + 1;
    }
    const inPhoto = (c) => {
      const all = new Map(); c.parts.forEach((b) => b.exact.forEach((n, e) => all.set(e, (all.get(e) || 0) + n)));
      let top = 0, lead = 0; all.forEach((n, e) => { if (n > top) { top = n; lead = e; } });
      let near = 0; all.forEach((n, e) => { if (Math.abs((e >> 16) - (lead >> 16)) <= 3 && Math.abs((e >> 8 & 255) - (lead >> 8 & 255)) <= 3 && Math.abs((e & 255) - (lead & 255)) <= 3) near += n; });
      return top / c.n < 0.2 && near / c.n < 0.85 && c.parts.reduce((t, b) => t + (b.calm || 0), 0) / c.n < 0.9;
    };
    const merged = [];
    [...buckets.values()].sort((a, b) => b.n - a.n).forEach((b) => { const hx = toHex(b.r / b.n, b.g / b.n, b.b / b.n); const m = merged.find((x) => BRAND.dist(x.hex, hx) <= 5); if (m) { m.n += b.n; m.parts.push(b); } else merged.push({ hex: hx, n: b.n, parts: [b] }); });
    const white = merged.reduce((t, c) => t + (/^#F[5-F]F[5-F]F[5-F]$/i.test(c.hex) ? c.n : 0), 0) / total;   // only on our white page: a page that is all photo or all tint is judged as it is
    return merged.filter((c) => c.n / total >= 0.004 && !(white >= 0.2 && inPhoto(c))).slice(0, 16).map((c) => ({ hex: c.hex, pct: Math.round(c.n / total * 1000) / 10, where }));
  }
  /** Coloured headlines. Letters cover so little of a page that their colour is lost among the pixels, and the text reader skips bright words,
      so this looks for one flat colour that forms a line of shapes on plain white or black. A photo has other colours in between. → [hex] */
  function headlineInk(canvas) {
    const W = canvas.width, H = canvas.height, d = canvas.getContext("2d", { willReadFrequently: true }).getImageData(0, 0, W, H).data, bins = new Map(), out = [], gold = [], min = W * H * 0.001;
    for (let i = 0; i < d.length; i += 4) { const r = d[i], g = d[i + 1], b = d[i + 2]; if (Math.max(r, g, b) - Math.min(r, g, b) < 50) continue;
      const k = (r >> 3) << 10 | (g >> 3) << 5 | b >> 3; let e = bins.get(k); if (!e) bins.set(k, e = [0, 0, 0, 0]); e[0]++; e[1] += r; e[2] += g; e[3] += b; }
    for (const e of [...bins.values()].filter((x) => x[0] >= min).sort((x, y) => y[0] - x[0]).slice(0, 12)) {
      const c = [e[1] / e[0], e[2] / e[0], e[3] / e[0]], hex = toHex(...c); const off = BRAND.classifyColour(hex, "").kind === "off", brown = BRAND.isGoldBrown(hex); if (out.concat(gold).some((x) => BRAND.dist(x, hex) <= 12) || !off && !brown) continue;
      const hit = (i) => Math.abs(d[i] - c[0]) <= 16 && Math.abs(d[i + 1] - c[1]) <= 16 && Math.abs(d[i + 2] - c[2]) <= 16;
      const rows = []; for (let y = 0; y < H; y++) { let n = 0; for (let x = 0; x < W; x++) if (hit((y * W + x) * 4)) n++; rows.push(n >= W * 0.01); }
      let near = 0, same = 0; for (let i = 0; i < d.length; i += 4) if (hit(i)) { near++; if (Math.abs(d[i] - c[0]) <= 5 && Math.abs(d[i + 1] - c[1]) <= 5 && Math.abs(d[i + 2] - c[2]) <= 5) same++; }
      if (same / near < 0.7) continue;                       // ink is one colour; skin, wood and cardboard are many
      const gap = Math.max(1, Math.round(H * 0.004));
      for (let y = 0; y < H; y++) { if (!rows[y]) continue; let y1 = y, miss = 0; for (let q = y + 1; q < H && miss <= gap; q++) { if (rows[q]) { y1 = q; miss = 0; } else miss++; }
        const hh = y1 - y + 1; if (hh >= H * 0.02 && hh <= H * 0.3) {
          const cols = new Uint8Array(W); let x0 = W, x1 = 0, plain = 0, all = 0, white = 0; for (let q = y; q <= y1; q++) for (let x = 0; x < W; x++) if (hit((q * W + x) * 4)) { cols[x] = 1; if (x < x0) x0 = x; if (x > x1) x1 = x; }
          for (let q = y; q <= y1; q += 2) for (let x = x0; x <= x1; x += 2) { const i = (q * W + x) * 4, p = [d[i], d[i + 1], d[i + 2]]; all++;
            if (Math.max(...p) - Math.min(...p) < 24) { if (p[0] < 60 || p[0] > 225) plain++; if (p[0] > 225) white++; continue; }
            if ([255, 0].some((bg) => { const t = c.reduce((v, n, j) => v + (p[j] - bg) * (n - bg), 0) / c.reduce((v, n) => v + (n - bg) * (n - bg), 0); return p.every((v, j) => Math.abs(bg + (c[j] - bg) * t - v) <= 26); })) plain++; }
          const inked = cols.reduce((v, n) => v + n, 0); if (inked >= W * 0.15 && inked < (x1 - x0 + 1) * 0.98 && plain / all >= 0.93) { if (off) out.push(hex); if (brown && white / all >= 0.3) gold.push(hex); break; }
        } y = y1; }
    }
    out.gold = gold; return out;
  }
  /** Pixels of a region (fractions of the page): the background colour, and how much differs from it. */
  function region(px, x0, y0, x1, y1) {
    const { data: d, W, H } = px; const X0 = Math.max(0, Math.floor(x0 * W)), X1 = Math.min(W, Math.ceil(x1 * W)), Y0 = Math.max(0, Math.floor(y0 * H)), Y1 = Math.min(H, Math.ceil(y1 * H));
    const counts = new Map(); const list = [];
    for (let y = Y0; y < Y1; y++) for (let x = X0; x < X1; x++) { const i = (y * W + x) * 4; list.push(i); const k = (d[i] >> 4) << 8 | (d[i + 1] >> 4) << 4 | (d[i + 2] >> 4); counts.set(k, (counts.get(k) || 0) + 1); }
    if (!list.length) return null;
    let bk = 0, bn = 0; counts.forEach((n, k) => { if (n > bn) { bn = n; bk = k; } });
    let r = 0, g = 0, b = 0, n = 0;
    list.forEach((i) => { const k = (d[i] >> 4) << 8 | (d[i + 1] >> 4) << 4 | (d[i + 2] >> 4); if (k === bk) { r += d[i]; g += d[i + 1]; b += d[i + 2]; n++; } });
    const bg = toHex(r / n, g / n, b / n); const [br, bgg, bb] = rgb(bg);
    let diff = 0; list.forEach((i) => { if (Math.max(Math.abs(d[i] - br), Math.abs(d[i + 1] - bgg), Math.abs(d[i + 2] - bb)) > 48) diff++; });
    return {
      bg, bgShare: bn / list.length, content: diff / list.length,
      share: (hexes, tol) => { const labs = hexes; let hit = 0; const step = Math.max(1, Math.floor(list.length / 4000)); let seen = 0;
        for (let q = 0; q < list.length; q += step) { const i = list[q]; seen++; const hx = toHex(d[i], d[i + 1], d[i + 2]); if (labs.some((c) => BRAND.dist(c, hx) <= tol)) hit++; }
        return hit / Math.max(1, seen); },
      inkColour: () => {                                   // the text colour: the pixels furthest from the background (97th percentile)
        const bl = lum(bg); const hist = new Uint32Array(256); const bins = new Uint8Array(list.length);
        list.forEach((i, q) => { const b = Math.min(255, Math.floor(Math.abs(LIN[d[i]] * 0.2126 + LIN[d[i + 1]] * 0.7152 + LIN[d[i + 2]] * 0.0722 - bl) * 255)); bins[q] = b; hist[b]++; });
        let need = Math.ceil(list.length * 0.03), cut = 255; while (cut > 0 && need > hist[cut]) { need -= hist[cut]; cut--; }
        const q = bins.findIndex((b) => b >= cut); const i = list[q < 0 ? 0 : q]; return toHex(d[i], d[i + 1], d[i + 2]);
      },
    };
  }
  // ---------- the social media template ----------
  // Measured from the official template files (Brand kit → Templates) and the guidelines' "Social Media Template" pages:
  //   post, portrait:  logo with tagline at x 50, y 50, 227 px wide · www.recykal.com at x 50, about 80 px above the bottom ·
  //                    a black strip 10 px high, as wide as the logo, touching the bottom edge.
  //   story, banner:   only the logo, 323 px wide, top-left at 100 px (story) or 60 px (banner); no website or strip ("strict" is off).
  //   email header:    only the logo, 121 px wide, top-left at 20 px, on a page of 650 × 250 px; no website or strip.
  //   centred version: the same logo and website, centred, without the strip.
  // Every length below is in template pixels: the page is scaled so that its width is the format's width (1080, 1920 or 650).
  const DIGITAL = ["square", "portrait", "story", "landscape", "email"];
  const TPL = {
    square: { margin: 50, logoW: [160, 300], strict: true }, portrait: { margin: 50, logoW: [160, 300], strict: true },
    story: { margin: 100, logoW: [280, 370], strict: false }, landscape: { margin: 60, logoW: [280, 370], strict: false },
    email: { margin: 20, logoW: [104, 140], strict: false, small: true },
  };
  /** Where the website and strip should start: under the logo, or at the template's margin when the logo itself is in the wrong place. */
  const leftEdge = (lg, format) => { const m = TPL[format].margin; return lg && Math.abs(lg.x - m) <= 22 ? lg.x : m; };
  const greyOf = (px) => { const n = px.W * px.H, g = new Float32Array(n), d = px.data; for (let i = 0; i < n; i++) g[i] = 0.299 * d[i * 4] + 0.587 * d[i * 4 + 1] + 0.114 * d[i * 4 + 2]; return g; };
  let logoArt = null;
  /** The official logo (the same file the brand kit offers), trimmed to its ink. → { cv, ratio } */
  function logoArtwork() {
    return logoArt || (logoArt = (async () => {
      const el = document.getElementById("logo-img"); if (!el) return null;
      const im = new Image(); await new Promise((res, rej) => { im.onload = res; im.onerror = rej; im.src = el.src; });   // not decode(): it can wait forever in a tab that isn't showing
      const w = 1000, h = Math.round(1000 * im.naturalHeight / im.naturalWidth); const c = document.createElement("canvas"); c.width = w; c.height = h;
      const x = c.getContext("2d", { willReadFrequently: true }); x.drawImage(im, 0, 0, w, h);
      const bx = inkBox(maskOf(c, w, h), w, h); if (!bx) return null;
      const cv = document.createElement("canvas"); cv.width = bx.w; cv.height = bx.h; const y = cv.getContext("2d");
      y.drawImage(c, bx.x, bx.y, bx.w, bx.h, 0, 0, bx.w, bx.h); y.globalCompositeOperation = "source-in"; y.fillStyle = "#000"; y.fillRect(0, 0, bx.w, bx.h);
      return { cv, ratio: bx.w / bx.h };
    })().catch(() => { logoArt = null; return null; }));
  }
  /** Find the official logo by its shape (normalised correlation), anywhere in the top 30% of the page.
      → { x, y, w, h in template px, score 0–1, dark (black logo) or light, stretch (1 = right proportions) } */
  async function findLogo(canvas, U, share = 0.3) {
    const art = await logoArtwork(); if (!art) return null;
    const topH = Math.round(canvas.height * share), scaleW = canvas.width;
    const tplAt = (w, h) => { const c = document.createElement("canvas"); c.width = w; c.height = h; const x = c.getContext("2d", { willReadFrequently: true }); x.imageSmoothingQuality = "high"; x.drawImage(art.cv, 0, 0, w, h);
      const d = x.getImageData(0, 0, w, h).data; const t = new Float32Array(w * h); let m = 0; for (let i = 0; i < t.length; i++) { t[i] = d[i * 4 + 3]; m += t[i]; } m /= t.length; let v = 0; for (let i = 0; i < t.length; i++) { t[i] -= m; v += t[i] * t[i]; } return { t, n: Math.sqrt(v) }; };
    const small = (W) => { const H = Math.round(topH * W / scaleW); const c = document.createElement("canvas"); c.width = W; c.height = H; const x = c.getContext("2d", { willReadFrequently: true }); x.imageSmoothingQuality = "high"; x.drawImage(canvas, 0, 0, scaleW, topH, 0, 0, W, H);
      const g = greyOf({ data: x.getImageData(0, 0, W, H).data, W, H }); const S1 = new Float64Array((W + 1) * (H + 1)), S2 = new Float64Array((W + 1) * (H + 1));
      for (let y = 0; y < H; y++) { let a = 0, b = 0; for (let x2 = 0; x2 < W; x2++) { const v = g[y * W + x2]; a += v; b += v * v; const k = (y + 1) * (W + 1) + x2 + 1; S1[k] = S1[k - W - 1] + a; S2[k] = S2[k - W - 1] + b; } }
      return { g, W, H, S1, S2 }; };
    const at = (I, T, w, h, x, y) => { const q = I.W + 1, a = y * q + x, b = a + w, c = (y + h) * q + x, d = c + w; const n = w * h;
      const s1 = I.S1[d] - I.S1[b] - I.S1[c] + I.S1[a], s2 = I.S2[d] - I.S2[b] - I.S2[c] + I.S2[a]; const v = s2 - s1 * s1 / n; if (v < n * 60) return 0;
      let r = 0; for (let j = 0; j < h; j++) { let p = (y + j) * I.W + x, k = j * w; for (let i = 0; i < w; i++) r += T.t[k++] * I.g[p++]; } return -r / (T.n * Math.sqrt(v)); };   // > 0: the logo is darker than its background
    // 1 · a coarse look at every place and size, 2 · the best places again, larger and in small steps (also for stretching)
    const W1 = 216, I1 = small(W1); const best = [];
    for (let w = Math.round(0.075 * W1); w <= 0.46 * W1; w = Math.max(w + 1, Math.round(w * 1.07))) {
      const h = Math.max(4, Math.round(w / art.ratio)); if (h >= I1.H) break; const T = tplAt(w, h);
      for (let y = 0; y + h <= I1.H; y++) for (let x = 0; x + w <= W1; x++) { const s2 = at(I1, T, w, h, x, y); if (Math.abs(s2) > 0.42) best.push([Math.abs(s2), x / W1, y / W1, w / W1]); }
    }
    best.sort((a, b) => b[0] - a[0]); const seeds = [];
    for (const b of best) { if (!seeds.some((q) => Math.abs(q[1] - b[1]) < 0.02 && Math.abs(q[2] - b[2]) < 0.02 && Math.abs(q[3] / b[3] - 1) < 0.12)) seeds.push(b); if (seeds.length >= 4) break; }
    if (!seeds.length) return null;
    const W2 = 810, I2 = small(W2); let top = null;
    for (const [, sx, sy, sw] of seeds) {
      let cur = { s: 0, x: sx * W2, y: sy * W2, w: sw * W2, k: 1 };
      for (const [dw, dk, dp, st] of [[0.09, 0, 5, 2], [0.03, 0.12, 3, 1], [0.012, 0.03, 2, 1]]) {
        const c0 = cur; const ws = [-1, -0.5, 0, 0.5, 1].map((q) => c0.w * (1 + q * dw)), ks = dk ? [-1, -0.5, 0, 0.5, 1].map((q) => c0.k + q * dk) : [1];
        for (const w0 of ws) for (const k of ks) { const w = Math.round(w0), h = Math.round(w0 / art.ratio * k); if (w < 20 || h < 6 || w > W2 || h > I2.H) continue; const T = tplAt(w, h);
          for (let y = Math.max(0, Math.round(c0.y) - dp); y <= Math.min(I2.H - h, Math.round(c0.y) + dp); y += st) for (let x = Math.max(0, Math.round(c0.x) - dp); x <= Math.min(W2 - w, Math.round(c0.x) + dp); x += st) {
            const s2 = at(I2, T, w, h, x, y); if (Math.abs(s2) > Math.abs(cur.s)) cur = { s: s2, x, y, w, k }; } }
      }
      if (!top || Math.abs(cur.s) > Math.abs(top.s)) top = cur;
    }
    // A weak match can be a logo pulled far out of shape: try flatter and taller copies on the same spot.
    if (Math.abs(top.s) < 0.85) {
      const cy = top.y + top.w / art.ratio * top.k / 2; let alt = { s: 0 };
      for (const [ks, dw, dp, st, near] of [[[0.6, 0.68, 0.76, 0.84, 1.18, 1.3, 1.44], [0.96, 1, 1.04], 4, 2, null], [[-0.04, -0.02, 0, 0.02, 0.04], [0.985, 1, 1.015], 2, 1, true]]) {
        const c0 = near ? alt : { x: top.x, w: top.w, k: 1 }; if (near && !alt.s) break;
        for (const kk of ks) for (const q of dw) { const k = near ? c0.k + kk : kk, w = Math.round(c0.w * q), h = Math.round(w / art.ratio * k); if (w < 20 || h < 6 || w > W2 || h > I2.H) continue; const T = tplAt(w, h), yc = Math.round((near ? c0.cy : cy) - h / 2);
          for (let y = Math.max(0, yc - dp); y <= Math.min(I2.H - h, yc + dp); y += st) for (let x = Math.max(0, Math.round(c0.x) - dp); x <= Math.min(W2 - w, Math.round(c0.x) + dp); x += st) { const s2 = at(I2, T, w, h, x, y); if (Math.abs(s2) > Math.abs(alt.s)) alt = { s: s2, x, y, w, k, cy: y + h / 2 }; } }
      }
      if (Math.abs(alt.s) >= Math.max(0.75, Math.abs(top.s) + 0.08)) top = alt;
    }
    const f = U / W2; return { x: top.x * f, y: top.y * f, w: top.w * f, h: top.w / art.ratio * top.k * f, score: Math.abs(top.s), dark: top.s > 0, stretch: 1 / top.k };
  }
  /** Everything the template fixes, measured on one page: the logo, the website and the strip. Lengths in template px. */
  async function templateLook(canvas, format, texts) {
    const U = PX[format][0]; const k = U / canvas.width; const W = canvas.width, H = canvas.height, HU = H * k;
    const out = { h: Math.round(HU), logo: null, strip: null, url: null, line: null };
    const lg = await findLogo(canvas, U, TPL[format].small ? 1 : 0.3); if (lg && lg.score >= 0.6) out.logo = lg;
    if (!TPL[format].strict) return out;
    // The strip: a solid run in the logo's colour that starts under the logo, in the bottom fifth of the page.
    const y0 = Math.floor(H * 0.8); const d = canvas.getContext("2d", { willReadFrequently: true }).getImageData(0, y0, W, H - y0).data; const L = (x, y) => { const i = ((y - y0) * W + x) * 4; return 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2]; };
    const lx = leftEdge(out.logo, format);
    const runs = (ink) => { const rows = [];
      for (let y = y0; y < H; y++) { let run = 0, s2 = 0, bw = 0, bx = 0; const xm = Math.min(W, Math.round((lx + 460) / k)); for (let x = Math.max(0, Math.round((lx - 30) / k)); x <= xm; x++) { const on = x < xm && ink(L(x, y)); if (on) { if (!run) s2 = x; run++; } else { if (run > bw) { bw = run; bx = s2; } run = 0; } } rows.push([bx * k, bw * k]); }
      const res = []; let i = 0;
      while (i < rows.length) { const [x, w] = rows[i]; if (w < 90 || w > 400 || Math.abs(x - lx) > 25) { i++; continue; }
        let j = i; while (j + 1 < rows.length && Math.abs(rows[j + 1][0] - x) <= 8 && Math.abs(rows[j + 1][1] - w) <= 14) j++;
        const t = (j - i + 1) * k; if (t >= 1.5 && t <= 22) res.push({ x, w: Math.max(...rows.slice(i, j + 1).map((r) => r[1])), t, gap: (rows.length - 1 - j) * k }); i = j + 1; }
      return res; };
    const cand = runs((v) => v < 60).map((r) => Object.assign(r, { dark: true })).concat(runs((v) => v > 215).map((r) => Object.assign(r, { dark: false })));
    const want = cand.filter((r) => !out.logo || r.dark === out.logo.dark || r.gap <= 3);
    // Text underlines and boxes also make short runs: the strip is the lowest one.
    want.sort((a, b) => a.gap - b.gap); if (want.length) out.strip = want[0];
    // The website: from the live text where there is any, otherwise read from the bottom of the picture at three times the size.
    const urlRe = /w{2,3}[.,\s]*r?ecyk[a-z]{1,3}[.,\s]*com/i;
    const live = (texts || []).filter((t) => t.y > 0.5 && urlRe.test(t.str)).sort((a, b) => b.y - a.y)[0];
    if (live) out.url = { x: live.x * U, w: live.w * U, y: (live.y + live.h / 2) * HU, read: true };
    else {
      const cy = Math.round(H - 150 / k), ch = H - cy - Math.round((out.strip && out.strip.gap <= 4 ? out.strip.gap + out.strip.t + 2 : 0) / k);
      const f = Math.min(4, 3 * k > 4 ? 4 : Math.max(1.5, 2.6 * k)); const base = document.createElement("canvas"); base.width = Math.round(W * 0.72 * f); base.height = Math.round(ch * f);
      const bx = base.getContext("2d", { willReadFrequently: true }); bx.imageSmoothingQuality = "high"; bx.drawImage(canvas, 0, cy, W * 0.72, ch, 0, 0, base.width, base.height);
      out.url = { read: false }; const tries = [null, 110, 60, -150];           // as it is, then only dark ink, then only light ink (over photos)
      try {
        for (const th of tries) {
          let c = base; if (th != null) { c = document.createElement("canvas"); c.width = base.width; c.height = base.height; const x = c.getContext("2d"); const im = bx.getImageData(0, 0, c.width, c.height); for (let i = 0; i < im.data.length; i += 4) { const v = 0.299 * im.data[i] + 0.587 * im.data[i + 1] + 0.114 * im.data[i + 2]; const o = (th > 0 ? v < th : v > -th) ? 0 : 255; im.data[i] = im.data[i + 1] = im.data[i + 2] = o; } x.putImageData(im, 0, 0); }
          const r = await readWords(c, 20); const w = r.words.find((q) => urlRe.test(q.str)); out.url.read = true;
          if (w) { out.url = { x: w.x0 / f * k, w: (w.x1 - w.x0) / f * k, y: (cy + (w.y0 + w.y1) / 2 / f) * k, read: true }; break; }
        }
      } catch (e) { out.url = null; }                                            // the text reader didn't load
      if (out.url && out.url.x == null) { const rg = region({ data: bx.getImageData(0, 0, base.width, base.height).data, W: base.width, H: base.height }, 0, 0, 0.5, 1); out.url.plain = !!rg && rg.bgShare > 0.55; }
    }
    // A divider line across the bottom of the page: not part of the template. It sits on the page's own background (a line inside a contact box doesn't count),
    // starts at the left margin and stands alone (the rows of a table don't count).
    const lines = [];
    for (let y = Math.max(y0 + 6, Math.round(H - 210 / k)); y < H - Math.round(14 / k); y++) {
      const o = Math.max(3, Math.round(5 / k)), foot = H - Math.round(16 / k); let run = 0, bestR = 0, st = 0, bs = 0;
      for (let x = 0; x <= W; x++) { const on = x < W && (() => { const v = L(x, y), a = L(x, y - o), b = L(x, Math.min(H - 1, y + o)); return Math.abs(a - b) < 10 && Math.abs(b - L(x, foot)) < 16 && Math.abs(v - a) > 22 && Math.abs(v - b) > 22; })(); if (on) { if (!run) st = x; run++; } else { if (run > bestR) { bestR = run; bs = st; } run = 0; } }
      if (bestR >= 0.5 * W && bs * k <= lx + 40 && !(lines.length && y * k - lines[lines.length - 1].y < 8)) lines.push({ y: y * k, w: bestR * k, x: bs * k });
    }
    if (lines.length === 1) out.line = lines[0];
    return out;
  }
  /** Compare the measurements with the template. → { probs, unsure, centred } */
  function templateVerdict(t, format) {
    const S = TPL[format], U = PX[format][0]; const probs = [], unsure = []; const r = Math.round; const lg = t.logo, near = S.small ? 0.5 : 1, wide = S.small ? 121 : S.strict ? 227 : 323;
    const centred = !!lg && Math.abs(lg.x + lg.w / 2 - U / 2) <= 15 * near;
    if (!lg) probs.push(["we couldn't find our official logo (with “Sustainable Circularity” under it) at the top", `put the official logo at the top left, ${S.margin} px from the left and top edges`]);
    else {
      if (!centred && (lg.x < S.margin - 14 * near || lg.x > S.margin + 22 * near)) probs.push([`the logo is in the wrong place: ${r(lg.x)} px from the left edge instead of ${S.margin} px`, `move the logo to ${S.margin} px from the left edge`]);
      if (lg.y < S.margin - 14 * near || lg.y > S.margin + 30 * near) probs.push([`the logo is ${lg.y > S.margin ? "too low" : "too high"}: ${r(lg.y)} px from the top edge instead of ${S.margin} px`, `move the logo to ${S.margin} px from the top edge`]);
      if (lg.w < S.logoW[0] || lg.w > S.logoW[1]) probs.push([`the logo is too ${lg.w < S.logoW[0] ? "small" : "big"}: ${r(lg.w)} px wide instead of ${wide} px`, `make the logo ${wide} px wide`]);
    }
    if (!S.strict) return { probs, unsure, centred };
    const u = t.url, up = u && u.x != null ? t.h - u.y : null;
    if (!u) unsure.push("we couldn't read the website line, because the text reader didn't load");
    else if (u.x == null) { if (u.plain) probs.push(["our website, www.recykal.com, is missing at the bottom " + (centred ? "centre" : "left"), "add www.recykal.com at the bottom " + (centred ? "centre" : "left, just above the black strip")]); else unsure.push("we couldn't read www.recykal.com at the bottom of the picture"); }
    else {
      if (centred ? Math.abs(u.x + u.w / 2 - U / 2) > 20 : Math.abs(u.x - leftEdge(lg, format)) > 25) probs.push(["www.recykal.com isn't in line with the logo", centred ? "move www.recykal.com to the bottom centre" : "move www.recykal.com to the bottom left, so it starts exactly under the logo"]);
      if ((up < 22 || up > 115)) probs.push([`www.recykal.com is too ${up > 80 ? "high" : "low"}: ${r(up)} px above the bottom edge instead of about 80 px`, `move www.recykal.com ${up > 80 ? "down" : "up"} to about 80 px above the bottom edge`]);
    }
    if (!centred) {
      const s2 = t.strip; let p = null;
      if (!s2) p = [`the ${lg && !lg.dark ? "" : "black "}strip at the bottom left is missing, or has the wrong length or colour`, "put the strip from our template under the website: as wide as the logo, 10 px thick, touching the bottom edge"];
      else if (s2.gap > 4) p = [`the black strip is ${r(s2.gap)} px above the bottom edge. It should touch the edge`, "move the black strip down until it touches the bottom edge"];
      if (p) { if (s2 || !lg || lg.dark) probs.push(p); else unsure.push(p[0]); }
      if (s2) {
        if (lg && lg.w >= S.logoW[0] && lg.w <= S.logoW[1] && Math.abs(s2.w / lg.w - 1) > 0.2) probs.push([`the black strip is too ${s2.w > lg.w ? "long" : "short"}. It should be as wide as the logo`, "make the black strip exactly as wide as the logo"]);
        if (s2.gap > 4 && s2.t < 6.5) probs.push(["the black strip is too thin", "make the black strip 10 px thick"]);
      }
    }
    if (t.line) probs.push(["there's an extra line across the page, above the website", "delete the extra line above the website"]);
    return { probs, unsure, centred };
  }

  // ---------- reading the file into one page model ----------
  // page: { n, texts:[{str, x, y, w, h, size (share of page height), font, weight, colour, caps, underline, outline, shadow, title, footer}],
  //         images:[{x, y, w, h, pxW, pxH, distort, rot}], fills:[{hex, area, text}], gradients:[{stops}], bg, px, colours, raster }
  async function readImage(file, format) {
    const bmp = await createImageBitmap(file);
    const px = pixelsOf(bmp, bmp.width, bmp.height, 1200);
    // A sharp copy (up to 2000 px) for reading the text and comparing letter shapes with Poppins.
    const k = format === "email" ? Math.min(2, 1300 / bmp.width) : Math.min(1, 2000 / Math.max(bmp.width, bmp.height)); const cv = document.createElement("canvas"); cv.width = Math.round(bmp.width * k); cv.height = Math.round(bmp.height * k);
    const cx = cv.getContext("2d", { willReadFrequently: true }); cx.fillStyle = "#FFFFFF"; cx.fillRect(0, 0, cv.width, cv.height); cx.drawImage(bmp, 0, 0, cv.width, cv.height);
    const page = { n: 1, texts: [], images: [], fills: [], gradients: [], px, colours: flatColours(px, "page 1"), raster: 1, canvas: cv };
    const out = { kind: "image", w: bmp.width, h: bmp.height, pages: [page], textKnown: false, styleKnown: false, notes: [] };
    if (DIGITAL.includes(format) && fits(bmp.width / bmp.height, format)) page.tpl = await templateLook(cv, format);
    page.headInk = headlineInk(cv);
    bmp.close && bmp.close(); return out;
  }

  async function readPdf(file, onStage, format) {
    let L; try { L = await pdfjs(); } catch (e) { throw new Error("Couldn't load the PDF reader. Check your internet connection and try again, or upload a PNG export."); }
    const doc = await L.getDocument({ data: new Uint8Array(await file.arrayBuffer()), isEvalSupported: false }).promise;
    const O = L.OPS; const N = Math.min(doc.numPages, 40);
    const out = { kind: "pdf", w: 0, h: 0, pages: [], textKnown: true, styleKnown: true, notes: [], total: doc.numPages };
    if (doc.numPages > N) out.notes.push(`Only the first ${N} of ${doc.numPages} pages were checked.`);
    for (let p = 1; p <= N; p++) {
      onStage && onStage(`Reading page ${p} of ${N}`);
      const page = await doc.getPage(p); const vp = page.getViewport({ scale: 1 }); const W = vp.width, H = vp.height;
      if (p === 1) { out.w = W; out.h = H; }
      const pg = { n: p, texts: [], images: [], fills: [], gradients: [], outlineText: 0, raster: 0 };
      // Drawing operations: colours with their area, gradients, pictures with their placement, outlined text.
      const ops = await page.getOperatorList();
      const view = page.view; const pw = view[2] - view[0], ph = view[3] - view[1];
      let ctm = [1, 0, 0, 1, 0, 0]; const stack = []; let fill = "#000000"; let box = null; const fillArea = {}, textColour = {}; let linkText = 0;
      let ink = { mode: 0, fill: "#000000", line: "#000000" }; const inks = [];   // how text is drawn right now, for spotting outlined text
      const mul = (m, n) => [m[0] * n[0] + m[2] * n[1], m[1] * n[0] + m[3] * n[1], m[0] * n[2] + m[2] * n[3], m[1] * n[2] + m[3] * n[3], m[0] * n[4] + m[2] * n[5] + m[4], m[1] * n[4] + m[3] * n[5] + m[5]];
      const pt = (m, x, y) => [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]];
      const hexOf = (a) => typeof a[0] === "string" ? a[0].toUpperCase() : toHex(a[0], a[1], a[2]);
      const stopsOf = (ir) => Array.isArray(ir) && (ir[0] === "RadialAxial" || ir[0] === "Mesh") ? (Array.isArray(ir[3]) ? ir[3].map((s) => String(s[1]).toUpperCase()).filter((s) => /^#[0-9A-F]{6}$/.test(s)) : []) : null;
      for (let k = 0; k < ops.fnArray.length; k++) {
        const fn = ops.fnArray[k], a = ops.argsArray[k];
        if (fn === O.save) { stack.push(ctm); inks.push(Object.assign({}, ink)); }
        else if (fn === O.restore) { ctm = stack.pop() || ctm; ink = inks.pop() || ink; }
        else if (fn === O.transform) ctm = mul(ctm, a);
        else if (fn === O.paintFormXObjectBegin) { stack.push(ctm); if (a && a[0]) ctm = mul(ctm, a[0]); }
        else if (fn === O.paintFormXObjectEnd) ctm = stack.pop() || ctm;
        else if (fn === O.setFillRGBColor) fill = ink.fill = hexOf(a);
        else if (fn === O.setStrokeRGBColor) ink.line = hexOf(a);
        else if ((fn === O.setFillColorN || fn === O.setStrokeColorN) && a) { const s = stopsOf(a); if (s) pg.gradients.push({ stops: s }); }
        else if (fn === O.shadingFill && a) { const s = stopsOf(a[0]); if (s) pg.gradients.push({ stops: s }); }
        else if (fn === O.constructPath) box = a && a[2] ? a[2] : null;
        else if ((fn === O.fill || fn === O.eoFill || fn === O.fillStroke || fn === O.eoFillStroke || fn === O.closeFillStroke || fn === O.closeEOFillStroke) && box) {
          const c = [pt(ctm, box[0], box[1]), pt(ctm, box[2], box[1]), pt(ctm, box[2], box[3]), pt(ctm, box[0], box[3])];
          const xs = c.map((q) => q[0]), ys = c.map((q) => q[1]);
          const area = Math.max(0, Math.min(1, ((Math.min(Math.max(...xs), view[2]) - Math.max(Math.min(...xs), view[0])) * (Math.min(Math.max(...ys), view[3]) - Math.max(Math.min(...ys), view[1]))) / (pw * ph)));
          fillArea[fill] = (fillArea[fill] || 0) + area; box = null;
        }
        else if (fn === O.setTextRenderingMode && a) ink.mode = a[0];
        else if ((fn === O.showText || fn === O.showSpacedText) && a && a[0] && a[0].filter) {
          const str = a[0].filter((g) => g && g.unicode).map((g) => g.unicode).join("");
          // Outline only, or an outline in another colour. An outline in the text's own colour just makes a missing bold letter (the ₂ in CO₂) look bold.
          if (str.trim() && (ink.mode === 1 || ink.mode === 5 || ((ink.mode === 2 || ink.mode === 6) && ink.line !== ink.fill))) pg.outlineText++;
          if (/www\.|@|https?:/i.test(str)) linkText++;                 // hyperlinks keep the app's link colour; not a design colour
          else { const n = str.replace(/\s/g, "").length; textColour[fill] = (textColour[fill] || 0) + n; }
        }
        else if (fn === O.beginGroup) { stack.push(ctm); if (a && a[0] && a[0].matrix) ctm = mul(ctm, a[0].matrix); }
        else if (fn === O.endGroup) ctm = stack.pop() || ctm;
        else if (fn === O.paintImageXObject || fn === O.paintInlineImageXObject) {
          const iw = fn === O.paintImageXObject ? a[1] : a[0] && a[0].width, ih = fn === O.paintImageXObject ? a[2] : a[0] && a[0].height;
          const dw = Math.hypot(ctm[0], ctm[1]), dh = Math.hypot(ctm[2], ctm[3]); if (!iw || !ih || !dw || !dh) continue;
          const o = pt(ctm, 0, 0), q = pt(ctm, 1, 1);
          pg.images.push({ x: (Math.min(o[0], q[0]) - view[0]) / pw, y: 1 - (Math.max(o[1], q[1]) - view[1]) / ph, w: dw / pw, h: dh / ph, pxW: iw, pxH: ih,
            distort: Math.abs((iw / ih) / (dw / dh) - 1), rot: Math.abs(ctm[1]) > 0.01 * dw || Math.abs(ctm[2]) > 0.01 * dh });
        }
      }
      Object.keys(fillArea).forEach((hx) => { if (fillArea[hx] >= 0.002) pg.fills.push({ hex: hx, area: fillArea[hx] }); });
      Object.keys(textColour).forEach((hx) => { if (textColour[hx] >= 8) pg.fills.push({ hex: hx, area: 0, text: textColour[hx] }); });
      // Only pictures that show on the page (decks keep the uncropped original far off the slide).
      pg.images = pg.images.filter((im) => im.x < 1 && im.x + im.w > 0 && im.y < 1 && im.y + im.h > 0).map((im) => Object.assign(im, { vis: Math.max(0, Math.min(1, im.x + im.w) - Math.max(0, im.x)) * Math.max(0, Math.min(1, im.y + im.h) - Math.max(0, im.y)) }));
      pg.raster = Math.min(1, pg.images.reduce((s, im) => s + im.vis, 0));
      // Text layer: every run with its font, size and position.
      const tc = await page.getTextContent();
      tc.items.forEach((it) => {
        if (!it.str || !it.str.trim()) return;
        const t = it.transform; const size = Math.hypot(t[2], t[3]) || it.height || 0; const hgt = it.height || size;
        const r = vp.convertToViewportRectangle([t[4], t[5] - size * 0.22, t[4] + (it.width || 0), t[5] + hgt * 0.95]);
        const x = Math.min(r[0], r[2]) / W, y = Math.min(r[1], r[3]) / H, w = Math.abs(r[2] - r[0]) / W, h = Math.abs(r[3] - r[1]) / H;
        let font = ""; try { if (page.commonObjs.has(it.fontName)) font = cleanFont(page.commonObjs.get(it.fontName).name); } catch (e) {}
        if (!font && tc.styles[it.fontName]) font = cleanFont(tc.styles[it.fontName].fontFamily);
        pg.texts.push({ str: it.str, eol: !!it.hasEOL, x, y, w, h, size: size / ph, font, weight: weightOf(font), footer: FOOTER.test(it.str) || (y > 0.9 && /^\s*\d{1,3}\s*$/.test(it.str)) });
      });
      // Render the page for the pixel checks: text contrast at full size, then colours and corners on a smaller copy.
      {
        const sc = Math.min(3, 1400 / Math.max(W, H)); const v2 = page.getViewport({ scale: sc });
        const cv = document.createElement("canvas"); cv.width = Math.round(v2.width); cv.height = Math.round(v2.height);
        const ctx = cv.getContext("2d", { willReadFrequently: true }); ctx.fillStyle = "#FFFFFF"; ctx.fillRect(0, 0, cv.width, cv.height);
        await page.render({ canvasContext: ctx, viewport: v2 }).promise;
        if (DIGITAL.includes(format) && p <= 12 && fits(W / H, format)) pg.tpl = await templateLook(cv, format, pg.texts);
        const full = { data: ctx.getImageData(0, 0, cv.width, cv.height).data, W: cv.width, H: cv.height };
        if (pg.texts.reduce((n2, t) => n2 + t.str.replace(/\s/g, "").length, 0) < 25) pg.canvas = cv;   // little or no live text (a flattened export): read it from the picture
        pg.texts.forEach((t) => {
          if (t.footer || t.h < 0.012 || t.str.replace(/\W/g, "").length < 3) return;
          const rg = region(full, t.x, t.y, t.x + t.w, t.y + t.h); if (!rg || rg.bgShare < 0.35 || rg.content < 0.03) return;
          t.fg = rg.inkColour(); t.bg = rg.bg;
        });
        const sm = document.createElement("canvas"); const k = 800 / Math.max(cv.width, cv.height); sm.width = Math.round(cv.width * k); sm.height = Math.round(cv.height * k);
        const sctx = sm.getContext("2d", { willReadFrequently: true }); sctx.drawImage(cv, 0, 0, sm.width, sm.height);
        pg.px = { data: sctx.getImageData(0, 0, sm.width, sm.height).data, W: sm.width, H: sm.height };
        // Colours inside photos aren't design colours; a page that is one flattened picture is measured as a whole.
        const photos = pg.images.filter((im) => im.vis >= 0.01 && im.vis < 0.85);
        pg.colours = flatColours(pg.px, "page " + p, photos);
        cv.width = cv.height = 0;
      }
      out.pages.push(pg);
      page.cleanup && page.cleanup();
    }
    return out;
  }

  // PowerPoint: the slide XML, with theme colours and fonts, layouts and masters resolved.
  async function readPptx(file, onStage) {
    let Z; try { Z = await jszip(); } catch (e) { throw new Error("Couldn't load the PowerPoint reader. Check your internet connection and try again, or export the deck as PDF."); }
    let zip; try { zip = await Z.loadAsync(await file.arrayBuffer()); } catch (e) { throw new Error("This doesn't look like a PowerPoint (.pptx) file. Save it as .pptx or export it as PDF."); }
    const parser = new DOMParser(); const cache = {};
    const xml = async (path) => { if (path in cache) return cache[path]; const f = zip.file(path); cache[path] = f ? parser.parseFromString(await f.async("string"), "application/xml") : null; return cache[path]; };
    const kids = (el, name) => el ? [...el.children].filter((c) => c.localName === name) : [];
    const kid = (el, name) => kids(el, name)[0] || null;
    const path = (el, ...names) => names.reduce((e, n) => kid(e, n), el);
    const desc = (el, name) => el ? [...el.getElementsByTagNameNS("*", name)] : [];
    const resolve = (base, target) => { const parts = base.split("/").slice(0, -1); target.split("/").forEach((s) => { if (s === "..") parts.pop(); else if (s !== ".") parts.push(s); }); return parts.join("/"); };
    const rels = async (p) => { const d = await xml(p.replace(/([^/]+)$/, "_rels/$1.rels")); const m = {}; desc(d, "Relationship").forEach((r) => { m[r.getAttribute("Id")] = { target: r.getAttribute("TargetMode") === "External" ? null : resolve(p, r.getAttribute("Target")), type: r.getAttribute("Type") || "" }; }); return m; };
    const rid = (el, name) => el && (el.getAttribute("r:" + name) || el.getAttributeNS("http://schemas.openxmlformats.org/officeDocument/2006/relationships", name));

    const pres = await xml("ppt/presentation.xml"); if (!pres) throw new Error("This PowerPoint file has no slides.");
    const sz = desc(pres, "sldSz")[0]; const CX = Number(sz.getAttribute("cx")), CY = Number(sz.getAttribute("cy"));
    const presRels = await rels("ppt/presentation.xml");
    const slidePaths = desc(pres, "sldId").map((s) => presRels[rid(s, "id")]).filter((x) => x && x.target).map((x) => x.target);
    const out = { kind: "pptx", w: CX, h: CY, pages: [], textKnown: true, styleKnown: true, notes: [], total: slidePaths.length };
    const bitmaps = {};
    const imageSize = async (p) => {
      if (p in bitmaps) return bitmaps[p];
      bitmaps[p] = null; const f = zip.file(p);
      if (f && /\.(png|jpe?g|gif|webp|bmp)$/i.test(p)) { try { const b = await createImageBitmap(await f.async("blob")); bitmaps[p] = [b.width, b.height];
        if (Math.abs(b.width / b.height / (CX / CY) - 1) < 0.05) { const c = document.createElement("canvas"); c.width = 480; c.height = Math.round(480 * CY / CX); const x = c.getContext("2d", { willReadFrequently: true }); x.drawImage(b, 0, 0, c.width, c.height); bitmaps[p].push({ data: x.getImageData(0, 0, c.width, c.height).data, W: c.width, H: c.height }); }   // slide-shaped: it may be a slide's whole background
        b.close && b.close(); } catch (e) {} }
      return bitmaps[p];
    };

    // Theme colours and fonts, per master.
    const masters = {};
    async function master(p) {
      if (masters[p]) return masters[p];
      const d = await xml(p); const r = await rels(p);
      const themeP = Object.values(r).find((x) => /\/theme$/.test(x.type)); const th = themeP ? await xml(themeP.target) : null;
      const scheme = {}; const cs = desc(th, "clrScheme")[0];
      if (cs) [...cs.children].forEach((c) => { const v = c.firstElementChild; if (v) scheme[c.localName] = (v.localName === "sysClr" ? v.getAttribute("lastClr") || (v.getAttribute("val") === "window" ? "FFFFFF" : "000000") : v.getAttribute("val") || "000000").toUpperCase(); });
      const map = {}; const cm = desc(d, "clrMap")[0]; if (cm) [...cm.attributes].forEach((a) => { map[a.name] = a.value; });
      const major = (desc(desc(th, "majorFont")[0], "latin")[0] || { getAttribute: () => "" }).getAttribute("typeface") || "";
      const minor = (desc(desc(th, "minorFont")[0], "latin")[0] || { getAttribute: () => "" }).getAttribute("typeface") || "";
      const tx = path(d && d.documentElement, "txStyles");
      const style = (n) => defaults(path(kid(tx, n), "lvl1pPr", "defRPr"));
      return (masters[p] = { d, p, scheme, map, major, minor, styles: { title: style("titleStyle"), body: style("bodyStyle"), other: style("otherStyle") } });
    }
    const PRESET = { black: "000000", white: "FFFFFF", red: "FF0000", green: "008000", blue: "0000FF", yellow: "FFFF00", gray: "808080", grey: "808080" };
    function colour(fillEl, M) {                                       // a solidFill (or gs) element → {hex, alpha}
      if (!fillEl) return null;
      const c = fillEl.firstElementChild ? [...fillEl.children].find((x) => /^(srgbClr|schemeClr|sysClr|prstClr|scrgbClr)$/.test(x.localName)) : null; if (!c) return null;
      let hex;
      if (c.localName === "srgbClr") hex = c.getAttribute("val");
      else if (c.localName === "sysClr") hex = c.getAttribute("lastClr") || (c.getAttribute("val") === "window" ? "FFFFFF" : "000000");
      else if (c.localName === "prstClr") hex = PRESET[c.getAttribute("val")] || "000000";
      else if (c.localName === "scrgbClr") hex = toHex(...["r", "g", "b"].map((k) => 255 * Math.pow(Number(c.getAttribute(k)) / 100000, 1 / 2.2))).slice(1);
      else { let v = c.getAttribute("val"); if (v === "phClr") v = "tx1"; v = (M.map[v] || v); v = { bg1: "lt1", tx1: "dk1", bg2: "lt2", tx2: "dk2" }[v] || v; hex = M.scheme[v] || "000000"; }
      let [r, g, b] = rgb("#" + hex); let alpha = 1;
      // lumMod/lumOff in HSL, tint and shade towards white or black: what PowerPoint shows for theme colour variations.
      let hsl = null; const toHsl = () => { const R = r / 255, G = g / 255, B = b / 255, mx = Math.max(R, G, B), mn = Math.min(R, G, B); let h = 0, s = 0; const l = (mx + mn) / 2; if (mx !== mn) { const d = mx - mn; s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn); h = mx === R ? (G - B) / d + (G < B ? 6 : 0) : mx === G ? (B - R) / d + 2 : (R - G) / d + 4; h /= 6; } return [h, s, l]; };
      const fromHsl = ([h, s, l]) => { if (!s) { r = g = b = l * 255; return; } const q = l < 0.5 ? l * (1 + s) : l + s - l * s, p2 = 2 * l - q; const f = (t) => { t = (t + 1) % 1; return t < 1 / 6 ? p2 + (q - p2) * 6 * t : t < 1 / 2 ? q : t < 2 / 3 ? p2 + (q - p2) * (2 / 3 - t) * 6 : p2; }; r = f(h + 1 / 3) * 255; g = f(h) * 255; b = f(h - 1 / 3) * 255; };
      [...c.children].forEach((m) => {
        const v = Number(m.getAttribute("val")) / 100000;
        if (m.localName === "lumMod") { hsl = toHsl(); hsl[2] *= v; fromHsl(hsl); }
        else if (m.localName === "lumOff") { hsl = toHsl(); hsl[2] = Math.min(1, hsl[2] + v); fromHsl(hsl); }
        else if (m.localName === "tint") { r = 255 - (255 - r) * v; g = 255 - (255 - g) * v; b = 255 - (255 - b) * v; }
        else if (m.localName === "shade") { r *= v; g *= v; b *= v; }
        else if (m.localName === "alpha") alpha = v;
      });
      return { hex: toHex(r, g, b), alpha };
    }
    function defaults(rPr) {                                            // text defaults from a defRPr/rPr element
      if (!rPr) return {};
      const o = {}; const latin = kid(rPr, "latin"); if (latin && latin.getAttribute("typeface")) o.font = latin.getAttribute("typeface");
      if (rPr.getAttribute("sz")) o.sz = Number(rPr.getAttribute("sz")) / 100;
      if (rPr.getAttribute("b") != null) o.b = rPr.getAttribute("b") === "1" || rPr.getAttribute("b") === "true";
      const sf = kid(rPr, "solidFill"); if (sf) o.fill = sf;
      return o;
    }
    const fontName = (f, M) => f === "+mj-lt" || f === "+mj-ea" ? M.major : f === "+mn-lt" || f === "+mn-ea" ? M.minor : f;

    // Placeholders of a layout and its master, for position and style inheritance.
    function placeholders(d) {
      const list = [];
      desc(d, "sp").forEach((sp) => { const ph = desc(path(sp, "nvSpPr", "nvPr"), "ph")[0]; if (!ph) return; list.push({ type: ph.getAttribute("type") || "body", idx: ph.getAttribute("idx"), xfrm: path(sp, "spPr", "xfrm"), lst: defaults(path(sp, "txBody", "lstStyle", "lvl1pPr", "defRPr")) }); });
      return list;
    }
    const findPh = (lists, type, idx) => { for (const l of lists) { const hit = l.find((x) => idx != null && x.idx === idx) || l.find((x) => x.type === type || (type === "ctrTitle" && x.type === "title") || (type === "subTitle" && x.type === "body")); if (hit) return hit; } return null; };
    const rect = (xfrm, T) => { if (!xfrm) return null; const off = kid(xfrm, "off"), ext = kid(xfrm, "ext"); if (!off || !ext) return null; return T(Number(off.getAttribute("x")), Number(off.getAttribute("y")), Number(ext.getAttribute("cx")), Number(ext.getAttribute("cy"))); };
    const ID = (x, y, w, h) => ({ x, y, w, h });

    let paraN = 0;
    async function walk(d, partPath, M, phLists, inherited, pg) {
      const r = await rels(partPath);
      const visit = async (parent, T) => {
        for (const el of [...parent.children]) {
          const ln = el.localName;
          if (ln === "grpSp") {
            const x = path(el, "grpSpPr", "xfrm"); let T2 = T;
            if (x && kid(x, "off") && kid(x, "chOff")) {
              const o = kid(x, "off"), e = kid(x, "ext"), co = kid(x, "chOff"), ce = kid(x, "chExt");
              const ox = +o.getAttribute("x"), oy = +o.getAttribute("y"), sx = (+e.getAttribute("cx")) / Math.max(1, +ce.getAttribute("cx")), sy = (+e.getAttribute("cy")) / Math.max(1, +ce.getAttribute("cy")), cx = +co.getAttribute("x"), cy = +co.getAttribute("y");
              T2 = (a, b, w, h) => T(ox + (a - cx) * sx, oy + (b - cy) * sy, w * sx, h * sy);
            }
            await visit(el, T2); continue;
          }
          if (ln === "sp" || ln === "cxnSp") {
            const ph = desc(path(el, ln === "sp" ? "nvSpPr" : "nvCxnSpPr", "nvPr"), "ph")[0];
            if (ph && inherited) continue;                             // layout/master placeholders are prompts, not content
            const type = ph ? ph.getAttribute("type") || "body" : null; const php = ph ? findPh(phLists, type, ph.getAttribute("idx")) : null;
            const spPr = kid(el, "spPr"); let box = rect(kid(spPr, "xfrm"), T) || (php && rect(php.xfrm, ID)); if (!box) box = { x: 0, y: 0, w: 0, h: 0 };
            const b = { x: box.x / CX, y: box.y / CY, w: box.w / CX, h: box.h / CY };
            let shapeFill = null;
            const sf = kid(spPr, "solidFill"), gf = kid(spPr, "gradFill"), nf = kid(spPr, "noFill"), bf = kid(spPr, "blipFill");
            const styleFill = path(el, "style", "fillRef");
            if (sf) shapeFill = colour(sf, M);
            else if (gf) pg.gradients.push({ stops: desc(gf, "gs").map((gs) => (colour(gs, M) || {}).hex).filter(Boolean), where: b });
            else if (!nf && !bf && styleFill && Number(styleFill.getAttribute("idx")) > 0 && ln === "sp") shapeFill = colour(styleFill, M);
            if (shapeFill && shapeFill.alpha >= 0.5) { const wef = shapeFill.hex.toUpperCase() === TEMPLATE_BOX && /world\s*economic\s*forum/i.test(desc(el, "t").map((x) => x.textContent).join(" ")); pg.fills.push({ hex: shapeFill.hex, area: wef ? 0 : Math.min(1, b.w * b.h), box: b }); }
            const lnFill = path(spPr, "ln", "solidFill"); if (lnFill) { const c = colour(lnFill, M); if (c && c.alpha >= 0.5 && c.hex.toUpperCase() !== TEMPLATE_RING) pg.fills.push({ hex: c.hex, area: 0.001, line: 1 }); }
            if (bf) pg.images.push(Object.assign({ embed: rid(desc(bf, "blip")[0], "embed"), rels: r, xfrm: kid(spPr, "xfrm") }, b));
            const tb = kid(el, "txBody"); if (!tb) continue; paraN++;
            const isTitle = type === "title" || type === "ctrTitle";
            const ms = isTitle ? M.styles.title : ph ? M.styles.body : M.styles.other;
            const lst = defaults(path(tb, "lstStyle", "lvl1pPr", "defRPr"));
            const fontRef = path(el, "style", "fontRef");
            const base = Object.assign({}, ms, php ? php.lst : {}, lst);
            const baseFill = base.fill ? colour(base.fill, M) : fontRef ? colour(fontRef, M) : { hex: "#" + (M.scheme[M.map.tx1 || "dk1"] || "000000"), alpha: 1 };
            kids(tb, "p").forEach((p, pi) => {
              const pDef = defaults(path(p, "pPr", "defRPr"));
              [...p.children].filter((x) => x.localName === "r" || x.localName === "fld").forEach((run) => {
                const t = plainLetters((kid(run, "t") || {}).textContent); if (!t.trim()) return;
                const rPr = kid(run, "rPr"); const own = defaults(rPr); const st = Object.assign({}, base, pDef, own);
                const font = fontName(st.font || (isTitle ? "+mj-lt" : "+mn-lt"), M);
                const link = !!(rPr && kid(rPr, "hlinkClick") && own.fill && desc(own.fill, "schemeClr").some((x) => x.getAttribute("val") === "hlink"));   // PowerPoint picks the colour of a link itself
                const fill = link ? null : own.fill ? colour(own.fill, M) : pDef.fill ? colour(pDef.fill, M) : baseFill;
                if (fill && fill.alpha >= 0.5) pg.fills.push({ hex: fill.hex, area: 0, text: t.replace(/\s/g, "").length });
                pg.texts.push({ str: t, para: partPath + ":" + paraN + ":" + pi, x: b.x, y: b.y, w: b.w, h: b.h, size: (st.sz || (isTitle ? 44 : 18)) / (CY / 12700), pt: st.sz || (isTitle ? 44 : 18), font, weight: weightOf(font, st.b), colour: fill && fill.hex,
                  caps: rPr && rPr.getAttribute("cap") === "all", underline: !!(rPr && rPr.getAttribute("u") && rPr.getAttribute("u") !== "none" && !kid(rPr, "hlinkClick")),
                  outline: !!(rPr && kid(rPr, "ln") && !kid(kid(rPr, "ln"), "noFill")), shadow: !!(rPr && desc(kid(rPr, "effectLst"), "outerShdw").length),
                  title: isTitle, inherited, footer: type === "ftr" || type === "sldNum" || type === "dt" || FOOTER.test(t), behind: shapeFill && shapeFill.alpha >= 0.9 ? shapeFill.hex : null });
              });
            });
            continue;
          }
          if (ln === "pic") {
            const spPr = kid(el, "spPr"); const box = rect(kid(spPr, "xfrm"), T); if (!box) continue;
            const blip = desc(kid(el, "blipFill"), "blip")[0]; const src = desc(kid(el, "blipFill"), "srcRect")[0];
            const x = kid(spPr, "xfrm");
            pg.images.push({ x: box.x / CX, y: box.y / CY, w: box.w / CX, h: box.h / CY, embed: rid(blip, "embed"), rels: r, crop: src ? ["l", "t", "r", "b"].map((k) => Number(src.getAttribute(k) || 0) / 100000) : [0, 0, 0, 0],
              rot: !!(x && Number(x.getAttribute("rot") || 0) % 21600000), flip: !!(x && (x.getAttribute("flipH") === "1" || x.getAttribute("flipV") === "1")), inherited });
            continue;
          }
          if (ln === "graphicFrame") {
            const box = rect(kid(el, "xfrm"), T) || { x: 0, y: 0, w: 0, h: 0 };
            const tbl = desc(el, "tbl")[0];
            const cells = tbl ? desc(tbl, "tc") : [], styled = !!(tbl && desc(tbl, "tableStyleId").length);
            if (tbl) cells.forEach((tc) => { const own0 = kid(kid(tc, "tcPr"), "solidFill"), cf = own0 ? colour(own0, M) : null, cell = cf && cf.alpha >= 0.5 ? cf.hex : null, clear = !!kid(kid(tc, "tcPr"), "noFill");
              if (cell) pg.fills.push({ hex: cell, area: Math.min(1, (box.w / CX) * (box.h / CY)) / Math.max(1, cells.length) });
              desc(tc, "r").forEach((run) => {
              const t = plainLetters((kid(run, "t") || {}).textContent); if (!t.trim()) return; const own = defaults(kid(run, "rPr")); const font = fontName(own.font || M.styles.other.font || "+mn-lt", M);
              const c = own.fill ? colour(own.fill, M) : null;
              pg.texts.push({ str: t, x: box.x / CX, y: box.y / CY, w: box.w / CX, h: box.h / CY, size: (own.sz || 14) / (CY / 12700), pt: own.sz || 14, font, weight: weightOf(font, own.b), colour: cell || clear || !styled ? c && c.hex : null, behind: cell, inherited, table: 1 });   // a cell coloured by the table style alone: we can't tell, so we don't guess
            }); });
            else if (desc(el, "chart").length) pg.charts = (pg.charts || 0) + 1;
          }
        }
      };
      const tree = desc(d, "spTree")[0]; if (tree) await visit(tree, ID);
    }
    function background(d, M) {
      const bg = desc(d, "bg")[0]; if (!bg) return undefined;
      const pr = kid(bg, "bgPr"), ref = kid(bg, "bgRef");
      if (pr) { const sf = kid(pr, "solidFill"); if (sf) return { hex: colour(sf, M).hex }; if (kid(pr, "gradFill")) return { gradient: desc(kid(pr, "gradFill"), "gs").map((gs) => colour(gs, M).hex) }; if (kid(pr, "blipFill")) return { picture: 1 }; }
      if (ref) { const c = colour(ref, M); if (c) return { hex: c.hex }; }
      return undefined;
    }

    for (let i = 0; i < slidePaths.length && i < 80; i++) {
      onStage && onStage(`Reading slide ${i + 1} of ${slidePaths.length}`);
      const sp = slidePaths[i]; const d = await xml(sp); if (!d) continue;
      if (d.documentElement.getAttribute("show") === "0") { out.notes.push(`Slide ${i + 1} is hidden and wasn't checked.`); continue; }
      const sr = await rels(sp); const layoutP = Object.values(sr).find((x) => /\/slideLayout$/.test(x.type));
      const ld = layoutP ? await xml(layoutP.target) : null; const lr = layoutP ? await rels(layoutP.target) : {};
      const masterP = Object.values(lr).find((x) => /\/slideMaster$/.test(x.type)); const M = await master(masterP ? masterP.target : "");
      const pg = { n: out.pages.length + 1, slide: i + 1, texts: [], images: [], fills: [], gradients: [], raster: 0 };
      const phLists = [placeholders(ld), placeholders(M.d)];
      await walk(d, sp, M, phLists, false, pg);
      if (ld && d.documentElement.getAttribute("showMasterSp") !== "0") { await walk(ld, layoutP.target, M, [], true, pg); if (ld.documentElement.getAttribute("showMasterSp") !== "0" && M.d) await walk(M.d, M.p, M, [], true, pg); }
      const bg = background(d, M) || background(ld, M) || background(M.d, M) || { hex: "#FFFFFF" };
      pg.bg = bg.hex ? bg.hex.toUpperCase() : null; pg.bgPicture = !!bg.picture;
      if (bg.gradient) pg.gradients.push({ stops: bg.gradient, where: { x: 0, y: 0, w: 1, h: 1 } });
      if (pg.bg) pg.fills.push({ hex: pg.bg, area: 1, bg: 1 });
      for (const im of pg.images) {
        const target = im.rels && im.rels[im.embed] && im.rels[im.embed].target; im.file = target || ""; delete im.rels;
        const s = target ? await imageSize(target) : null;
        if (s) { const c = im.crop || [0, 0, 0, 0]; const cw = s[0] * (1 - c[0] - c[2]), ch = s[1] * (1 - c[1] - c[3]); im.pxW = cw; im.pxH = ch; if (s[2] && im.w >= 0.97 && im.h >= 0.97 && !c.some((v) => v > 0.02)) pg.backPx = s[2]; if (im.w > 0 && im.h > 0) im.distort = Math.abs((cw / ch) / ((im.w * CX) / (im.h * CY)) - 1); }
      }
      pg.raster = Math.min(1, pg.images.reduce((s, im) => s + Math.min(1, im.w * im.h), 0) + (pg.bgPicture ? 1 : 0));
      out.pages.push(pg);
    }
    if (slidePaths.length > 80) out.notes.push(`Only the first 80 of ${slidePaths.length} slides were checked.`);
    return out;
  }

  // Word (.docx): styles resolved the way Word does (document defaults → paragraph style → character style → the run itself).
  async function readDocx(file, onStage) {
    let Z; try { Z = await jszip(); } catch (e) { throw new Error("Couldn't load the Word reader. Check your internet connection and try again, or upload a PDF export."); }
    onStage && onStage("Reading the Word document");
    const zip = await Z.loadAsync(file);
    const xmlOf = async (p) => { const f = zip.file(p); return f ? new DOMParser().parseFromString(await f.async("string"), "application/xml") : null; };
    const main = await xmlOf("word/document.xml");
    if (!main) throw new Error("This Word file couldn't be read. Save it again as .docx, or download it as PDF and upload that.");
    const styles = await xmlOf("word/styles.xml"), theme = await xmlOf("word/theme/theme1.xml");
    const A = "http://schemas.openxmlformats.org/drawingml/2006/main";
    const themeFont = (kind) => { const f = theme && theme.getElementsByTagNameNS(A, kind)[0]; const l = f && f.getElementsByTagNameNS(A, "latin")[0]; return l ? l.getAttribute("typeface") : null; };
    const minor = themeFont("minorFont") || "Calibri", major = themeFont("majorFont") || minor;
    const kids = (el, name) => el ? [...el.childNodes].filter((n) => n.localName === name) : [];
    const kid = (el, name) => kids(el, name)[0] || null;
    const att = (el, name) => { if (!el) return null; for (const a of el.attributes) if (a.localName === name) return a.value; return null; };
    const on = (el) => !!el && !/^(0|false|off)$/i.test(att(el, "val") || "");
    const rpr = (r) => { const o = {}; if (!r) return o;
      const f = kid(r, "rFonts"); if (f) { const th = att(f, "asciiTheme") || att(f, "hAnsiTheme"); o.font = att(f, "ascii") || att(f, "hAnsi") || (th ? (/major/i.test(th) ? major : minor) : undefined); if (!o.font) delete o.font; }
      const sz = kid(r, "sz"); if (sz && att(sz, "val")) o.sz = Number(att(sz, "val")) / 2;
      const b = kid(r, "b"); if (b) o.b = on(b);
      const c = kid(r, "color"); if (c && att(c, "val") && att(c, "val") !== "auto") o.color = "#" + att(c, "val").toUpperCase();
      const cp = kid(r, "caps"); if (cp) o.caps = on(cp);
      const u = kid(r, "u"); if (u) o.u = (att(u, "val") || "single") !== "none";
      const shd = kid(r, "shd"); if (shd && att(shd, "fill") && !/^auto$/i.test(att(shd, "fill"))) o.shd = "#" + att(shd, "fill").toUpperCase();
      return o; };
    const S = {}; let defPara = null;
    if (styles) for (const st of styles.getElementsByTagNameNS("*", "style")) {
      const id = att(st, "styleId"); if (!id) continue;
      const pPr = kid(st, "pPr"); const shd = kid(pPr, "shd");
      S[id] = { type: att(st, "type"), based: att(kid(st, "basedOn"), "val"), r: rpr(kid(st, "rPr")), shd: shd && att(shd, "fill") && !/^auto$/i.test(att(shd, "fill")) ? "#" + att(shd, "fill").toUpperCase() : null, name: att(kid(st, "name"), "val") || id };
      if (att(st, "default") === "1" && att(st, "type") === "paragraph") defPara = id;
    }
    const chain = (id, depth) => { const st = id && S[id]; if (!st || depth > 12) return {}; return Object.assign({}, chain(st.based, (depth || 0) + 1), st.r, st.shd ? { pshd: st.shd } : {}); };
    const dd = styles && styles.getElementsByTagNameNS("*", "rPrDefault")[0];
    const defaults = Object.assign({ font: minor, sz: 11 }, rpr(dd ? kid(dd, "rPr") : null));
    const bgEl = main.getElementsByTagNameNS("*", "background")[0];
    const pageBg = bgEl && att(bgEl, "color") && att(bgEl, "color") !== "auto" ? "#" + att(bgEl, "color").toUpperCase() : "#FFFFFF";
    const sect = main.getElementsByTagNameNS("*", "pgSz")[0];
    const out = { kind: "docx", w: sect ? Number(att(sect, "w")) || 0 : 0, h: sect ? Number(att(sect, "h")) || 0 : 0, pages: [], textKnown: true, styleKnown: true, notes: [] };
    const pg = { n: 1, texts: [], images: [], fills: [{ hex: pageBg, area: 1, bg: 1 }], gradients: [], raster: 0, bg: pageBg };
    const parts = [["body", main]];
    for (const name of Object.keys(zip.files).filter((n) => /^word\/(header|footer)\d*\.xml$/.test(n)).sort()) parts.push([/footer/.test(name) ? "footer" : "header", await xmlOf(name)]);
    let paraN = 0; const totalP = parts.reduce((s2, [, d]) => s2 + (d ? d.getElementsByTagNameNS("*", "p").length : 0), 0) || 1;
    parts.forEach(([where, d]) => { if (!d) return;
      for (const p of d.getElementsByTagNameNS("*", "p")) {
        paraN++; const pPr = kid(p, "pPr"); const ps = att(kid(pPr, "pStyle"), "val") || defPara;
        const pst = chain(ps); const pShd = kid(pPr, "shd"); const pBg = pShd && att(pShd, "fill") && !/^auto$/i.test(att(pShd, "fill")) ? "#" + att(pShd, "fill").toUpperCase() : pst.pshd || null;
        const runs = [];
        for (const r of p.getElementsByTagNameNS("*", "r")) {
          const t = [...r.childNodes].map((n) => n.localName === "t" ? n.textContent : n.localName === "tab" ? " " : n.localName === "br" ? " " : "").join(""); if (!t) continue;
          const rp = kid(r, "rPr"); const own = rpr(rp); const rs = att(kid(rp, "rStyle"), "val");
          const link = (r.parentNode && r.parentNode.localName === "hyperlink") || /hyperlink/i.test(rs || "");
          const e = Object.assign({}, defaults, pst, chain(rs), own); delete e.pshd;
          const last = runs[runs.length - 1];
          if (last && last.font === e.font && last.sz === e.sz && last.b === e.b && last.color === e.color && last.link === link) last.str += t;
          else runs.push(Object.assign({ str: t, link }, e));
        }
        runs.forEach((r) => {
          if (!hasWords(r.str)) return;
          const fg = r.color || "#000000", bg = r.shd || pBg || pageBg;
          pg.texts.push({ str: r.str, para: where + paraN, x: 0.1, y: paraN / totalP, w: 0.8, h: 0.01, size: (r.sz || 11) / 1000, pt: r.sz || 11, font: r.font || minor, weight: weightOf(r.font, r.b), fg, bg, colour: fg, caps: !!r.caps, underline: !!r.u && !r.link, footer: where === "footer" || FOOTER.test(r.str) });
          pg.fills.push({ hex: fg, text: r.str.length });
          if (r.shd) pg.fills.push({ hex: r.shd, area: 0.005 });
        });
        if (pBg) pg.fills.push({ hex: pBg, area: 0.01 });
      }
    });
    const media = Object.keys(zip.files).filter((n) => /^word\/media\//.test(n)).length;
    if (media) out.notes.push(`${plural(media, "picture")} in the document: the brand team checks them by eye.`);
    out.pages.push(pg);
    return out;
  }

  // HTML: laid out in a hidden, sandboxed frame. "allow-same-origin" without "allow-scripts" lets the check read the layout while no script in the file runs.
  async function readHtml(file, onStage) {
    onStage && onStage("Laying out the HTML page");
    const src = await file.text(); const W = 1280;
    const fr = document.createElement("iframe");
    fr.setAttribute("sandbox", "allow-same-origin"); fr.setAttribute("aria-hidden", "true"); fr.tabIndex = -1;
    fr.style.cssText = `position:fixed;left:-30000px;top:0;width:${W}px;height:1000px;border:0;visibility:hidden;pointer-events:none`;
    fr.srcdoc = src; document.body.append(fr);
    try {
      await new Promise((res) => { const t = setTimeout(res, 8000); fr.onload = () => { clearTimeout(t); res(); }; });
      const d = fr.contentDocument, win = fr.contentWindow;
      if (!d || !d.body) throw new Error("This HTML file couldn't be opened.");
      try { await Promise.race([d.fonts.ready, new Promise((r) => setTimeout(r, 3000))]); } catch (e) {}
      const H = Math.max(1000, d.documentElement.scrollHeight, d.body.scrollHeight);
      const hex = (c) => { const m2 = String(c || "").match(/rgba?\(([^)]+)\)/); if (!m2) return null; const v = m2[1].split(/[\s,/]+/).filter(Boolean).map(Number); if (v.length > 3 && v[3] === 0) return null; return toHex(v[0], v[1], v[2]); };
      const bgOf = (el) => { for (let e = el; e && e.nodeType === 1; e = e.parentElement) { const b = hex(win.getComputedStyle(e).backgroundColor); if (b) return b; } return "#FFFFFF"; };
      const pageBg = bgOf(d.body);
      const pg = { n: 1, texts: [], images: [], fills: [{ hex: pageBg, area: 1, bg: 1 }], gradients: [], raster: 0, bg: pageBg };
      [d.documentElement, d.body].forEach((el) => { const bi = win.getComputedStyle(el).backgroundImage; if (/gradient\(/.test(bi)) pg.gradients.push({ stops: (bi.match(/rgba?\([^)]+\)/g) || []).map(hex).filter(Boolean), where: { x: 0, y: 0, w: 1, h: 1 } }); });
      const els = [...d.body.querySelectorAll("*")].slice(0, 5000); let para = 0;
      els.forEach((el) => {
        const cs = win.getComputedStyle(el); if (cs.display === "none" || cs.visibility === "hidden" || Number(cs.opacity) === 0) return;
        const r = el.getBoundingClientRect(); if (r.width < 1 || r.height < 1) return;
        const box = { x: r.left / W, y: (r.top + win.scrollY) / H, w: r.width / W, h: r.height / H };
        const b = hex(cs.backgroundColor); if (b) pg.fills.push({ hex: b, area: Math.min(1, box.w * box.h), box });
        if (/gradient\(/.test(cs.backgroundImage)) pg.gradients.push({ stops: (cs.backgroundImage.match(/rgba?\([^)]+\)/g) || []).map(hex).filter(Boolean), where: box });
        if (el.tagName === "IMG" && el.naturalWidth > 0) {
          const fill = !cs.objectFit || cs.objectFit === "fill";
          pg.images.push({ alt: el.getAttribute("alt") || "", src: String(el.getAttribute("src") || "").slice(0, 120), x: box.x, y: box.y, w: box.w, h: box.h, pxW: el.naturalWidth, pxH: el.naturalHeight, vis: box.w * box.h, shownW: r.width, distort: fill ? Math.abs((el.naturalWidth / el.naturalHeight) / (r.width / r.height) - 1) : 0 });
        }
        const own = [...el.childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent).join(" ").replace(/\s+/g, " ").trim();
        if (!hasWords(own)) return;
        const fam = cs.fontFamily.split(",")[0].replace(/["']/g, "").trim() || "(browser default)";
        const fw = Number(cs.fontWeight) || 400; const size = parseFloat(cs.fontSize) || 16; const fg = hex(cs.color) || "#000000";
        para++;
        pg.texts.push({ str: own, para: "h" + para, x: box.x, y: box.y, w: box.w, h: box.h, size: size / 1000, pt: size, font: fam, weight: fw >= 800 ? "extrabold" : fw >= 700 ? "bold" : fw >= 600 ? "semibold" : fw >= 500 ? "medium" : fw <= 300 ? "light" : "regular",
          fg, bg: bgOf(el), colour: fg, caps: cs.textTransform === "uppercase", underline: /underline/.test(cs.textDecorationLine || cs.textDecoration) && !el.closest("a"), shadow: !!cs.textShadow && cs.textShadow !== "none", footer: FOOTER.test(own) });
        pg.fills.push({ hex: fg, text: own.length });
      });
      pg.raster = Math.min(1, pg.images.reduce((s2, im) => s2 + Math.min(1, im.w * im.h), 0));
      return { kind: "html", w: null, h: null, pages: [pg], textKnown: true, styleKnown: true, notes: ["We checked the page as it looks on a computer. Look at it on a phone too."] };
    } finally { fr.remove(); }
  }

  /** A file the check can't open: kept for the brand team; only the pasted copy is checked. */
  function readOther(file) {
    const ext = (String(file.name || "").match(/\.([a-z0-9]{1,8})$/i) || [, ""])[1].toUpperCase();
    return { kind: "other", w: null, h: null, pages: [{ n: 1, texts: [], images: [], fills: [], gradients: [], raster: 0 }], textKnown: false, styleKnown: false,
      notes: [`Brand Astra can't look inside ${ext ? ext + " files" : "this kind of file"}, so the brand team will check it by eye. To check the wording now, paste the key text in the box below. For a full automatic check, upload a PDF, PowerPoint, Word, HTML or image version.`] };
  }

  // ---------- text in pictures (OCR) and the font check ----------
  // Pictures have no font names, and look-alikes (Montserrat, Plus Jakarta Sans, …) pass a name check anyway. So the check reads the words
  // with OCR, then draws each word in Poppins (the brand's own font files, served at /fonts/) and in look-alike fonts, and compares the letter
  // shapes with the picture. The font whose shapes match best wins the word; the picture's font is the one that wins most words.
  const within = (p, ms) => { let t; return Promise.race([p, new Promise((_, no) => { t = setTimeout(() => no(new Error("This took too long")), ms); })]).finally(() => clearTimeout(t)); };
  // The reader's files are on our own server (reader/), so another website can't stop the check. That website is only the backup.
  const READER = new URL("/reader/5.1.1", location.origin === "null" ? "http://localhost" : location.origin).href; let readerPaths = {};
  const tesseract = () => window.Tesseract ? Promise.resolve(window.Tesseract) : loadScript(READER + "/tesseract.min.js", "Tesseract").then((T) => { readerPaths = { workerPath: READER + "/worker.min.js", corePath: READER, langPath: READER }; return T; })
    .catch(() => loadScript("https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract.min.js", "Tesseract"));
  let ocrWorker = null;
  async function readWords(canvas, minConf) {
    // A slow connection must not leave the check hanging: after the wait, the text counts as unread and the brand team is asked to look.
    let worker; try { const T = await within(tesseract(), 25000); if (!ocrWorker) ocrWorker = T.createWorker("eng", 1, { logger: () => {}, ...readerPaths }); worker = await within(ocrWorker, 30000); } catch (e) { ocrWorker = null; throw e; }
    // A busy photo can keep the reader going for minutes: stop it after 25 seconds and start a fresh one for the next page.
    let data; try { data = (await within(worker.recognize(canvas), 25000)).data; } catch (e) { ocrWorker = null; try { worker.terminate(); } catch (x) {} e.slow = true; throw e; }
    const words = (data.words || []).filter((x) => x.confidence >= (minConf || 55) && /[A-Za-z0-9]/.test(x.text)).map((x) => ({ str: x.text, conf: x.confidence, x0: x.bbox.x0, y0: x.bbox.y0, x1: x.bbox.x1, y1: x.bbox.y1 }));
    const lines = (data.lines || []).filter((l) => l.confidence >= 50 && l.text.trim()).map((l) => ({ str: l.text.trim(), x0: l.bbox.x0, y0: l.bbox.y0, x1: l.bbox.x1, y1: l.bbox.y1, words: (l.words || []).map((x) => ({ str: x.text, x0: x.bbox.x0, y0: x.bbox.y0, x1: x.bbox.x1, y1: x.bbox.y1 })) }));
    return { words, lines, text: lines.map((l) => l.str).join("\n") };
  }
  const POPPINS_W = [300, 400, 500, 600, 700, 800];
  const LOOKALIKES = ["Montserrat", "Plus Jakarta Sans", "DM Sans", "Inter", "Nunito Sans", "Lexend", "Outfit", "Urbanist", "Manrope", "Figtree", "Work Sans", "Raleway", "Roboto", "Open Sans", "Lato", "Arial", "Helvetica"];
  let fontsReady = null;
  function loadFonts() {
    if (fontsReady) return fontsReady;
    fontsReady = (async () => {
      const files = { 300: "Light", 400: "Regular", 500: "Medium", 600: "SemiBold", 700: "Bold", 800: "ExtraBold" };
      let own = true;
      try { await Promise.all(Object.entries(files).map(async ([w, n]) => { const f = new FontFace("BA Poppins", `url(/fonts/Poppins-${n}.ttf)`, { weight: w }); await f.load(); document.fonts.add(f); })); }
      catch (e) { own = false; }
      const google = LOOKALIKES.filter((f) => !/^(Arial|Helvetica)$/.test(f)).map((f) => f.replace(/ /g, "+") + ":wght@400;700").concat(own ? [] : ["Poppins:wght@300;400;500;600;700;800"]);
      await new Promise((res) => { const l = document.createElement("link"); l.rel = "stylesheet"; l.href = "https://fonts.googleapis.com/css2?" + google.map((f) => "family=" + f).join("&") + "&display=block"; l.onload = res; l.onerror = res; document.head.append(l); setTimeout(res, 8000); });
      const poppins = own ? "BA Poppins" : "Poppins";
      await Promise.all([...POPPINS_W.map((w) => `${w} 40px "${poppins}"`), ...LOOKALIKES.flatMap((f) => [`400 40px "${f}"`, `700 40px "${f}"`])].map((q) => document.fonts.load(q, "Abgy").catch(() => null)));
      // Keep only fonts that really loaded: a missing font would quietly draw in the fallback.
      const c = document.createElement("canvas").getContext("2d"); const probe = "Rag Wqxy 1234 gtaG";
      const width = (f) => { c.font = f; return c.measureText(probe).width; };
      const avail = LOOKALIKES.filter((f) => Math.abs(width(`40px "${f}", monospace`) - width("40px monospace")) > 1);
      const poppinsOk = Math.abs(width(`40px "${poppins}", monospace`) - width("40px monospace")) > 1;
      return { poppins: poppinsOk ? poppins : null, own, avail };
    })();
    return fontsReady;
  }
  const NH = 40;   // masks are compared at 40 px high
  function maskOf(cv, w, h) { const d = cv.getContext("2d", { willReadFrequently: true }).getImageData(0, 0, w, h).data; const m = new Uint8Array(w * h); for (let i = 0; i < w * h; i++) m[i] = d[i * 4 + 3] > 110 ? 1 : 0; return m; }
  function scaled(src, sw, sh, bx) {   // the ink box of a mask, scaled to NH high
    const w = Math.max(4, Math.round(bx.w * NH / bx.h)); const a = document.createElement("canvas"); a.width = sw; a.height = sh;
    const ax = a.getContext("2d"); const img = ax.createImageData(sw, sh); for (let i = 0; i < sw * sh; i++) if (src[i]) img.data[i * 4 + 3] = 255; ax.putImageData(img, 0, 0);
    const b = document.createElement("canvas"); b.width = w; b.height = NH; b.getContext("2d").drawImage(a, bx.x, bx.y, bx.w, bx.h, 0, 0, w, NH);
    return { w, m: maskOf(b, w, NH) };
  }
  function inkBox(m, w, h) { let x0 = w, y0 = h, x1 = -1, y1 = -1; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (m[y * w + x]) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; } return x1 < 0 ? null : { x: x0, y: y0, w: x1 - x0 + 1, h: y1 - y0 + 1 }; }
  /** The ink of one word in the picture (text darker or lighter than its background), scaled to NH high. */
  function wordInk(canvas, wd) {
    const pad = 3, x = Math.max(0, wd.x0 - pad), y = Math.max(0, wd.y0 - pad), w = Math.min(canvas.width, wd.x1 + pad) - x, h = Math.min(canvas.height, wd.y1 + pad) - y;
    if (w < 12 || h < 12) return null;
    const d = canvas.getContext("2d", { willReadFrequently: true }).getImageData(x, y, w, h).data; const g = new Float32Array(w * h);
    for (let i = 0; i < w * h; i++) g[i] = 0.299 * d[i * 4] + 0.587 * d[i * 4 + 1] + 0.114 * d[i * 4 + 2];
    const hist = new Array(256).fill(0); g.forEach((v) => hist[Math.round(v)]++);   // Otsu's threshold
    let sum = 0; for (let i = 0; i < 256; i++) sum += i * hist[i]; let sB = 0, wB = 0, best = 0, th = 128;
    for (let i = 0; i < 256; i++) { wB += hist[i]; if (!wB) continue; const wF = w * h - wB; if (!wF) break; sB += i * hist[i]; const mB = sB / wB, mF = (sum - sB) / wF; const v = wB * wF * (mB - mF) * (mB - mF); if (v > best) { best = v; th = i; } }
    let dark = 0, edge = 0; for (let i = 0; i < w; i++) [i, (h - 1) * w + i].forEach((k) => { edge++; if (g[k] <= th) dark++; }); for (let j = 0; j < h; j++) [j * w, j * w + w - 1].forEach((k) => { edge++; if (g[k] <= th) dark++; });
    const inkDark = dark < edge / 2;   // the background is whatever fills the edges
    const m = new Uint8Array(w * h); for (let i = 0; i < w * h; i++) m[i] = (g[i] <= th) === inkDark ? 1 : 0;
    const bx = inkBox(m, w, h); if (!bx || bx.h < 10 || bx.w < 14) return null;
    return scaled(m, w, h, bx);
  }
  const drawn = new Map();
  function wordDrawn(str, font) {
    const key = font + "|" + str; if (drawn.has(key)) return drawn.get(key);
    const c = document.createElement("canvas"); const x = c.getContext("2d"); x.font = font; const tw = Math.ceil(x.measureText(str).width) + 40;
    c.width = tw; c.height = 170; const y = c.getContext("2d", { willReadFrequently: true }); y.font = font; y.textBaseline = "alphabetic"; y.fillStyle = "#000"; y.fillText(str, 20, 120);
    const m = maskOf(c, tw, 170); const bx = inkBox(m, tw, 170); const r = bx ? scaled(m, tw, 170, bx) : null; drawn.set(key, r); return r;
  }
  function likeness(a, b) {   // letter shapes matching within a pixel, minus a penalty for a different width
    const w = a.w, A = a.m; const B = new Uint8Array(w * NH);
    for (let y = 0; y < NH; y++) for (let x = 0; x < w; x++) B[y * w + x] = b.m[y * b.w + Math.min(b.w - 1, Math.floor(x * b.w / w))];
    const near = (M, i) => { const x = i % w, y = (i / w) | 0; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const xx = x + dx, yy = y + dy; if (xx >= 0 && yy >= 0 && xx < w && yy < NH && M[yy * w + xx]) return true; } return false; };
    let na = 0, nb = 0, hit = 0; for (let i = 0; i < w * NH; i++) { if (A[i]) { na++; if (near(B, i)) hit++; } if (B[i]) { nb++; if (near(A, i)) hit++; } }
    return (na + nb ? hit / (na + nb) : 0) - 1.2 * Math.abs(Math.log(b.w / a.w));
  }
  /** Compare the words in a picture with Poppins and its look-alikes. → { compared, poppins, others: {font: n}, sample } */
  async function fontLook(canvas, words) {
    const F = await loadFonts(); if (!F.poppins) return null;
    const pick = words.filter((wd) => /^[A-Za-z][A-Za-z'’-]{2,}[.,:!?]?$/.test(wd.str) && wd.y1 - wd.y0 >= 14).sort((a, b) => (b.y1 - b.y0) - (a.y1 - a.y0)).slice(0, 24);
    const out = { compared: 0, poppins: 0, others: {}, sample: [] };
    for (const wd of pick) {
      const ink = wordInk(canvas, wd); if (!ink) continue;
      let bp = -9, bo = -9, bf = "";
      for (const w of POPPINS_W) { const r = wordDrawn(wd.str, `${w} 110px "${F.poppins}"`); if (r) bp = Math.max(bp, likeness(ink, r)); }
      for (const f of F.avail) for (const w of [400, 700]) { const r = wordDrawn(wd.str, `${w} 110px "${f}"`); if (r) { const s2 = likeness(ink, r); if (s2 > bo) { bo = s2; bf = f; } } }
      out.compared++;
      if (bp >= bo + 0.01) out.poppins++; else if (bo >= bp + 0.01) out.others[bf] = (out.others[bf] || 0) + 1;
      if (out.sample.length < 6) out.sample.push({ word: wd.str, poppins: +bp.toFixed(3), best: bf, other: +bo.toFixed(3) });
    }
    return out;
  }

  async function read(file, onStage, format) {
    const name = file.name || "";
    const head = new Uint8Array(await file.slice(0, 4).arrayBuffer());
    if (/\.docx$/i.test(name) || /wordprocessingml/.test(file.type)) return readDocx(file, onStage);
    if (/\.html?$/i.test(name) || file.type === "text/html") return readHtml(file, onStage);
    if (/\.pptx$/i.test(name) || /presentationml/.test(file.type)) return readPptx(file, onStage);
    if (file.type === "application/pdf" || /\.pdf$/i.test(name) || (head[0] === 0x25 && head[1] === 0x50)) return readPdf(file, onStage, format);
    if (/^image\/(png|jpeg|webp)$/.test(file.type) || /\.(png|jpe?g|webp)$/i.test(name)) { onStage && onStage("Comparing with the template"); return readImage(file, format); }
    return readOther(file);
  }

  // ---------- the rules ----------
  /** Check a file. → { qc, score, decision, needsHuman, report } — decision "pending" means no measured rule stops it and the brand team confirms the rest. */
  async function run(file, opts) {
    opts = opts || {};
    const format = RATIO[opts.format] || opts.format === "other" || opts.format === "html" ? opts.format : "other";
    const audience = opts.audience === "Internal" ? "Internal" : "External";
    const onStage = opts.onStage;
    onStage && onStage("Opening your file");
    const doc = await read(file, onStage, format);
    // Text in pictures: read it with OCR (pictures, and PDF pages exported as pictures) and compare the letters with Poppins.
    const live = (pg) => doc.textKnown && pg.texts.some((t) => !t.footer && hasWords(t.str));   // real text on the page is read directly
    doc.pages.forEach((pg) => { if (pg.canvas && live(pg)) delete pg.canvas; });
    const ocrPages = doc.pages.filter((pg) => pg.canvas).slice(0, 6); let look = null, ocrFailed = false, slow = 0;
    for (const pg of ocrPages) {
      if (slow >= 2) { ocrFailed = true; delete pg.canvas; continue; }
      onStage && onStage(ocrPages.length > 1 ? `Reading the text in page ${pg.n}` : "Reading the text in the picture");
      try { const r = await readWords(pg.canvas); pg.ocrWords = r.words;
        // The logo's own letters ("recykal", "Sustainable Circularity") aren't copy.
        const lg = pg.tpl && pg.tpl.logo, q = lg ? pg.canvas.width / PX[format][0] : 1;
        // Beside a photo, one line can run from the logo into the picture, so the logo's words are taken out one by one.
        const onLogo = (b) => lg && (b.x0 + b.x1) / 2 > lg.x * q && (b.x0 + b.x1) / 2 < (lg.x + lg.w) * q && (b.y0 + b.y1) / 2 > lg.y * q && (b.y0 + b.y1) / 2 < (lg.y + lg.h) * q;
        pg.ocrText = r.lines.filter((l) => !onLogo(l)).map((l) => { const ws = l.words.filter((x) => !onLogo(x)); return ws.map((x, i) => (i ? (x.x0 - ws[i - 1].x1 > (l.y1 - l.y0) * 1.2 ? "\t" : " ") : "") + x.str).join("") || (l.words.length ? "" : l.str); }).filter((x) => x.trim()).join("\n");
        onStage && onStage("Comparing the letters with Poppins");
        const l = await within(fontLook(pg.canvas, r.words), 40000).catch(() => null);
        if (l) { look = look || { compared: 0, poppins: 0, others: {}, sample: [] }; look.compared += l.compared; look.poppins += l.poppins; Object.entries(l.others).forEach(([f, n2]) => { look.others[f] = (look.others[f] || 0) + n2; }); look.sample.push(...l.sample); }
      } catch (e) { ocrFailed = true; if (e && e.slow) slow++; }
      delete pg.canvas;
    }
    onStage && onStage("Checking every rule");
    const m = {}; const set = (id, status, evidence, where, fix) => { if (m[id] && m[id].status === "fail" && status !== "fail") return; if (m[id] && m[id].status === "fail") { m[id].evidence += " " + evidence; return; } m[id] = { status, evidence: evidence || "", where: where || "", fix: fix || "" }; };
    const pages = doc.pages; const n = pages.length;
    const isSlides = format === "slide";
    // Items on different lines (a heading above a paragraph) are joined with a line break, so they don't read as one sentence.
    const newLine = (t, nx) => t.eol || (nx.y != null && t.y != null && Math.abs(nx.y - t.y) > Math.max(t.h || 0, nx.h || 0) * 0.6);
    // Two columns side by side: a tab, so "Exempt   Exempt" in a table doesn't read as a word written twice.
    const farApart = (t, nx) => nx.x != null && t.x != null && t.w && doc.w && doc.h && (nx.x - t.x - t.w) * doc.w > Math.max(t.h || 0, nx.h || 0) * doc.h * 1.2;
    const pageText = (pg) => plainLetters(!pg.texts.length && pg.ocrText ? pg.ocrText.replace(/\bRecykal\. (?=Market\b)/g, "Recykal.").replace(/\bwww\.recykal\.c\w?(?![\w.])/gi, "www.recykal.com") : pg.texts.map((t, i) => { const nx = pg.texts[i + 1]; return t.str + (!nx ? "" : t.para ? (nx.para === t.para ? "" : "\n") : newLine(t, nx) ? "\n" : farApart(t, nx) ? "\t" : " "); }).join(""));
    const allText = pages.map(pageText).join("\n\n");
    // The one product this file is about, if there is one: its colour leads, and its colours are fine on every page.
    const about = doc.kind === "other" ? null : BRAND.productOfFile([opts.title || "", file.name || ""].join(" "), pages.length === 1 ? [pageText(pages[0]) + " " + (opts.copy || "")] : pages.map(pageText).filter((t) => !READY_SLIDE.test(t.replace(/\s+/g, " "))).slice(0, 2));
    const extra = [opts.title || "", file.name || "", opts.copy || "", about ? about.name : ""].join(" ");
    const ctxFor = (w) => { const k = Number(String(w).replace(/\D/g, "")); const pg = pages.find((p) => p.n === k); return (pg ? pageText(pg) : allText) + " " + extra; };
    const label = (pg) => doc.kind === "docx" ? "the document" : doc.kind === "html" ? "the page" : (doc.kind === "pptx" ? "slide " : "page ") + (pg.slide || pg.n);
    const blind = doc.kind === "other";                   // nothing inside the file can be measured
    const facts = { kind: doc.kind, pages: doc.total || n, notes: doc.notes.slice() };
    const W = doc.w, H = doc.h; const ratio = W && H ? W / H : null;
    facts.ratio = ratio ? Number(ratio.toFixed(3)) : null;
    if (doc.kind === "image") facts.size = `${W} × ${H} px`;

    if (!blind) {   // ---- everything measured from the file itself ----
    // Y1 · size and ratio (and, for exported images, enough pixels)
    const want = RATIO[format];
    if (want && ratio && format === "document") {
      const a4 = Math.abs(ratio - want) / want < 0.02, letter = Math.abs(ratio - LETTER) / LETTER < 0.02;
      set("Y1", a4 || letter ? "pass" : "fail", a4 ? "The pages are A4, upright." : letter ? "The pages are US Letter size. A4 is better." : ratio > 1 ? "The pages are sideways. A Recykal document uses upright A4 pages." : "The pages aren't A4 size.",
        "", a4 || letter ? "" : "Set the page to A4, upright (in Google Docs: File → Page setup), then download the file again.");
    } else if (want && ratio) {
      const ok = Math.abs(ratio - want) / want < 0.02;
      set("Y1", ok ? "pass" : "fail", ok ? "The size is right." : `This is ${shapeWords(ratio)}${doc.kind === "image" ? ` (${W} × ${H} px)` : ""}. ${cap(FORMAT_NAME(format))} must be ${sizeWords(format)}.`, "", ok ? "" : `Change the page size to ${sizeWords(format)} and save the file again. If it was meant to be something else, choose the right format above.`);
      if (ok && doc.kind === "image" && W < PX[format][0] * 0.9) set("Y1", "fail", `The picture is too small (${W} × ${H} px), so it will look blurry.`, "", `Save it again at ${sizeWords(format)} or larger.`);
    }
    // Pages of a deck with different sizes
    if (doc.kind === "pdf") { /* pdf.js gives each page's size; the first page decides Y1 */ }

    // C1, C2 · colours: exact design colours from the file, plus flat pixel areas covering 3% or more of a page
    const list = [];
    pages.forEach((pg) => {
      const w = label(pg);
      // In a PDF, small vector shapes are usually pieces of partner logos and award badges: they're reported, not failed.
      // Shape outlines overstate the painted area (a logo's letters are many overlapping shapes), so the rendered page decides where it can.
      const painted = (f) => { if (!pg.px || !pg.colours) return f.area; const near = pg.colours.filter((c) => c.pct != null && !c.vector && BRAND.dist(c.hex, f.hex) <= 8); return near.length ? Math.min(f.area, near.reduce((t, c) => t + c.pct, 0) / 100) : Math.min(f.area, 0.004); };
      const smallVector = (f) => doc.kind === "pdf" && !f.text && !f.bg && painted(f) < 0.015;
      pg.fills.forEach((f) => { if (smallVector(f)) { if (f.area >= 0.005) (pg.colours = pg.colours || []).push({ hex: f.hex, pct: Math.round(painted(f) * 1000) / 10, where: w, vector: 1 }); return; }
        if (f.area >= 0.002 || f.text || f.line || f.bg) list.push({ hex: f.hex, where: w, count: f.text ? f.text / 100 : f.area * 100 || 0.1 }); });
      (pg.colours || []).filter((c) => c.pct >= BRAND.PIXEL_MIN_PCT).forEach((c) => list.push({ hex: c.hex, where: w, count: c.pct }));
      (pg.headInk || []).filter((c) => !list.some((l) => l.where === w && BRAND.dist(l.hex, c) <= 8)).forEach((c) => list.push({ hex: c, where: w, count: 1 }));
    });
    const cf = BRAND.colourFindings(list, ctxFor);
    m.C1 = cf.measured.C1; m.C2 = cf.measured.C2;
    // A greeting has its own design: the picture of the day may bring its own colours. People look at them; the check doesn't fail them.
    const greets = doc.kind === "image" ? BRAND.greetedDay(allText + " " + extra) : null;
    if (greets && m.C1.status === "fail") m.C1 = { status: "unsure", evidence: `This is a greeting for ${/,| and |days|festivals/.test(greets.name) ? "a special day" : greets.name}, so its picture can have the colours of the day. Check by eye that they fit.`, where: "", fix: "" };
    // C2 · on one product's material that product's colour leads. The finished slides of our own deck template don't count: they stay as they are.
    if (about) {
      const own = BRAND.mainColours(about), lead = BRAND.leadColour(about), palette = BRAND.productColours(about);
      const frame = ["slide", "document", "html"].includes(format) ? ["#1DC797", "#6E5CE1", "#6E5CFA"] : [];   // the corner shapes of our templates
      const near = (hex, set, d) => set.some((c) => BRAND.dist(hex, c) <= d), brand = BRAND.primary.map((x) => x[1]).filter((x) => !BRAND.isNeutral(x)), others = {}; let mine = 0;
      const ready = new Set(pages.length > 1 ? pages.filter((pg) => READY_SLIDE.test(pageText(pg).replace(/\s+/g, " "))).map(label) : []), judged = pages.some((pg) => !ready.has(label(pg)));
      list.forEach((c) => { if (ready.has(c.where)) return; if (near(c.hex, own, 10)) { mine += c.count; return; } if (near(c.hex, palette, 8) || near(c.hex, frame, 6)) return; const b = BRAND.nearest(c.hex, brand); if (b.dist <= 8) others[b.hex] = (others[b.hex] || 0) + c.count; });
      if (doc.kind === "image") pages.forEach((pg) => { if (!pg.px) return; mine = Math.max(mine, shareOf(pg.px, own)); brand.forEach((x) => { if (!near(x, own, 10) && !near(x, palette, 8)) others[x] = Math.max(others[x] || 0, shareOf(pg.px, [x])); }); });
      const top = Object.entries(others).sort((x, y) => y[1] - x[1])[0], colour = BRAND.colourWords(lead);
      facts.lead = { product: about.name, colour: lead, share: Number(mine.toFixed(2)), other: top ? top[0] : null, otherShare: top ? Number(top[1].toFixed(2)) : 0 };
      if (judged && top && top[1] >= 0.3 && top[1] > mine) {
        const said = m.C2.status === "fail" ? m.C2 : null, what = `This is about ${about.name}, but its main colour is ${BRAND.colourWords(top[0])}. The ${about.name} colour is ${colour}.`;
        m.C2 = { status: "fail", evidence: (said ? said.evidence + " " : "") + what, where: said ? said.where : "", fix: `Use ${colour} for the coloured words, lines, icons and shapes.${format === "slide" ? " Leave the green and purple corner shapes as they are." : ""}` };
      } else if (judged && mine < 0.05 && m.C2.status === "pass") m.C2 = { status: "unsure", evidence: `This is about ${about.name}, but we couldn't find its colour, ${colour}. Check by eye that it is there.`, where: "", fix: "" };
      else if (judged && m.C2.status === "pass") m.C2.evidence = `The ${about.name} colour, ${colour}, leads.`;
    }
    const smallOff = []; pages.forEach((pg) => smallOff.push(...BRAND.smallOffPalette(pg.colours || [], () => ctxFor(label(pg)))));
    const alsoSmall = [...new Set(smallOff.map((o) => BRAND.colourWords(o.hex)))].filter((w) => !m.C1.evidence.toLowerCase().includes(w.toLowerCase()));   // a colour that is already named isn't named again
    if (alsoSmall.length) m.C1.evidence += ` There are also small areas of ${BRAND.joinWords(alsoSmall.slice(0, 4))}. That's fine if they're part of a photo.`;
    facts.offPalette = cf.rows.filter((r) => r.kind !== "near").slice(0, 10); facts.nearPalette = cf.rows.filter((r) => r.kind === "near").slice(0, 6); facts.smallPalette = smallOff.slice(0, 8);

    // C3 · gradients
    if (doc.kind !== "image") {
      const bad = [];
      pages.forEach((pg) => pg.gradients.forEach((g) => {
        const rethink = /rethink\s?\+?/i.test(ctxFor(label(pg))) && g.stops.length && g.stops.every((s) => BRAND.gradients.some((ok) => BRAND.dist(s, ok.from) <= 15 || BRAND.dist(s, ok.to) <= 15));
        const plain = g.stops.length && g.stops.every((s) => BRAND.dist(s, g.stops[0]) <= 6);   // a "gradient" of one colour is a solid fill
        if (!rethink && !plain) bad.push([label(pg), g.stops]);
      }));
      if (bad.length) set("C3", "fail", `One colour fades into another: ${bad.slice(0, 4).map(([w, s]) => `${w}${s.length ? ` (${s.slice(0, 3).map(BRAND.plainColour).join(" to ")})` : ""}`).join(", ")}. We use plain, single colours.`, [...new Set(bad.map((b) => b[0]))].slice(0, 6).join(", "), "Fill the shape with one Recykal colour, with no fade.");
      else if (pages.some((pg) => pg.raster > 0.4)) m.C3 = { status: "unsure", evidence: "No colour fades in the design. Check any large pictures by eye.", where: "", fix: "" };
      else set("C3", "pass", "No colour fades into another.");
    }

    // C4 · contrast: text colour against what's behind it
    const lowC = [];
    const goldText = []; pages.forEach((pg) => { if ((pg.headInk || []).gold && pg.headInk.gold.length) goldText.push([label(pg), pg.headInk.gold[0]]); });
    pages.forEach((pg) => {
      pg.texts.forEach((t) => {
        if (t.footer || t.str.replace(/\W/g, "").length < 3 || lowC.length > 40) return;
        let fg = null, bg = null;
        if (doc.kind === "pdf" || doc.kind === "html" || doc.kind === "docx") { fg = t.fg; bg = t.bg; } else if (doc.kind === "pptx" && t.colour) {
          if (t.behind) bg = t.behind;
          else { const under = pg.fills.filter((f) => f.box && !f.bg && t.x >= f.box.x - 0.005 && t.y >= f.box.y - 0.005 && t.x + t.w <= f.box.x + f.box.w + 0.005 && t.y + t.h <= f.box.y + f.box.h + 0.005).pop()
              || pg.fills.filter((f) => f.box && !f.bg && t.w * t.h > 0 && Math.max(0, Math.min(t.x + t.w, f.box.x + f.box.w) - Math.max(t.x, f.box.x)) * Math.max(0, Math.min(t.y + t.h, f.box.y + f.box.h) - Math.max(t.y, f.box.y)) >= 0.7 * t.w * t.h).pop(); bg = under ? under.hex : pg.bgPicture || pg.images.some((im) => !im.inherited && im.x <= t.x && im.y <= t.y && im.x + im.w >= t.x + t.w && im.y + im.h >= t.y + t.h) ? null : pg.bg; }
          fg = t.colour;
        }
        if (!fg || !bg) return;
        if (BRAND.isGoldBrown(fg) && BRAND.isLight(bg)) { goldText.push([label(pg), fg]); return; }
        if (t.table && t.behind && BRAND.dist(bg, "#1DC797") <= 6 && BRAND.dist(fg, "#FFFFFF") <= 6) return;   // the green table heading of our own deck template
        const got = contrast(fg, bg);
        if (got < 3 * (doc.kind === "pdf" ? 0.92 : 1)) lowC.push({ w: label(pg), got, need: 3, str: snip(t.str, 40), fg, bg });
      });
    });
    const contrastKnown = doc.kind === "pptx" || doc.kind === "html" || doc.kind === "docx" || (doc.kind === "pdf" && pages.some((p) => p.px));
    if (lowC.length) { lowC.sort((a, b) => a.got / a.need - b.got / b.need);
      set("C4", "fail", `These words are hard to read: ${lowC.slice(0, 4).map((x) => `“${x.str}” (${BRAND.plainColour(x.fg)} text on ${BRAND.plainColour(x.bg)})`).join(", ")}. The text and the background are too close in colour.`, [...new Set(lowC.map((x) => x.w))].slice(0, 6).join(", "), "Use black text on light colours and white text on dark colours.");
      facts.contrast = lowC.slice(0, 6).map((x) => ({ where: x.w, ratio: Number(x.got.toFixed(1)), need: x.need, text: x.str })); }
    else if (goldText.length) set("C4", "fail", `Some words are in ${BRAND.joinWords([...new Set(goldText.map((x) => BRAND.colourWords(x[1])))].slice(0, 3))} on a light background. Gold, yellow and brown words look dull and are hard to read there.`, [...new Set(goldText.map((x) => x[0]))].slice(0, 6).join(", "), "Use black, or the main colour of the design, for these words. Gold is fine for a thin line or a small shape.");
    else if (contrastKnown && pages.some((p) => p.texts.length)) set("C4", "pass", "All the text is easy to read on its background.");

    // T1 from letter shapes, for text in pictures
    const lookResult = () => {
      if (!look || look.compared < 3) return null;
      const other = Object.values(look.others).reduce((a, b) => a + b, 0), decided = other + look.poppins;
      const top = Object.entries(look.others).sort((a, b) => b[1] - a[1])[0];
      facts.fontLook = { compared: look.compared, poppins: look.poppins, others: look.others };
      if (decided >= 3 && other >= decided * 0.6) return { status: "fail", evidence: `The words don't look like Poppins, our font.${top ? ` They look more like ${top[0]}.` : ""}`, fix: "Change all the text to Poppins (free on Google Fonts) and save the picture again." };
      if (decided >= 3 && look.poppins >= decided * 0.7) return { status: "pass", evidence: "The words look like Poppins." };
      return { status: "unsure", evidence: "The words look close to Poppins, but we can't be sure. Check the font by eye." };
    };
    const lr = lookResult();
    if (lr && !doc.styleKnown) { if (lr.status === "unsure") m.T1 = { status: "unsure", evidence: lr.evidence, where: "", fix: "" }; else set("T1", lr.status, lr.evidence, "", lr.fix || ""); }

    // T1 · Poppins only;  T2 · hierarchy;  T3 · faux styling
    if (doc.styleKnown) {
      const fonts = {};
      let artwork = 0;
      // Two newspaper awards on our own slides are typed in the paper's font, like a partner logo.
      const boxOf = (t) => t.para ? t.para.replace(/:\d+$/, "") : null, award = {};
      if (doc.kind === "pptx") pages.forEach((pg) => pg.texts.forEach((t) => { const k = boxOf(t); if (k) award[k] = (award[k] ? award[k] + " " : "") + t.str.trim(); }));
      const isAward = (t) => /^times new roman$/i.test(t.font) && /^(the economic times|et growth champion( 20\d\d)?)$/i.test((award[boxOf(t)] || "").replace(/\s+/g, " "));
      const inArtwork = (pg, t) => pg.images.some((im) => im.w <= 0.25 && im.h <= 0.3 && t.x >= im.x - 0.01 && t.y >= im.y - 0.01 && t.x + t.w <= im.x + im.w + 0.01 && t.y + t.h <= im.y + im.h + 0.01);
      pages.forEach((pg) => pg.texts.forEach((t) => { if (!hasWords(t.str) || !t.font) return; if (!isPoppins(t.font) && (inArtwork(pg, t) || isAward(t))) { artwork += t.str.length; return; } const f = fonts[t.font] = fonts[t.font] || { count: 0, where: new Set() }; f.count += t.str.replace(/\s/g, "").length; f.where.add(label(pg)); }));
      if (artwork) facts.notes.push("We skipped the text inside badges and partner logos.");
      const names = Object.keys(fonts); const total = names.reduce((s, f) => s + fonts[f].count, 0);
      facts.fonts = names.map((f) => ({ name: f, count: fonts[f].count, ok: isPoppins(f) })).sort((a, b) => b.count - a.count).slice(0, 8);
      const bad = names.filter((f) => !isPoppins(f));
      if (!names.length) { if (lr && lr.status !== "unsure") set("T1", lr.status, lr.evidence, "", lr.fix || ""); else if (pages.some((p) => p.raster > 0.6)) m.T1 = { status: "unsure", evidence: lr ? lr.evidence : "The pages are pictures, so we can't read the font. Check it by eye.", where: "", fix: "" }; }
      else if (bad.length && bad.reduce((s2, f) => s2 + fonts[f].count, 0) <= Math.min(40, total * 0.01))
        m.T1 = { status: "unsure", evidence: `A few words aren't in Poppins: ${bad.map((f) => `“${pages.flatMap((pg) => pg.texts.filter((t) => t.font === f).map((t) => t.str.trim())).slice(0, 4).join(" ")}” (${f})`).join(", ")}. That's fine inside an award badge or a partner's logo. Check them by eye.`, where: pagesLabel([...new Set(bad.flatMap((f) => [...fonts[f].where]))].map((w) => w.replace(/\D/g, "")).sort((a, b) => a - b), doc.kind === "pptx" ? "slide" : "page"), fix: "" };
      else if (bad.length) set("T1", "fail", `Some text is in ${BRAND.joinWords(bad.slice(0, 5))}. We use only Poppins.`, pagesLabel([...new Set(bad.flatMap((f) => [...fonts[f].where]))].map((w) => w.replace(/\D/g, "")).sort((a, b) => a - b), doc.kind === "pptx" ? "slide" : "page"), "Select all the text and change the font to Poppins.");
      else set("T1", "pass", "All the text is in Poppins.");
      if (names.length && pages.some((p) => p.raster > 0.6)) m.T1.evidence += " We can't read text inside pictures.";

      const hierBad = [];
      pages.forEach((pg) => {
        const ts = pg.texts.filter((t) => !t.footer && hasWords(t.str) && t.size > 0); if (ts.length < 2) return;
        const top = Math.max(...ts.map((t) => t.size)); const head = ts.filter((t) => t.size >= top * 0.92);
        if (!head.some((t) => isBold(t.weight))) hierBad.push(label(pg));
      });
      if (hierBad.length) set("T2", "fail", `The heading isn't bold on ${BRAND.joinWords(hierBad.slice(0, 6))}${hierBad.length > 6 ? ` and ${hierBad.length - 6} more` : ""}.`, "", "Make the heading Poppins Bold. Keep the other text Regular or Medium.");
      else if (pages.some((p) => p.texts.filter((t) => !t.footer).length >= 2)) set("T2", "pass", "The headings are bold.");

      const faux = [];
      pages.forEach((pg) => pg.texts.forEach((t) => {
        if (t.footer) return;
        if (t.underline) faux.push(`an underline on “${snip(t.str, 30)}” (${label(pg)})`);
        if (t.outline) faux.push(`an outline on “${snip(t.str, 30)}” (${label(pg)})`);
        if (t.shadow) faux.push(`a shadow on “${snip(t.str, 30)}” (${label(pg)})`);
        if (t.caps && t.str.trim().split(/\s+/).length >= 4) faux.push(`a line in all capitals, “${snip(t.str, 30)}” (${label(pg)})`);
      }));
      pages.forEach((pg) => { if (pg.outlineText) faux.push(`text with an outline (${label(pg)})`); });
      allCaps(allText).forEach((s) => faux.push(`a line in all capitals, “${s}”`));
      if (faux.length) set("T3", "fail", `We found ${BRAND.joinWords([...new Set(faux)].slice(0, 5))}.`, "", "Remove the effect. To make words stand out, use Poppins Bold.");
      else if (pages.some((p) => p.texts.length)) set("T3", "pass", "No lines in all capitals, underlines, outlines or shadows.");
    }

    // Slides: master deck structure (Y2), footer (Y3), accents (Y4)
    const markOf = (pg) => {
      if (pg.images.some((im) => im.x >= 0.75 && im.y <= 0.2 && im.w <= 0.2 && im.w > 0.01)) return true;
      if (pg.px) { const rg = region(pg.px, 0.86, 0.02, 0.985, 0.16); return !!rg && rg.content >= 0.015; }
      return doc.kind === "pptx" ? pg.fills.some((f) => f.box && !f.bg && f.box.x >= 0.8 && f.box.y <= 0.15 && f.box.w <= 0.15) : false;
    };
    // A full-picture slide (a campaign photo or section opener, as in the Recykal deck) carries its own layout: no inner-slide title, mark or corner accents.
    const photoSlide = (pg) => pg.bgPicture || pg.raster >= 0.7 || pg.images.some((im) => !im.inherited && (im.vis != null ? im.vis : im.w * im.h) >= 0.5);
    // The last slide is left out only when it really is the “Thank You!” slide.
    const closing = n >= 3 && (!doc.textKnown || /thank\s*you|questions/i.test(pageText(pages[n - 1])));
    const inner = (n >= 2 ? pages.slice(1, closing ? -1 : n) : pages).filter((pg) => !photoSlide(pg));
    const isBlack = (hex) => { const v = [1, 3, 5].map((i) => parseInt(hex.substr(i, 2), 16)); return lightness(hex) < 15 && Math.max(...v) - Math.min(...v) <= 28; };   // dark blue isn't black
    const darkShare = (px) => { let hit = 0, all = 0; for (let i = 0; i < px.data.length; i += 16) { all++; if (0.3 * px.data[i] + 0.59 * px.data[i + 1] + 0.11 * px.data[i + 2] < 90) hit++; } return hit / Math.max(1, all); };
    if (isSlides) {
      const probs = []; let unsure = false, coverBad = false, noThanks = false;
      if (n >= 2) {
        const c = pages[0]; let black = null;
        if (doc.kind === "pptx") black = c.backPx ? isBlack(region(c.backPx, 0, 0, 1, 1).bg) || darkShare(c.backPx) >= 0.7 : c.bgPicture ? null : c.bg ? isBlack(c.bg) : null;
        else if (c.px) { const rg = region(c.px, 0, 0, 1, 1); black = rg ? isBlack(rg.bg) : null;
          if (black === false && photoSlide(c)) black = darkShare(c.px) >= 0.7; }   // a dark photo cover, as in the 2026 company deck
        if (black === false) { coverBad = true; probs.push(`the cover (${label(c)}) should be black, or a dark photo`); } if (black === null) unsure = true;
      }
      if (n >= 3 && doc.textKnown) {
        const last = pages[n - 1]; const t = pageText(last);
        if (!/thank\s*you/i.test(t)) { noThanks = true; probs.push(`the last slide should be our “Thank You!” slide`); }
        else { const miss = [["www.recykal.com", /www\.recykal\.com/i], ["marketing@recykal.com", /marketing@recykal\.com/i], ["+91 7799996255", /7799996255|77999\s?96255/]].filter(([, re]) => !re.test(t.replace(/\s+(?=\d)/g, ""))).map(([s]) => s); if (miss.length) probs.push(`the “Thank You!” slide is missing ${BRAND.joinWords(miss)}`); }
      }
      const noTitle = [], noMark = [];
      const dark = (pg) => doc.kind === "pptx" ? !!pg.bg && isBlack(pg.bg) : pg.px ? (() => { const rg = region(pg.px, 0, 0, 1, 1); return !!rg && isBlack(rg.bg); })() : false;
      inner.forEach((pg) => {
        if (n >= 3 && dark(pg)) return;                    // a black section divider: the title sits mid-left and there's no mark, by design
        if (doc.textKnown) { const ts = pg.texts.filter((t) => !t.footer && hasWords(t.str)); if (ts.length) { const top = ts.reduce((a, b) => (b.size > a.size ? b : a)); if (!(top.y < 0.3 && top.x < 0.5)) noTitle.push(pg.slide || pg.n); } }
        if (!markOf(pg)) noMark.push(pg.slide || pg.n);
      });
      if (noTitle.length) probs.push(`the title should be at the top left on ${pagesLabel(noTitle, "slide")}`);
      // The small mark top-right is optional: the 2026 Brand Deck Template's content slides don't carry it (the brand team checks the logo by eye).
      facts.markMissing = noMark;
      if (probs.length) set("Y2", "fail", probs.map(cap).join(". ") + ".", "", "Copy your content into the Recykal Brand Deck Template. It has the black cover, the title in the right place and the “Thank You!” slide.");
      else if (!unsure && (doc.textKnown || n === 1)) set("Y2", n === 1 && !doc.textKnown ? "unsure" : "pass", n === 1 ? doc.textKnown ? "The title is at the top left." : "We can't read where the title is in a picture. Check it by eye." : "Dark cover, titles at the top left and a “Thank You!” slide at the end.");

      let noFooter = !doc.textKnown;
      if (doc.textKnown) {
        const missing = (closing ? pages.slice(0, -1) : pages).filter((pg) => { const t = pageText(pg); return !(/Private\s*(&|and)\s*Confidential/i.test(t) && /©\s*\d{4}/.test(t)); }).map((pg) => pg.slide || pg.n);
        facts.footerMissing = missing; noFooter = missing.length === (closing ? n - 1 : n);
        if (missing.length) set("Y3", "fail", `The footer is missing on ${pagesLabel(missing, "slide")}. Every slide needs “Private & Confidential” on the left and “© ${BRAND.year}, All rights reserved” on the right.`, pagesLabel(missing, "slide"), "Copy the footer from the Recykal Brand Deck Template and paste it on these slides.");
        else set("Y3", "pass", "Every slide has the footer.");
      }

      const noAccent = []; let accentUnsure = false, accentOk = 0;
      const cornersIn = (px) => { const a = region(px, 0, 0, 0.14, 0.2), b = region(px, 0.86, 0.8, 1, 1); return [a && a.share(ACCENT_GREEN, 18) >= 0.008, b && b.share(ACCENT_PURPLE, 18) >= 0.008]; };   // the 2026 template's accents are slim
      inner.forEach((pg) => {
        let tl, br;
        if (pg.px) [tl, br] = cornersIn(pg.px);
        else {
          const at = (x0, y0, x1, y1, cols) => pg.fills.some((f) => f.box && !f.bg && f.box.x < x1 && f.box.x + f.box.w > x0 && f.box.y < y1 && f.box.y + f.box.h > y0 && cols.some((c) => BRAND.dist(c, f.hex) <= 18)) ? true : pg.images.some((im) => im.x < x1 && im.x + im.w > x0 && im.y < y1 && im.y + im.h > y0 && im.w < 0.35 && (x0 ? im.x + im.w >= 0.98 && im.y + im.h >= 0.98 : im.x <= 0.02 && im.y <= 0.02)) ? null : false;   // a picture that sits right in the corner may be our shape
          tl = at(0, 0, 0.14, 0.2, ACCENT_GREEN); br = at(0.86, 0.8, 1, 1, ACCENT_PURPLE);
        }
        if (tl === false || br === false) noAccent.push(pg.slide || pg.n); else if (tl == null || br == null) accentUnsure = true; else accentOk++;
      });
      if (noAccent.length) set("Y4", "fail", `${cap(pagesLabel(noAccent, "slide"))} should have the green shape in the top-left corner and the purple shape in the bottom-right corner.`, pagesLabel(noAccent, "slide"), "Use a slide from the Recykal Brand Deck Template. It already has both shapes.");
      else if (!accentUnsure && inner.length) set("Y4", "pass", "The corner shapes are in place.");

      // Not one sign of the template anywhere: say so first, in one place, instead of leaving it to be read out of three smaller faults.
      // Slides that are one full picture may carry the shapes inside it, so look there before saying there are none.
      let cantSee = accentUnsure; (n >= 2 ? pages.slice(1, closing ? -1 : n) : pages).filter(photoSlide).forEach((pg) => { const px = pg.px || pg.backPx; if (!px) cantSee = true; else if (cornersIn(px).every(Boolean)) accentOk++; });
      const signs = [coverBad, noThanks, noAccent.length > 0].filter(Boolean).length;
      if (noFooter && !accentOk && !cantSee && signs >= (doc.textKnown ? 1 : 2) && (doc.textKnown || n >= 2)) {
        const shape = !ratio || Math.abs(ratio - 16 / 9) <= 0.04 ? "" : Math.abs(ratio - 297 / 210) < 0.02 ? "the pages are A4 sideways instead of 16:9" : "the pages aren't 16:9";
        const diff = [shape, coverBad ? "the cover isn't our black cover" : "", "no slide has our green and purple corner shapes", doc.textKnown ? "no slide has our footer" : "", noThanks ? "there's no “Thank You!” slide at the end" : ""].filter(Boolean);
        delete m.Y2;
        set("Y2", "fail", `This file was made on a different design, so it can't go out as a Recykal presentation. What's different: ${BRAND.joinWords(diff)}.`, n > 1 ? "the whole file" : "", "Open the Recykal Brand Deck Template from the Brand kit, copy your content into it and save it again. Most of the points below will then be fixed too.");
        if (!m.Y4 || m.Y4.status !== "fail") { delete m.Y4; set("Y4", "fail", "The slides don't have the green shape in the top-left corner and the purple shape in the bottom-right corner.", "", "Use the slides from the Recykal Brand Deck Template. They already have both shapes."); }
        if (!doc.textKnown && !m.Y3) set("Y3", "unsure", "We can't read the footer in a picture. Check it by eye.");
        m.Y2.whole = true;
      }
    }

    // HTML pages and emails (the HTML version of the Brand Document Template): logo top-left, footer, Poppins sizes
    if (format === "html" && doc.kind === "html") {
      const pg = pages[0], t = pageText(pg);
      if (/Private\s*(&|and)\s*Confidential/i.test(t) && /©\s*\d{4}/.test(t) && /recykal\.com/i.test(t)) set("Y3", "pass", "The footer is right.");
      else set("Y3", "fail", `The footer should say “Private & Confidential | © ${BRAND.year}, All rights reserved” and link to www.recykal.com.`, "", "Copy the footer from the Recykal HTML template.");
      const logo = pg.images.find((im) => /recykal/i.test(im.alt + " " + im.src)) || pg.images.find((im) => im.x < 0.3 && im.y < 0.15 && im.w < 0.5);
      if (!logo) set("Y8", "fail", "There's no Recykal logo at the top of the page.", "", "Start from the Recykal HTML template. It already has the logo at the top left.");
      else if (!(logo.x < 0.3 && logo.y < 0.2)) set("Y8", "fail", "The Recykal logo isn't at the top left.", "", "Move the logo to the top left, as on the Recykal HTML template.");
      const sizes = {}; pg.texts.forEach((x) => { if (x.footer || !hasWords(x.str)) return; const pt = Math.round(x.pt * 0.75); sizes[pt] = (sizes[pt] || 0) + x.str.length; });
      const body = Object.entries(sizes).sort((a3, b3) => b3[1] - a3[1])[0]; if (body) facts.bodyPt = Number(body[0]);
      if (body && (body[0] < 9.5 || body[0] > 15.5)) set("T2", "fail", `Most of the text is ${body[0] < 9.5 ? "too small" : "too big"} (${body[0]} pt).`, "", "Set normal text to 12 pt. Anything from 10 to 15 pt is fine.");
    }

    // Brand documents (the Brand Document Template): footer on every page, corner shapes, body text size
    if (format === "document" && (doc.kind === "pdf" || doc.kind === "docx")) {
      const footOk = (t) => /Private\s*(&|and)\s*Confidential/i.test(t) && /©\s*\d{4}/.test(t) && /recykal\.com/i.test(t);
      if (doc.kind === "docx") { const t = pageText(pages[0]); if (footOk(t)) set("Y3", "pass", "The footer is right.");
        else set("Y3", "fail", `The footer should say “Private & Confidential I © ${BRAND.year}, All rights reserved” on the left and www.recykal.com on the right.`, "", "Copy the footer from the Brand Document Template."); }
      else if (doc.textKnown) { const miss = pages.filter((pg) => !footOk(pageText(pg))).map((pg) => pg.n);
        if (miss.length) set("Y3", "fail", `The footer is missing on ${pagesLabel(miss, "page")}. Every page needs “Private & Confidential I © ${BRAND.year}, All rights reserved” on the left and www.recykal.com on the right.`, pagesLabel(miss, "page"), "Copy your content into the Brand Document Template. It has the footer on every page.");
        else set("Y3", "pass", "Every page has the footer."); }
      const docInner = (n >= 2 ? pages.slice(1) : pages).filter((pg) => pg.px); const noCorner = [];
      // The template has two layouts. The cover: logo, a short green line and a long thin blue line. Every page after it: no logo, and a wide green
      // shape that fills the top-left corner (14 mm across, 53 mm down). A one-page document may use either.
      const asCover = [];
      docInner.forEach((pg) => {
        const has = (x0, y0, x1, y1, cols, min) => { const a2 = region(pg.px, x0, y0, x1, y1); return !!a2 && a2.share(cols, 18) >= min; };
        const wide = has(0, 0.01, 0.02, 0.1, ACCENT_GREEN, 0.6), thin = has(0.1, 0, 0.16, 0.03, ACCENT_GREEN, 0.05) || has(0, 0.13, 0.095, 0.36, ["#005DFF"], 0.02);
        const purple = has(0.86, 0.88, 1, 1, ACCENT_PURPLE, 0.006);
        if (n >= 2 && !wide && thin) asCover.push(pg.n);
        if (!purple || !(wide || thin)) noCorner.push(pg.n);
      });
      if (asCover.length) set("Y8", "fail", `${cap(pagesLabel(asCover, "page"))} ${asCover.length > 1 ? "use" : "uses"} the cover's layout. The logo and the thin green and blue lines belong on page 1 only.`, pagesLabel(asCover, "page"), "Use an inner page from the Brand Document Template: no logo, a wide green shape at the top left and the purple shape at the bottom right.");
      if (noCorner.length) set("Y4", "fail", `${cap(pagesLabel(noCorner, "page"))} should have the wide green shape in the top-left corner and the purple shape in the bottom-right corner.`, pagesLabel(noCorner, "page"), "Use a page from the Brand Document Template. It already has both shapes.");
      else if (docInner.length) set("Y4", "pass", "The corner shapes are in place.");
      // Body text: the most common size should be 10–15 pt (PDF sizes are a share of the page height; A4 is 842 pt high).
      const sizes = {}; pages.forEach((pg) => pg.texts.forEach((t) => { if (t.footer || !hasWords(t.str)) return; const pt = Math.round(doc.kind === "docx" ? t.pt : t.size * (doc.h || 842)); sizes[pt] = (sizes[pt] || 0) + t.str.length; }));
      const body = Object.entries(sizes).sort((a3, b3) => b3[1] - a3[1])[0];
      if (body) facts.bodyPt = Number(body[0]);
      if (body && (body[0] < 9.5 || body[0] > 15.5)) set("T2", "fail", `Most of the text is ${body[0] < 9.5 ? "too small" : "too big"} (${body[0]} pt).`, "", "Set normal text to 12 pt. Anything from 10 to 15 pt is fine. Page titles are 22 pt.");
    }

    // Y5 · the social media template, on every page: logo, website and strip measured against the guidelines' own template.
    const tplPages = pages.filter((p) => p.tpl);
    if (DIGITAL.includes(format) && tplPages.length) {
      const all = tplPages.map((pg) => Object.assign({ pg }, templateVerdict(pg.tpl, format))); const bad = all.filter((v) => v.probs.length), hazy = all.filter((v) => !v.probs.length && v.unsure.length);
      const many = tplPages.length > 1;
      facts.template = all.slice(0, 12).map((v) => { const t = v.pg.tpl, q = Math.round; return { page: v.pg.n, version: v.centred ? "centred" : "left", logo: t.logo && { x: q(t.logo.x), y: q(t.logo.y), w: q(t.logo.w), match: +t.logo.score.toFixed(2), stretch: +t.logo.stretch.toFixed(2), dark: t.logo.dark },
        website: t.url && t.url.x != null ? { x: q(t.url.x), up: q(t.h - t.url.y) } : null, strip: t.strip && { x: q(t.strip.x), w: q(t.strip.w), t: q(t.strip.t), gap: q(t.strip.gap) }, line: t.line && q(t.h - t.line.y) }; });
      const same = []; bad.forEach((v) => { const say = v.probs.map((p) => cap(p[0])).join(". "); const g = same.find((x) => x.say === say); if (g) g.pages.push(v.pg.n); else same.push({ say, pages: [v.pg.n] }); });
      if (bad.length) set("Y5", "fail", same.slice(0, 3).map((g) => (many ? cap(pagesLabel(g.pages, "page")) + ": " : "") + g.say).join(". ") + ".",
        many ? pagesLabel(bad.map((v) => v.pg.n), "page") : "", [...new Set(bad.flatMap((v) => v.probs.map((p) => cap(p[1]))))].slice(0, 5).join(". ") + ". Or start again from our template (Brand kit → Templates).");
      else if (hazy.length) m.Y5 = { status: "unsure", evidence: cap(hazy[0].unsure.join(". ")) + ". Compare the design with our template by eye.", where: many ? pagesLabel(hazy.map((v) => v.pg.n), "page") : "", fix: "" };
      else set("Y5", "pass", all.every((v) => v.centred) ? "It matches our centred template: logo at the top, website at the bottom." : !TPL[format].strict ? "It matches our template: the logo is at the top left, in the right size." : "It matches our template: logo at the top left, website at the bottom left, black strip on the bottom edge.");

      // The logo itself, now that its artwork has been matched: L1 artwork and L4 lockup, L3 stretching, L6 tagline version.
      const lgs = tplPages.map((p) => p.tpl.logo); const clear = lgs.every((l) => l && l.score >= 0.85);
      const bent = tplPages.filter((p) => p.tpl.logo && p.tpl.logo.score >= 0.75 && Math.abs(p.tpl.logo.stretch - 1) > 0.05);
      if (bent.length) set("L3", "fail", `The logo looks ${bent[0].tpl.logo.stretch > 1 ? "stretched, wider than it should be" : "squeezed, narrower than it should be"}.`, many ? pagesLabel(bent.map((p) => p.n), "page") : "", "Delete it and add the official logo again. To change its size, drag a corner, not a side.");
      else if (clear) { set("L1", "pass", "It's the official logo."); set("L3", "pass", "The logo isn't stretched."); set("L4", "pass", "The logo's parts are in the right place."); set("L6", "pass", "It's the full logo, with “Sustainable Circularity”."); }
    }
    // A post checked under another format would skip the template, so it has to be checked as what it is.
    if ((format === "other" || format === "html") && doc.kind === "image" && ratio) {
      const as = Math.min(W, H) >= 900 ? ["square", "portrait", "story", "landscape"].find((f) => fits(ratio, f)) : W >= 580 && fits(ratio, "email") ? "email" : null;
      if (as) set(format === "html" ? "Y8" : "Y1", "fail", `This looks like ${FORMAT_NAME(as)} (${W} × ${H} px), but you chose “${format === "html" ? "HTML page / email" : "Something else"}”.`, "", `Choose ${{ square: "Social post", portrait: "Portrait post", story: "Story / reel cover", landscape: "Banner / screen", email: "Email header" }[as]} as the format, then check it again.`);
    }

    // Y6 · margins and safe zones (text positions)
    if (doc.textKnown && doc.kind === "pdf") {
      const mg = MARGIN[format] || 0.03; const mgY = format === "document" ? 0.02 : mg * (W / H); const out = [];   // documents: headers and footers sit in the top and bottom margins
      pages.forEach((pg) => pg.texts.forEach((t) => {
        if (t.footer || !hasWords(t.str) || (DIGITAL.includes(format) && t.y > 0.85 && /recykal\.com/i.test(t.str)) || (isSlides && (t.y > 0.9 || /www\.|@|\+91/.test(t.str)))) return;
        if (t.x < mg * 0.8 || t.x + t.w > 1 - mg * 0.8 || t.y < mgY * 0.8 || (t.y + t.h > 1 - mgY * 0.8 && !isSlides)) out.push(`“${snip(t.str, 24)}” (${label(pg)})`);
        else if (format === "story" && (t.y < 250 / 1920 || t.y + t.h > 1 - 250 / 1920)) out.push(`“${snip(t.str, 24)}” too close to the top or bottom (${label(pg)})`);
      }));
      if (out.length) set("Y6", "fail", `This text is too close to the edge: ${[...new Set(out)].slice(0, 4).join(", ")}.`, "", format === "document" ? "Move it in. Keep text at least 12 mm from the edge of the page." : `Move it in. Keep text at least ${Math.round(mg * (PX[format] || PX.slide)[0])} px from the edges${format === "story" ? ", and leave the top and bottom 250 px empty, because app buttons cover them" : ""}.`);
      else if (pages.some((p) => p.texts.length)) set("Y6", "pass", "No text is too close to the edge.");
    } else if (doc.kind === "pptx") {
      const out = []; pages.forEach((pg) => pg.texts.forEach((t) => { if (!t.inherited && hasWords(t.str) && (t.x < -0.002 || t.y < -0.002 || t.x + t.w > 1.002 || t.y + t.h > 1.002)) out.push(`“${snip(t.str, 24)}” (${label(pg)})`); }));
      if (out.length) set("Y6", "fail", `Some text runs off the slide: ${[...new Set(out)].slice(0, 4).join(", ")}.`, "", "Move these text boxes back inside the slide.");
    }

    // I1 · sharp, undistorted pictures;  L3 · the logo mark not distorted
    if (doc.kind !== "image") {
      const target = (PX[format] || PX.slide)[0]; const low = [], stretched = [], logoBad = [];
      const allImgs = pages.flatMap((pg) => pg.images.filter((im) => im.pxW >= 16 && im.pxH >= 16 && (im.vis == null || im.vis > 0.0004)).map((im) => [pg, im]));
      allImgs.forEach(([pg, im]) => {
        const shown = im.w * target; const corner = im.w <= 0.2 && im.y <= 0.2 && (im.x >= 0.75 || im.x <= 0.1);
        const photo = (im.vis != null ? im.vis : im.w * im.h) >= 0.02 && im.pxW >= 200 && im.pxH >= 200;
        if (im.distort > 0.06 && photo) stretched.push(label(pg));
        else if (corner && im.distort > 0.06 && im.w >= 0.02) logoBad.push(`${label(pg)} (stretched)`);
        else if (corner && (im.rot || im.flip)) logoBad.push(`${label(pg)} (rotated or flipped)`);
        if (photo && im.w <= 1.5 && shown >= 150 && im.pxW < shown * 0.65) low.push(label(pg));
      });
      facts.images = { count: allImgs.length, low: low.length, stretched: stretched.length };
      // A PDF doesn't say which pictures are photos (stretched flat frames and shapes look fine), so there the brand team confirms.
      if ((low.length || stretched.length) && doc.kind === "pdf") m.I1 = { status: "unsure", evidence: "Check these pictures by eye. " + [stretched.length ? `They may be stretched on ${BRAND.joinWords([...new Set(stretched)].slice(0, 6))}.` : "", low.length ? `They may be blurry on ${BRAND.joinWords([...new Set(low)].slice(0, 6))}.` : ""].filter(String).join(" "), where: "", fix: "" };
      else if (low.length || stretched.length) set("I1", "fail", [stretched.length ? `A picture is stretched or squashed on ${BRAND.joinWords([...new Set(stretched)].slice(0, 6))}.` : "", low.length ? `A picture is blurry on ${BRAND.joinWords([...new Set(low)].slice(0, 6))}. It's too small for the space it fills.` : ""].filter(String).join(" "), "", [stretched.length ? "Add the stretched picture again, and drag a corner to change its size, not a side." : "", low.length ? "Replace the blurry picture with a bigger, clearer one." : ""].filter(String).join(" "));
      else if (allImgs.length) set("I1", "pass", `We checked ${plural(allImgs.length, "picture")}. None is stretched or blurry.`);
      else if (pages.every((p) => !p.images.length)) set("I1", "na", "No pictures in the file.");
      if (logoBad.length) set("L3", "fail", `The small picture in the corner, usually our logo, has been changed: ${logoBad.slice(0, 4).join(", ")}.`, "", "Delete it and add the official logo again. Don't stretch, turn or flip it.");
    }

    // I5 · stock watermarks in the text layer
    const stock = (allText + " " + (opts.copy || "")).match(STOCK);
    if (stock) set("I5", "fail", `We found “${stock[0]}” in the file. That's a photo website's mark, so we may not have the right to use the picture.`, "", "Use a Recykal photo, or a picture we have paid for.");

    }   // ---- end of what's measured from the file ----

    if (doc.kind === "docx" || doc.kind === "html") Object.values(m).forEach((x) => { if (x) x.where = ""; });   // one page: "where" adds nothing

    // W1–W10 · copy: the file's text plus anything pasted
    const text = [allText, opts.copy || ""].join("\n");
    const copyHits = BRAND.copyMeasured(text, format, audience, m);
    if (text.trim()) {
      const claims = text.split(/\n+|(?<=[.!?])\s+/).filter((s) => /\b(world[- ]class|revolutionary|game[- ]chang(ing|er)|cutting[- ]edge|best[- ]in[- ]class|the best(?! (?:part|way|time|thing|day|place)\b)|number one|unmatched|unparalleled)\b/i.test(s) && !/\d|award|source|ranked|according/i.test(s));
      if (claims.length) set("W8", "fail", `There's no proof for: ${[...new Set(claims.map((c) => c.trim()))].slice(0, 3).map((s) => `“${snip(s, 70)}”`).join(", ")}.`, "", "Add a number, an award or a source that proves it. Or delete the claim.");
      else set("W8", "pass", "No claims without proof.");
    }
    facts.copy = copyHits.slice(0, 15);
    if (!blind && !doc.textKnown && !opts.copy && !pages.some((p) => p.ocrText)) facts.notes.push(ocrFailed ? "We couldn't read the words in the picture. Check your internet, or paste the text in the box to check the wording." : "No text was found in the picture. If it has text, paste it to check the wording.");
    if (pages.some((p) => p.ocrText)) facts.notes.push("We read the words from the picture, and small text can be misread. If we flag a word that's correct in your design, ignore it.");

    // Everything else: the brand team checks it by eye.
    const results = {}, checks = [];
    BRAND.rules.forEach((r) => {
      let res;
      if (r.f.indexOf(format) < 0) res = { status: "na", evidence: "Not used for this format.", where: "", fix: "", by: "rule" };
      else if (m[r.id] && m[r.id].status !== "unsure") res = Object.assign({ by: "measured" }, m[r.id]);
      else res = { status: "unsure", evidence: m[r.id] ? m[r.id].evidence : HOW[r.id] || r.d, where: "", fix: "", by: "reviewer" };
      results[r.id] = res;
      checks.push({ id: r.id, status: res.status, evidence: String(res.evidence).replace(/ \(the page\)/g, "").slice(0, 600), where: String(res.where || "").slice(0, 160), fix: String(res.fix || "").slice(0, 400), by: res.by, whole: res.whole || undefined });
    });
    const ev = BRAND.evaluate(format, results);
    const fails = BRAND.failsOf(checks);
    const eye = checks.filter((c) => c.by === "reviewer");
    const measured = checks.filter((c) => c.by === "measured");
    const criteria = {}; BRAND.groups.forEach(([g]) => { criteria[g] = { rating: ev.qc[g], feedback: fails.filter((c) => R[c.id].g === g).map((c) => c.evidence).join(" ").slice(0, 600) || "No problem found." }; });
    const decision = ev.score < 85 && !ev.held ? ev.decision : "pending";
    const summary = blind
      ? "Brand Astra couldn't look inside this file, so the brand team will check it by eye."
      : fails.length
      ? `${fails.length === 1 ? "1 thing" : fails.length + " things"} to fix before you submit.`
      : ev.held ? "Nothing to fix, but we couldn't confirm the template. The brand team will check it by eye." : "Nothing to fix. The brand team will do the final check by eye.";
    const report = { v: 3, mode: "auto", format, audience, summary: summary.trim(), checks, criteria,
      fixes: fails.map((c) => (c.where ? c.where + ": " : "") + (c.fix || c.evidence)).slice(0, 8),
      deductions: ev.deductions, needsHuman: ev.needsHuman, eye: eye.map((c) => c.id), facts, checkedAt: new Date().toISOString(), file: String(file.name || "").slice(0, 120) };
    return { qc: ev.qc, score: ev.score, decision, needsHuman: ev.needsHuman, report };
  }
  const FORMAT_NAME = (f) => ({ slide: "a presentation", landscape: "a banner", email: "an email header", square: "a social post", portrait: "a portrait post", story: "a story", document: "a brand document" })[f] || "this format";
  function allCaps(text) {
    const out = [];
    String(text || "").split(/[\n.!?]+/).forEach((s) => { const words = s.trim().split(/\s+/).filter((w) => /[A-Za-z]{2,}/.test(w)); if (words.length >= 4 && words.every((w) => w === w.toUpperCase()) && words.filter((w) => !BRAND.ACRONYMS.has(w.replace(/[^A-Z0-9]/g, ""))).length >= 3) out.push(snip(s, 40)); });
    return out.slice(0, 3);
  }
  // What the brand team looks for on the rules a computer can't decide.
  const HOW = {
    L1: "Is it the official logo file? The name shouldn't be retyped and the symbol shouldn't be redrawn.",
    L2: "Is the logo black on white, or white on black? It shouldn't sit on a colour or a photo.",
    L3: "Is the logo straight, and not stretched or squashed?",
    L4: "Is the symbol to the left of the name (or above it), with the usual gap and size?",
    L5: "Is there empty space around the logo, with no text, shapes or busy photo close to it?",
    L6: "Covers, last slides, posts and banners need the full logo with “Sustainable Circularity”. Inner slides can use only the symbol.",
    L7: "Do the product logos look exactly like the official files?",
    I2: "Do the pictures show real people, places, machines and products from our work? No clip art.",
    I3: "Do all the icons have the same line style and colour?",
    I4: "Are partner logos unchanged, about the same size as each other, and smaller than ours?",
    I5: "Is there a photo website's mark on a picture, or anything copied from another brand?",
    Y7: "Do things line up, with even gaps and one clear main point?",
    W9: "Read every word. Look for spelling mistakes, and numbers that don't match each other.",
    Y8: "Does it look like our document template: logo on the cover, page titles, footer and corner shapes?",
  };

  /** Width ÷ height of a PDF's first page and how many pages it has, to guess what kind of file it is. */
  async function pdfShape(file) {
    const L = await pdfjs(), doc = await L.getDocument({ data: new Uint8Array(await file.arrayBuffer()), isEvalSupported: false }).promise;
    try { const v = (await doc.getPage(1)).getViewport({ scale: 1 }); return { ratio: v.width / v.height, pages: doc.numPages }; } finally { doc.destroy(); }
  }
  return { run, read, pdfShape, templateLook, templateVerdict, flatColours, pixelsOf, contrast, HOW, fontLook, readWords, loadFonts };
})();
