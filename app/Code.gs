// ---------- Recykal brand rulebook ----------
// The single source of truth for Brand QC. build.py puts this file at the top of Code.gs (scoring and saving results)
// and inside the page script (the automatic check in check.js, the Brand kit and the demo), so both always use the same rules.
// Sources: "Recykal Marketing Brand Guidelines" (26 pages, cited as p.N), the Recykal company deck
// (Recykal_Deck-3, 17 slides, cited as Deck N) and the Recykal.Market Brand Guidelines v1.0 (cited as RM §N). Change a rule here, run build.py, and both sides pick it up.

const BRAND = (() => {
  const BRAND_ = { get primary() { return primary; }, get secondary() { return secondary; }, get products() { return products; }, get gradients() { return gradients; }, get facts() { return facts; }, get contact() { return contact; }, get groups() { return groups; }, get rules() { return rules; } };
  // Primary palette (p.10). Recykal.Market Green (RM §3) replaces Fern Green.
  const primary = [
    ["Black", "#000000"], ["Bright Blue", "#005DFF"], ["Recykal.Market Green", "#00573F"], ["Blue", "#567DE8"], ["Bright Green", "#1DC797"],
    ["Dark Green", "#049769"], ["Midnight Blue", "#024CBA"], ["Duke Blue", "#0000AF"], ["Medium Purple", "#8460D4"],
  ];
  // Secondary palette: the Recykal.Market supporting colours (RM §3.2). Accents only, at most 10% of a slide, page or post.
  const secondary = [
    ["Near Black", "#1D1D1F", "High-emphasis text, premium details"], ["Stone Grey", "#6B6B6B", "Secondary text, captions, labels"],
    ["Line Grey", "#E5E5EA", "Borders, dividers, card outlines"], ["Soft Surface", "#F5F5F7", "Alternate bands, image stages"],
    ["Green Tint", "#D9E8E2", "Tags, selected filters, soft highlights"], ["Error Red", "#D64045", "Errors and critical warnings only"],
    ["Info Blue", "#4A90B8", "System information only"],
  ];
  const SECONDARY_SHARE = 10;
  // Greetings only: the colours people know a day by. "lead" is for the coloured words and shapes: it reads well on white, and is never gold, yellow or brown. "accent" is only for the thin line and small details.
  // The last three: the plain background of the festive design (black, or light enough for our black logo), and the colour of the words when it is black.
  // [name, how it is written, lead, its name, accent, its name, background, its name, words on black]
  const days = [
    ["Harvest festivals", /pongal|sankranti|\bonam\b|ugadi|baisakhi|vaisakhi|\bbihu\b|\blohri\b|gudi padwa/i, "#2F7D1F", "Leaf Green", "#F28C00", "Turmeric Orange", "#FFF4D9", "very light cream"],
    ["New Year", /new year/i, "#0000AF", "Duke Blue", "#F2A900", "Festive Gold", "#F4F6FA", "very light cool grey"],
    ["Diwali", /diwali|deepavali/i, "#E04E00", "Marigold Orange", "#F2A900", "Lamp Gold", "#000000", "pure black", "#FFB020"],
    ["Holi", /\bholi\b/i, "#C2186B", "Holi Pink", "#7E22CE", "Holi Purple", "#FFFFFF", "pure white"],
    ["Navratri, Dussehra and Ganesh Chaturthi", /navratri|navaratri|dussehra|dasara|durga puja|ganesh|vinayaka/i, "#B91C1C", "Festive Red", "#F2A900", "Lamp Gold", "#FFF1E6", "very light peach"],
    ["Christmas", /christmas|x-?mas/i, "#B91C1C", "Festive Red", "#1B7A3D", "Pine Green", "#F6F3EC", "warm white"],
    ["Eid", /\beid\b|ramzan|ramadan/i, "#0B7A4B", "Emerald Green", "#C99700", "Crescent Gold", "#000000", "pure black", "#4FD6A0"],
    ["Women's Day", /wom[ae]n.?s.? day/i, "#7E22CE", "Women's Day Purple", "#2E8B57", "Women's Day Green", "#F1EAFB", "very light lilac"],
    ["Labour Day", /labou?r day|workers?.? day|\bmay day\b/i, "#B91C1C", "Festive Red", "#F2A900", "Lamp Gold", "#F3F4F6", "very light grey"],
    ["Independence Day and Republic Day", /independence day|republic day/i, "#E65100", "Saffron", "#138808", "India Green", "#FFFFFF", "pure white"],
    ["Environment days", /environment day|earth day|recycling day|world .{0,20}waste|swachh|gandhi|climate|ozone|\bwater day\b/i, "#049769", "Dark Green", "#1DC797", "Bright Green", "#E9F6EE", "very light green"],
  ].map(([name, re, lead, leadName, accent, accentName, ground, groundName, glow]) => ({ name, re, lead, leadName, accent, accentName, ground, groundName, glow }));
  const dayIn = (text) => days.find((d) => d.re.test(String(text || ""))) || null;
  /** The day a finished piece greets people for. "New year" alone can mean a business year, so it needs a greeting beside it. */
  const greetedDay = (text) => { const t = String(text || "").replace(/\s+/g, " "), d = dayIn(t); return d && (d.name !== "New Year" || /(happy|wish\w*|prosperous|joyful|bright|welcome)[^.!?]{0,40}new year|new year.{0,3} (wishes|greetings)|new year 20\d\d/i.test(t)) ? d : null; };
  // Product palettes (p.11–21). A product's colours are allowed only on material about that product.
  const products = [
    // Recykal.Market: white-first, black-led, green for action only, in a 70 / 20 / 10 ratio (RM §3).
    { name: "Recykal.Market", short: "Recykal.Market", re: /\b(recykal\.?\s?market(place)?|marketplace|recommerce|infra business)\b/i, primary: ["#00573F", "#000000", "#FFFFFF"], secondary: ["#F5F5F7", "#D9E8E2", "#1D1D1F", "#6B6B6B"], ratio: "70% white · 20% black · 10% green", ref: "RM §3" },
    { name: "EPR Platform", short: "EPR", re: /\b(EPR|extended producer responsibility)\b/i, primary: ["#005DFF"], secondary: ["#FB4A59", "#F5EFB9", "#48B16E"], ref: "p.13–14" },
    { name: "dDRS", short: "DRS", re: /\b(d?DRS|deposit refund)\b/i, primary: ["#049769"], secondary: ["#FFC484", "#FEF4EB", "#FC8B61"], ref: "p.15–16" },
    // Retearn Brand Guidelines p.8: primary Royal Purple and Muted Magenta; secondary Soft Violet, Forest Green and Skyline Blue.
    { name: "Retearn", short: "Retearn", re: /\b(retearn|reklaim)\b/i, primary: ["#6A398C", "#9C539C"], secondary: ["#A16DC9", "#5B8563", "#00B4D8"], leadName: "Royal Purple", ref: "Retearn guidelines p.8" },
    { name: "Restyle", short: "Restyle", re: /\brestyle\b/i, primary: ["#0000AF", "#3E7D44", "#6A7F8A"], secondary: ["#02A0DD", "#03BADF", "#E5FF76", "#BACCD3"], pastel: ["#96E8FB", "#C0F2F9"], ref: "p.17–19" },
    { name: "Rethink+", short: "Rethink+", re: /\brethink\s?\+?/i, primary: ["#6E5CFA", "#DF6347"], secondary: ["#468646", "#FFC20D", "#FFA800"], leadName: "Violet", ref: "p.20–21" },
    // Not in the Marketing Brand Guidelines; kept from the earlier Recykal brand kit at the brand team's request.
    { name: "Rezolv", short: "Rezolv", re: /\brezolv\b/i, primary: ["#024CBA"], secondary: ["#3AABDD", "#14B8A6", "#B6E3C3"], ref: "earlier brand kit" },
    { name: "Smart Center", short: "Smart Center", re: /\bsmart cent(er|re)s?\b/i, primary: ["#2F8D6A"], secondary: ["#48B16E", "#C2E7DD", "#B4D7B9"], leadName: "Green", ref: "earlier brand kit" },
  ];
  // Accents built into the master deck itself (Deck 1–17): allowed everywhere.
  const templateAccents = ["#FFFFFF", "#6E5CE1", "#6E5CFA", "#34AB8B", "#F6F8FB", "#F3F3F3"];   // master deck and 2026 template accents
  const gradients = [{ from: "#6E5CFA", to: "#DF6347", product: "Rethink+" }];
  const contact = { web: "www.recykal.com", email: "marketing@recykal.com", phone: "+91 7799996255" };
  const year = new Date().getFullYear();

  const groups = [
    ["logo", "Logo"], ["colour", "Colour"], ["type", "Typography"], ["layout", "Template & layout"], ["imagery", "Imagery"], ["copy", "Copy & facts"],
  ];
  const ALL = ["slide", "square", "portrait", "story", "landscape", "email", "document", "html", "other"];
  const DIGITAL = ["square", "portrait", "story", "landscape", "email"];
  // sev: critical (−25, caps the score at 59) · major (−10, caps at 84) · minor (−3). m: measured exactly by code where the file allows it.
  const rules = [
    { id: "L1", g: "logo", sev: "critical", t: "Official logo artwork", d: "Use the supplied logo: the Recykal mark with the lowercase “recykal” wordmark. Never retype the wordmark in another font or redraw the mark.", ref: "p.2–5, p.9" },
    { id: "L2", g: "logo", sev: "critical", t: "Black or white logo only", d: "Black logo on white or light backgrounds, white logo on black. A logo on Bright Blue, Recykal.Market Green, Blue, Bright Green, Dark Green, Midnight Blue, Duke Blue, Medium Purple or a gradient is a listed misuse.", ref: "p.7–8, RM §2" },
    { id: "L3", g: "logo", sev: "critical", t: "Logo not distorted", d: "Never stretch, squash, rotate, tilt or skew the logo.", ref: "p.9" },
    { id: "L4", g: "logo", sev: "major", t: "Lockup unchanged", d: "Mark left of the wordmark (primary) or above it (secondary). Never swap sides, re-space or resize the mark against the wordmark, set the name in capitals, or outline it.", ref: "p.2–5, p.9" },
    { id: "L5", g: "logo", sev: "major", t: "Safe space and clean background", d: "Keep the safe space around the logo free of text and graphics. Never place it on a busy photo.", ref: "p.6, p.9" },
    { id: "L6", g: "logo", sev: "minor", t: "Right logo version for the format", d: "Full logo with the “Sustainable Circularity” tagline on covers, closing slides, posts and banners; the mark alone, top-right, on inner slides; the logo in the header of brand documents, as in the Brand Document Template.", ref: "p.3, Deck 1–17" },
    { id: "L7", g: "logo", sev: "major", t: "Product logos as supplied", d: "Product lockups and app icons (Marketplace Seller/Buyer, EPR Platform, dDRS, Retearn, Restyle, Rethink+) used exactly as supplied, with the product name in its product colour. Mark n/a if none appear.", ref: "p.11–21" },

    { id: "C1", g: "colour", sev: "critical", m: true, t: "Recykal palette only", d: "Every colour comes from the primary palette, the secondary palette (accents only, at most 10% of the design), white, neutral greys, or the palette of the product being shown. A greeting for a special day may use that day's colours.", ref: "p.10, RM §3" },
    { id: "C2", g: "colour", sev: "major", m: true, t: "The product's own colour leads", d: "On material about one product, that product's primary colour is the main colour, e.g. Dark Green #049769 for dDRS. A product palette is used only on that product's material, e.g. the EPR Platform red #FB4A59 doesn't belong on a Marketplace slide.", ref: "p.12–21; Rezolv and Smart Center from the earlier brand kit" },
    { id: "C3", g: "colour", sev: "major", m: true, t: "No unapproved gradients", d: "Solid colours only. The one approved gradient is Rethink+ purple #6E5CFA to coral #DF6347, on Rethink+ material.", ref: "p.8, p.21" },
    { id: "C4", g: "colour", sev: "minor", m: true, t: "Readable contrast", d: "Text is easy to read against its background (aim for 4.5:1 for body text). No gold, yellow or brown words on a light background.", ref: "p.10" },

    { id: "T1", g: "type", sev: "critical", m: true, t: "Poppins only", d: "All text in Poppins (Light, Regular, Medium, SemiBold, Bold or ExtraBold). No Arial, Calibri, Times, Montserrat or any other font.", ref: "p.22" },
    { id: "T2", g: "type", sev: "minor", m: true, t: "Clear type hierarchy", d: "Headlines in Bold or SemiBold, body in Regular or Medium; slide titles pair a light word with a bold word, as in “Our Solutions”.", ref: "p.22, Deck 3–16" },
    { id: "T3", g: "type", sev: "minor", m: true, t: "No faux styling", d: "No all-caps paragraphs, underlines for emphasis, outlined, shadowed or stretched type.", ref: "p.22" },

    { id: "Y1", g: "layout", sev: "critical", m: true, f: ["slide", "square", "portrait", "story", "landscape", "email", "document", "other"], t: "Right size and ratio", d: "Presentation 16:9 (1920×1080) · post 1080×1080 · portrait 1080×1350 · story 1080×1920 · banner 1920×1080 · email header 650×250, or 1300×500 for sharper pictures · brand document A4 portrait (US Letter accepted).", ref: "p.23–26" },
    { id: "Y2", g: "layout", sev: "major", m: true, f: ["slide"], t: "Master deck structure", d: "Cover on black (or a dark photo) with the full logo and tagline; content slides with the title at the top left (and the Recykal mark top-right where the layout has it); a closing “Thank You!” slide with www.recykal.com, marketing@recykal.com and +91 7799996255. A deck that isn't on the template at all is a “Must fix”.", ref: "Deck 1, 2–16, 17" },
    { id: "Y3", g: "layout", sev: "major", m: true, f: ["slide", "document", "html"], t: "Footer on every page", d: `Slides: “Private & Confidential” bottom-left and “© ${year}, All rights reserved” bottom-right. Documents: “Private & Confidential I © ${year}, All rights reserved” bottom-left and www.recykal.com bottom-right. Always the current year.`, ref: "Deck 1–16" },
    { id: "Y4", g: "layout", sev: "minor", m: true, f: ["slide", "document"], t: "Template corner shapes", d: "The green diagonal top-left and purple diagonal bottom-right from the master deck; no extra decorative shapes.", ref: "Deck 2–16" },
    { id: "Y5", g: "layout", sev: "critical", m: true, hold: true, f: DIGITAL, t: "Social media template", d: "Built on the official template. Posts: logo with tagline top-left, 50 px from the edges; www.recykal.com bottom-left, lined up with the logo; under it the black strip, 10 px thick and as wide as the logo, touching the bottom edge; no divider lines in the footer. The centred version has the logo at the top centre, the website at the bottom centre and no strip. Stories and banners: logo with tagline top-left, 100 px (story) or 60 px (banner) from the edges. Email header (650×250): logo with tagline top-left, 20 px from the edges and 121 px wide.", ref: "Social Media Template" },
    { id: "Y6", g: "layout", sev: "minor", m: true, t: "Margins and safe zones", d: "Text inside the margins; on a story, only the logo goes in the top or bottom 250 px.", ref: "p.24–26" },
    { id: "Y8", g: "layout", sev: "major", f: ["document", "html"], t: "Brand Document Template", d: "Built on the Brand Document Template (or its HTML version for web pages and emails): a cover with the full Recykal logo top-left and a large Bold title (Poppins Bold 45 pt), then pages without the logo, with the wide green shape at the top left and section titles in Bold + Normal (22 pt), subject titles in Medium (18 pt), subheadings in Medium (12 pt) and body text in Poppins 10–15 pt, all in black #000000; the template's corner shapes and footer kept; no extra decorative shapes.", ref: "Brand Document Template" },
    { id: "Y7", g: "layout", sev: "minor", t: "Clean alignment", d: "Elements aligned to a grid with consistent spacing and one clear focal point; no clutter or overlapping elements.", ref: "Deck 2–16" },

    { id: "I1", g: "imagery", sev: "major", m: true, t: "Sharp images", d: "No pixelated, stretched or badly cropped photos, screenshots or icons. Mark n/a if there are no images.", ref: "Deck 7–16" },
    { id: "I2", g: "imagery", sev: "minor", t: "Relevant, real context", d: "Real waste-management and circular-economy context: Recykal people, facilities, devices and products. No cheesy clip art.", ref: "Deck 1, 7–16" },
    { id: "I3", g: "imagery", sev: "minor", t: "Consistent icons", d: "Icons in one outline style and colour, as in the master deck.", ref: "Deck 4–16" },
    { id: "I4", g: "imagery", sev: "major", t: "Partner and client logos", d: "Partner, client and award logos unaltered, evenly sized and never larger than the Recykal logo. Mark n/a if none appear.", ref: "Deck 2–3" },
    { id: "I5", g: "imagery", sev: "critical", t: "Rights-safe imagery", d: "No stock-photo watermarks and nothing copied from another brand's campaign.", ref: "" },

    { id: "W1", g: "copy", sev: "major", m: true, t: "Company name", d: "“Recykal” with a capital R in text, never misspelled or in capitals. The lowercase form belongs only to the logo.", ref: "p.2" },
    { id: "W2", g: "copy", sev: "critical", m: true, t: "Funding figure", d: "The only funding figure is “$68M+ raised to date”.", ref: "Deck 3" },
    { id: "W3", g: "copy", sev: "major", m: true, t: "Approved figures", d: "Every company figure matches the approved fact sheet.", ref: "Deck 2–9" },
    { id: "W4", g: "copy", sev: "major", m: true, t: "Product names", d: "Recykal.Market, Marketplace, Recommerce, Infra Business, Deposit Refund System (DRS), DRS Platform, Retearn, reklaim Ace/Pro/Neo/Mini/Go, Sustainability Suite, EPR, AFR, dDRS, Restyle, Rethink+, Rezolv, Smart Center.", ref: "Deck 4–16, p.11–21" },
    { id: "W5", g: "copy", sev: "major", m: true, t: "Respectful language", d: "Say “waste collectors” or “informal waste workers” and “waste”; never rag pickers, garbage or trash.", ref: "Deck 6" },
    { id: "W6", g: "copy", sev: "minor", m: true, t: "Indian/British spelling", d: "behaviour, colour, organisation, recognise.", ref: "Deck 4" },
    { id: "W7", g: "copy", sev: "minor", m: true, f: ALL.filter((k) => k !== "email"), t: "Acronyms spelled out", d: "“Extended Producer Responsibility (EPR)”, “Deposit Refund System (DRS)” and “Alternative Fuel & Raw Material (AFR)” on first use for external audiences. An email header is too small for this, so there it belongs in the email itself.", ref: "Deck 7, 14" },
    { id: "W8", g: "copy", sev: "minor", m: true, t: "Claims backed up", d: "No superlatives such as world-class, best or revolutionary without a number, award or source.", ref: "Deck 2" },
    { id: "W9", g: "copy", sev: "major", t: "Proofread", d: "No typos, grammar errors, placeholder text (Lorem ipsum, XX, TBD) or inconsistent numbers.", ref: "" },
    { id: "W11", g: "copy", sev: "major", m: true, t: "Recykal.Market language", d: "On Recykal.Market material, sound like a verified B2B marketplace: procure, source, list, enquire, verified, traceable. No guaranteed prices, buyers or sales, no “cheapest” or “waste revolution” lines, no brokerage or scrap-dealing language, and never imply Recykal physically recycles the material.", ref: "RM §8" },
    { id: "W10", g: "copy", sev: "minor", m: true, t: "Contact details", d: "www.recykal.com, marketing@recykal.com and +91 7799996255 exactly as in the deck.", ref: "Deck 17" },
  ];
  rules.forEach((r) => { r.f = r.f || ALL; });
  const ruleById = {}; rules.forEach((r) => { ruleById[r.id] = r; });
  const POINTS = { critical: 25, major: 10, minor: 3 };
  const CAP = { critical: 59, major: 84 };

  // Approved facts (Deck slides; a few from recykal.com, marked).
  const facts = [
    ["Mission", "Drive behavioural change for 1 billion people towards responsible waste management", "Deck 2, 4"],
    ["Funding", "$68M+ raised to date, the only figure to use", "Deck 3"],
    ["Material channelised", "Over 4.5 million MT", "Deck 5"],
    ["Ecosystem", "650+ brands · 675+ recyclers & co-processors · 5000+ service providers & aggregators", "Deck 5"],
    ["Enterprises", "Trusted sustainability partner of 600+ enterprises", "Deck 2"],
    ["Impact", "1,42,50,000+ MT CO₂ eq mitigated · 11,75,00,000+ m³ water · 2,25,00,000+ MWh electricity · 1,25,00,000+ MT coal saved", "Deck 5"],
    ["DRS", "Digital India Awards 2022 for India's first digital DRS, deployed at Kedarnath, Uttarakhand", "Deck 7"],
    ["DRS Platform", "2x faster returns · 85% lower infra cost · 100% fraud prevention", "Deck 8"],
    ["Retearn", "9 design rights · 4* patent rights · 2 countries · 3 Indian states · ~90% collection rate · 1 Cr+ bottles collected · fastest 1 million collection in the Himalayan region in 53 days", "Deck 9"],
    ["Recykal.Market", "Three pillars, one brand: Marketplace (recyclables), Recommerce (asset liquidation), Infra Business (trading & processing)", "Deck 10"],
    ["Contact", "www.recykal.com · marketing@recykal.com · +91 7799996255", "Deck 17"],
    ["Recykal.Market (website)", "10K+ verified businesses · ₹2,500 Cr+ value generated · 28+ states and UTs", "recykal.market"],
    ["Team (website)", "600+ employees", "recykal.com/about-us"],
  ];
  const num = (s) => Number(String(s).replace(/[,\s]/g, ""));
  // Company-figure claims: "<n>+ <noun>" or "+<n> <noun>" must match the approved number.
  const claim = (noun) => new RegExp(`(?:\\+\\s?(\\d[\\d,]*)|(\\d[\\d,]*)\\s?\\+)\\s*(?:${noun})\\b`, "gi");
  const factChecks = [
    { re: claim("brands"), ok: 650, say: "650+ brands", ref: "Deck 5" },
    { re: claim("recyclers"), ok: 675, say: "675+ recyclers & co-processors", ref: "Deck 5" },
    { re: claim("service providers|aggregators"), ok: 5000, say: "5000+ service providers & aggregators", ref: "Deck 5" },
    { re: claim("enterprises"), ok: 600, say: "600+ enterprises", ref: "Deck 2" },
    // Tonnes of coal or CO₂ are impact figures, checked further down.
    { re: /(\d[\d.]*)\s*(?:million|mn|m)\s*\+?\s*(?:MT|metric tonnes|tonnes|tons)\b(?!\s*(?:of\s+)?(?:CO(?:₂|2|,|e\b|\s*eq)|carbon|coal))/gi, ok: 4.5, say: "over 4.5 million MT channelised", ref: "Deck 5" },
    // Indian digit grouping, e.g. "7,00,000 MT" or "30,00,000+ MT": counts below the approved 4.5 million are out of date.
    { re: /\b(\d{1,2},\d{2},\d{2},\d{3}|\d{1,2},\d{2},\d{3})\s*\+?\s*(?:MT|metric tonnes|tonnes|tons)\b(?!\s*(?:of\s+)?(?:CO(?:₂|2|,|e\b|\s*eq)|carbon|coal))/gi, ok: 4500000, atLeast: true, say: "over 4.5 million MT (45,00,000+ MT) channelised", ref: "Deck 5" },
    { re: /(\d[\d.]*)\s*(?:cr|crore)\s*\+?\s*bottles\b/gi, ok: 1, say: "1 Cr+ bottles collected", ref: "Deck 9" },
    { re: /~?\s?(\d+)\s*%\s*collection rate/gi, ok: 90, say: "~90% collection rate", ref: "Deck 9" },
    { re: /(\d+)\s*%\s*lower infra(?:structure)? costs?\b/gi, ok: 85, say: "85% lower infra cost", ref: "Deck 8" },
    { re: /(\d+)\s*%\s*fraud prevention\b/gi, ok: 100, say: "100% fraud prevention", ref: "Deck 8" },
    { re: /(\d[\d.]*)\s*[x×]\s*faster returns\b/gi, ok: 2, say: "2x faster returns", ref: "Deck 8" },
    { re: /(\d+)\s*design rights\b/gi, ok: 9, say: "9 design rights", ref: "Deck 9" },
    { re: /(\d+)\s*\*?\s*patent rights\b/gi, ok: 4, say: "4* patent rights", ref: "Deck 9" },
    { re: /fastest 1 million[^.]{0,60}?\bin\s+(\d+)\s*days\b/gi, ok: 53, say: "Fastest 1 million collection in the Himalayan region in 53 days", ref: "Deck 9" },
  ];
  // Impact figures (Deck 5), written in full ("1,42,50,000+ MT") or in words ("14.25 million MT", "1.42 Cr MT"). Only a number of
  // about the same size is taken for our total, so one client's "500 MT of coal" or a national figure isn't flagged.
  const AMOUNT = "(\\d[\\d,]*(?:\\.\\d+)?)\\s*(million|mn|crores?|cr|lakhs?)?\\s*\\+?\\s*", TONNES = "(?:MT|metric tonnes|tonnes|tons)\\s*(?:of\\s+)?";
  const SCALE = { m: 1e6, c: 1e7, l: 1e5 };
  const impact = [
    { re: new RegExp(AMOUNT + TONNES + "(?:CO(?:₂|2|,|e\\b|\\s*eq)|carbon)", "gi"), ok: 14250000, say: "1,42,50,000+ MT of CO₂ eq mitigated" },
    { re: new RegExp(AMOUNT + "(?:m³|m3|cubic met(?:re|er)s?)", "gi"), ok: 117500000, say: "11,75,00,000+ m³ of water saved" },
    { re: new RegExp(AMOUNT + "MWh", "gi"), ok: 22500000, say: "2,25,00,000+ MWh of electricity saved" },
    { re: new RegExp(AMOUNT + TONNES + "coal", "gi"), ok: 12500000, say: "1,25,00,000+ MT of coal saved" },
  ];
  // Figures from the earlier deck, known by the number and its unit: on a slide the label is often in another row.
  const oldFigures = [["94,50,000", "MT", 0], ["7,80,00,000", "M", 1], ["1,50,00,000", "MWh", 2], ["84,00,000", "MT", 3]]
    .map(([n, unit, i]) => ({ n, i, re: new RegExp("(?<![\\d,])" + n + "\\s*\\+?\\s*" + unit, "i") }));

  // Is a number about Recykal, or about India, another country, an event or one project? The nearest clue in the sentence decides.
  // With no clue, only a number of about the same size as ours is taken for ours.
  const OURS = /\brecykal\b|\bchanneli[sz]\w*|\bdiverted\b|\bwe\b|\bwe['’]ve\b|\bour (?:network|platform|ecosystem|partners?|marketplace|impact|journey)\b|\btrusts?\b|\btrusted\b|\bonboarded\b/gi;
  const THEIRS = /\bindia['’]?s? (?:\w+ ){0,2}(?:generat|produc|creat|recycl|has\b|have\b|makes?\b|dumps?\b|throws?\b|emits?\b|uses?\b|annual|yearly)\w*|\b(?:generat|produc)(?:es?|ed|ing)\b|\b(?:world|worldwide|global|globally|countries|country|nation|cities|humans|people)\b|\b(?:a|per|every|each) year\b|\b(?:annually|yearly|per annum)\b|\btargets?\b|\bby 20\d\d\b|\b(?:cpcb|germany|norway|sweden|finland|denmark|lithuania|netherlands|europe|china|usa)\b|\b(?:joined|joining|attended|attending|participated|exhibitors?|events?|summit|booth|stall)\b/gi;
  const PROJECT = /\bfor (?:one|a|an|this|each) (?:\w+ )?(?:client|brand|company|customer|city|site)\b|\b(?:project|pilot|plant|facility)\b/i;
  function aboutUs(text, at, len, ratio) {
    const before = text.slice(Math.max(0, at - 110), at).split(/[.!?;•|](?=\s)|\n\s*\n/).pop(), after = text.slice(at + len, at + len + 110).split(/[.!?;•|](?=\s|$)|\n\s*\n/)[0];
    if (PROJECT.test(before + " # " + after)) return false;
    const gap = (re) => { let g = Infinity; for (const m of before.replace(/\s/g, " ").matchAll(re)) g = Math.min(g, before.length - m.index - m[0].length); for (const m of after.replace(/\s/g, " ").matchAll(re)) g = Math.min(g, m.index); return g; };
    const ours = gap(OURS), theirs = gap(THEIRS);
    return ours === Infinity && theirs === Infinity ? ratio >= 0.3 && ratio <= 3 : ours <= theirs;
  }

  const MARKET = /\brecykal\.?\s?market\b|\bmarketplace\b/i;
  // Copy rules. Each hit points at a rule; "tip" hits are shown but never fail a rule. "when": the text must match it.
  const copyRules = [
    { r: "W1", re: /\b(recycal|recykle|recykel|recykall|rekykal|re-kykal|recykl|recykel)\b/gi, sev: "error", msg: (m) => `Spell the company name “Recykal”, not “${m}”.` },
    { r: "W1", re: /(?<![\w.@/-])recykal(?![\w.@])/g, sev: "warn", msg: () => "Write “Recykal” with a capital R. Only the logo uses a small r." },
    // Capitals inside a sentence only: a label set all in capitals as a design style ("HOW RECYKAL HELPS") is fine.
    { r: "W1", re: /\bRECYKAL\b/g, sev: "warn", ctx: (t, i) => { const before = (t.slice(Math.max(0, i - 40), i).match(/([A-Za-z]{2,})[^A-Za-z]*$/) || [])[1], after = (t.slice(i + 7, i + 47).match(/^[^A-Za-z]*([A-Za-z]{2,})/) || [])[1];
      const caps = (w) => !!w && w === w.toUpperCase(); return !(caps(before) || caps(after)); }, msg: () => "Write the company name as “Recykal”, not in capitals." },
    // Funding claims only: an amount next to raised / funding / investment.
    { r: "W2", re: /(?:raised|funding|funded|investment|invested|series [a-f])[^.\n]{0,40}?(?:USD\s?|US\$|\$|₹|INR\s?)\s?\d[\d.,]*\s?(?:M|Mn|million|Cr|crore|B|bn|billion)\b\+?|(?:USD\s?|US\$|\$|₹|INR\s?)\s?\d[\d.,]*\s?(?:M|Mn|million|Cr|crore|B|bn|billion)\b\+?[^.\n]{0,25}?(?:raised|funding|investment)/gi, sev: "error", test: (m) => !/\$\s?68\s?(M|Mn|million)/i.test(m), msg: (m) => `“${m}” isn't our funding figure. Write “$68M+ raised to date”.` },
    { r: "W2", re: /\$\s?68\s?(M|Mn|million)(?!\+)/gi, sev: "warn", msg: () => "Write the funding figure exactly as “$68M+ raised to date”." },
    { r: "W4", re: /\bdeposit[- ]return (system|scheme)s?\b/gi, sev: "error", msg: () => "Write “Deposit Refund System (DRS)”." },
    { r: "W4", re: /\bRe-?tearn\b|\bRETEARN\b|\bReTearn\b/g, sev: "warn", test: (m) => m !== "Retearn", msg: () => "Write it as “Retearn”." },
    { r: "W4", re: /\bReklaim\b|\bRe-klaim\b|\bRECLAIM (Ace|Pro|Neo|Mini|Go)\b|\breclaim (Ace|Pro|Neo|Mini|Go)\b/g, sev: "warn", msg: () => "Write “reklaim” in small letters: reklaim Ace, Pro, Neo, Mini, Go." },
    { r: "W4", re: /\bRecykal ?Market(?!place)\b|\brecykal market\b|\bRecykal\. Market\b/gi, sev: "warn", test: (m) => m !== "Recykal.Market", msg: () => "Write it as “Recykal.Market”, with a dot and no space." },
    { r: "W4", re: /\bRe-think\s?\+|\bReThink\s?\+?|\bRETHINK\s?\+|\bRethink \+/g, sev: "warn", msg: () => "Write it as “Rethink+”." },
    { r: "W4", re: /\bRe-?style\b|\bRESTYLE\b/g, sev: "warn", test: (m) => m !== "Restyle" && m !== "restyle", msg: () => "Write it as “Restyle”." },
    { r: "W4", re: /\bDDRS\b|\bD-DRS\b/g, sev: "warn", msg: () => "Write it as “dDRS”." },
    { r: "W4", re: /\b(Rezolve|Resolv|ReZolv|REZOLV)\b/g, sev: "warn", msg: () => "Write it as “Rezolv”." },
    { r: "W4", re: /\bE-?P-?R Loop\b/gi, sev: "tip", msg: () => "Product logos call it “EPR Platform”." },
    { r: "W5", re: /\brag[- ]?pickers?\b|\bkabadiwala?s?\b/gi, sev: "error", msg: () => "Say “waste collectors” or “informal waste workers”." },
    { r: "W5", re: /\b(garbage|trash|rubbish|junk)\b/gi, sev: "warn", msg: (m) => `Say “waste” instead of “${m}”.` },
    { r: "W6", re: /\bbehavior(al|s)?\b/gi, sev: "warn", msg: (m) => `Write “${m.replace(/behavior/i, (x) => x[0] + "ehaviour")}”.` },
    { r: "W6", re: /\bcolor(s|ed|ful)?\b/gi, sev: "warn", msg: (m) => `Write “${m.replace(/olor/i, "olour")}”.` },
    { r: "W6", re: /\b(organiz|recogniz|utiliz|prioritiz|optimiz|digitiz|minimiz|maximiz)(e|es|ed|ing|ation|ations)\b/gi, sev: "warn", msg: (m) => `Write “${m.replace(/iz/i, "is")}”, with an s.` },
    { r: "W6", re: /\b(center|centers|fiber|liter|meter)\b/gi, sev: "tip", msg: (m) => `Indian/British spelling: “${m.replace(/er(s?)$/i, "re$1")}” (ignore if it's a proper name).` },
    { r: "W8", re: /\b(world[- ]class|revolutionary|game[- ]chang(ing|er)|cutting[- ]edge|best[- ]in[- ]class|the best(?! (?:part|way|time|thing|day|place)\b)|number one|unmatched|unparalleled)\b/gi, sev: "tip", msg: (m) => `Give proof for “${m}”: a number, an award or a source.` },
    { r: "W8", re: /\b(eco[- ]friendly|100% green|go green)\b/gi, sev: "tip", msg: (m) => `“${m}” is vague. Say what changes: tonnes recovered, CO₂ avoided, containers returned.` },
    { r: "W9", re: /\b(lorem ipsum|dolor sit amet|TBD|TBC|placeholder|insert (text|image|logo) here)\b|\[[^\]]{0,30}(insert|add|tbd)[^\]]{0,30}\]|\bXX+\b|\b00\/00\b/gi, sev: "error", msg: (m) => `“${m}” looks like sample text. Replace it with the real text, or delete it.` },
    { r: "W9", re: /!{2,}|\?{2,}/g, sev: "warn", msg: () => "Use only one ! or ? at a time." },
    { r: "W9", re: /\b(\w+) \1\b/g, sev: "warn", test: (m) => !/^(\d+) \1$/.test(m) && !/^(\w{1,2}) \1$/.test(m) && !/^(that that|had had)$/i.test(m), msg: (m) => `“${m}” is written twice. Delete one.` },
    // Recykal.Market language (RM §8): only when the text is about Recykal.Market.
    { r: "W11", when: MARKET, re: /\bguarantee(d|s)?\s+(?:\w+\s+){0,2}(prices?|rates?|buyers?|sellers?|sales?|orders?|supply|profits?|returns?)\b/gi, sev: "error", msg: (m) => `Don't promise “${m}”. Say that buyers are verified, prices are easy to see and enquiries are quick.` },
    { r: "W11", when: MARKET, re: /\b(cheapest|cheap scrap|lowest price|best price|grab now|final offer|waste sale|cheapest deal|sell everything)\b/gi, sev: "error", msg: (m) => `“${m}” sounds like a street scrap sale. Say “Request pricing”, “Explore materials” or “List material”.` },
    { r: "W11", when: MARKET, re: /\b(brokerage|broker|scrap deal(ing|er)?s?|waste dumping|informal buyers?)\b/gi, sev: "warn", msg: (m) => `Avoid “${m}”. Recykal.Market is a verified B2B marketplace for recyclable materials.` },
    { r: "W11", when: MARKET, re: /\b(waste revolution|save the planet|ban plastics?|say no to plastics?|anti[- ]plastic|plastic is evil|blockchain)\b/gi, sev: "warn", msg: (m) => `Avoid “${m}”. Say what the business gains, such as knowing where its material came from.` },
    { r: "W11", when: MARKET, re: /\bwe recycle\b|\brecykal recycles\b|\brecycled by recykal\b/gi, sev: "warn", msg: () => "Don't say Recykal recycles the material itself. We connect verified buyers and sellers." },
    { r: "W11", when: MARKET, re: /\b(trade|trading|directory|listing page)\b/gi, sev: "tip", msg: (m) => `Prefer “procure”, “source” or “list material” over “${m}”, unless it names a business line.` },
    { r: "W10", re: /(?<!\bbrand\.)\b(?:www\.)?recykal\.(?!com\b|market\b)[a-z]{2,}\b/gi, sev: "warn", msg: (m) => `The website is “www.recykal.com”, not “${m}”.` },
    { r: "W10", re: /\bmarketing@recykal\.(?!com\b)[a-z]+\b|\b(?:info|contact|hello)@recykal\.com\b/gi, sev: "warn", msg: () => "Use “marketing@recykal.com” as the contact email." },
    // Our own number with a loose digit after a space is fine: the picture reader sometimes sees a digit in the photo beside it.
    { r: "W10", re: /(?:\+91|\b91)[\s-]?\d[\d\s-]{8,12}\d/g, sev: "warn", test: (m) => m.replace(/\D/g, "").slice(-10) !== "7799996255" && !/^\+?91[\s-]?7799996255\s/.test(m), msg: (m) => `“${m}” isn't the company number. Use “+91 7799996255”, or check it's meant to be a personal number.` },
    // Our own number, written another way (+91 77999 96255, 07799996255, 7799996255 …): one spelling everywhere. A missing space after +91 is let through, because the picture reader sometimes drops it.
    { r: "W10", re: /(?:(?:\+\s?)?91[\s-]*|\b0)?7[\s-]*7[\s-]*9[\s-]*9[\s-]*9[\s-]*9[\s-]*6[\s-]*2[\s-]*5[\s-]*5(?!\d)/g, sev: "warn", test: (m) => m.replace(/\u00a0/g, " ").replace(/^\+917/, "+91 7") !== contact.phone, msg: () => `Write our phone number exactly like this: “${contact.phone}”.` },
    { r: "Y3", re: /\bPrivate (and|&amp;) Confidential\b|\bprivate & confidential\b|\bPRIVATE & CONFIDENTIAL\b/g, sev: "warn", msg: () => "Write the footer exactly as “Private & Confidential”." },
    { r: "Y3", re: /©\s?(\d{4})/g, sev: "error", test: (m) => Number(m.replace(/\D/g, "")) !== year, msg: (m) => `The year is old: “${m}”. Write “© ${year}, All rights reserved”.` },
  ];
  const ACRONYMS = new Set(["RECYKAL", "EPR", "DRS", "DDRS", "AFR", "MRF", "MRFS", "ESG", "CPCB", "MOEFCC", "GST", "OEM", "OEMS", "IOT", "CSR", "PET", "HDPE", "RDF", "ELV", "APAC", "FMCG", "B2B", "SKU", "QR", "GS1", "PPT", "CEO", "COO", "CFO", "CSO", "CBO", "CIO", "CPO", "USD", "INR", "MEITY", "NULP", "ABBY", "HSBC", "SAMSUNG", "PEPSICO", "THANK", "YOU", "USPS"]);

  /** Copy check: hits [{r, sev, quote, msg}] for a text, for one format and audience. */
  function checkCopy(text, opts) {
    const out = []; opts = opts || {};
    if (!text || !String(text).trim()) return out;
    text = String(text);
    const applies = (id) => !opts.format || ruleById[id].f.indexOf(opts.format) >= 0;
    copyRules.forEach((cr) => {
      if (cr.when && !cr.when.test(text)) return;
      cr.re.lastIndex = 0; const seen = {}; let m;
      while ((m = cr.re.exec(text))) {
        const w = m[0].trim();
        if (m.index === cr.re.lastIndex) cr.re.lastIndex++;
        if (cr.test && !cr.test(w)) continue;
        if (cr.ctx && !cr.ctx(text, m.index)) continue;
        if (seen[w.toLowerCase()]) continue; seen[w.toLowerCase()] = 1;
        out.push({ r: cr.r, sev: applies(cr.r) ? cr.sev : "tip", quote: w, msg: cr.msg(w) });
      }
    });
    factChecks.forEach((fc) => {
      fc.re.lastIndex = 0; let m; const seen = {};
      while ((m = fc.re.exec(text))) {
        const n = num(m[1] || m[2]); if (!n || n === fc.ok || (fc.atLeast && n >= fc.ok) || seen[m[0]] || !aboutUs(text, m.index, m[0].length, n / fc.ok)) continue; seen[m[0]] = 1;
        out.push({ r: "W3", sev: "error", quote: m[0].trim(), msg: `Change “${m[0].trim()}” to “${fc.say}”.` });
      }
    });
    const flagged = {};
    oldFigures.forEach((o) => {
      if (!o.re.test(text)) return; flagged[o.n] = 1;
      out.push({ r: "W3", sev: "error", quote: o.n, msg: `Change “${o.n}” to “${impact[o.i].say}”.` });
    });
    impact.forEach((im) => {
      im.re.lastIndex = 0; let m;
      while ((m = im.re.exec(text))) {
        const n = num(m[1]) * (m[2] ? SCALE[m[2][0].toLowerCase()] : 1), off = n / im.ok;
        // One of our other approved impact figures next to this label is a slide read row by row, not a mistake.
        if (off < 0.3 || off > 3 || flagged[m[1]] || impact.some((x) => Math.abs(n / x.ok - 1) <= 0.005) || !aboutUs(text, m.index, m[0].length, off)) continue; flagged[m[1]] = 1;
        out.push({ r: "W3", sev: "error", quote: m[0].trim(), msg: `Change “${m[0].trim()}” to “${im.say}”.` });
      }
    });
    if (opts.audience !== "Internal") {
      // Text read from a picture can have marks from a photo beside it, after a tab. Without them, a name split over two lines is whole again.
      const flat = [text, text.replace(/\t[^\n]*/g, "")].map((t) => t.replace(/\s+/g, " "));
      [["EPR", /extended producer responsibility/i], ["AFR", /alternative fuel/i], ["DRS", /deposit refund system/i]].forEach(([a, full]) => {
        if (new RegExp("\\b" + a + "\\b").test(text) && !flat.some((t) => full.test(t))) out.push({ r: "W7", sev: "warn", quote: a, msg: `Many people don't know “${a}”. The first time, write “${{ EPR: "Extended Producer Responsibility (EPR)", AFR: "Alternative Fuel & Raw Material (AFR)", DRS: "Deposit Refund System (DRS)" }[a]}”.${opts.format === "square" || opts.format === "portrait" ? " In a carousel, once on page 1 is enough." : ""}` });
      });
    }
    const caps = (text.match(/\b[A-Z]{5,}\b/g) || []).filter((w) => !ACRONYMS.has(w));
    if (caps.length > 2) out.push({ r: "T3", sev: "tip", quote: caps[0], msg: "Don't use CAPITALS to make words stand out. Use Poppins Bold." });
    return out.slice(0, 40);
  }

  // ---------- colour ----------
  const hexRgb = (h) => { h = String(h).replace("#", ""); if (h.length === 3) h = h.split("").map((c) => c + c).join(""); return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)]; };
  // Perceptual distance (CIE76 ΔE in Lab): about 2 is barely visible, 6 is "the same colour" after export, 15+ is a different colour.
  const lab = (hex) => {
    const c = hexRgb(hex).map((v) => { v /= 255; return v > 0.04045 ? Math.pow((v + 0.055) / 1.055, 2.4) : v / 12.92; });
    const f = (t) => t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116;
    const x = f((c[0] * 0.4124 + c[1] * 0.3576 + c[2] * 0.1805) / 0.95047), y = f(c[0] * 0.2126 + c[1] * 0.7152 + c[2] * 0.0722), z = f((c[0] * 0.0193 + c[1] * 0.1192 + c[2] * 0.9505) / 1.08883);
    return [116 * y - 16, 500 * (x - y), 200 * (y - z)];
  };
  const dist = (a, b) => { const p = lab(a), q = lab(b); return Math.sqrt(Math.pow(p[0] - q[0], 2) + Math.pow(p[1] - q[1], 2) + Math.pow(p[2] - q[2], 2)); };
  const nearest = (hex, list) => { let best = null, bd = 1e9; list.forEach((p) => { const d = dist(hex, p); if (d < bd) { bd = d; best = p; } }); return { hex: best, dist: bd }; };
  // Neutral = a true grey, white or black: Lab chroma at most 10. (A very dark green such as #0F241C is NOT neutral.)
  const isNeutral = (hex) => { const l = lab(hex); return Math.hypot(l[1], l[2]) <= 10; };
  /** Gold, mustard, yellow or brown: never for words on a light background. */
  const isGoldBrown = (hex) => { const [L, a, b] = lab(hex), h = Math.atan2(b, a) * 180 / Math.PI; return Math.hypot(a, b) > 18 && (h >= 60 && h <= 105 || h >= 35 && h < 60 && L < 46 && Math.hypot(a, b) < 62); };
  const isLight = (hex) => lab(hex)[0] >= 80;
  const productColours = (p) => p.primary.concat(p.secondary, p.pastel || []);
  const primaryHex = primary.map((p) => p[1]);
  // ---------- the colour that leads on anything about one product: the first primary colour of that product ----------
  const lum = (hex) => { const c = hexRgb(hex).map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };
  const mainColours = (p) => p.primary.filter((c) => !/^#(000000|FFFFFF)$/i.test(c));
  /** It has to read well on white and under white text. Without a product: Bright Blue. */
  const leadColour = (p) => (p && mainColours(p).find((c) => 1.05 / (lum(c) + 0.05) >= 3.5)) || "#005DFF";
  const productsIn = (text) => { const t = String(text || "").replace(/[_-]+/g, " "); return products.filter((p) => p.re.test(t)); };
  /** The one product a text is about, or null when it names none or several. */
  const productIn = (text) => { const l = productsIn(text); return l.length === 1 ? l[0] : null; };
  /** The one product a file is about: from its title, or else from its first two pages. Null for company material. */
  function productOfFile(title, firstPages) {
    const named = productsIn(title); if (named.length) return named.length === 1 ? named[0] : null;
    for (const t of firstPages) { const n = productsIn(t); if (n.length) return n.length === 1 ? n[0] : null; }
    return null;
  }
  const secondaryHex = secondary.map((p) => p[1]);
  /** Classify one colour used in a place whose text is `context`. → {kind: ok|near|product|off, nearest, product} */
  /** A light tint of one of our colours, also where a soft shadow falls on it: the plain background of a picture. */
  function softTint(hex, list) {
    if (lab(hex)[0] < 72) return false;
    return list.some((c) => { const p = hexRgb(c); for (let t = 0.08; t <= 0.34; t += 0.04) for (let s = 1; s >= 0.79; s -= 0.05) { const h = "#" + p.map((v) => Math.max(0, Math.min(255, Math.round((v * t + 255 * (1 - t)) * s))).toString(16).padStart(2, "0")).join(""); if (dist(hex, h) <= 6) return true; } return false; });
  }
  function classifyColour(hex, context) {
    hex = String(hex).toUpperCase();
    if (isNeutral(hex)) return { kind: "ok" };
    const here = products.filter((p) => p.re.test(context || "")), day = greetedDay(context);
    const allowed = primaryHex.concat(secondaryHex, templateAccents, day ? [day.lead, day.accent, day.ground].concat(day.glow || []) : [], [].concat.apply([], here.map(productColours)));
    const n = nearest(hex, allowed);
    if (n.dist <= 8) return { kind: "ok" };                                  // within ΔE 8: the same colour after export and colour profiles
    for (const p of products) { if (here.indexOf(p) >= 0) continue; const q = nearest(hex, productColours(p)); if (q.dist <= 6) return { kind: "product", product: p.name, nearest: nearest(hex, primaryHex).hex }; }
    if (softTint(hex, primaryHex.concat(day ? [day.lead, day.accent] : [], [].concat.apply([], here.map(productColours))))) return { kind: "ok" };
    if (n.dist <= 15) return { kind: "near", nearest: n.hex };
    const np = nearest(hex, primaryHex);
    return { kind: "off", nearest: np.dist <= 30 ? np.hex : null };         // no honest "closest" for a colour far from all of them
  }

  /** An everyday name for a colour, such as “dark blue”, so nobody has to read a colour code. */
  function plainColour(hex) {
    const own = products.find((p) => p.leadName && leadColour(p).toUpperCase() === String(hex).toUpperCase()); if (own) return own.leadName;
    const known = primary.concat(secondary).filter((p) => p[1].toUpperCase() === String(hex).toUpperCase())[0]; if (known) return known[0];
    const [r, g, b] = hexRgb(hex).map((v) => v / 255), mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, d = mx - mn;
    const s = d ? d / (1 - Math.abs(2 * l - 1)) : 0;
    if (l > 0.97) return "white"; if (l < 0.05) return "black"; if (s < 0.1) return l > 0.75 ? "light grey" : l < 0.3 ? "dark grey" : "grey";
    let hue = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; hue = (hue * 60 + 360) % 360;
    const base = hue < 12 ? "red" : hue < 42 ? (l > 0.72 ? "beige" : l < 0.4 || (s < 0.45 && l < 0.7) ? "brown" : "orange") : hue < 68 ? "yellow" : hue < 160 ? "green" : hue < 190 ? "teal" : hue < 255 ? "blue" : hue < 290 ? "purple" : hue < 345 ? "pink" : "red";
    if (base === "beige" || base === "brown") return base;
    return (l > 0.78 ? "light " : l < 0.32 ? "dark " : s < 0.3 ? "greyish " : "") + base;
  }
  const colourWords = (hex) => `${plainColour(hex)} (${hex})`;
  const cap1 = (t) => t.charAt(0).toUpperCase() + t.slice(1);
  const joinWords = (a) => a.length <= 1 ? a.join("") : a.slice(0, -1).join(", ") + " and " + a[a.length - 1];

  /** Colour findings from measured colours [{hex, where, count}] → rows for the report and measured C1/C2 results. */
  function colourFindings(list, contextFor) {
    const byHex = {};
    list.forEach((c) => { const hx = String(c.hex).toUpperCase(); const e = byHex[hx] = byHex[hx] || { hex: hx, count: 0, where: [] }; e.count += c.count || 1; if (c.where && e.where.indexOf(c.where) < 0) e.where.push(c.where); });
    const rows = [];
    Object.keys(byHex).forEach((hx) => {
      const e = byHex[hx]; const wh = e.where.length ? e.where : [""];
      const cls = wh.map((w) => classifyColour(hx, contextFor(w)));
      const worst = ["off", "product", "near", "ok"].filter((k) => cls.some((x) => x.kind === k))[0];
      if (worst === "ok") return;
      const c = cls.filter((x) => x.kind === worst)[0];
      rows.push({ hex: hx, kind: worst, nearest: c.nearest || null, product: c.product || "", count: e.count, where: wh.filter((w, i) => cls[i].kind === worst && w).filter((w, i, a) => a.indexOf(w) === i).slice(0, 6).join(", ") });
    });
    rows.sort((a, b) => b.count - a.count);
    const off = rows.filter((r) => r.kind === "off"), prod = rows.filter((r) => r.kind === "product");
    const m = {};
    m.C1 = off.length ? { status: "fail", evidence: `${cap1(joinWords(off.slice(0, 6).map((o) => colourWords(o.hex))))} ${off.length === 1 ? "isn't a Recykal colour" : "aren't Recykal colours"}.`, where: off.map((o) => o.where).join(", ").split(", ").filter((w, i, a) => w && a.indexOf(w) === i).slice(0, 6).join(", "),
      fix: "Change the " + off.slice(0, 4).map((o) => colourWords(o.hex) + " to " + (o.nearest ? colourWords(o.nearest) : "a Recykal colour, such as Bright Blue (#005DFF) or Bright Green (#1DC797)")).join(", and the ") + "." }
      : { status: "pass", evidence: "All the colours are Recykal colours, black, white or grey.", where: "", fix: "" };
    m.C2 = prod.length ? { status: "fail", evidence: prod.slice(0, 4).map((p) => `${cap1(colourWords(p.hex))} belongs to ${p.product}, but this part isn't about ${p.product}`).join(". ") + ".", where: prod.map((p) => p.where).filter(String).slice(0, 4).join("; "), fix: "Use a main Recykal colour there, such as Bright Blue (#005DFF) or Bright Green (#1DC797)." }
      : { status: "pass", evidence: "Each product's colours are used only for that product.", where: "", fix: "" };
    return { rows: rows, measured: m };
  }

  /** Run the exact copy rules on a text and record measured results in m (a failure always overrides a pass). Returns the hits. */
  const COPY_RULE_IDS = ["W1", "W2", "W3", "W4", "W5", "W6", "W7", "W9", "W10", "W11", "Y3"];
  function copyMeasured(text, format, audience, m) {
    const hits = checkCopy(text, { format: format, audience: audience });
    COPY_RULE_IDS.forEach((id) => {
      if (ruleById[id].f.indexOf(format) < 0) return;
      const fails = hits.filter((x) => x.r === id && x.sev !== "tip");
      if (fails.length) m[id] = { status: "fail", evidence: "We found " + joinWords(fails.slice(0, 6).map((x) => x.quote ? `“${x.quote}”` : x.msg)) + " in the text.", where: (m[id] && m[id].where) || "",
        fix: fails.slice(0, 6).map((x) => x.msg).filter((v, i, a) => a.indexOf(v) === i).join(" ") };
      else if (!m[id] && id !== "W9" && id !== "Y3" && String(text || "").trim()) m[id] = { status: "pass", evidence: "Nothing wrong in the text.", where: "", fix: "" };
    });
    return hits;
  }
  // Pixel-measured colours count as a measured failure only when they cover at least this share of the page (backgrounds, panels,
  // boxes); smaller areas, such as a photo's sky, are reported but don't fail the rule.
  const PIXEL_MIN_PCT = 3;
  /** Off-palette colours in smaller flat areas (0.5% to 3% of a page): reported, but not failed automatically. */
  function smallOffPalette(colours, contextFor) {
    const small = colours.filter((x) => x.pct >= 0.5 && x.pct < PIXEL_MIN_PCT);
    return colourFindings(small.map((x) => ({ hex: x.hex, where: x.where, count: x.pct })), contextFor).rows.filter((x) => x.kind !== "near");
  }

  // A deck that isn't on our template at all (the check marks it "whole") is a must-fix, not one more small slip.
  const sevOf = (id, results) => id === "Y2" && results && results.Y2 && results.Y2.status === "fail" && results.Y2.whole ? "critical" : (ruleById[id] || {}).sev;
  /** The failed checks, most important first (the wrong template before anything else), each with how serious it is here. */
  function failsOf(checks) {
    const known = (checks || []).filter((c) => c && ruleById[c.id]), results = {}; known.forEach((c) => { results[c.id] = c; });
    const rank = { critical: 1, major: 2, minor: 3 }, key = (c) => c.id === "Y2" && c.sev === "critical" ? 0 : rank[c.sev];
    return known.filter((c) => c.status === "fail").map((c) => Object.assign({}, c, { sev: sevOf(c.id, results) })).sort((a, b) => key(a) - key(b));
  }

  /** Score a checklist. results: {ruleId: {status: pass|fail|unsure|na}} → score, decision, six-group ratings. */
  function evaluate(format, results, cfg) {
    const sevIn = (r) => sevOf(r.id, results);
    cfg = cfg || {}; const approveAt = cfg.approveAt || 85, changesAt = cfg.changesAt || 60;
    let score = 100, cap = 100, hold = false; const deductions = [], needsHuman = [], qc = {};
    groups.forEach(([g]) => { qc[g] = "pass"; });
    rules.forEach((r) => {
      const res = results[r.id]; const st = r.f.indexOf(format || "other") < 0 ? "na" : res ? res.status : "unsure";
      if (st === "fail") {
        const sev = sevIn(r); score -= POINTS[sev]; deductions.push({ id: r.id, sev: sev, pts: POINTS[sev] });
        if (CAP[sev]) cap = Math.min(cap, CAP[sev]);
        qc[r.g] = sev === "minor" ? (qc[r.g] === "fail" ? "fail" : "minor") : "fail";
      } else if (st === "unsure") { if (r.sev !== "minor") needsHuman.push(r.id); if (r.hold) hold = true; }
    });
    score = Math.max(0, Math.min(score, cap));
    // An unconfirmed template never gets an approval score: it stays just under the pass mark until someone confirms it by eye.
    const held = hold && score >= approveAt; if (held) score = approveAt - 1;
    const decision = score >= approveAt ? "approved" : score >= changesAt ? "changes" : "rejected";
    return { score: score, decision: decision, held: held, qc: qc, deductions: deductions, needsHuman: needsHuman };
  }

  return { sevOf, failsOf, isGoldBrown, isLight, days, dayIn, greetedDay, leadColour, mainColours, productIn, productOfFile, colourFindings, copyMeasured, PIXEL_MIN_PCT, smallOffPalette, plainColour, colourWords, joinWords, primary, secondary, SECONDARY_SHARE, products, templateAccents, gradients, contact, year, groups, rules, ruleById, POINTS, CAP, facts, copyRules, ACRONYMS,
    checkCopy, classifyColour, evaluate, hexRgb, dist, nearest, isNeutral, productColours };
})();

/**
 * Brand Astra — Recykal's brand review portal, as a Google Apps Script web app.
 *
 * Everyone signs in with their @recykal.com Google account (Google handles the login), then picks
 * Employee or Brand team on the sign-in page. Only people on the brand team (the owners below,
 * plus anyone the team adds under Team & access) get the marketing views; the server checks every call.
 * Data lives in a Google Sheet owned by the account that deploys this script.
 * Every request is checked here on the server: employees only ever receive and change
 * their own submissions and conversations; requests, reviews, the Showcase and template
 * links can only be changed by the admins below.
 */

// ---------- Settings: edit these ----------
const CONFIG = {
  DOMAIN: "recykal.com",
  // Brand team owners: always on the brand team (review queue, every submission, reports, requests,
  // Team & access). More members can be added in the app under Team & access; only owners are listed here.
  ADMINS: [
    "marketing@recykal.com",
    "vinod.mylavarapu@recykal.com",
    "alokesh.sinha@recykal.com",
    "ramakrishna.ivaturi@recykal.com",
    "ayesha.ishrat@recykal.com",
    "chetan.baregar@recykal.com",
    "shreyas.devershetty@recykal.com",
  ],
  APP_NAME: "Brand Astra",
  // Brand Astra check: runs in each person's browser on the file itself. No AI, no API key, no running cost.
  APPROVE_AT: 85,                  // QC score at or above this passes the automatic check and goes to the brand team for the eye check
  CHANGES_AT: 60,                  // at or above this (but below APPROVE_AT) → changes requested; below → not approved
  // Email alerts (sent from the deploying account). Set any to false to turn it off.
  EMAIL_ADMINS_ON_SUBMIT: false,   // new or revised submission → all admins (off: the morning digest lists them)
  EMAIL_EMPLOYEE_ON_REVIEW: true,  // decision made → the employee
  EMAIL_ON_COMMENT: true,          // new message in a conversation → the other side
  DAILY_DIGEST_HOUR: 9,            // admins get a queue summary every morning (0–23, sheet time zone)
  EMAIL_ON_ASSIGN: true,           // a request assigned to specific people or teams → those people
  REMIND_DAYS_BEFORE: [2, 0],      // deadline reminders to assignees who haven't submitted (sent with the morning digest)
  SLA_WORKING_DAYS: 2,
};

// ---------- Web app entry ----------
function doGet() {
  return HtmlService.createHtmlOutputFromFile("Index")
    .setTitle(CONFIG.APP_NAME)
    .addMetaTag("viewport", "width=device-width, initial-scale=1, viewport-fit=cover");
}

// ---------- Sheet storage ----------
const SHEETS = {
  Requests: ["id", "title", "type", "deadline", "templateUrl", "brief", "closed", "createdBy", "updatedAt", "data"],
  Submissions: ["id", "email", "name", "team", "title", "type", "format", "channel", "audience", "neededBy", "link", "description", "request", "submittedAt", "version", "precheckScore", "data"],
  Reviews: ["submissionId", "email", "title", "status", "qcScore", "logo", "colour", "type", "layout", "imagery", "copy", "comment", "reviewer", "reviewedAt", "data"],
  Comments: ["submissionId", "email", "messages", "lastFrom", "lastAt", "data"],
  Showcase: ["submissionId", "title", "type", "team", "link", "qcScore", "note", "approvedAt", "data"],
  Settings: ["key", "value", "updatedAt", "data"],
  People: ["email", "name", "team", "firstSeen", "lastSeen", "data"],
  Downloads: ["id", "email", "name", "team", "asset", "format", "purpose", "downloadedAt", "data"],
};

function book_() {
  const props = PropertiesService.getScriptProperties();
  const id = props.getProperty("SHEET_ID");
  if (id) return SpreadsheetApp.openById(id);
  const ss = SpreadsheetApp.create(CONFIG.APP_NAME + " — Data");
  props.setProperty("SHEET_ID", ss.getId());
  ss.getSheets()[0].setName("Requests");
  initSheet_(ss.getSheetByName("Requests"), "Requests");
  return ss;
}
function initSheet_(sh, name) {
  sh.getRange(1, 1, 1, SHEETS[name].length).setValues([SHEETS[name]]).setFontWeight("bold");
  sh.setFrozenRows(1);
  sh.getRange(1, 1, sh.getMaxRows(), SHEETS[name].length).setNumberFormat("@");
  return sh;
}
function sheet_(name) {
  const ss = book_();
  return ss.getSheetByName(name) || initSheet_(ss.insertSheet(name), name);
}

/** All rows of a sheet as {row, key, obj} using the JSON in the last column. */
function rows_(name) {
  const sh = sheet_(name);
  const n = sh.getLastRow() - 1;
  if (n < 1) return [];
  const width = SHEETS[name].length;
  return sh.getRange(2, 1, n, width).getValues().map((r, i) => {
    let obj = null;
    try { obj = JSON.parse(r[width - 1] || "null"); } catch (e) { obj = null; }
    return { row: i + 2, key: String(r[0]), obj };
  }).filter((x) => x.obj);
}
function writeRow_(name, rowIndex, values) {
  const sh = sheet_(name);
  const width = SHEETS[name].length;
  const vals = values.map((v) => (v == null ? "" : typeof v === "object" ? JSON.stringify(v) : String(v)));
  if (rowIndex) sh.getRange(rowIndex, 1, 1, width).setValues([vals]);
  else { const r = sh.getLastRow() + 1; sh.getRange(r, 1, 1, width).setNumberFormat("@").setValues([vals]); }
}
function deleteRows_(name, rowIndexes) {
  const sh = sheet_(name);
  rowIndexes.sort((a, b) => b - a).forEach((r) => sh.deleteRow(r));
}

// ---------- Identity ----------
function email_() {
  const email = String(Session.getActiveUser().getEmail() || "").toLowerCase();
  if (!email || !email.endsWith("@" + CONFIG.DOMAIN)) {
    throw new Error("Sign in with your @" + CONFIG.DOMAIN + " Google account to use Brand Astra.");
  }
  return email;
}
// The brand team: the owners in CONFIG.ADMINS plus the members added in the app (Settings → "marketingTeam").
let TEAM_CACHE_ = null;                                   // one sheet read per call
function owners_() { return CONFIG.ADMINS.map((a) => a.toLowerCase().trim()).filter(Boolean); }
function addedAdmins_() {
  const r = rows_("Settings").filter((x) => x.key === "marketingTeam")[0];
  return r && Array.isArray(r.obj.emails) ? r.obj.emails : [];
}
function admins_() {
  if (!TEAM_CACHE_) TEAM_CACHE_ = owners_().concat(addedAdmins_().filter((e) => owners_().indexOf(e) < 0));
  return TEAM_CACHE_;
}
function isAdmin_(email) { return admins_().indexOf(email) >= 0; }
function teamInfo_() { const o = owners_(); return { owners: o, added: admins_().filter((e) => o.indexOf(e) < 0), domain: CONFIG.DOMAIN }; }

/** Add someone to the brand team, or move them back to employee. Brand team only. */
function setMarketing(target, on) {
  const email = email_();
  if (!isAdmin_(email)) throw new Error("Only the brand team can change who's on it.");
  const t = String(target || "").toLowerCase().trim();
  if (!/^[a-z0-9._%+-]+@[a-z0-9.-]+$/.test(t) || !t.endsWith("@" + CONFIG.DOMAIN)) throw new Error("Use a @" + CONFIG.DOMAIN + " email address.");
  if (!on && owners_().indexOf(t) >= 0) throw new Error("This person is an owner, listed in Code.gs (CONFIG.ADMINS). Remove them there.");
  if (!on && t === email) throw new Error("You can't remove yourself. Ask another member of the brand team.");
  const lock = LockService.getScriptLock(); lock.waitLock(20000);
  let added = false;
  try {
    const row = rows_("Settings").filter((r) => r.key === "marketingTeam")[0];
    let list = row && Array.isArray(row.obj.emails) ? row.obj.emails.slice() : [];
    if (on && list.indexOf(t) < 0 && owners_().indexOf(t) < 0) { list.push(t); added = true; }
    if (!on) list = list.filter((e) => e !== t);
    writeRow_("Settings", row && row.row, ["marketingTeam", list.join(", "), new Date().toISOString(), { emails: list, updatedBy: email }]);
    TEAM_CACHE_ = null;
  } finally { lock.releaseLock(); }
  if (added) sendMail_({ to: t, subject: "You're on the brand team",
    body: `<p>${esc_(nameOf_(email))} added you to the brand team in ${CONFIG.APP_NAME}.</p><p>Open the app, choose <b>Brand team</b> on the sign-in page, and you'll see the review queue, every submission, requests and the compliance reports.</p>` });
  return teamInfo_();
}

/** An employee asks the brand team for brand team access (at most once a day). */
function requestMarketingAccess() {
  const email = email_();
  if (isAdmin_(email)) return { already: true };
  const cache = CacheService.getScriptCache(); const key = "access:" + email;
  if (cache.get(key)) return { sent: true };
  sendMail_({ to: admins_().join(","), subject: `Brand team access request: ${nameOf_(email)}`,
    body: `<p><b>${esc_(nameOf_(email))}</b> (${esc_(email)}) asked for brand team access in ${CONFIG.APP_NAME}.</p><p>If they should review work, open the app as the brand team and add them under <b>Team &amp; access</b>.</p>` });
  cache.put(key, "1", 60 * 60 * 24);
  return { sent: true };
}
function nameFromEmail_(email) {
  return email.split("@")[0].split(/[._-]+/).filter(Boolean).map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join(" ");
}
function nameOf_(email) {
  if (email === "ai") return "Brand Astra check";   // "ai": the stored reviewer id of the automatic check
  const p = rows_("People").filter((x) => x.key === email)[0];
  return p ? p.obj.name : nameFromEmail_(email);
}

// ---------- Validation ----------
function str_(v, max) { return String(v == null ? "" : v).slice(0, max); }
function isGoogleLink_(v) { return /^https:\/\/(docs|drive)\.google\.com\//i.test(String(v || "")); }
function isDate_(v) { return /^\d{4}-\d{2}-\d{2}$/.test(String(v || "")); }
function cleanSubmission_(e) {
  if (!e || typeof e !== "object") throw new Error("Invalid submission.");
  if (!str_(e.title, 120).trim()) throw new Error("A title is required.");
  if (!isGoogleLink_(e.link)) throw new Error("Use a Google Slides, Docs or Drive link.");
  const checks = {};
  Object.keys(e.checks || {}).slice(0, 12).forEach((k) => { checks[str_(k, 3)] = !!e.checks[k]; });
  const pre = e.precheck || {};
  return {
    briefId: str_(e.briefId, 60), title: str_(e.title, 120).trim(), kind: str_(e.kind, 40), team: str_(e.team, 60),
    link: str_(e.link, 500), notes: str_(e.notes, 2000), format: str_(e.format, 20), checks: checks, copy: str_(e.copy, 3000),
    channel: str_(e.channel, 60), audience: e.audience === "Internal" ? "Internal" : "External", neededBy: isDate_(e.neededBy) ? e.neededBy : "",
    precheck: { score: Math.max(0, Math.min(100, Number(pre.score) || 0)), issues: (pre.issues || []).slice(0, 12).map((i) => ({ sev: str_(i.sev, 8), quote: str_(i.quote, 120), msg: str_(i.msg, 300) })) },
    submittedAt: str_(e.submittedAt, 40), firstSubmittedAt: str_(e.firstSubmittedAt, 40), version: Math.max(1, Math.min(99, Number(e.version) || 1)),
  };
}
const QC_KEYS = ["logo", "colour", "type", "layout", "imagery", "copy"];
function cleanReview_(r, email) {
  const history = (r.history || []).slice(-20).map((h) => ({ status: str_(h.status, 12), score: Number(h.score) || 0, at: str_(h.at, 40), by: str_(h.by, 120), version: Number(h.version) || 1 }));
  if (r.status === "inreview") return { status: "inreview", at: new Date().toISOString(), by: email, version: Number(r.version) || 1, history: history };
  const qc = {};
  QC_KEYS.forEach((k) => { qc[k] = ["pass", "minor", "fail"].indexOf(r.qc && r.qc[k]) >= 0 ? r.qc[k] : "pass"; });
  if (["approved", "changes", "rejected"].indexOf(r.status) < 0) throw new Error("Invalid review status.");
  // Per-rule verdicts from the rulebook scorecard; the score is recomputed here so it can't be edited by hand.
  const rules = {}; let score = Math.max(0, Math.min(100, Number(r.score) || 0));
  if (r.rules && typeof r.rules === "object") {
    BRAND.rules.forEach((x) => { const v = r.rules[x.id]; rules[x.id] = ["pass", "fail", "na"].indexOf(v) >= 0 ? v : "pass"; });
    const ev = BRAND.evaluate(r.format || "other", Object.keys(rules).reduce((o, k) => { o[k] = { status: rules[k], whole: k === "Y2" && r.offDeck === true }; return o; }, {}));
    score = ev.score; QC_KEYS.forEach((k) => { qc[k] = ev.qc[k]; });
  }
  return { status: r.status, qc: qc, rules: r.rules ? rules : undefined, score: score, comment: str_(r.comment, 3000),
    at: new Date().toISOString(), by: email, version: Number(r.version) || 1, history: history };
}

// ---------- API called from the page ----------
function getState() {
  const email = email_();
  const admin = isAdmin_(email);
  const people = {};
  rows_("People").forEach((p) => { people[p.key] = { name: p.obj.name, team: p.obj.team, lastSeen: admin ? p.obj.lastSeen || "" : undefined }; });
  touch_(email);
  const briefs = {};
  rows_("Requests").forEach((r) => { briefs[r.key] = r.obj; });
  const subs = {}, owner = {};
  rows_("Submissions").forEach((r) => {
    const who = r.obj.email; owner[r.key] = who;
    if (!admin && who !== email) return;
    (subs[who] = subs[who] || { items: {} }).items[r.key] = r.obj.entry;
  });
  const reviews = {};
  rows_("Reviews").forEach((r) => {
    const who = owner[r.key]; if (!who) return;
    if (!admin && who !== email) return;
    (reviews[who] = reviews[who] || { items: {} }).items[r.key] = r.obj.review;
  });
  const threads = {};
  rows_("Comments").forEach((r) => {
    const who = owner[r.key]; if (!who) return;
    if (!admin && who !== email) return;
    (threads[who] = threads[who] || { items: {} }).items[r.key] = r.obj.messages;
  });
  const showcase = {};
  rows_("Showcase").forEach((r) => { showcase[r.key] = r.obj; });
  const settings = {};
  rows_("Settings").forEach((r) => { settings[r.key] = r.obj; });
  const me = people[email];
  // Employees see names of admins (reviewers) and of Showcase authors; admins see everyone.
  const visible = {};
  if (admin) Object.assign(visible, people);
  else {
    visible[email] = people[email] || { name: nameFromEmail_(email), team: "" };
    admins_().forEach((a) => { visible[a] = people[a] || { name: nameFromEmail_(a), team: "" }; });
    Object.keys(showcase).forEach((k) => { const o = showcase[k].owner; if (o) visible[o] = people[o] || { name: nameFromEmail_(o), team: "" }; });
  }
  return {
    me: { email: email, name: me ? me.name : nameFromEmail_(email), team: me ? me.team : "", isAdmin: admin, isNew: !me },
    people: visible, briefs: briefs, subs: subs, reviews: reviews, threads: threads, showcase: showcase, settings: settings,
    team: admin ? teamInfo_() : null,
    sheetUrl: admin ? book_().getUrl() : null,
    appUrl: ScriptApp.getService().getUrl(),
  };
}

// ---------- Logo downloads: every download is recorded with who, when, what and why ----------
const DOWNLOAD_ASSETS_ = ["recykal-logo-black", "recykal-logo-white", "retearn-logo-black", "retearn-logo-white"];
function logDownload(asset, format, purpose) {
  const email = email_();
  asset = str_(asset, 60); format = str_(format, 8).toLowerCase(); purpose = str_(purpose, 500).trim();
  if (DOWNLOAD_ASSETS_.indexOf(asset) < 0) throw new Error("Unknown logo.");
  if (["svg", "png"].indexOf(format) < 0) throw new Error("Choose SVG or PNG.");
  if (purpose.length < 10) throw new Error("Describe what you need the logo for (at least 10 characters).");
  const lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    const p = rows_("People").filter((x) => x.key === email)[0];
    const name = p ? p.obj.name : nameFromEmail_(email), team = p ? p.obj.team || "" : "";
    const at = new Date().toISOString(), id = "dl_" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
    const obj = { id: id, email: email, name: name, team: team, asset: asset, format: format, purpose: purpose, downloadedAt: at };
    writeRow_("Downloads", null, [id, email, name, team, asset, format, purpose, at, obj]);
    return { id: id, downloadedAt: at };
  } finally { lock.releaseLock(); }
}
/** The brand team's view of the download log, newest first. */
function getDownloads() {
  const email = email_();
  if (!isAdmin_(email)) throw new Error("Only the brand team can see the download log.");
  return rows_("Downloads").map((r) => r.obj).sort((a, b) => String(b.downloadedAt).localeCompare(String(a.downloadedAt))).slice(0, 1000);
}

/** Records when someone last opened the app (at most every 6 hours), for Team & access. */
function touch_(email) {
  const p = rows_("People").filter((x) => x.key === email)[0];
  if (!p || (p.obj.lastSeen && Date.now() - new Date(p.obj.lastSeen).getTime() < 6 * 3600000)) return;
  const obj = Object.assign({}, p.obj, { lastSeen: new Date().toISOString() });
  try { writeRow_("People", p.row, [email, obj.name, obj.team, obj.firstSeen, obj.lastSeen, obj]); } catch (e) {}
}

function saveProfile(name, team) {
  const email = email_();
  const lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    const now = new Date().toISOString();
    const existing = rows_("People").filter((p) => p.key === email)[0];
    const obj = { email: email, name: str_(name, 80).trim() || nameFromEmail_(email), team: str_(team, 60).trim(), firstSeen: existing ? existing.obj.firstSeen : now, lastSeen: now };
    writeRow_("People", existing && existing.row, [email, obj.name, obj.team, obj.firstSeen, obj.lastSeen, obj]);
    return { name: obj.name, team: obj.team };
  } finally { lock.releaseLock(); }
}

/** One write from the page. Paths: briefs/<id>, subs/<email>, reviews/<email>, threads/<email>, showcase/<id>, settings/<key>. */
function write(path, op, data) {
  const email = email_();
  const admin = isAdmin_(email);
  const parts = String(path).split("/");
  const col = parts[0], id = parts.slice(1).join("/");
  const mails = [];
  const lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    if (col === "briefs") {
      if (!admin) throw new Error("Only brand admins can change requests.");
      const existing = rows_("Requests").filter((r) => r.key === id)[0];
      if (op === "delete") { if (existing) deleteRows_("Requests", [existing.row]); return true; }
      const d = data || {};
      const stage = ["todo", "doing", "review", "done"].indexOf(d.stage) >= 0 ? d.stage : d.closed ? "done" : "todo";
      const obj = { title: str_(d.title, 120), kind: str_(d.kind, 40), deadline: str_(d.deadline, 10), templateUrl: str_(d.templateUrl, 500), description: str_(d.description, 1500),
        priority: ["high", "normal", "low"].indexOf(d.priority) >= 0 ? d.priority : "normal", stage: stage, closed: stage === "done",
        teams: (Array.isArray(d.teams) ? d.teams : []).slice(0, 20).map((t) => str_(t, 60)).filter(String),
        people: (Array.isArray(d.people) ? d.people : []).slice(0, 300).map((p) => str_(p, 120).toLowerCase().trim()).filter((p) => /^[^@\s]+@[^@\s]+$/.test(p) && p.endsWith("@" + CONFIG.DOMAIN)),
        createdAt: str_(d.createdAt, 40) || new Date().toISOString(), createdBy: existing ? existing.obj.createdBy : email, updatedAt: new Date().toISOString() };
      if (!obj.title || !isDate_(obj.deadline)) throw new Error("A request needs a title and a deadline.");
      if (CONFIG.EMAIL_ON_ASSIGN && !obj.closed) {
        const before = existing ? assignees_(existing.obj) : [];
        const added = assignees_(obj).filter((a) => before.indexOf(a) < 0 && a !== email);
        if (added.length) mails.push({ to: added.join(","), subject: `New request for you: ${obj.title}`,
          body: `<p><b>${esc_(nameOf_(email))}</b> assigned you a request${obj.priority === "high" ? " (high priority)" : ""}:</p><p><b>${esc_(obj.title)}</b> · ${esc_(obj.kind)} · due <b>${obj.deadline}</b></p>${obj.description ? "<p>" + esc_(obj.description).replace(/\n/g, "<br>") + "</p>" : ""}${obj.templateUrl ? '<p><a href="' + esc_(obj.templateUrl) + '">Open the template</a></p>' : ""}<p>Submit your work against this request in Brand Astra.</p>` });
      }
      writeRow_("Requests", existing && existing.row, [id, obj.title, obj.kind, obj.deadline, obj.templateUrl, obj.description, { todo: "To do", doing: "In progress", review: "In review", done: "Closed" }[obj.stage], obj.createdBy, obj.updatedAt, obj]);
      return true;
    }
    if (col === "subs") {
      if (id !== email) throw new Error("You can only change your own submissions.");
      if (op !== "set") throw new Error("Unsupported operation.");
      const items = (data && data.items) || {};
      const sids = Object.keys(items).slice(0, 3000);
      // Only a submission the person withdrew is removed. One this page doesn't know about (sent from another tab or phone) stays.
      const removed = (Array.isArray(data && data.removed) ? data.removed : []).map(String).filter((k) => !items[k]);
      const name = nameOf_(email);
      const briefs = {}; rows_("Requests").forEach((r) => { briefs[r.key] = r.obj.title; });
      const all = rows_("Submissions");
      const mine = all.filter((r) => r.obj.email === email);
      const before = {}; mine.forEach((r) => { before[r.key] = r.obj.entry; });
      deleteRows_("Submissions", mine.filter((r) => removed.indexOf(r.key) >= 0).map((r) => r.row));
      const fresh = rows_("Submissions");
      sids.forEach((sid) => {
        if (!/^[A-Za-z0-9-]{1,60}$/.test(sid)) throw new Error("Invalid submission id.");
        if (all.filter((r) => r.key === sid && r.obj.email !== email)[0]) throw new Error("Invalid submission id.");
        const e = cleanSubmission_(items[sid]);
        // Skip what hasn't changed, and an older copy from a tab that was left open.
        const was = before[sid];
        if (was && (JSON.stringify(was) === JSON.stringify(e) || e.version < was.version || (e.version === was.version && e.submittedAt < was.submittedAt))) return;
        // The time comes from the server: a computer whose clock is a minute fast would otherwise make its own check look older than the work.
        e.submittedAt = new Date().toISOString(); e.firstSubmittedAt = was ? was.firstSubmittedAt || was.submittedAt : e.submittedAt;
        const row = fresh.filter((r) => r.key === sid)[0];
        writeRow_("Submissions", row && row.row, [sid, email, name, e.team, e.title, e.kind, e.format, e.channel, e.audience, e.neededBy, e.link, e.notes, briefs[e.briefId] || "", e.submittedAt, e.version, e.precheck.score, { email: email, entry: e }]);
        const prev = before[sid];
        if (CONFIG.EMAIL_ADMINS_ON_SUBMIT && (!prev || e.version > (prev.version || 1))) {
          mails.push({ to: admins_().join(","), subject: `${prev ? "Revised" : "New"} for brand review: ${e.title}`,
            body: `<p><b>${esc_(name)}</b> (${esc_(e.team || "no team")}) ${prev ? "submitted version " + e.version + " of" : "submitted"} <b>${esc_(e.title)}</b> for a brand check.</p>
              <p>${esc_(e.kind)} · ${esc_(e.channel)} · ${esc_(e.audience)}${e.neededBy ? " · needed by <b>" + e.neededBy + "</b>" : ""} · pre-check ${e.precheck.score}/100</p>
              <p>${esc_(e.notes)}</p>` });
        }
      });
      return true;
    }
    if (col === "reviews") {
      if (!admin) throw new Error("Only brand admins can review work.");
      const items = (data && data.items) || {};
      const subs = {}; rows_("Submissions").forEach((r) => { subs[r.key] = r.obj; });
      const existing = rows_("Reviews");
      Object.keys(items).forEach((sid) => {
        const s = subs[sid];
        if (!s || s.email !== id) throw new Error("That submission no longer exists.");
        const rv = cleanReview_(Object.assign({}, items[sid], { format: s.entry.format }), email);
        const row = existing.filter((r) => r.key === sid)[0];
        if (row && row.obj.review.ai && row.obj.review.version === rv.version) rv.ai = row.obj.review.ai;
        writeRow_("Reviews", row && row.row, [sid, s.email, s.entry.title, rv.status, rv.status === "inreview" ? "" : rv.score].concat(QC_KEYS.map((k) => rv.qc ? rv.qc[k] : ""), [rv.comment || "", email, rv.at, { review: rv }]));
        if (CONFIG.EMAIL_EMPLOYEE_ON_REVIEW && rv.status !== "inreview") mails.push(reviewMail_(sid, s, rv));
      });
      return true;
    }
    if (col === "threads") {
      if (id !== email && !admin) throw new Error("You can only post in your own conversations.");
      const items = (data && data.items) || {};
      const subs = {}; rows_("Submissions").forEach((r) => { subs[r.key] = r.obj; });
      const existing = rows_("Comments");
      Object.keys(items).forEach((sid) => {
        const s = subs[sid];
        if (!s || s.email !== id) throw new Error("That submission no longer exists.");
        const row = existing.filter((r) => r.key === sid)[0];
        const old = row ? row.obj.messages : [];
        const seen = {}; old.forEach((m) => { seen[m.id] = true; });
        // Only append: earlier messages can't be edited, and authorship is always the signed-in user.
        const added = (items[sid] || []).filter((m) => m && m.id && !seen[m.id] && str_(m.text, 2000).trim()).slice(0, 5)
          .map((m) => ({ id: str_(m.id, 60), by: email, text: str_(m.text, 2000).trim(), at: new Date().toISOString() }));
        if (!added.length) return;
        const msgs = old.concat(added).slice(-200);
        writeRow_("Comments", row && row.row, [sid, s.email, msgs.length, email, added[added.length - 1].at, { messages: msgs }]);
        if (CONFIG.EMAIL_ON_COMMENT) {
          let to;
          if (email === s.email) {
            const rv = rows_("Reviews").filter((r) => r.key === sid)[0];
            const by = rv && rv.obj.review.by;
            to = by && by !== "ai" && by.indexOf("@") > 0 ? by : admins_().join(",");
          } else to = s.email;
          mails.push({ to: to, subject: `New message on “${s.entry.title}”`,
            body: `<p><b>${esc_(nameOf_(email))}</b> wrote:</p><blockquote>${esc_(added.map((m) => m.text).join("\n\n")).replace(/\n/g, "<br>")}</blockquote><p>Reply in Brand Astra.</p>` });
        }
      });
      return true;
    }
    if (col === "showcase") {
      if (!admin) throw new Error("Only brand admins can change the Showcase.");
      const existing = rows_("Showcase").filter((r) => r.key === id)[0];
      if (op === "delete") { if (existing) deleteRows_("Showcase", [existing.row]); return true; }
      const d = data || {};
      const s = rows_("Submissions").filter((r) => r.key === id)[0];
      if (!s) throw new Error("That submission no longer exists.");
      const obj = { title: str_(d.title, 120), kind: str_(d.kind, 40), format: str_(d.format, 20), team: str_(d.team, 60), link: s.obj.entry.link,
        score: Math.max(0, Math.min(100, Number(d.score) || 0)), note: str_(d.note, 160), owner: s.obj.email, approvedAt: new Date().toISOString(), by: email };
      writeRow_("Showcase", existing && existing.row, [id, obj.title, obj.kind, obj.team, obj.link, obj.score, obj.note, obj.approvedAt, obj]);
      return true;
    }
    if (col === "settings") {
      if (!admin) throw new Error("Only brand admins can change settings.");
      if (id !== "templates") throw new Error("Unknown setting.");
      const links = {};
      const src = (data && data.links) || {};
      Object.keys(src).slice(0, 20).forEach((k) => { const v = str_(src[k], 500); if (/^https:\/\//i.test(v)) links[str_(k, 20)] = v; });
      const existing = rows_("Settings").filter((r) => r.key === id)[0];
      writeRow_("Settings", existing && existing.row, [id, JSON.stringify(links), new Date().toISOString(), { links: links }]);
      return true;
    }
    throw new Error("Unknown data path.");
  } finally {
    lock.releaseLock();
    mails.forEach(sendMail_);
  }
}

// ---------- Email ----------
function reviewMail_(sid, s, rv) {
  const label = { approved: "Approved", changes: "Changes requested", rejected: "Not approved" }[rv.status];
  const flagged = QC_KEYS.filter((k) => rv.qc[k] !== "pass").map((k) => k + ": " + rv.qc[k]).join(", ");
  const who = rv.by === "ai" ? "The automatic brand check" : "The brand team";
  const fixes = rv.ai && rv.ai.fixes && rv.ai.fixes.length ? "<p><b>Fix these first</b></p><ol>" + rv.ai.fixes.map((f) => "<li>" + esc_(f) + "</li>").join("") + "</ol>" : "";
  return { to: s.email, subject: `${label}: ${s.entry.title}`,
    body: `<p>Hi ${esc_(nameOf_(s.email).split(" ")[0])},</p><p>${who} reviewed <b>${esc_(s.entry.title)}</b>: <b>${label}</b> · QC score ${rv.score}/100.</p>
      ${flagged ? "<p>Flagged: " + esc_(flagged) + "</p>" : ""}${rv.comment ? "<p>" + esc_(rv.comment).replace(/\n/g, "<br>") + "</p>" : ""}${fixes}
      ${rv.status === "approved" ? "<p>Approval ID: <b>" + approvalId_(sid, rv.at) + "</b>. Quote it when you publish or share this externally.</p>" : "<p>Open Brand Astra to submit a revised version. If you think the check got it wrong, ask for a human review from your submission.</p>"}` };
}
function esc_(t) { return String(t == null ? "" : t).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c])); }
function approvalId_(sid, at) {
  const d = new Date(at);
  return "BA-" + String(d.getFullYear()).slice(2) + ("0" + (d.getMonth() + 1)).slice(-2) + "-" + sid.replace(/[^A-Za-z0-9]/g, "").slice(0, 5).toUpperCase();
}
function sendMail_(m) {
  if (!m || !m.to) return;
  try {
    const url = ScriptApp.getService().getUrl();
    MailApp.sendEmail({
      to: m.to, subject: "[Brand Astra] " + m.subject, name: CONFIG.APP_NAME,
      htmlBody: `<div style="font-family:Poppins,Arial,sans-serif;font-size:14px;color:#0B0F17;max-width:560px">${m.body}
        <p style="margin-top:20px"><a href="${url}" style="background:#005DFF;color:#fff;padding:10px 16px;border-radius:8px;text-decoration:none;font-weight:600">Open Brand Astra</a></p>
        <p style="color:#8C95A6;font-size:12px;margin-top:24px">Recykal · Sustainable Circularity</p></div>`,
    });
  } catch (e) { console.warn("Email not sent: " + e); }
}
function workDays_(fromIso, toMs) {
  let t = new Date(fromIso).getTime(), ms = 0;
  while (t < toMs) { const d = new Date(t); const nx = Math.min(toMs, new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1).getTime()); if (d.getDay() !== 0 && d.getDay() !== 6) ms += nx - t; t = nx; }
  return ms / 86400000;
}

/** Emails of the people a request is assigned to (named people plus everyone in the named teams). Empty = everyone. */
function assignees_(b) {
  const out = {}; (b.people || []).forEach((p) => { out[p] = 1; });
  if (b.teams && b.teams.length) rows_("People").forEach((p) => { if (b.teams.indexOf(p.obj.team) >= 0) out[p.key] = 1; });
  return Object.keys(out);
}
/** Deadline reminders: assigned people who haven't submitted yet, REMIND_DAYS_BEFORE days before the deadline. Requests for everyone aren't mass-emailed. */
function remindAssignees_() {
  if (!CONFIG.REMIND_DAYS_BEFORE || !CONFIG.REMIND_DAYS_BEFORE.length) return;
  const tz = Session.getScriptTimeZone();
  const today = Utilities.formatDate(new Date(), tz, "yyyy-MM-dd");
  const daysTo = (d) => Math.round((new Date(d + "T00:00:00Z") - new Date(today + "T00:00:00Z")) / 86400000);
  const submitted = {}; rows_("Submissions").forEach((r) => { const e = r.obj.entry; if (e.briefId) (submitted[e.briefId] = submitted[e.briefId] || {})[r.obj.email] = 1; });
  rows_("Requests").forEach((r) => {
    const b = r.obj; if (!b || b.closed || !isDate_(b.deadline)) return;
    const n = daysTo(b.deadline); if (CONFIG.REMIND_DAYS_BEFORE.indexOf(n) < 0) return;
    const to = assignees_(b).filter((a) => !(submitted[r.key] || {})[a]);
    if (!to.length) return;
    sendMail_({ to: to.join(","), subject: `${n === 0 ? "Due today" : "Due in " + n + " days"}: ${b.title}`,
      body: `<p>A reminder: <b>${esc_(b.title)}</b> is due <b>${n === 0 ? "today" : "on " + b.deadline}</b> and we haven't received your submission yet.</p>${b.templateUrl ? '<p><a href="' + esc_(b.templateUrl) + '">Open the template</a></p>' : ""}<p>Run it through Brand QC, then submit it against the request in Brand Astra.</p>` });
  });
}

/** Does this review belong to what was last sent? One sent once and never changed can't have an older review, whatever the clocks say. */
function counts_(e, rv) { return !!(rv && rv.at) && (rv.at >= e.submittedAt || ((e.version || 1) === 1 && (rv.version || 1) === 1 && e.firstSubmittedAt === e.submittedAt)); }

/** Runs every morning: deadline reminders, then a summary of the review queue for admins. */
function dailyDigest() {
  try { remindAssignees_(); } catch (e) { console.warn("Reminders failed: " + e); }
  const reviews = {}; rows_("Reviews").forEach((r) => { reviews[r.key] = r.obj.review; });
  const now = Date.now();
  const open = rows_("Submissions").map((r) => ({ sid: r.key, email: r.obj.email, e: r.obj.entry, rv: reviews[r.key] }))
    .filter((x) => !counts_(x.e, x.rv) || x.rv.status === "inreview");
  if (!open.length) return;
  const over = open.filter((x) => workDays_(x.e.submittedAt, now) > CONFIG.SLA_WORKING_DAYS);
  const urgent = open.filter((x) => x.e.neededBy && (new Date(x.e.neededBy + "T23:59:59").getTime() - now) < 2 * 86400000);
  const line = (x) => `<li><b>${esc_(x.e.title)}</b> · ${esc_(nameOf_(x.email))} · waiting ${workDays_(x.e.submittedAt, now).toFixed(1)} working days${x.e.neededBy ? " · needed by " + x.e.neededBy : ""}${x.rv && x.rv.status === "inreview" && counts_(x.e, x.rv) ? (x.rv.by === "ai" ? " · <b>passed the automatic check, needs the eye check</b>" : " · being reviewed by " + esc_(nameOf_(x.rv.by))) : ""}</li>`;
  sendMail_({ to: admins_().join(","), subject: `${open.length} waiting for review${over.length ? " · " + over.length + " over SLA" : ""}`,
    body: `<p>Good morning. <b>${open.length}</b> submission(s) are waiting for a brand check.</p>
      ${urgent.length ? "<p><b>Urgent (needed within 2 days)</b></p><ul>" + urgent.map(line).join("") + "</ul>" : ""}
      ${over.length ? "<p><b>Over the " + CONFIG.SLA_WORKING_DAYS + "-working-day SLA</b></p><ul>" + over.map(line).join("") + "</ul>" : ""}
      ${!urgent.length && !over.length ? "<ul>" + open.slice(0, 10).map(line).join("") + "</ul>" : ""}` });
}

/** Run once from the editor: creates the data sheet, approves permissions and schedules the daily digest. */
function setup() {
  const ss = book_();
  Object.keys(SHEETS).forEach((n) => sheet_(n));
  ScriptApp.getProjectTriggers().filter((t) => ["dailyDigest", "processPendingAi"].indexOf(t.getHandlerFunction()) >= 0).forEach((t) => ScriptApp.deleteTrigger(t));
  if (CONFIG.DAILY_DIGEST_HOUR != null && CONFIG.DAILY_DIGEST_HOUR !== false) {
    ScriptApp.newTrigger("dailyDigest").timeBased().everyDays(1).atHour(CONFIG.DAILY_DIGEST_HOUR).create();
  }
  Logger.log("Data sheet: " + ss.getUrl());
}

// =====================================================================
// Brand Astra check — automatic brand QC with no AI, against the rulebook in BRAND (rules.js).
//   The page runs the check (BRAND_CHECK in check.js) on the file itself, in the employee's browser: uploads are read
//   straight from their computer; for a Google link, fileForQc hands the page the file (Slides and Docs exported as PDF).
//   saveAutoCheck stores the result and rescores it here with BRAND.evaluate. The check never approves: measured
//   failures go straight back to the employee, and work that passes goes to the brand team, who check the rules a
//   computer can't judge (logo artwork, imagery, alignment, proofreading) by eye.
// =====================================================================

const FORMAT_KEYS_ = ["slide", "square", "portrait", "story", "landscape", "email", "document", "html", "other"];
const PPTX_MIME_ = "application/vnd.openxmlformats-officedocument.presentationml.presentation";
const QC_FILE_LIMIT_ = 25 * 1024 * 1024;   // any file up to 25 MB; the page checks PowerPoint, PDF, Word, HTML and images in full

function fileIdFromLink_(link) {
  const m = String(link).match(/\/d\/([A-Za-z0-9_-]{20,})/) || String(link).match(/[?&]id=([A-Za-z0-9_-]{20,})/);
  return m ? m[1] : null;
}
function openLinkedFile_(link) {
  const id = fileIdFromLink_(link);
  if (!id) throw new Error("Brand Astra couldn't find a file in that link. Copy it from the Share button in Google Slides, Docs or Drive.");
  try { return DriveApp.getFileById(id); }
  catch (e) { throw new Error("Brand Astra can't open this file. In Google Drive, click Share → General access → “Anyone at Recykal with the link” (Viewer), then try again."); }
}

/** A linked file for the page to check: { name, mime, b64 }. Google Slides and Docs come as PDF. Nothing is saved. */
function fileForQc(link) {
  email_();
  if (!isGoogleLink_(link)) throw new Error("Use a Google Slides, Docs or Drive link.");
  const file = openLinkedFile_(link); const mime = file.getMimeType();
  let blob;
  if ([MimeType.GOOGLE_SLIDES, MimeType.GOOGLE_DOCS, MimeType.GOOGLE_SHEETS, MimeType.GOOGLE_DRAWINGS].indexOf(mime) >= 0) blob = file.getAs(MimeType.PDF);
  else if (/^application\/vnd\.google-apps\./.test(mime)) throw new Error("This kind of Google file can't be downloaded. Export it as PDF and upload that instead.");
  else blob = file.getBlob();
  const bytes = blob.getBytes();
  if (bytes.length > QC_FILE_LIMIT_) throw new Error("This file is over 25 MB. Compress the pictures or split it, then try again.");
  const converted = blob.getContentType() === MimeType.PDF && mime !== MimeType.PDF;
  return { name: file.getName() + (converted ? ".pdf" : ""), mime: blob.getContentType(), b64: Utilities.base64Encode(bytes) };
}

/** The page's check result → the rule results and a clean report (only known rules, statuses and capped text are kept). */
function cleanCheck_(x, format) {
  if (!x || !Array.isArray(x.checks)) throw new Error("The check result is incomplete. Run the check again.");
  const given = {}; x.checks.forEach((c) => { if (c && BRAND.ruleById[c.id]) given[c.id] = c; });
  const results = {}, checks = [];
  BRAND.rules.forEach((r) => {
    const c = given[r.id] || {};
    let st = ["pass", "fail", "na", "unsure"].indexOf(c.status) >= 0 ? c.status : "unsure";
    if (r.f.indexOf(format) < 0) st = "na";
    const whole = r.id === "Y2" && st === "fail" && c.whole === true ? true : undefined;   // the whole deck is off our template
    results[r.id] = { status: st, whole: whole };
    checks.push({ id: r.id, status: st, evidence: str_(c.evidence, 600), where: str_(c.where, 160), fix: str_(c.fix, 400), by: st === "unsure" ? "reviewer" : r.f.indexOf(format) < 0 ? "rule" : "measured", whole: whole });
  });
  let facts = {}; try { facts = JSON.parse(JSON.stringify(x.facts || {})); } catch (e) {}
  if (JSON.stringify(facts).length > 20000) facts = { kind: str_(facts.kind, 10), pages: Number(facts.pages) || 0, ratio: Number(facts.ratio) || null };
  return { results: results, report: { v: 3, mode: "auto", format: format, summary: str_(x.summary, 600), checks: checks, facts: facts, file: str_(x.file, 120), checkedAt: new Date().toISOString() } };
}

/** Saves the automatic check of a submission (run by the page) and decides what happens next. */
function saveAutoCheck(uid, sid, report) {
  const email = email_();
  const sub = rows_("Submissions").filter((r) => r.key === sid)[0];
  if (!sub || sub.obj.email !== uid || (uid !== email && !isAdmin_(email))) throw new Error("You can only check your own submissions.");
  const entry = sub.obj.entry;
  const format = FORMAT_KEYS_.indexOf(entry.format) >= 0 ? entry.format : "other";
  const clean = cleanCheck_(report, format);
  const ev = BRAND.evaluate(format, clean.results, { approveAt: CONFIG.APPROVE_AT, changesAt: CONFIG.CHANGES_AT });
  const rep = clean.report;
  const fails = BRAND.failsOf(rep.checks);
  rep.fixes = fails.map((c) => (c.where ? c.where + ": " : "") + (c.fix || c.evidence)).slice(0, 8);
  rep.deductions = ev.deductions; rep.needsHuman = ev.needsHuman; rep.eye = rep.checks.filter((c) => c.by === "reviewer").map((c) => c.id);
  rep.criteria = {}; BRAND.groups.forEach(([g]) => { rep.criteria[g] = { rating: ev.qc[g], feedback: fails.filter((c) => BRAND.ruleById[c.id].g === g).map((c) => c.evidence).join(" ").slice(0, 600) || "No problem found." }; });
  // Measured failures go straight back; everything else waits for the brand team's eye check.
  const status = ev.score < CONFIG.APPROVE_AT && !ev.held ? ev.decision : "inreview";   // held: only the template is unconfirmed, so a person looks
  const lock = LockService.getScriptLock(); lock.waitLock(20000);
  let rv;
  try {
    const row = rows_("Reviews").filter((r) => r.key === sid)[0];
    const prev = row && row.obj.review;
    if (prev && prev.by !== "ai" && counts_(entry, prev) && prev.status !== "inreview" && !isAdmin_(email)) return { skipped: true, status: prev.status, score: prev.score };
    const at = new Date().toISOString();
    rv = { status: status, qc: ev.qc, score: ev.score, comment: rep.summary, at: at, by: "ai", version: entry.version || 1, ai: rep,
      history: ((prev && prev.history) || []).concat(status === "inreview" ? [] : [{ status: status, score: ev.score, at: at, by: "ai", version: entry.version || 1 }]).slice(-20) };
    writeRow_("Reviews", row && row.row, [sid, sub.obj.email, entry.title, rv.status, rv.status === "inreview" ? "" : rv.score].concat(QC_KEYS.map((k) => rv.qc[k]), [rv.comment, "Brand Astra check", rv.at, { review: rv }]));
  } finally { lock.releaseLock(); }
  if (CONFIG.EMAIL_EMPLOYEE_ON_REVIEW && rv.status !== "inreview") sendMail_(reviewMail_(sid, sub.obj, rv));
  return { status: rv.status, score: rv.score };
}

// ---------- Uploads (Brand QC "Upload image or PDF") ----------
// Uploaded files are saved to a "Brand Astra — Uploads" folder in the deploying account's Drive and
// shared view-only with Recykal, so the brand team opens them exactly like a pasted link.
function uploadsFolder_() {
  const props = PropertiesService.getScriptProperties();
  const id = props.getProperty("UPLOAD_FOLDER_ID");
  if (id) { try { return DriveApp.getFolderById(id); } catch (e) {} }
  const folder = DriveApp.createFolder(CONFIG.APP_NAME + " — Uploads");
  props.setProperty("UPLOAD_FOLDER_ID", folder.getId());
  return folder;
}
function uploadForQc(name, mime, b64) {
  const email = email_();
  mime = /^[\w.+-]+\/[\w.+-]+$/.test(String(mime || "")) ? String(mime).toLowerCase() : "application/octet-stream";
  const bytes = Utilities.base64Decode(String(b64 || ""));
  if (!bytes.length) throw new Error("That file is empty.");
  if (bytes.length > QC_FILE_LIMIT_) throw new Error("This file is over 25 MB. Compress it, or share it as a Google Drive link instead.");
  const stamp = Utilities.formatDate(new Date(), Session.getScriptTimeZone(), "yyyy-MM-dd HHmm");
  const file = uploadsFolder_().createFile(Utilities.newBlob(bytes, mime, `${stamp} · ${email.split("@")[0]} · ${str_(name, 80) || "upload"}`));
  file.setDescription("Uploaded to Brand Astra by " + email);
  try { file.setSharing(DriveApp.Access.DOMAIN_WITH_LINK, DriveApp.Permission.VIEW); } catch (e) { console.warn("Could not share upload with the domain: " + e); }
  return "https://drive.google.com/file/d/" + file.getId() + "/view";
}
