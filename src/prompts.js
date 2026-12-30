// Prompt Library: ready-made, brand-aligned prompts for AI tools (ChatGPT, Gemini, Claude, Canva and others).
// Every prompt is put together from rules.js (colours, product palettes, approved facts, contact details, year), so when a brand rule
// changes there, the prompts change with it. build.py puts this file into app.html at /*@BRAND_PROMPTS@*/.
// Three prompts per idea: "design" (the finished piece), "picture" (only the picture) and "words" (only the text).
const BRAND_PROMPTS = (() => {
  const { web, email, phone } = BRAND.contact, YEAR = BRAND.year;
  const clean = (t) => String(t || "").replace(/\s+\n/g, "\n").trim();
  const nameHex = ([n, hex]) => `${n} ${hex}`;
  const byName = (n) => BRAND.primary.find((p) => p[0] === n);

  // ---------- colour: which text colour reads well on which brand colour ----------
  const lum = (hex) => { const c = BRAND.hexRgb(hex).map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };
  const ratio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
  const NAMES = {}; BRAND.products.forEach((p) => { if (p.leadName) NAMES[BRAND.leadColour(p).toUpperCase()] = p.leadName; });
  BRAND.primary.concat(BRAND.secondary).forEach(([n, hex]) => { NAMES[hex.toUpperCase()] = n; }); NAMES["#FFFFFF"] = "White"; NAMES["#000000"] = "Black";
  const colourLabel = (hex) => (NAMES[hex.toUpperCase()] ? NAMES[hex.toUpperCase()] + " " : "") + hex;
  /** Which product this piece is about: the one chosen in the list, or the only one the person's own words name. "none" means Recykal in general. */
  function productFor(f) {
    if (f.product) return BRAND.products.find((p) => p.name === f.product) || null;
    const about = (t) => BRAND.productIn(t) || (/\bdeposits?\b/i.test(t) && /\b(bottles?|cans?|packs?|returns?|refunds?)\b/i.test(t) && !BRAND.products.some((p) => p.name !== "dDRS" && p.re.test(t)) ? BRAND.products.find((p) => p.name === "dDRS") : null);
    const several = (t) => BRAND.products.filter((p) => p.re.test(t)).length > 1;
    const topic = String(f.topic || ""), rest = Object.keys(f).filter((k) => !["topic", "product", "audience", "cta", "length", "pic", "scene"].includes(k)).map((k) => f[k]).join(" ");
    return about(topic) || (several(topic) ? null : about(rest));
  }
  /** One product, one leading colour: every coloured part of the design is in it. Recykal in general has its own three main colours. */
  function leadRule(pr) {
    const lead = BRAND.leadColour(pr), others = ["#005DFF", "#1DC797", "#049769"].filter((c) => c !== lead).slice(0, 2);
    return `${colourLabel(lead)} is the ${pr.name} colour. It leads: every coloured word, number, line, icon and shape you add is in it. Never use another Recykal colour, such as ${others.map(colourLabel).join(" or ")}, in its place.`;
  }
  function colourRules(pr, format, titles) {
    const lead = BRAND.leadColour(pr), main = pr ? BRAND.mainColours(pr) : ["Bright Blue", "Bright Green", "Dark Green"].map((n) => byName(n)[1]);
    const support = pr ? main.filter((c) => c !== lead).concat(pr.secondary) : [];
    const all = pr ? [lead].concat(support) : main;
    const need = SOCIAL.includes(format) ? 3.5 : 4.5;   // text on posts and banners is large, so a little less contrast still reads well
    const whiteText = all.filter((c) => ratio(c, "#FFFFFF") >= need), blackText = all.filter((c) => ratio(c, "#FFFFFF") < need);
    const list = (a) => a.map(colourLabel).join(", "), names = (a) => a.map((c) => colourLabel(c).replace(/(\S) #[0-9A-F]{6}$/i, "$1")).join(", ");   // codes are given once
    return [
      "Background: plain white #FFFFFF. Text: black #000000.",
      pr ? leadRule(pr) : `Colour for shapes and highlights: ${list(main)}. Use one or two of them, not all.`,
      support.length ? `Small touches only, if at all: ${list(support)}.` : `Small touches only, under ${BRAND.SECONDARY_SHARE}% of the design: ${list(["#F5F5F7", "#E5E5EA", "#D9E8E2"])}.`,
      whiteText.length ? `White text on: ${names(whiteText)}.` : null,
      blackText.length ? `Black text on: ${names(blackText)}. ${titles && blackText.includes(titles) ? blackText.length > 1 ? `Never put these colours on white as text, except ${colourLabel(titles)} in large titles and numbers.` : "On white, use it as text only in large titles and numbers." : "Never put these colours on white as text."}` : null,
      "No other colours, gradients, shadows, glows, outlines or see-through layers.",
    ].filter(Boolean);
  }

  // ---------- products: what they are, and the approved facts that go with them ----------
  const factOf = (k) => { const f = BRAND.facts.find((x) => x[0] === k); return f ? `${k.replace(" (website)", "")}: ${f[1].replace(", the only figure to use", "")}` : null; };
  const GENERAL = ["Mission", "Material channelised", "Ecosystem", "Enterprises", "Impact"];
  // scenes: three real situations for a photo of each product: [what it does, the people, the place].
  const PRODUCT_INFO = {
    "Recykal.Market": { what: "Recykal.Market is a verified B2B marketplace for recyclable materials.", facts: ["Recykal.Market", "Recykal.Market (website)"], scenes: ["a buyer in a plain shirt checking a pressed bale of clear plastic bottles in a tidy Indian warehouse, with more bales stacked behind", "an Indian warehouse owner and a buyer talking beside sorted bales of plastic, one of them holding a phone", "a truck being loaded with neatly tied bales of cardboard at an Indian recycling yard in the morning"] },
    "EPR Platform": { what: "The EPR Platform helps brands meet their Extended Producer Responsibility (EPR) targets.", facts: GENERAL, scenes: ["an Indian manager at an office desk comparing a printed report with a few empty product packs: a bottle, a pouch and a tub", "three Indian colleagues in office clothes going through a printed report around a table with sample packs on it", "sorted plastic packaging on a conveyor belt at an Indian recycling plant, with a worker in gloves checking it"] },
    dDRS: { what: "dDRS is Recykal's digital Deposit Refund System (DRS): people pay a small deposit with a product and get it back when they return the empty pack.", facts: ["DRS", "DRS Platform"], scenes: ["a customer handing one empty clear plastic bottle to a shopkeeper in an ordinary shirt, over the clean counter of a small Indian shop, both of them seen from the side. Behind them, out of focus, are shelves with plain glass jars", "an Indian family on a hill-town street handing their empty bottles to a smiling worker at a simple collection counter", "a clean Indian hill-town market street in the morning, with a crate of empty bottles outside a small shop"] },
    Retearn: { what: "Retearn is Recykal's hardware arm. It makes machines that take back empty bottles and cans.", facts: ["Retearn"], scenes: ["a close view of two hands holding a clean empty plastic bottle and an aluminium can at an Indian railway station", "a young Indian traveller with a backpack holding an empty bottle, about to return it, on a busy station platform", "a crate full of clean empty bottles and cans on a station platform in India, in soft morning light"] },
    Restyle: { what: "Restyle is a Recykal product.", facts: GENERAL, scenes: ["two hands sorting folded used clothes by colour on a wooden table in India", "Indian women workers sorting used clothes at long tables in a bright, airy hall", "neat stacks of folded used clothes and fabric on shelves in an Indian sorting centre"] },
    "Rethink+": { what: "Rethink+ is Recykal's awareness programme.", facts: GENERAL, scenes: ["Indian school students in uniform putting a paper cup and a banana peel into two separate bins while a teacher watches", "a trainer showing a group of Indian adults how to sort dry and wet waste at a community meeting", "two clean, separate waste bins in the courtyard of an Indian school"] },
    Rezolv: { what: "Rezolv is a Recykal product.", facts: GENERAL, scenes: ["a worker's gloved hands taking apart an old computer on a tidy workbench in India", "two Indian technicians in safety glasses sorting old phones and circuit boards at a workbench", "plain crates of sorted old electronics in a clean, well-lit Indian facility"] },
    "Smart Center": { what: "Smart Center is part of Recykal's smart city solutions.", facts: GENERAL, scenes: ["workers in gloves and safety vests sorting dry waste along a belt in a clean, well-lit Indian centre", "an Indian supervisor with a tablet talking to two workers in safety vests at a waste sorting centre", "a wide view of a clean Indian waste sorting centre, with sorted plastic, paper and metal in separate bays"] },
  };
  const DEFAULT_SCENES = ["a worker in gloves and a safety vest sorting clear plastic bottles at a clean, well-run recycling centre in India", "an Indian woman at her front door handing a bag of sorted dry waste to a waste collector in gloves and a clean uniform", "a tidy Indian recycling centre with sorted bottles, cardboard and metal in separate stacks"];
  const PEOPLE_FIRST = ["event", "hiring", "people", "day", "screen"];   // these keep a scene with people, whatever the topic
  const SLOT = { explain: 1, process: 0, event: 1, people: 1, hiring: 1, day: 1, training: 1, news: 2, cover: 2, report: 2, case: 2 };
  // What the brief talks about → the real thing to photograph. The first match wins.
  const TOPIC_SCENES = [
    [/\bRDF\b|refuse[- ]derived|cement|co-?process|\bAFR\b|alternative fuel/i, "one clean, even heap of dry shredded fuel under a high, open-sided shed roof at an Indian cement plant. The fuel is light and fluffy: small flakes of paper, cloth and plastic, each about the size of a coin. A worker in a helmet checks a handful of it, and the tall cement tower stands behind in daylight"],
    [/e-?waste|electronic/i, "sorted old electronics in an Indian recycling facility: circuit boards, phones and computers in separate crates, with a technician in gloves checking one"],
    [/batter(y|ies)/i, "used car and phone batteries sorted in open crates at an Indian recycling facility, with a worker in thick gloves placing one in a crate"],
    [/tyres?\b|tires?\b/i, "tall, neat stacks of used tyres in an Indian recycling yard, with a worker in a safety vest checking them"],
    [/\bELV\b|end-of-life vehicle|vehicle scrap|scrapped vehicle|old vehicles?/i, "an orange crane grab lifting car metal at an Indian vehicle scrapping yard, under a clear sky"],
    [/used oil|waste oil|lubricant/i, "sealed drums of used oil lined up in a clean Indian storage yard, with a worker in gloves checking one"],
    [/bulk (waste|consumer)|\bE?BWGR?\b|SWM rules|solid waste/i, "a waste collection truck outside a modern Indian office campus, with four clean, colour-coded bins lined up in front"],
    [/scrap|metal|steel|aluminium|copper/i, "sorted metal scrap in separate piles at an Indian recycling yard, with a loader working behind"],
    [/paper|cardboard|carton/i, "neatly tied bales of cardboard stacked in an Indian recycling warehouse, with a worker checking one"],
    [/deposit|\bDRS\b|refund|return (your|the|empty)|empty bottles?/i, "a customer handing one empty clear plastic bottle to a shopkeeper in an ordinary shirt, over the clean counter of a small Indian shop, both of them seen from the side. Behind them, out of focus, are shelves with plain glass jars"],
    [/\bEPR\b|producer responsibility|CPCB|complian|annual return|filing|deadline/i, "an Indian compliance manager working on a laptop at an office desk, with a printed report and a few empty product packs beside it"],
    [/plastic|\bPET\b|bottle|packag/i, "large bales of sorted clear plastic bottles in an Indian recycling plant, with a worker in gloves and a safety vest checking one"],
    [/event|webinar|conference|summit|workshop|training/i, "Indian men and women at a bright conference hall, listening to a speaker"],
  ];
  const FIELD_ROLE = /field|plant|site|warehouse|logistic|collection|driver|operator|supervisor|facility/i;
  /** The scene for the photo: what the person typed, else one that fits the topic, the product or the idea. */
  /** The photo for an event shows that kind of event. The first match wins. */
  const EVENT_SCENES = [
    [/clean[- ]?up|cleanliness|plogg/i, "a few Indian volunteers in gloves picking up dry waste in a green city park and putting it into a clean collection bag"],
    [/\bwalk|\brun\b|marathon|rally|cycl?othon/i, "a group of Indian men and women in everyday clothes walking together along a clean, tree-lined city road in the morning, coming towards the camera"],
    [/webinar|online|virtual/i, "an Indian professional at a tidy desk, wearing earphones and talking to people on a laptop that is seen from behind"],
    [/\bexpo\b|exhibition|\bstall|trade fair|\bbooth/i, "Indian visitors at a plain, bright exhibition stall, talking to a friendly host across a clean counter"],
    [/conference|summit|\btalk\b|panel|seminar|conclave/i, "an Indian speaker on a small, bright stage, talking to a seated audience seen from behind"],
  ];
  function sceneOf(use, f, pr) {
    const ev = use.fields && use.fields[0][0] === "evName" && !clean(f.scene) && EVENT_SCENES.find(([re]) => re.test(clean(f.evName))); if (ev) return ev[1];
    const own = clean(f.scene); if (own) return own;
    if (use.id === "hiring" && FIELD_ROLE.test(clean(f.hiRole))) return "an Indian manager with a clipboard talking to two workers beside neat bales of cardboard at a recycling yard, in morning light";
    const about = [f.topic, f.details, f.neWhat, f.daWhich].map(clean).join(" "), hit = !PEOPLE_FIRST.includes(use.id) && TOPIC_SCENES.find(([re]) => re.test(about)); if (hit) return hit[1];
    const info = pr && PRODUCT_INFO[pr.name];
    return info ? info.scenes[SLOT[use.id] || 0] : use.scene || DEFAULT_SCENES[SLOT[use.id] || 0];
  }

  // ---------- formats ----------
  // area: where the picture goes; free: the space the design may use (px). Positions match the official templates.
  const F = {
    square: { what: "a social media post", size: "1080 × 1080 px (square, 1:1)", file: "Recykal_Social_1080x1080.png", free: "from 50 to 1030 px across, and from 186 to 960 px down", head: "58 to 68 px", sub: "28 to 32 px",
      template: ["Recykal logo with its tagline: top left, 50 px from the left and top edges, 227 px wide", `${web}: bottom left, in line with the logo`, "Black strip: bottom left, 227 px wide and 10 px thick, touching the bottom edge"], photo: [450, 330, 630, 750], fade: [230, 150], wide: [250, 430, 830, 650], wideFade: [300, 160], text: [50, 186, 980, 165], subW: 500, pts: [50, 535, 480, 272], dot: 66, ptSize: "26 to 28 px", bar: [50, 840, 980, 120], next: [990, 995], pic: "square (1:1)", shape: "1:1, square", words: [8, 16] },
    portrait: { what: "a portrait social media post", size: "1080 × 1350 px (4:5)", file: "Recykal_Portrait_1080x1350.png", free: "from 50 to 1030 px across, and from 190 to 1220 px down", head: "68 to 80 px", sub: "31 to 35 px",
      template: ["Recykal logo with its tagline: top left, 50 px from the left and top edges, 227 px wide", `${web}: bottom left, in line with the logo`, "Black strip: bottom left, 227 px wide and 10 px thick, touching the bottom edge"], photo: [390, 440, 690, 910], fade: [260, 170], wide: [200, 500, 880, 850], wideFade: [320, 170], text: [50, 196, 980, 195], subW: 540, pts: [50, 610, 520, 440], dot: 80, ptSize: "30 to 33 px", bar: [50, 1090, 980, 130], next: [985, 1262], pic: "upright, a little taller than it is wide (3:4)", shape: "3:4, upright", words: [9, 18] },
    story: { what: "a story or reel cover", size: "1080 × 1920 px (9:16)", file: "Recykal_Story_1080x1920.png", free: "from 100 to 980 px across, and from 300 to 1640 px down. App buttons cover the top and bottom 250 px, so keep your text out of there. The logo is the only thing that stays at the top", head: "88 to 104 px", sub: "40 to 46 px",
      template: ["Recykal logo with its tagline: top left, 100 px from the left and top edges, 323 px wide"], photo: [0, 690, 1080, 1090], fade: [0, 220, 140], low: [0, 960, 1080, 820], text: [100, 290, 880, 255], subW: 880, pts: [100, 730, 880, 280], dot: 76, ptSize: "38 to 42 px", bar: [100, 1480, 880, 150], pic: "square (1:1)", shape: "1:1, square", words: [7, 14] },
    landscape: { what: "a banner or screen", size: "1920 × 1080 px (16:9)", file: "Recykal_Banner_1920x1080.png", free: "from 60 to 1860 px across, and from 230 to 1020 px down", head: "78 to 92 px", sub: "34 to 40 px",
      template: ["Recykal logo with its tagline: top left, 60 px from the left and top edges, 323 px wide"], photo: [820, 0, 1100, 1080], fade: [300, 0], text: [60, 235, 820, 330], subW: 720, pts: [60, 640, 720, 220], dot: 64, ptSize: "30 to 34 px", bar: [60, 890, 760, 130], pic: "square (1:1)", shape: "1:1, square", words: [7, 14] },
    email: { what: "an email header, the picture at the top of an email", size: "1300 × 500 px (it shows at 650 × 250 px, so it stays sharp)", file: "Recykal_Email_Header_1300x500.png", free: "from 40 to 1260 px across, and from 156 to 470 px down", head: "52 to 60 px", sub: "30 to 32 px",
      template: ["Recykal logo with its tagline: top left, 40 px from the left and top edges, 243 px wide"], photo: [650, 0, 650, 500], fade: [220, 0], text: [40, 156, 600, 172], subW: 600, pic: "one and a half times as wide as it is tall (3:2)", shape: "3:2, wide", words: [7, 11] },
    slide: { what: "a presentation", size: "16:9 slides (1920 × 1080 px)", pic: "square (1:1), so it can be cropped into the template's slanted picture shape", shape: "1:1, square" },
    document: { what: "a document", size: "A4 pages, upright (210 × 297 mm)", pic: "one and a half times as wide as it is tall (3:2)", shape: "3:2, wide" },
    html: { what: "a web page or email", size: "one HTML file", pic: "twice as wide as it is tall (2:1)", shape: "2:1, wide" },
  };
  const SOCIAL = ["square", "portrait", "story", "landscape", "email"];

  // ---------- the ideas in the library ----------
  // { id, name, desc, goal (what the piece must do), look (layout), words (what the text covers), ask (what the "details" box is for), scene? }
  // fields: what to ask in the form for this idea: [key, label, example, { must, big, opts }]. "must" is the least the design needs.
  // pic: "photo" (a realistic photo, the default), "own" (a real photo the person has) or "steps" (simple icons, only for a process).
  const M = { must: true };
  const NUMBERS = ["Material channelised", "Ecosystem", "Enterprises", "Impact", "DRS Platform", "Retearn", "Funding"].flatMap((k) => { const s = factOf(k); if (!s) return []; const [name, rest] = [k, s.slice(k.length + 2)];
    return rest.split(" · ").filter((x) => !/\*/.test(x)).map((x) => `${name}: ${name === "Impact" && !/mitigated|saved/.test(x) ? x + " saved" : x}`); });
  const EVENT = [["evName", "Event name", "For example: Clean City Walk", M], ["evDate", "Date", "For example: 5 June 2027", M], ["evTime", "Time", "For example: 10 am to 1 pm"], ["evPlace", "Place", "Venue and city", M], ["evSpeakers", "Speakers or guests", "Names and roles, if any"], ["evJoin", "How to join", "Link, phone or email"]];
  const PERSON = [["peName", "Person's name", "Full name", M], ["peRole", "Role and company", "For example: Plant Manager, Recykal", M], ["peQuote", "Their exact words", "Copy the quote as they said it", { big: true, must: true }]];
  const HIRING = [["hiRole", "Role", "For example: Field Operations Manager", M], ["hiPlace", "Place", "City, or work from home", M], ["hiExp", "Experience", "For example: 3 to 5 years"], ["hiApply", "How to apply", "Link or email, and the last date", M]];
  const NUMBER = [["nuFact", "Which number?", "", { opts: [["", "Pick the best one for me"]].concat(NUMBERS.map((x) => [x, x])) }], ["nuOwn", "Or type another number", "The number, and where it comes from"], ["nuMeans", "What does it mean for people?", "One line, in your own words"]];
  const NEWS = [["neWhat", "What is the news?", "For example: the last date to file has moved", M], ["neOld", "Old date, if it changed", "For example: 30 June"], ["neNew", "New date", "For example: 31 July"], ["neSource", "Where is it from?", "For example: CPCB notice, 12 June"]];
  const DAY = [["daWhich", "Which day?", "For example: World Environment Day, 5 June", M], ["daIdea", "What should people feel or do?", "For example: sort waste at home today"]];
  const social = (extra) => [
    { id: "explain", name: "Explain a topic", desc: "Teach one idea in plain words", goal: "Explain one idea so that someone who knows nothing about it understands it.", look: "The one idea in the headline, what it means in one sentence, and three short points that explain it.", pts: "three short points, up to 4 words each.", bar: "what to do next, as in “Talk to us about your returns”", ask: "The points to cover, in your own words" },
    { id: "product", name: "Show a product or service", desc: "What it does and who it helps", goal: "Show what the product does and the one problem it solves for the reader.", look: "The benefit in the headline, what the product does in one sentence, and three things it does for the reader. The photo shows people using it.", pts: "three short points, up to 4 words each.", bar: "how to start, as in “See how it works for you”", ask: "What it does, who it helps, what to do next" },
    { id: "process", name: "Show how it works", desc: "Three or four steps, with icons", pic: "steps", goal: "Show a process so clearly that someone could explain it to a friend.", look: "Three or four steps, each on its own card with a number, an icon and a few words.", bar: "what to do next, as in “Ask us how to start”", ask: "The steps, in order" },
    { id: "number", name: "Share a number", desc: "One approved figure, made big", fields: NUMBER, goal: "Make one number easy to remember.", look: "The number is the biggest thing on the page. One sentence says what it means. No chart.", bar: "what to do next, as in “See how we do it”", ask: "Anything else to add" },
    { id: "event", name: "Invite people to an event", desc: "What, when, where", fields: EVENT, goal: "Tell people what is happening, when and where, and get them to come.", look: "The event name as the headline, one sentence on why to come, then the date, time and place.", pts: "the date, the time and the place, each on its own line, with a calendar, a clock and a map pin as icons. Leave out any that I didn't give you.", bar: "how to join", ask: "Anything else to add", scene: "Indian men and women at a small community workshop, listening to a speaker who is holding up an empty bottle" },
    { id: "news", name: "Share news or a deadline", desc: "A rule change, award or partnership", fields: NEWS, goal: "Give the news in the first line, then say what the reader should do.", kitLook: "The news as the headline, and one sentence on who it is for. If a date has changed, the first point says it, as in “New date: 31 July (was 30 June)”.", look: "The news as the headline, and one sentence on who it is for. If a date has changed, the first point shows the old date in grey, an arrow, and the new date in the main colour.", pts: "two or three things the reader should do, up to 4 words each.", bar: "the next step, as in “Get help with your filing”", ask: "Anything else to add", scene: "an Indian manager at an office desk reading a printed notice, with a few empty product packs beside them" },
    { id: "people", name: "Introduce a person", desc: "A quote, a team member, a partner", fields: PERSON, pic: "own", goal: "Let a real person speak for the work.", look: "The person's photo on the right, their words in large text on the left, then their name and role.", ask: "Anything else to add" },
    { id: "day", name: "Mark a special day", desc: "World Environment Day, a festival", fields: DAY, goal: "Link the day to one small action people can take on waste.", look: "A short warm headline and one sentence that links the day to responsible waste management. The photo does the rest. Nothing is sold here, so there is no bar and no contact line.", ask: "Anything else to add", scene: "an Indian family at home on the morning of the special day, putting wet and dry waste into two clean, separate bins" },
    { id: "hiring", name: "We are hiring", desc: "A role, a place, how to apply", fields: HIRING, goal: "Tell the right person the role is open and how to apply.", look: "The headline says “We are hiring:” in black and then the role in colour, so people see at once that it is a job. One sentence says what the person will do, only if I told you.", pts: "the place, the experience, and the last date if I gave one, each on its own line, with a map pin, a briefcase and a calendar as icons.", solo: true, bar: "“Apply:” and then how to apply, exactly as I gave it", ask: "Anything else to add", scene: "an Indian team in everyday office clothes talking around a table in a bright office, one of them standing" },
  ].concat(extra);
  const carousel = { id: "carousel", name: "Carousel (5 to 7 pages)", desc: "One idea per page, to swipe through", many: true, goal: "Walk the reader through one topic, one idea per page.", look: "Page 1 makes people want to swipe. The last page says what to do next. Every page uses the same template, text sizes and baselines, but its own photo.", ask: "The points you want, one per page" };
  // An email header has room for a headline and one sentence. The button and the details go in the email under it.
  const HEADER = [["event", "Invite people to an event", "Webinar, workshop, launch", "The event name is the headline. The one sentence gives the date, the time and the place, as in “5 June, 10 am, Hyderabad”. Leave out any that I didn't give you."],
    ["issue", "Newsletter header", "The top of a monthly update", "The main story of this issue is the headline. The one sentence says which issue it is, as in “Recykal newsletter, June 2027”.", { goal: "Make people want to read on, and show which issue it is.", fields: [["isWhich", "Which issue?", "For example: June 2027", M], ["isStory", "The main story", "For example: deposit returns start in two new towns", M]], ask: "Anything else to add", scene: "an Indian woman at a bright kitchen table reading something on her phone, with a cup of tea beside her" }],
    ["news", "Share news or a deadline", "A rule change, award or partnership", "The news is the headline. The one sentence says who it is for or what they should do. If a date has changed, the sentence gives both, as in “New date: 31 July (was 30 June)”."],
    ["product", "Show a product or service", "What it does and who it helps", "The benefit is the headline, and what the product does is the one sentence. The photo shows people using it."],
    ["explain", "Introduce a topic", "The one idea the email is about", "The one idea is the headline, and what it means for the reader is the one sentence."],
    ["number", "Share a number", "One approved figure, made big", "The number is the biggest thing in the header. One sentence says what it means. No chart."],
    ["day", "Mark a special day", "World Environment Day, a festival", "A short warm headline, and one sentence that links the day to responsible waste management. The photo does the rest. Nothing is sold here."],
    ["hiring", "We are hiring", "A role, a place, how to apply", "The headline says “We are hiring:” in black and then the role in colour. The one sentence gives the place and the last date, if I gave one."]];
  const headers = () => { const all = social([]); return HEADER.map(([id, name, desc, look, own]) => { const u = { ...(all.find((x) => x.id === id) || { id }), name, desc, look, photoOnly: true, ...own }; ["pts", "bar", "solo", "kitLook"].forEach((k) => delete u[k]); return u; }); };
  const USES = {
    square: social([carousel]), portrait: social([carousel]),
    story: social([{ id: "reel", name: "Reel cover", desc: "The first picture people see", goal: "Say what the video is about in a few words, big enough to read on a phone.", look: "A very short headline and one strong photo. No bar and no contact line.", ask: "What the video is about" }]),
    landscape: [{ id: "screen", name: "Event screen or backdrop", desc: "Read from the back of a hall", goal: "Show who we are and what the event is about, readable from far away.", fields: EVENT, look: "Very few words, very large. The event name as the headline, and the date and place in the sentence under it. No bar and no contact line.", ask: "Theme, or anything else to add", scene: "a large Indian audience seated in a bright hall, seen from the side, looking towards the stage" },
      { id: "cover", name: "LinkedIn or website banner", desc: "One message and one picture", goal: "Give one clear message to someone who has just landed on the page.", look: "One message as the headline, one short sentence, and what to do next.", bar: "what to do next, as in “Start on Recykal.Market”", ask: "The one thing people should remember" }].concat(social([])),
    email: headers(),
    slide: [
      { id: "pitch", name: "Company or sales presentation", desc: "Who we are and how we help", goal: "Show a client the problem they have, how Recykal solves it, proof that it works, and the next step.", n: 10, parts: ["Cover", "About Recykal", "The problem the client has", "Our solution", "How it works, in 3 to 5 steps", "What the client gets", "Proof: approved numbers", "Plan and timeline", "Next steps", "Thank You!"], ask: "The client, their problem, what we offer" },
      { id: "proposal", name: "Project proposal", desc: "Scope, plan and cost", goal: "Get a yes to one specific project.", n: 12, parts: ["Cover", "Summary on one slide", "What the client needs", "What we will do", "What is not included", "How it works, step by step", "Timeline", "Team and roles", "What we need from the client", "Cost (leave the amounts blank for me to fill)", "Next steps", "Thank You!"], ask: "Client, scope, dates, what is included" },
      { id: "review", name: "Monthly or project update", desc: "What happened and what's next", goal: "Tell leaders what happened, what it means and what you need from them.", n: 8, parts: ["Cover", "Summary: 3 points", "Goals and where we stand", "What went well", "What didn't, and why", "Numbers, as a table or simple chart", "What's next, and what we need", "Thank You!"], ask: "The period, results, problems, next steps" },
      { id: "training", name: "Training or awareness", desc: "Teach a team or a community", goal: "Teach people one skill they can use the same day.", n: 10, parts: ["Cover", "What you will learn", "Why it matters", "Step 1", "Step 2", "Step 3", "Common mistakes", "Try it: a short exercise", "Remember these 3 things", "Thank You!"], ask: "Who you're training and what they should do after" },
      { id: "event", name: "Talk or event", desc: "Few words, big pictures", goal: "Support a speaker. The audience should listen, not read.", n: 10, parts: ["Cover", "One surprising fact or question", "The problem", "A real story", "The idea", "How it works", "Proof: one approved number", "What each of us can do", "One line to remember", "Thank You!"], fields: EVENT, keepTopic: true, ask: "The audience and your main message" },
      { id: "one", name: "One slide", desc: "Add a slide to a deck you have", one: true, goal: "Explain one point on one slide.", n: 1, parts: ["One content slide"], ask: "The point, and the text or numbers to show" },
      { id: "fix", name: "Fix my existing slides", desc: "Same content, on our brand", fix: true, goal: "Move my slides onto the Recykal template without losing any content.", parts: [], ask: "Anything to keep, cut or change" },
    ],
    document: [
      { id: "proposal", name: "Proposal", desc: "To a client or partner", goal: "Get a yes to one specific project.", n: 8, parts: ["Cover", "Table of Contents", "About Recykal", "What you need", "What we will do", "Timeline and team", "Cost (leave the amounts blank for me to fill)", "Terms and next steps"], ask: "Client, scope, dates, what is included" },
      { id: "report", name: "Report", desc: "Results, study or impact", goal: "Give the main finding first, then the proof.", n: 8, parts: ["Cover", "Table of Contents", "Summary", "Background", "What we did", "What we found", "What it means", "Next steps"], ask: "The findings and numbers, with sources" },
      { id: "onepager", name: "One-pager", desc: "One topic on one page", goal: "Explain one product or idea on a single page someone can print.", n: 1, parts: ["Title", "What it is, in two lines", "Who it helps", "How it works, in 3 steps", "Contact"], ask: "The product or idea, and who it is for" },
      { id: "letter", name: "Letter", desc: "A formal letter to one person", goal: "Say why you are writing in the first two lines, then what you need.", n: 1, parts: ["Date", "Name and address", "Subject line", "The letter, under 250 words", "Name, role and contact of the sender"], ask: "Who it's to, why, and what you need" },
      { id: "case", name: "Case study", desc: "A real project, start to finish", goal: "Show what changed for one client or city, with proof.", n: 3, parts: ["Cover", "The problem, what we did", "The result, in numbers, and one quote (leave the quote blank for me to fill)"], ask: "Client or city, problem, what we did, results" },
      { id: "guide", name: "Guide or process note", desc: "How to do something, step by step", goal: "Let someone follow the steps without asking for help.", n: 5, parts: ["Cover", "Who this is for", "What you need before you start", "The steps, numbered", "What to do if something goes wrong"], ask: "The process, in your own words" },
      { id: "fix", name: "Fix my existing document", desc: "Same content, on our brand", fix: true, goal: "Move my document onto the Recykal template without losing any content.", parts: [], ask: "Anything to keep, cut or change" },
    ],
    html: [
      { id: "newsletter", name: "Newsletter", desc: "Three or four short updates", goal: "Let people catch up in under two minutes.", parts: ["Title and one line on what's inside", "Three or four updates, each with a short heading and two or three lines", "One link or button at the end"], ask: "The updates to include, with links" },
      { id: "invite", name: "Event invitation", desc: "What, when, where, how to join", goal: "Get the reader to say yes to the event.", parts: ["Event name", "One line on why to come", "Date, time and place, each on its own line", "One button to register"], fields: EVENT, ask: "Anything else to add" },
      { id: "notice", name: "Announcement", desc: "News for the team or partners", goal: "Give the news in the first line, then what the reader should do.", parts: ["The news as the title", "What is changing, and from when", "What you need to do", "Who to ask"], ask: "What's changing, from when, who to ask" },
      { id: "page", name: "Information page", desc: "A simple page on one topic", goal: "Answer the reader's main question at the top of the page.", parts: ["Title", "The answer in two lines", "Three to five short sections with headings", "Contact"], ask: "The topic and the questions people ask" },
    ],
  };

  // ---------- writing rules, the same for every prompt ----------
  function writing(o, format, pr) {
    const market = pr && pr.name === "Recykal.Market";
    return [
      "Simple English, short sentences and everyday words: “send to recyclers”, not “channelise”. Write to the reader as “you”.",
      "Indian/British spelling, as in colour and organisation. “Recykal” has a capital only on the R.",
      format === "email" ? "Short forms such as EPR and DRS are fine in the header, where space is small. Write them in full once in the email itself." : pr && /^(dDRS|Retearn)$/.test(pr.name) ? "Write short forms in full once, as in Deposit Refund System (DRS)." : "Write short forms in full once: Extended Producer Responsibility (EPR), Deposit Refund System (DRS), Alternative Fuel & Raw Material (AFR).",
      "Say “waste” and “waste collectors”, never garbage, trash, junk or rag pickers.",
      "No sentences in capitals, no double exclamation marks, and no words like best, world-class or revolutionary.",
      market ? "Use words like source, procure and enquire. Never promise prices, buyers or sales. Recykal connects verified buyers and sellers; it doesn't recycle." : null,
      `Contact details${format === "email" ? " go in the email, not in the picture," : ", only if needed and"} exactly like this: ${web}, ${email}, ${phone}.`,
    ].filter(Boolean);
  }
  function facts(pr, use) {
    const keys = pr && PRODUCT_INFO[pr.name] ? PRODUCT_INFO[pr.name].facts : GENERAL.concat("Funding", use && use.id === "number" ? ["DRS Platform", "Retearn"] : []);
    return keys.map(factOf).filter(Boolean);
  }
  const bullets = (a) => a.map((x) => "- " + x).join("\n");
  const block = (title, body) => title.toUpperCase() + "\n" + (Array.isArray(body) ? bullets(body) : body);

  const shown = (use) => (use.fields && !use.keepTopic ? [] : [["topic", "Topic", "", M]]).concat(use.fields || []);
  /** The few words that say what this piece is about: the topic, or the idea's main field (event name, role, person, news, day). */
  const subject = (use, f) => clean(f.topic && (!use.fields || use.keepTopic) ? f.topic : use.fields ? f[use.id === "number" ? "nuOwn" : use.fields[0][0]] || (use.id === "number" ? f.nuFact : "") : "");
  /** What the person typed, and at most one short set of questions about the few things a design can't do without. */
  /** Pieces that are built on the person's own facts ask for those facts. Every other piece asks for a topic, or offers three. [what it's about, the facts, true = ask for the facts even when the topic is filled in] */
  const NEED = {
    proposal: ["What are we proposing, and to which client?", "What is included, and by when?"],
    review: ["Which project or month is this about?", "What were the results, the problems and the next steps?", true],
    report: ["What is the report about?", "What did you find? Give me the main numbers and where they come from.", true],
    case: ["Which client or city is it about?", "What was the problem, what did we do, and what changed?", true],
    letter: ["Who is the letter to?", "Why are you writing, and what do you need from them?"],
    guide: ["Which process is it?", "What are the steps, in your own words?"],
    one: ["What is the one point of this slide?", "Which text or numbers should it show?"],
    newsletter: ["Which updates should it have? Send me the links too."],
    notice: ["What is the news, and from when?", "What should people do?"],
  };
  function brief(use, f, pr, format) {
    const have = [], missing = [], need = NEED[use.id];
    shown(use).forEach(([k, label, , o]) => { const v = k === "nuFact" && clean(f.nuOwn) ? "" : clean(f[k]); if (v) have.push(`${label.replace(/\?$/, "")}: ${v}`); else if (o && o.must && !(use.fix && k === "topic")) missing.push(k === "topic" ? need ? need[0] : "What is it about? If I'm not sure, suggest three topics and let me pick one." : /\?$/.test(label) ? label : label + "?"); });
    if (need && need[1] && !clean(f.details) && (need[2] || missing.length)) missing.push(need[1]);
    if (use.id === "number" && !clean(f.nuFact) && !clean(f.nuOwn)) have.push("Number: pick the one from the approved numbers below that is easiest for a newcomer to understand.");
    [["Details", f.details], ["Who it is for", f.audience], [format === "slide" || format === "document" ? "What they should do next" : "What people should do next", f.cta]].forEach(([k, v]) => { if (clean(v)) have.push(`${k}: ${clean(v)}`); });
    if (!clean(f.audience) && SOCIAL.includes(format)) have.push("Who it is for: anyone who has never heard of Recykal.");
    const out = [`Goal: ${use.goal}`]; if (pr) out.push(`Product: ${pr.name}. ${PRODUCT_INFO[pr.name] ? PRODUCT_INFO[pr.name].what : ""}`.trim());
    return { text: block("The brief", out.concat(have)), ask: missing.length ? "Before you start, ask me only this, in one message:\n" + missing.map((q, i) => `${i + 1}. ${q}`).join("\n") + (use.fields || (need && missing.length) ? "\nIf I don't have one of these yet, leave that line out and carry on." : "") : use.fix ? "If my own file isn't attached, ask me for it before you start." : "" };
  }
  const INTRO = "You are helping Recykal, an Indian technology company that works on waste and recycling. I am not a designer, so make the design choices for me and give me a finished result. Follow every rule below.";
  const decide = (what) => block("What you decide, and what you don't", [`You decide: ${what || "the headline, the short lines, the photo and the order"}. Don't ask me about these.`, "Never make up names, quotes, dates, places, prices, clients, awards or numbers. Use only what I gave you and the approved numbers above.", "If something is missing, leave it out, finish the work, and tell me at the end."]);

  // ---------- pictures: realistic photos first, simple icons only for a process ----------
  const picOf = (use, f) => ({ photo: 1, own: 1, steps: !use.photoOnly })[f.pic] ? f.pic : use.pic || "photo";
  const PHOTO_LOOK = ["A real photo, as in a news story. Not a drawing, cartoon, 3D picture or poster.", "35 mm lens at eye level, natural daylight and colours, sharp subject, slightly soft background.",
    "People: ordinary Indian people in everyday clothes, busy and not posing. Real skin, correct faces, five fingers on each hand.",
    "Everything has its true size and shape, and belongs in that place."];
  const RECYCLING = /recycling (plant|centre|yard|facility|warehouse)|sorting|scrap|bales?\b|cement|warehouse|storage yard|conveyor|collection (truck|counter)|waste collector|workbench|\bworkers?\b/i;
  const NO_VEST = /\b(office|shop|shopkeeper|school|home|family|front door|hall|conference|station|meeting|workshop|teacher|trainer|audience)\b/i;
  /** The deposit system works with a QR code on every pack, so every pack we picture for it shows one: dDRS, Retearn, or any text about a deposit refund. */
  const DRS_WORDS = /\bd?DRS\b|deposit[- ](refund|return)|refundable deposit/i, PACKS = /bottle|\bcans?\b|\bpacks?\b|packets?|pouch|sachet|carton/i;
  function qrOn(f, pr) {
    if (pr && /^(dDRS|Retearn)$/.test(pr.name)) return true;
    const t = Object.keys(f).filter((k) => k !== "product").map((k) => clean(f[k])).join(" ");
    return DRS_WORDS.test(t) || (/\bdeposits?\b/i.test(t) && PACKS.test(t));
  }
  /** what: "photo", "icons" or "both"; points: tiny icons in circles, where a code can't be read. */
  function qrRules(what, points) {
    const icons = what === "icons" || what === "both", photo = what !== "icons";
    return ["Every bottle, can, pouch, multi-layered plastic (MLP) packet and drink carton you show has one dummy QR code on it, without fail. Our deposit system needs it.",
      photo ? "In a photo: a small, clean white square sticker with a black QR pattern, and a larger square in three of its corners. It is only a third as wide as the pack, never larger. Bring the pack closer if the code is hard to see. It lies flat, faces the camera, and nothing covers it. In a crate or a pile, all the packs at the front show theirs." : null,
      photo && what !== "one" ? "Say this in every request to the picture tool." : null,
      icons ? "On an icon: a small square with three little squares in its corners and a few dots, in the colour of the icon." : null,
      points ? "The icons in circles are too small for a code. Draw a hand, a coin, a shop or a QR code there, not a bottle, can or packet." : null,
      "Only a dummy: no words, numbers or logo on it, and no real website behind it.",
      photo ? "If a code is missing, covered, smudged or wider than a third of the pack, make the picture again, but only once. If it still isn't right, make a QR code with code, holding only the word SAMPLE, and place it at the right size and angle." : "If a code is missing, make the icons again."].filter(Boolean);
  }
  const QR_TITLE = "Dummy QR code on every pack", QR_CHECK = "Every bottle, can and packet you made shows its dummy QR code, in photos no wider than a third of the pack.";
  /** The scene in words, with the QR code in it from the start. */
  const showScene = (use, f, pr) => { const t = stop(sceneOf(use, f, pr)); return t + (qrOn(f, pr) && PACKS.test(t) ? " Each bottle, can or packet has a small white dummy QR code sticker, only a third as wide as the pack, facing the camera." : ""); };

  /** The photo rules that fit this scene: a shopkeeper doesn't wear a safety vest, and a meeting table has no bottles on it. No scene: the rules for any photo. */
  function photoLook(scene, qr) {
    const t = scene || "", site = RECYCLING.test(t), out = PHOTO_LOOK.slice();
    out.push(t && !site && NO_VEST.test(t) ? "Clothes: what people really wear there. No gloves, helmets or safety vests." : "Clothes: only people who work with waste wear gloves and a safety vest.");
    if (!t || /bottle/i.test(t)) out.push(qr ? "Bottles: empty, clean and see-through. The white sticker with the dummy QR code is their only label." : "Bottles: empty, clean, see-through and without labels.");
    else if (!site && !/pack|can\b|bin|waste|cup/i.test(t)) out.push("Don't add bottles, plastic or waste. This photo doesn't need them.");
    if (!t || /bale|stack|sorted|heap|pile|crate/i.test(t)) out.push("Each pile or bale holds one kind of material, kept neat.");
    return out;
  }
  const photoOut = (qr) => [`No words, letters, numbers, signs or logos in the photo, not even on papers, screens, packs or shelves.${qr ? " The dummy QR codes are the only print." : ""}`, "No made-up machine. If one of ours must be seen, ask me for a real photo of it.", "No dirty or sad scenes, no children working, no famous people.", "No glow, filters, floating leaves, globes or recycling symbols."];
  const ICON_LOOK = ["Simple outline icons, all in one style, one line thickness and one brand colour.", "One icon per step, up to 4 words under it, with a thin plain arrow between the steps.", "Show the real thing in each step: a bottle, a hand, a shop, a coin. No cartoon people."];
  const DEPOSIT = /deposit|\bd?DRS\b|refund/i;
  /** What each icon must show for a deposit refund, so nobody draws a dustbin. */
  const depositSteps = (use, f, pr) => DEPOSIT.test([f.topic, f.details, pr && pr.name].map(clean).join(" ")) ? "For a deposit refund, draw it like this. Buy: a bottle and a coin. Return: a hand giving the empty bottle over a shop counter. Refund: a coin going back into a hand. Give each coin a second ring inside its edge, so it doesn't look like a plain circle. Never draw a bin." : null;
  const OWN_PHOTO = "Use my photo as it is. You can crop it, but never redraw it, or change, add or remove anything in it.";
  const cap1 = (s) => s.charAt(0).toUpperCase() + s.slice(1);
  const stop = (s) => /[.!?]$/.test(s) ? s : s + ".";
  const at = ([x, y, w, hh]) => `${w} × ${hh} px (x ${x} to ${x + w}, y ${y} to ${y + hh})`;
  /** For files with many pictures (slides, documents, carousels): how many are photos, and what they look like. */
  function manyPictures(use, f, pr, unit) {
    const k = picOf(use, f);
    if (k === "steps") return ["Use simple icons, not photos."].concat(ICON_LOOK, depositSteps(use, f, pr) || []);
    return [k === "own" ? `I have attached my own photos. Use them first. ${OWN_PHOTO}` : null, `At least 8 out of 10 pictures are realistic photos. Only a process or a list of steps is drawn, with simple outline icons in one style and one colour.`,
      `Make a new photo for each ${unit} that needs one, showing what that ${unit} says. For example: ${showScene(use, f, pr)}`, "The thing the words are about is easy to see in the photo."].filter(Boolean).concat(photoLook("", qrOn(f, pr)), photoOut(qrOn(f, pr)));
  }

  /** Where the steps go on each page size, so the icons are big and the page isn't left half empty. */
  const STEP_AREA = {   // the page's own builder uses these boxes; the full-design prompt uses ROOM below
    square: { box: [50, 440, 980, 370], row: true, icon: 150 }, portrait: { box: [50, 470, 980, 590], row: false, icon: 130 },
    story: { box: [100, 700, 880, 740], row: false, icon: 180 }, landscape: { box: [60, 500, 1800, 350], row: true, icon: 180 },
  };
  Object.keys(STEP_AREA).forEach((k) => { F[k].steps = STEP_AREA[k].box; });
  /** For the full-design prompt: letter sizes, word limits and places that fit even with the longest text allowed. The page's own builder shrinks text by itself, so it doesn't need these. */
  const ROOM = {
    square: { head: "56 to 64 px", words: [7, 13], sub: "28 to 30 px", pts: [50, 555, 480, 256], steps: [50, 500, 980, 310] },
    portrait: { head: "66 to 76 px", words: [7, 15], sub: "31 to 33 px", pts: [50, 640, 520, 420], steps: [50, 530, 980, 530] },
    story: { head: "84 to 94 px", words: [5, 12], sub: "38 to 42 px", pts: [100, 740, 880, 280], steps: [100, 730, 880, 710], photo: [0, 740, 1080, 1040], low: [0, 1020, 1080, 760], fade: [0, 160, 140] },   // the photo starts below the text
    email: { head: "50 to 58 px", words: [6, 10], sub: "30 to 32 px" },
    landscape: { head: "70 to 80 px", words: [6, 12], sub: "32 to 34 px", pts: [60, 660, 720, 210], steps: [60, 570, 1800, 280] },
  };
  function stepLayout(format, bar) {
    const a = { ...STEP_AREA[format], box: ROOM[format].steps, icon: { square: 120, portrait: 115, story: 170, landscape: 120 }[format] };
    return [`Then the steps, three or four of them. They fill this whole space: ${at(a.box)}.`,
      `Each step sits on its own card: light grey #F5F5F7, rounded corners, all the same size, ${a.row ? "side by side in one row" : "one below the other"}, with 24 px between them.`,
      a.row ? `On each card, from the top: the step number in Poppins Bold in the main colour, the icon, about ${a.icon} px high, and the words under it in Poppins Medium, centred.`
        : `On each card, from the left: the step number in Poppins Bold in the main colour, the icon, about ${a.icon} px high (smaller if there are four steps), and the words in Poppins Medium, level with the middle of the icon.`];
  }

  /** The brand colour for this piece: the words in colour in the headline, the short line, the icons and the bar. It reads well on white and under white text. */
  const tone = (pr) => BRAND.leadColour(pr);
  const line = (a) => a.filter(Boolean);
  function designSocial(format, use, f, pr) {
    const F0 = { ...F[format], ...ROOM[format] }, b = brief(use, f, pr, format), pic = picOf(use, f), px = F0.size.replace(/ \(.*/, ""), col = colourLabel(tone(pr)), steps = pic === "steps", many = use.many;
    const footer = format === "square" || format === "portrait", person = use.id === "people", pts = steps || person ? null : use.pts, bar = many ? "what to do next" : use.bar, wide = !pts && !steps && !person && footer;
    if (format === "landscape" && !pts && !steps && !person) Object.assign(F0, { head: "76 to 96 px", sub: "36 to 42 px", text: [60, bar ? 285 : 330, 820, 330] });   // no points to fill the page, so the words are larger and sit nearer the middle
    const box = wide ? F0.wide : pts && F0.low ? F0.low : F0.photo, fade = wide ? F0.wideFade : F0.fade;
    const fades = line([fade[0] ? `left edge | over ${fade[0]} px` : null, fade[1] ? `top edge | over ${fade[1]} px` : null, fade[2] ? `bottom edge | over ${fade[2]} px` : null]), fadeText = fades.map((x, i) => "its " + x.replace(" |", i ? "" : " fades softly into white")).join(fades.length > 2 ? ", " : " and ");
    const photoSpot = `${at(box)}${box[1] + box[3] >= Number(px.match(/× (\d+)/)[1]) ? ". It runs to the right and bottom edges" : ""}`;
    const how = line([
      steps ? "First make the icons with your picture tool, not with code: all of them in one picture, on plain white, far apart, with no words and no arrows." : pic === "own" ? "Take my attached photo. If I haven't attached one, ask me for it." : `First make the photo on its own${many ? ", one for each page" : ""}, with no text and no logo.`,
      pts || many ? "Then make the small icons for the points the same way: all in one picture, on plain white, far apart, with no words." : null,
      steps ? "Then open the attached template file with code (such as Python), cut out each icon and place it on the template. Never stretch it." : `Then, with code (such as Python), start with a white page of ${px} and place the photo here: ${photoSpot}. Crop it to fit. Never stretch it. ${cap1(fadeText)}, with no hard edge. Nobody stands in the faded part.`,
      steps ? null : "Put the attached template on top with “multiply”, so its white turns see-through and its black parts stay solid.",
      "Then add everything else on top with code. The text is real type in Poppins. If you don't have Medium or SemiBold, use Bold. Never thicken letters or draw them twice.",
      pic === "own" ? null : `If you can't open your own ${steps ? "picture" : "photo"} with code, give it to me after step 1 and ask me to upload it back.`]);
    const head = use.id === "number" ? `The number, in Poppins Bold and ${col}, as big as fits on one line (${format === "landscape" ? "150 to 200" : format === "email" ? "110 to 140" : "130 to 180"} px).` : person ? `Their exact words, inside “ ” so people see it is a quote, in Poppins Bold, 38 to 46 px.`
      : `Headline: Poppins Bold, ${F0.head}, up to ${F0.words[0]} words on ${steps && format === "landscape" ? "one or two" : format === "landscape" && !pts ? "two or three" : "two"} lines${use.id === "hiring" || steps ? "" : " (one if it is three words or fewer)"}. Write it in black, with the two to four most important words in the main colour, ${col}.`;
    const layout = line([`Keep all text and icons inside this space: ${F0.free}.`, `${person ? "" : use.id === "number" ? "First: " : ""}${head} It starts at ${F0.text[1]} px down, ${F0.text[0]} px from the left, and is up to ${person ? F0.subW : steps ? F0.steps[2] : F0.text[2]} px wide.`,
      person ? `Under it, a short thin line in ${col}, 130 px wide and 4 px thick, lined up on the left. Leave 26 px free above it and below it. Then their name in SemiBold ${col}, 32 to 36 px, and their role under it in Regular, 26 to 28 px.`
        : `Under it, a short thin line in the same colour, ${format === "email" ? 100 : 130} px wide and 4 px thick, lined up on the left. Leave ${format === "email" ? 16 : 26} px free above it${format === "email" ? " and below it" : ", below it and under the sentence"}.`,
      person ? null : `Then one sentence in Poppins Regular, ${F0.sub}, up to ${F0.words[1]} words and up to ${steps ? F0.steps[2] : wide || format === "story" ? F0.text[2] : F0.subW} px wide.`,
      format === "email" ? "Nothing else: no icons, no button, no web address and no contact details. Those go in the email under this picture. Move the text down a little if needed, so it sits in the middle of the space under the logo." : null,
      steps ? null : person ? null : pts ? `Then ${pts} They sit one below the other, here: ${at(F0.pts)}, evenly spaced from the top, with no more than ${Math.round(F0.dot * 0.9)} px between two circles.${use.id === "hiring" ? ` If there is no sentence, start them at ${Math.round(F0.text[1] + 2 * 1.15 * Number(F0.head.match(/(\d+) px/)[1]) + 80)} px down instead, with bigger, equal gaps, so there is no hole above them.` : ""} Each has a circle ${F0.dot} px across, with a 3 px outline in the main colour. The outline icon in it has the same colour and line thickness, and fills two thirds of the circle. The words go to its right in Poppins Medium, ${F0.ptSize}, on one or two lines. If an icon isn't clean, ${use.id === "hiring" || use.id === "event" ? "draw it again" : "use the number 1, 2 or 3 instead"}.` : null,
      ...(steps && !many ? stepLayout(format, !!bar) : []),
      bar ? `${many ? "On the last page only: a" : "At the bottom, a"} bar with rounded corners, filled with the main colour, here: ${at(F0.bar)}. In it, in white: one short line in SemiBold saying ${bar}${use.solo ? "" : " (up to 7 words)"}.${use.solo ? "" : ` Under it, smaller: ${email} and ${phone}, side by side.`} At the right end, halfway up the bar, a white circle 64 px across with an arrow in the bar's colour. No text is above, under or near the circle. Leave 28 px or more between the text and the edges of the bar.${steps ? "" : " It sits on top of the photo, but never covers a face, a hand or the main thing."}` : null,
      many ? `On every page except the last: a circle 72 px across, filled with the main colour, with a white arrow pointing right in it. Its middle is ${F0.next[0]} px across and ${F0.next[1]} px down.` : null,
      many ? `Page 1 has the headline, the sentence and the photo. The next pages make one point each: the sentence is up to ${F0.subW} px wide, and under it are two or three short points, up to 4 words each, here: ${at(F0.pts)}. Each has a circle ${F0.dot} px across with an outline icon, both in the main colour, and its words to the right in Poppins Medium, ${F0.ptSize}. There the photo goes here: ${at(F0.photo)}.` : null,
      steps ? null : "The text sits on plain white on the left. No letter touches a person or a thing in the photo. If it does, move the photo to the right.",
      "Line everything up on the left with the logo, with the same gap between items. No big empty area, nothing squeezed together, and no borders or extra shapes.", "Space lines of text by their baselines: 1.35 × the letter size apart (1.15 × in the headline). Never by the height of the letters.", "Draw circles, bars and lines 4 times larger and scale them down, so round edges are smooth."]);
    const spot = pic === "own" ? null : `Leave room for the text: people and things are on the right, whole and not cut off${fade[0] ? ", and the left 40% is plain, bright and empty, with no wall edge or door in it" : ""}${fade[1] ? ". Leave space above their heads" : ""}${format === "landscape" ? ". The main thing is large and fills the middle of the photo, with no big empty floor or sky" : bar && !many ? ". Faces, hands and the main thing are in the upper two thirds, because the bar covers the rest" : ""}. Shape: ${F0.pic}.`;
    return [INTRO, b.ask,
      block("What to make", `${cap1(F0.what)}${many ? ": a carousel of 5 to 7 pages, one file per page" : ""}, exactly ${F0.size}. Give me ${many ? "each page as a" : "a"} PNG at that exact size.${many ? " Also give me all the pages in one ZIP file, numbered in order." : ""}`),
      b.text, block("What this one should show", use.look),
      block("How to make it, in this order", how.map((x, i) => `${i + 1}. ${x}`).join("\n") + "\nNever ask a picture tool to draw the whole design: it changes the logo and the spelling."),
      block("Our template (attached)", `The attached ${F0.file} is a white ${px} page with black parts on it. Use it at full size${many ? " on every page" : ""}. These parts are already on it. Never change, move or cover them, or add them again:\n` + bullets(F0.template)),
      steps ? block("Icons", [ICON_LOOK[0], "One icon for each step, and up to 5 words that say what to do, like “Return the empty bottle”.", ICON_LOOK[2], "Hands look natural, with five fingers."].concat(depositSteps(use, f, pr) || [])) : pic === "own" ? block("The photo", [OWN_PHOTO, "Never fade or cover a face.", "Never make up a face or a person. If I don't send a photo, leave a plain light grey #F5F5F7 box in its place."])
        : many ? block("The photos", [spot].concat(manyPictures(use, f, pr, "page"))) : block("The photo", [`Show: ${showScene(use, f, pr)}`, "If this doesn't fit the brief, show a real moment that does.", spot].concat(photoLook(sceneOf(use, f, pr), qrOn(f, pr)), photoOut(qrOn(f, pr)))),
      pic === "own" && !pts || !qrOn(f, pr) ? null : block(QR_TITLE, pic === "own" ? qrRules("icons", true) : qrRules(steps ? "icons" : many ? "both" : "photo", !!pts)),
      block("Layout, from top to bottom", layout),
      block("Text", ["Font: Poppins only.", "Say one clear, specific thing, once: who does what, and what they get."].concat(pr && format !== "email" ? [pr.name === "dDRS" ? "Say what dDRS is the first time you use it, like this: “dDRS, our digital Deposit Refund System (DRS)”." : `${pr.name === "EPR Platform" ? "Write “Extended Producer Responsibility (EPR)”" : `Write the name “${pr.name}”`} somewhere in the text.`] : [])),
      block("Colours", [steps ? null : "The photo keeps its own natural colours.", pr ? null : `Main colour: ${col}. Use it for the words in colour, the short line, the circles${bar ? " and the bar" : ""}, so the design has one clear colour.`].filter(Boolean).concat(colourRules(pr, format), steps ? [] : "The photo fading into white is the only soft edge you may use.")),
      block("Wording", writing({}, format, pr)),
      block("Numbers you may use", ["Use only these, word for word. Leave them out if they don't fit."].concat(facts(pr, use))),
      decide(),
      block("Check before you give it to me", line([`Look at the finished picture at full size. If it looks plain, crowded or half empty, fix it.`, `The logo${footer ? ", website and black strip are" : " is"} there, and look${footer ? "" : "s"} exactly like the attached template, and the size is exactly ${px}.`, steps ? null : "Every word is easy to read, and none of it sits on a busy part of the photo.", steps ? null : "The picture looks like a real photo, and nothing in it is stretched or misshapen.", qrOn(f, pr) && pic !== "own" ? QR_CHECK : null, "Every word is spelled correctly and nothing is cut off."])),
    ];
  }
  // ---------- presentations: keep the finished slides of the brand deck, and copy its layouts for the rest ----------
  // Slide numbers and titles as in the Recykal Brand Deck Template. Slide 5 (impact numbers) and 18 (client logos) are left out: their numbers are older than the approved ones.
  const DECK = { 2: "About Recykal", 4: "Our Solutions", 6: "Stakeholders in the Ecosystem", 7: "Deposit Refund System", 8: "DRS Platform", 9: "DRS: IoT Devices (Retearn)", 10: "Recykal.Market", 11: "Marketplace", 12: "Recommerce", 13: "Infra Business", 14: "Sustainability Suite", 15: "Extended Producer Responsibility", 16: "AFR: A Responsible End of Life", 17: "Thank You!", 19: "National and Global Recognitions" };
  const DECK_FOR = { dDRS: [7, 8, 9], Retearn: [9, 7], "Recykal.Market": [10, 11, 12, 13], "EPR Platform": [14, 15] };
  const LAYOUT = { 20: "Separator Slide: black, one big line, one slanted photo", 22: "Data Representation Temp 1: a slanted photo, points in the grey panel, four short lines with icons", 23: "Data Representation Temp 3: up to four numbers with icons", 24: "Data Representation Temp 2: a table", 25: "Explaining a Process Temp 1: up to four steps in a row", 26: "Explaining a Process Temp 2: up to six steps", 27: "Benefits of Solutions Temp 1: a slanted photo and four numbered points" };
  const keepSlide = (n) => `Template slide ${n}, “${DECK[n]}”. Keep it as it is.`;
  const newSlide = (n, what) => `${what}. New slide: copy template slide ${n}, with new words${[20, 22, 27].includes(n) ? " and a new photo" : [23, 25].includes(n) ? " and icons" : ""}.`;
  function layoutFor(part) {
    if (/table|timeline|cost|team|plan\b|where we stand/i.test(part)) return 24;
    if (/next steps|how it works|what's next/i.test(part)) return 25;
    if (/number/i.test(part)) return 23;
    if (/surprising|one line|story/i.test(part)) return 20;
    if (/gets|well|didn't|3 points|3 things|learn|mistakes|we will do|each of us|summary/i.test(part)) return 27;
    return 22;
  }
  /** Every slide of the presentation, in order: which finished slide to keep, or which layout to copy. */
  // When someone asks for a shorter deck, these slides go first, in this order.
  const DROP_FIRST = [/^Team and roles/, /^What is not included/, /^Summary on one slide/, /^Numbers, as/, /^Common mistakes/, /^One surprising/, /^What we need from/, /^Try it/, /^Plan and timeline/, /^Timeline/, /^A real story/, /^What you will learn/, /^Proof: one/, /^Cost/, /^How it works/, /^What the client gets/, /^One line to remember/, /^Goals and/, /^Why it matters/, /^Proof/, /^About Recykal/];
  function deckPlan(use, f, pr) {
    const want = Number(f.length) || 0; let parts = use.parts, plan = planOf(parts, use, f, pr);
    for (const re of DROP_FIRST) { if (!want || plan.length <= want) break; const less = parts.filter((p) => !re.test(p)); if (less.length < parts.length) { parts = less; plan = planOf(parts, use, f, pr); } }
    return plan;
  }
  function planOf(parts, use, f, pr) {
    const afr = /\bAFR\b|\bRDF\b|co-?process|cement/i.test([f.topic, f.details].map(clean).join(" "));
    const own = afr ? [14, 16] : (pr && DECK_FOR[pr.name]) || [4], company = use.id === "pitch", client = company || use.id === "proposal";
    const out = [], used = {}, other = { 20: 22, 22: 27, 23: 22, 24: 27, 25: 26, 27: 22 };
    let last = 0;   // two slides in a row never use the same layout
    const keep = (n) => { if (!used[n]) { used[n] = 1; last = 0; out.push(keepSlide(n)); } };
    const add = (p) => { const n = layoutFor(p), k = n === last && !/cost|timeline|table/i.test(p) ? other[n] : n; last = k; out.push(newSlide(k, p)); };
    parts.forEach((p) => {
      if (p === "Cover") {
        if (company) out.push("Template slide 1, the cover with the photos. Keep it exactly as it is.");
        out.push(`${company ? "Title slide" : "Cover"}: copy template slide 20 (“Separator Slide”). Write the title in the big line (up to 15 letters) and one short line under it (up to 22). A longer one goes on two lines, and both end well before the slanted line. If the title has a short form, the line under it says it in full. Use a new photo, and put the white Recykal logo from slide 1 at the top left.`);
      } else if (p === "About Recykal") keep(2);
      else if (p === "Thank You!") keep(17);
      else if (company && p === "Our solution") own.forEach(keep);
      else if (company && /^How it works/.test(p)) { if (own[0] === 4) keep(6); }
      else if (company && /^Proof/.test(p)) keep(19);
      else { if (client && /^(What we will do)/.test(p)) own.forEach(keep); add(p); }
    });
    return out;
  }
  function designSlides(use, f, pr) {
    const b = brief(use, f, pr, "slide"), own = picOf(use, f) === "own", plan = use.one || use.fix ? null : deckPlan(use, f, pr), n = plan && plan.length, more = plan && Number(f.length) > n ? Number(f.length) : 0;
    const layouts = Object.keys(LAYOUT).map((k) => `Slide ${k}, ${LAYOUT[k]}.`);
    return [INTRO, b.ask,
      block("What to make", use.fix ? "I have attached two PowerPoint files: my slides, and the Recykal Brand Deck Template. Move my slides onto the template. Keep all my facts and numbers. Give me one PowerPoint file (.pptx) I can edit."
        : use.one ? "One slide for an existing Recykal presentation. Give me a PowerPoint file (.pptx) I can edit." : `A presentation of ${more ? `about ${more}` : n} slides. Give me one PowerPoint file (.pptx) I can edit.`),
      b.text,
      block("How to make it", ["I have attached the Recykal Brand Deck Template. It has 29 slides.",
        "Work on a copy of that file with code. Never start from a blank file.",
        plan ? "A slide I ask you to keep stays exactly as it is: same words, photos, icons, colours and places." : null,
        "For a new slide, copy the whole template slide. Then change the words in its own text boxes, and swap the photo or icon in the same place, size and shape.",
        plan ? "Then delete every template slide that isn't in the list below." : "When you finish, delete every template slide you didn't use."].filter(Boolean)),
      plan ? block("Slides, in this order", plan.map((p, i) => `${i + 1}. ${p}`).join("\n") + (more ? `\nThese are ${n} slides. To reach about ${more}, give the points that need more room a new slide of their own, right after the slide they belong to. Don't repeat anything to fill slides.` : ""))
        : block("Template slides you can copy", layouts.concat("Choose the one that fits what the slide says. Use a different layout when two slides in a row would look the same.")),
      block("New slides", ["One idea per slide. The title says the point in one or two lines, part light and part bold, as on the template.",
        "Fill every text box, with about as many words as the sample text. If you don't need a box, delete it with its icon and space out the rest evenly.",
        "Points go in one text box with PowerPoint's own bullets.",
        "Icons: the ones on slides 22, 23 and 25 are only samples. Replace each with one from template slides 4 to 16 that shows the same thing as its words. If none does, write a number in the circle.",
        "The short heading above or beside an icon stays on one line. On the steps slides it has up to 11 letters, such as “Name leads” or “Set deposit”, and reads like normal English.", "Keep every text box and icon where the template has it, with short lines level with the middle of their icon.", "Don't say the same thing twice on a slide. The short lines beside the icons add something new, or leave them out.", "Leave a clear gap under the title.", "Be specific: who does what, where, and what they get.",
        "Text stays clear of other text, photos, the purple shape, the footer and the edge. If it doesn't fit, use fewer words, not smaller letters.",
        "Copy the footer and the small Recykal logo at the top right from template slide 8 onto every new white slide, in the same place. The footer says “Private & Confidential” and “© " + YEAR + ", All rights reserved”."]),
      block("Photos on new slides", [own ? `I have attached my own photos. Use them first. ${OWN_PHOTO}` : null, `Make a new realistic photo only for a new slide that has a photo in its layout, showing what that slide says. For example: ${showScene(use, f, pr)}`, "The thing the words are about is easy to see in the photo.", "Make each photo a full rectangle, with no cut or white corners. Then crop it to the template's slanted shape, and never stretch it. Keep faces, hands and the main thing in the middle, because the corners are cut off."].filter(Boolean).concat(photoLook("", qrOn(f, pr)), photoOut(qrOn(f, pr)))),
      qrOn(f, pr) ? block(QR_TITLE, qrRules("photo").concat("The slides you keep and real photos I attach stay as they are. Don't copy a template icon that shows a pack without a QR code.")) : null,
      block("Text on new slides", ["Font: Poppins only. Keep the letter sizes of the template slide you copied. No text smaller than 11 pt, except the footer.", "Black text on white, white text on black."]),
      block("Colours on new slides", pr ? [leadRule(pr),
        "The green shape (top left) and the purple shape (bottom right) are Recykal's own frame. Keep them as they are on every slide.",
        `On each new slide, change the other blue, green and purple parts of the template to ${colourLabel(tone(pr))}: the slanted lines on 20, the icon rings on 23, the table's heading row on 24, the line on 25, the lines, dots and rings on 26, and the black rings on 27. Don't move or resize them.`,
        `On every new white slide, the big numbers, or the one or two words of the title that matter most, are in this colour too. The rest of the title stays black. In a chart, it shows the main thing, and the rest is grey.`]
        : ["Keep the template's own colours."]),
      block("Wording on new slides", writing({}, "slide", pr)),
      block("Numbers you may use on new slides", ["For numbers about Recykal, use only these, word for word."].concat(facts(pr, use))),
      decide(),
      block("Check before you give it to me", ["Make a picture of every slide and look at it at full size. Each new slide must look as full and tidy as the template slide it came from. If not, fix it.",
        plan ? "The slides you kept look the same as in the template." : null, pr ? `The coloured parts of every new slide are in ${colourLabel(tone(pr))}, and the two corner shapes are unchanged.` : null, qrOn(f, pr) ? QR_CHECK : null, "No sample text (“Lorem Ipsum”, “Temp 1”, “000000”) and no sample icon is left.", "No text is cut off, wraps badly or overlaps.", "The PowerPoint file (.pptx) is attached to your answer."].filter(Boolean)),
    ];
  }
  function designDoc(use, f, pr) {
    const b = brief(use, f, pr, "document"), n = Number(f.length) || use.n, single = use.n === 1;
    return [INTRO, b.ask,
      block("What to make", use.fix ? "I have attached two Word files: my document, and the Recykal Brand Document Template. Rebuild my document on the template. Keep all my facts and numbers. Give me one Word file (.docx) I can edit."
        : `${use.name === "One-pager" ? "A one-page document" : single ? "A one-page letter" : `A ${use.name.toLowerCase()} of about ${n} pages`}. Give me one Word file (.docx) I can edit.`),
      b.text,
      block("Our template (attached)", ["I have attached the Recykal Brand Document Template. Build on it. Don't start from a blank file.",
        `Page size: ${F.document.size}, with text at least 25 mm from the left and right edges.`,
        single ? "Recykal logo with its tagline at the top left of the page, as it is on the template's first page." : "Cover: the template's cover, with the Recykal logo and tagline at the top left and a large Bold title.",
        "Every other page: the green shape in the top-left corner and the purple shape in the bottom-right corner, as they are on the template.",
        `Footer on every page: “Private & Confidential I © ${YEAR}, All rights reserved” on the left and ${web} on the right. Keep the exact words.`,
        "Don't stretch, recolour or retype the logo."]),
      use.parts.length ? block(single ? "What goes on the page, in this order" : "Pages, in this order", use.parts.map((p, i) => `${i + 1}. ${p}`).join("\n")) : null,
      use.id === "letter" ? null : block("How each page looks", line([single ? null : "Cover: one realistic photo that fills the lower half of the page, under the title. Nothing covers the logo or the title.",
        "Every page has one thing to look at besides text: a photo as wide as the text, a simple table, a row of 3 big numbers, or steps with icons. Don't use the same one on two pages in a row.",
        "Put the one line people should remember from a section in a box: light grey #F5F5F7, with a thick line in the main colour on its left.",
        "Big numbers: 28 pt Bold in the main colour, with a 11 pt line under each one that says what it counts.",
        "Tables: heading row in Semi Bold on light grey, thin lines between rows, text to the left, numbers to the right, and no heavy borders.",
        `Main colour: ${colourLabel(tone(pr))}. Use it for these, and for one or two words in each page title.`,
        "Leave the same space under every title (8 mm) and between sections (10 mm). A heading never sits alone at the bottom of a page. No page is less than half full, except the last one.",
        "Use Word's own bullets, headings and tables, so I can edit them. No text boxes for normal text."])),
      use.id === "letter" ? null : block("Pictures", manyPictures(use, f, pr, "section")),
      use.id !== "letter" && qrOn(f, pr) ? block(QR_TITLE, qrRules("both").concat("Real photos I attach stay as they are.")) : null,
      block("Text", ["Font: Poppins only, in black #000000.", single ? null : "Title on the cover: 45 pt Bold.", use.id === "letter" ? null : "Page titles: 22 pt, first word Bold and the rest Regular, as in “**About** Recykal”.", use.id === "letter" ? null : "Headings: 18 pt Medium. Small headings: 12 pt Medium.", "Body text: 12 pt Regular (10 to 15 pt is fine). Short paragraphs of up to 4 lines.", use.id === "letter" ? null : pr && ratio(tone(pr), "#FFFFFF") >= 4.5 ? `Links in ${colourLabel(tone(pr))}.` : pr ? `Links in ${colourLabel(tone(pr))}, Semi Bold.` : "Links in Bright Blue #005DFF.", "No underlined, outlined or shadowed text."].filter(Boolean)),
      block("Colours", [use.id === "letter" ? "Text stays black." : "Body text stays black. Use the main colour only where I said, and in charts. The green and purple corner shapes are Recykal's own frame, so they stay as they are."].concat(use.id === "letter" ? ["No coloured text, boxes or backgrounds. The corner shapes on the template stay as they are."] : colourRules(pr, "document", tone(pr)).slice(1))),
      block("Wording", writing({}, "document", pr)),
      block("Numbers you may use", ["For numbers about Recykal, use only these, word for word."].concat(facts(pr, use))),
      decide(use.id === "letter" ? "the wording" : ""),
      block("Check before you give it to me", ["Turn every page into a picture and look at it. Nothing overlaps, runs off the page or is cut off.", "Each section says something specific: who does what, how, and what they get. No paragraph repeats another one.", "No sample text from the template is left."].concat(use.id !== "letter" && qrOn(f, pr) ? QR_CHECK : [], ["The footer is on every page and the year is " + YEAR + ".", "All text is in Poppins.", "The Word file (.docx) is attached to your answer, so I can download it."])),
    ];
  }
  // The AI tool writes only the content. The Prompt library page puts it on our HTML template, so the logo, shapes and footer can't change.
  function designHtml(use, f, pr) {
    const b = brief(use, f, pr, "html");
    return [INTRO, b.ask,
      block("What to make", `The content for ${/^[aeiou]/i.test(use.name) ? "an" : "a"} ${use.name.toLowerCase()}, as HTML. I already have the page itself, with our logo, colours, fonts and footer, so don't make those.`),
      b.text,
      block("How to give it to me", ["One code block, with only the content. Start with <h1> and stop after the last line that readers should see. If you have a note for me, such as a link I should change, write it under the code block, never inside it.", "Leave out <html>, <head>, <body>, styles, scripts, the logo and the footer.", "Use only these: <h1>, <h2>, <p>, <blockquote>, <ul>, <ol>, <li>, <table>, <tr>, <th>, <td>, <strong>, <a href=\"…\">, <br>.", "For a button, write <a class=\"button\" href=\"…\">Words on the button</a>.", "No style=\"…\", no colours, no fonts, no pictures and no emojis. I will add a real photo myself."]),
      block("What goes on the page, in this order", use.parts.map((p, i) => `${i + 1}. ${p}`).join("\n")),
      block("Layout", ["One <h1> title of up to 8 words that says the main point, with a capital only on the first word and on names. Put the two or three most important words in <strong>: they show in colour.", "Right after it, one <p> of up to 25 words that gives the answer or the news. It shows larger.",
        "One <blockquote>, only for the one thing people must not miss, such as what to bring or a last date. It must not repeat the title or the first paragraph. If there is nothing new to say, leave it out.", "Each <h2> says the point of its section, as in “Bring your bottles back to any shop”, not a label like “Details”.", "Paragraphs of up to 3 lines. Steps go in <ol>. Lists have 3 to 5 lines.", "Use a table only for dates, places or numbers, with 2 or 3 columns so it fits on a phone.", "One button, near the end. Its words say what happens when you click it. If I didn't give you a link, use https://www.recykal.com."]),
      block("Wording", writing({}, "html", pr)),
      block("Numbers you may use", ["For numbers about Recykal, use only these, word for word."].concat(facts(pr, use))),
      decide("the headline, the wording and the order"),
      block("Check before you give it to me", ["It is one code block that starts with <h1>.", "Nothing is said twice, and nothing is a sentence that could be about any company.", "Every word is spelled correctly and every tag is closed."]),
    ];
  }
  /** Social posts: the words, in a form that “Finish it here” on the Prompt library page can read, and then the photo. Short, so it also works in a quick, free chat. */
  function kit(format, use, f, pr) {
    const b = brief(use, f, pr, format), F0 = F[format], pic = picOf(use, f), steps = pic === "steps", person = use.id === "people", many = use.many, own = pic === "own", bar = many ? "what to do next" : use.bar, pts = many ? "two or three short points, up to 4 words each." : person || steps ? null : use.pts;
    const form = line([many ? "Page 1" : null, person ? "Headline: their exact words, or the strongest part of them, up to 16 words" : use.id === "number" ? "Headline: the number, then two to four words that say what it counts" : use.id === "hiring" ? "Headline: We are hiring: and the role" : `Headline: up to ${F0.words[0]} words, with a capital only on the first word and on names`, `In colour: the ${use.id === "hiring" ? "role" : use.id === "number" ? "number" : "two to four most important words"}, copied from the headline`,
      person ? "Sentence: their name, then their role and company" : `Sentence: one sentence, up to ${F0.words[1]} words`, steps ? "Steps: three or four steps, up to 4 words each, with | between them" : pts ? `Points: ${pts.replace(/, with an? .*? as icons/, "").replace(/, each on its own line/, "").replace(/\.$/, "")}, with | between them` : null,
      bar ? `Next step: ${use.solo ? bar : bar + ", up to 7 words"}` : null]);
    return [`You are helping Recykal, an Indian technology company on a mission to change how people and businesses deal with waste. I am making ${F0.what}${many ? ", as a carousel of 5 to 7 pages" : ""}. I will put your words and ${steps ? "icons" : own ? "my own photo" : "photo"} on our template myself, so don't make a design. ${own ? "Give me the words only." : `Give me two things, in this order: the words, then ${many ? "the photos" : steps ? "one picture of the icons" : "one photo"}.`}`,
      b.ask, b.text, block("What this one should show", use.kitLook || use.look),
      block("The words", `Write them exactly in this form, with these labels, in plain text, and nothing before or after them:\n${form.join("\n")}` + (many ? "\nThen Page 2, Page 3 and so on, in the same form. Page 1 makes people want to swipe and has no points. Only the last page has a next step." : "")),
      block("How to write", line(["Simple English that anyone can follow. Make it specific: who does what, and what they get.", "Use everyday words. Write “send waste to recyclers”, not “channelise waste”; “what you must do”, not “obligations”; “show”, not “demonstrate”; “follow the rules”, not “compliance”.", person ? "Keep the person's words exactly as I gave them. The other rules here are for the rest of the text." : steps ? "Don't say the same thing twice. The steps never repeat the sentence." : pts ? "Don't say the same thing twice. The points add something new, such as what to do or what to keep ready. They never repeat the sentence." : "Don't say the same thing twice.", pr ? (format === "email" ? `Use the name “${pr.name}” once.` : pr.name === "dDRS" ? "Say what dDRS is once, like this: “dDRS, our digital Deposit Refund System (DRS)”." : pr.name === "EPR Platform" ? "Write “Extended Producer Responsibility (EPR)” once in full." : `Use the name “${pr.name}” once.`) : null]).concat(writing({}, format, pr).slice(1).filter((x) => !/^Write short forms|contact details/i.test(x)), "Never make up names, dates, places, prices, clients, awards or numbers. Leave out what I didn't give you.")),
      block("Numbers you may use", ["Use only these, word for word. Leave them out if they don't fit."].concat(facts(pr, use))),
      own ? null : steps ? block("The icons", [f.details || f.topic ? "One icon for each step above." : "One icon for each step.", ICON_LOOK[0], ICON_LOOK[2], STEP_AREA[format].row ? "Side by side in one row, with a thin plain arrow between them." : "One below the other in a single column, with a short plain arrow pointing down between them.", depositSteps(use, f, pr), `In ${colourLabel(tone(pr))}, on plain white, as large as fits. No words, shadows or background shapes. Hands look natural, with five fingers.`].filter(Boolean))
        : block(many ? "The photos" : "The photo", line([many ? `One photo for each page, showing what that page says. Make page 1 now, and the next one each time I write “next”. For example: ${showScene(use, f, pr)}` : `Show: ${showScene(use, f, pr)}`, `Shape: ${F0.pic}.`, `${F0.fade[0] ? "People and things are in the right two thirds. The left third is a plain, bright, empty background, because our words go there." : "Leave empty space at the top, because our words go there."} Keep people whole, away from the right edge, and keep faces, hands and the main thing out of the lowest part.`]).concat(photoLook(many ? "" : sceneOf(use, f, pr), qrOn(f, pr)), photoOut(qrOn(f, pr)))),
      own || !qrOn(f, pr) ? null : block(QR_TITLE, qrRules(steps ? "icons" : "photo")),
    ];
  }
  function picture(format, use, f, pr) {
    if (SOCIAL.includes(format)) return kit(format, use, f, pr);
    const about = subject(use, f), F0 = F[format];
    if (picOf(use, f) === "steps") return [
      `Make one set of simple icons for ${format === "slide" ? "a slide" : F0.what} by Recykal, an Indian technology company that works on waste and recycling.`,
      block("What to show", [about ? `The steps of: ${stop(about)}` : "Three steps: a person buys a drink and pays a small deposit, returns the empty bottle, and gets the deposit back.", clean(f.details) ? `Details: ${clean(f.details)}` : null, STEP_AREA[format] && !STEP_AREA[format].row ? "One icon for each step, one below the other in a single column, with a short plain arrow pointing down between them." : "One icon for each step, side by side in one row, with a thin plain arrow between them.", depositSteps(use, f, pr)].filter(Boolean)),
      block("How it should look", ["Simple outline icons, all in one style and one line thickness. Make them large: together they fill the picture from edge to edge.", `One colour only: ${colourLabel(tone(pr))}, on plain white #FFFFFF.`, `Shape: ${F0.pic}, as large as your picture tool allows.`, "No words. I will add them in Poppins."]),
      qrOn(f, pr) ? block(QR_TITLE, qrRules("icons")) : null,
      block("Leave these out", ["Shadows, gradients, 3D effects, cartoon people and background shapes.", "Recycling symbols, bins and leaves, unless the steps are about them.", "Any logo."]),
    ];
    if (picOf(use, f) === "own") return [
      "I have attached a real photo. Get it ready for a Recykal design. Keep it a true photo of the same moment.",
      block("What to do", [`Crop it to this shape: ${F0.pic}. Keep the face or the main subject whole, with some space around it.`, "Make it a little brighter and sharper if it needs it, with natural colours.", "Give it to me as large as the original. Don't enlarge it."]),
      block("What not to do", [OWN_PHOTO, "Don't add words, logos, frames or effects."]),
    ];
    return [
      `Make one realistic photo for ${format === "slide" ? "a slide" : F0.what} by Recykal, an Indian technology company that works on waste and recycling.`,
      block("What to show", [cap1(showScene(use, f, pr)), about ? `It goes with this message: ${stop(use.id === "hiring" ? "We are hiring. Role: " + about : about)}` : null, "One clear subject that people understand in a second."].filter(Boolean)),
      block("How it should look", photoLook(sceneOf(use, f, pr), qrOn(f, pr))),
      qrOn(f, pr) ? block(QR_TITLE, qrRules("one")) : null,
      block("Shape", [`${cap1(F0.pic)}, or the nearest shape you can make, as large as your picture tool allows. Don't enlarge it afterwards.`, SOCIAL.includes(format) ? `Keep people and things in the right two thirds of the photo. The left third is a plain, bright, empty background, because our words go there.${format === "landscape" ? "" : " Leave some empty space at the top too."}` : "Keep the subject in the middle, with space around it, because I will crop the edges."]),
      block("Leave these out", photoOut(qrOn(f, pr))),
      "Before you give it to me, look at the hands, the faces and the bottles. If anything looks odd, make it again." + (qrOn(f, pr) ? " " + QR_CHECK : ""),
    ];
  }
  function words(format, use, f, pr) {
    const b = brief(use, f, pr, format); const isSocial = SOCIAL.includes(format); const w = F[format].words;
    const give = isSocial ? [`3 headlines to choose from, up to ${w[0]} words each`, `The other text for the ${format === "landscape" ? "banner" : format === "email" ? "header" : "design"}, up to ${w[1]} words${use.many ? " a page, for 5 to 7 pages" : ""}`, format === "email" ? "A subject line of up to 8 words, and the short line people see after it in their inbox, up to 12 words" : "One short line that tells people what to do next"]
      .concat(format === "email" ? ["The email itself, up to 120 words, with the news or the invitation in the first line", "The words on the button, up to 3 words"] : format === "landscape" ? [] : ["A caption: the main point in the first line, then 2 or 3 short lines, up to 80 words", "3 to 5 hashtags, starting with #Recykal", "A one-line picture description for people who can't see it (alt text)"])
      : format === "slide" ? [use.one ? "The title, up to 8 words" : use.fix ? "A new title for each slide, up to 8 words" : `For each of about ${Number(f.length) || use.n} slides: a title of up to 8 words that says the point`, "Up to 5 bullets a slide, up to 10 words each", "One line on the photo to show, or the steps if it is a process", "What the speaker says, up to 60 words a slide"]
      : format === "document" ? use.id === "letter" ? ["The full letter, ready to send, with no headings inside it", "Short paragraphs of up to 4 lines"] : [use.fix ? "My text, rewritten section by section" : "The full text, section by section, with headings", "Short paragraphs of up to 4 lines, and lists where they help", "A table where there are dates, roles or numbers to compare"]
      : ["A subject line of up to 8 words, if it is an email", "A title of up to 8 words", "The full text with short headings", "The words on the button, up to 3 words"];
    return [INTRO.replace("so make the design choices for me and give me a finished result.", "so give me finished words I can use as they are. Write the words only, no design."), b.ask, b.text,
      block("What to give me", give),
      !isSocial && use.parts && use.parts.length && !use.one ? block("Cover these, in this order", use.parts.filter((p) => !/^Table of Contents$/.test(p)).map((p, i) => `${i + 1}. ${p}`).join("\n")) : null,
      block("Wording", writing({}, format, pr)),
      block("Numbers you may use", ["For numbers about Recykal, use only these, word for word. Leave them out if they don't fit."].concat(facts(pr, use))),
      decide("the headline, the wording and the order"),
      block("Check before you give it to me", ["Read it once as someone who has never heard of Recykal. Replace any word they wouldn't know."]),
    ];
  }

  /** build({ format, use, get: "design" | "picture" | "words", fields: { topic, details, audience, cta, product, length } }) → the prompt as plain text. */
  /** ChatGPT turns a pasted text of 10,000 characters or more into a file, and leaves the message box empty.
   *  So a prompt stays under that: the lines here say again what another line already says, and go first. */
  const PASTE_LIMIT = 9900;
  const SAID_TWICE = [/^- The thing the words are about is easy to see/, /^- Every word is easy to read, and none/, /^- Leave a clear gap under the title/, /^- Everything has its true size and shape/, /^- The photo keeps its own natural colours/, /^- The picture looks like a real photo, and nothing/, /^- Each pile or bale holds one kind/, /^- The slides you kept look the same/, /^- Every word is spelled correctly/, /^- Be specific: who does what/, /^- At least 8 out of 10 pictures/, /^- The text sits on plain white/, /^- Line everything up on the left with the logo/, /^- If this doesn't fit the brief/];
  function fit(text) {
    for (const re of SAID_TWICE) { if (text.length <= PASTE_LIMIT) break; text = text.split("\n").filter((l) => !re.test(l)).join("\n"); }
    return text;
  }
  function build(o) {
    const use = (USES[o.format] || []).find((u) => u.id === o.use) || USES[o.format][0]; const f = o.fields || {};
    const pr = productFor(f);
    const parts = o.get === "picture" ? picture(o.format, use, f, pr) : o.get === "words" ? words(o.format, use, f, pr)
      : o.format === "slide" ? designSlides(use, f, pr) : o.format === "document" ? designDoc(use, f, pr) : o.format === "html" ? designHtml(use, f, pr) : designSocial(o.format, use, f, pr);
    return fit(parts.filter(Boolean).join("\n\n").replace(/\*\*/g, ""));
  }
  const count = Object.values(USES).reduce((n, l) => n + l.length, 0);
  return { FORMATS: Object.keys(USES), USES, build, count, spec: F, productFor, colourLabel, tone: (pr) => tone(typeof pr === "string" ? BRAND.products.find((p) => p.name === pr) || null : pr || null), picOf, sceneOf: (o) => sceneOf(o.use, Object.assign({}, o.fields, { scene: "" }), productFor(Object.assign({}, o.fields, { product: o.product }))) };
})();
