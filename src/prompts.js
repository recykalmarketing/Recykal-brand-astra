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
  BRAND.primary.concat(BRAND.secondary).forEach(([n, hex]) => { NAMES[hex.toUpperCase()] = n; }); BRAND.days.forEach((d) => [[d.lead, d.leadName], [d.accent, d.accentName]].forEach(([hex, n]) => { NAMES[hex] = NAMES[hex] || n; })); NAMES["#FFFFFF"] = "White"; NAMES["#000000"] = "Black";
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
    "Recykal.Market": { what: "Recykal.Market is a verified B2B marketplace for recyclable materials.", facts: ["Recykal.Market", "Recykal.Market (website)"], scenes: ["an Indian buyer in a formal shirt and a warehouse manager with a tablet checking a pressed bale of clear plastic bottles together, with more bales stacked behind them", "an Indian warehouse manager scanning a tied bale of cardboard with a phone, in a tidy, bright warehouse full of sorted bales", "a truck being loaded with neatly tied bales of sorted plastic at an Indian recycling yard, while a supervisor records them on a tablet"] },
    "EPR Platform": { what: "The EPR Platform helps brands meet their Extended Producer Responsibility (EPR) targets.", facts: GENERAL, scenes: ["an Indian compliance manager in office clothes with a tablet, checking a bale of sorted plastic packaging with the supervisor of a modern recycling plant", "three Indian professionals in office clothes at a meeting table, going through a printed report, with small clear jars of recycled plastic pellets and a few empty packs in front of them", "sorted plastic packaging on a conveyor belt at an Indian recycling plant, with a worker checking it and a supervisor with a tablet behind"] },
    dDRS: { what: "dDRS is Recykal's digital Deposit Refund System (DRS): people pay a small deposit with a product and get it back when they return the empty pack.", facts: ["DRS", "DRS Platform"], scenes: ["an Indian shopkeeper with a phone in one hand, ready to scan the empty clear plastic bottle that a customer is handing over the clean shop counter", "an Indian worker with a handheld scanner at a bottle collection counter, scanning a returned clear plastic bottle, with a crate of empty bottles beside it", "crates of clean empty plastic bottles in neat rows at an Indian collection centre, with a worker recording them on a tablet"] },
    Retearn: { what: "Retearn is Recykal's hardware arm. It makes machines that take back empty bottles and cans.", facts: ["Retearn"], scenes: ["a close view of two hands holding a clean empty plastic bottle and an aluminium can at an Indian railway station", "an Indian station manager and a technician with a tablet talking beside crates of returned bottles and cans on a clean station platform", "a crate full of clean empty bottles and cans on a station platform in India, in soft morning light"] },
    Restyle: { what: "Restyle is a Recykal product.", facts: GENERAL, scenes: ["an Indian supervisor with a tablet and a worker at a long table, sorting used clothes by colour", "Indian workers sorting used clothes at long tables in a bright, airy sorting centre", "neat stacks of folded used clothes and fabric on shelves in an Indian sorting centre"] },
    "Rethink+": { what: "Rethink+ is Recykal's awareness programme.", facts: GENERAL, scenes: ["a trainer showing Indian office staff how to sort dry and wet waste into two clean bins", "a trainer holding up a sorted plastic pack in front of a group of Indian professionals at a training session", "two clean, separate waste bins on an Indian company campus"] },
    Rezolv: { what: "Rezolv is a Recykal product.", facts: GENERAL, scenes: ["a worker's gloved hands taking apart an old computer on a tidy workbench in India", "two Indian technicians in safety glasses sorting old phones and circuit boards at a workbench", "plain crates of sorted old electronics in a clean, well-lit Indian facility"] },
    "Smart Center": { what: "Smart Center is part of Recykal's smart city solutions.", facts: GENERAL, scenes: ["workers in gloves and safety vests sorting dry waste along a belt in a clean, well-lit Indian centre", "an Indian supervisor with a tablet talking to two workers in safety vests at a waste sorting centre", "a wide view of a clean Indian waste sorting centre, with sorted plastic, paper and metal in separate bays"] },
  };
  const DEFAULT_SCENES = ["an Indian supervisor with a tablet and a worker checking neat bales of clear plastic bottles inside a bright, modern recycling plant", "two Indian professionals, one from a brand and one from a recycling plant, talking over a tablet beside stacked bales of sorted plastic", "neat, separate stacks of plastic, cardboard and metal bales in a modern Indian recycling plant, with a worker scanning one of them"];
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
    [/deposit|\bDRS\b|refund|return (your|the|empty)|empty bottles?/i, "an Indian shopkeeper with a phone in one hand, ready to scan the empty clear plastic bottle that a customer is handing over the clean shop counter"],
    [/\bEPR\b|producer responsibility|CPCB|complian|annual return|filing|deadline/i, "an Indian compliance manager in office clothes with a tablet, checking a bale of sorted plastic packaging with the supervisor of a modern recycling plant"],
    [/plastic|\bPET\b|bottle|packag/i, "neat bales of sorted clear plastic bottles in a modern Indian recycling plant, with a worker scanning one with a handheld scanner"],
    [/event|webinar|conference|summit|workshop|training/i, "an Indian speaker on a small, bright stage, holding up a clear jar of recycled plastic pellets, with a business audience seen from behind"],
  ];
  const FIELD_ROLE = /field|plant|site|warehouse|logistic|collection|driver|operator|supervisor|facility/i;
  /** The scene for the photo: what the person typed, else one that fits the topic, the product or the idea. */
  /** The photo for an event shows that kind of event. The first match wins. */
  const EVENT_SCENES = [
    [/clean[- ]?up|cleanliness|plogg/i, "a team of Indian volunteers in gloves sorting collected plastic bottles into clean collection bags in a green city park, one of them recording it on a tablet"],
    [/\bwalk|\brun\b|marathon|rally|cycl?othon/i, "a group of Indian men and women in everyday clothes walking together along a clean, tree-lined city road in the morning, coming towards the camera"],
    [/webinar|online|virtual/i, "an Indian professional with earphones at a tidy office desk, talking to people on a laptop that is seen from behind, with small clear jars of recycled plastic pellets on the desk"],
    [/\bexpo\b|exhibition|\bstall|trade fair|\bbooth/i, "Indian business visitors at a plain, bright exhibition stall, looking at clear jars of recycled plastic pellets and a small bale of plastic with the host"],
    [/conference|summit|\btalk\b|panel|seminar|conclave/i, "an Indian speaker on a small, bright stage, holding up a clear jar of recycled plastic pellets, with a business audience seen from behind"],
  ];
  // Special days. We write to businesses, so a wish is about circularity, never about a product. [the day, the idea that links it to our work, the photo that shows the idea]. The first match wins.
  // A greeting looks like good advertising, not like our usual posts: one object that joins two things, one from the day and one from our world. The headline makes people look twice at it.
  // Never a flame on plastic (it reads as burning waste), and never a god, a religious text or our flag made from waste.
  // [day in rules.js, the thought behind it, a headline and its coloured part, a wish, what the picture shows]
  const DAYS = [
    ["New Year", "A new year is a fresh start. Material gets one too: what was thrown away comes back as something new.", "New year. New life.", "New life.", "What we used last year can be new again this year.", "a large, elegant hourglass. In its upper half are small, crushed, used clear bottles. They fall through the narrow middle and become bright, clean, clear pellets, and one perfect new bottle stands in the lower half"],
    ["Diwali", "Diwali is light that shows the way. Knowing where every kilo of waste goes is light too.", "Light shows the way.", "the way.", "May light reach every step your material takes.", "a traditional Indian clay lamp whose single flame has the exact shape of a map location pin, with the round hole in the flame, and soft warm light on the ground"],
    ["Holi", "Holi is colour. So is sorted material: every colour has its place and its next life.", "Every colour counts.", "colour", "Sorted by colour, every kilo is ready for its next life.", "a Holi water gun whose body is a clear recycled bottle, spraying a wide stream that turns from pink, yellow, green and blue colour powder into neat plastic pellets of the same colours"],
    ["Navratri, Dussehra and Ganesh Chaturthi", "These festivals close one cycle so that the next can begin. Good material works the same way.", "Every end begins again.", "begins again.", "May every end this year be the start of something new.", "a festive Indian garland of orange marigolds that forms a perfect circle. Look closely and half of the flowers are made of orange bottle caps, and they turn into real flowers around the circle"],
    ["Christmas", "The best gifts are used again and again. So is good material.", "The gift that keeps coming back.", "coming back.", "The best gifts are the ones we use again and again.", "a clear glass Christmas bauble hanging from a thin thread. Inside it is a tiny, complete recycling plant in fresh snow, with small bales, a truck and lit windows"],
    ["Eid", "Eid is about sharing. Circularity is too: what one business no longer needs, another can use.", "Share more. Waste less.", "Waste less.", "May what we share go further, and last longer.", "a slim, shining crescent moon whose inner curve is a small conveyor belt, carrying a row of clear glass bottles from one tip to the other"],
    ["Harvest festivals", "A harvest festival thanks the land for what it gives. Using material again takes less from it.", "Harvest what we used.", "what we used.", "May we return to the land what we take from it.", "one large, ripe ear of rice on a green stem, whose grains are golden and clear recycled pellets"],
    ["Women's Day", "Many of the experts who keep material in use are women. They deserve to be seen.", "She keeps it moving.", "moving.", "To the women who turn waste into material, every day.", "the side view of a calm, confident Indian woman whose long hair flows out behind her as a wide ribbon, and along the ribbon small clear bottles turn into a smooth new sheet of purple fabric"],
    ["Labour Day", "Nothing comes back into use without skilled hands. Thank the people who do the sorting.", "Built by skilled hands.", "skilled hands.", "Nothing comes back into use without you. Thank you.", "one large orange safety helmet that carries a tiny modern city on top, with very small workers in safety vests who bring neat bales of material to build it"],
    ["Independence Day and Republic Day", "A free country can also be free of waste, when it uses again what it already has.", "Freedom from waste.", "from waste.", "A country that uses again what it has stands stronger.", "a kite high in the air, its body in saffron, white and green, whose long, curving tail is a row of small, clean, clear bottles. No wheel on the kite"],
    ["Environment days", "Today everyone talks about saving the planet. We show the proof: waste that is already a raw material again.", "Use it again. Let it grow.", "Let it grow.", "Waste is only waste until someone uses it again.", "a large, clear used bottle lying on its side. Inside it is a complete, tiny green landscape with trees, a stream and very small people at work, and the first leaves grow out of the bottle's mouth"],
  ];
  const DAY_ANY = "Find what this day stands for, and the one way in which circularity stands for the same thing.";
  const dayOf = (f) => { const d = BRAND.dayIn(clean(f.daWhich)); return d && DAYS.find(([n]) => n === d.name); };
  /** What the picture of a greeting shows. */
  const dayArt = (f) => { const d = dayOf(f); return d ? d[5] : `one object that joins two things into one: the one symbol everybody knows this day by, and something from our world, such as ${OUR_THINGS}`; };
  const OUR_THINGS = "a clear bottle, a neat bale, recycled pellets, a conveyor belt or a map location pin";
  /** The same kind of picture for any other post. [what the piece is about, what the picture shows] */
  const CONCEPTS = [
    [/deposit|\bd?DRS\b|refund/i, "a giant clear, empty bottle, as tall as a building, whose cap is one shining rupee coin. One small Indian shopkeeper stands beside it and looks up at it"],
    [/\bEPR\b|producer responsibility|complian|certificat|audit|target/i, "a giant clear, empty bottle whose bar code runs off its label and becomes a real road that curves round and leads back to the bottle. One small manager in office clothes walks along the road with a tablet"],
    [/trac(e|k|ing)|visib|transparen|data/i, "a giant, glossy map location pin standing on a neat bale of sorted clear bottles, like a lighthouse. One small engineer with a tablet looks up at it"],
    [/market|buy|sell|trade|auction/i, "a giant, neat bale of sorted clear bottles with the striped awning and the counter of a shop built into its front. One small buyer in office clothes stands at the counter"],
    [/e-?waste|electronic|batter|phone/i, "a giant mobile phone that opens like a drawer, with exact bars of copper, gold and glass lying inside. One small engineer looks into it"],
    [/hiring|hire|join|team|career|role/i, "a giant company ID card on a lanyard that is also an open door. Behind the door is a bright, modern recycling plant, and one small person with a backpack is about to walk in"],
    [/event|webinar|conference|summit|workshop|invite/i, "a giant classic microphone whose head is a ball of clear recycled pellets. One small speaker in office clothes stands in front of it"],
    [/newsletter|update|issue/i, "a giant folded newspaper that opens like a door on a modern recycling plant. One small person in office clothes looks in"],
    [/paper|cardboard|carton/i, "a giant used cardboard box whose open flaps turn into the green branches of a young tree. One small worker in a safety vest looks up at it"],
    [/plastic|\bPET\b|bottle|packag|material|waste/i, "a giant crushed, used clear bottle whose long shadow on the ground is the shape of a perfect new one. One small worker in a safety vest stands beside it"],
  ];
  // The thinking a brand manager does before anyone writes a word: one idea for each kind of piece. The words and the photo both come from it.
  const IDEAS = {
    explain: "Open with the one thing this reader gets wrong, or never thought about.",
    product: "Start with the problem on this reader's desk, such as material they can't trace or targets they can't prove. Then show the moment it is solved.",
    process: "Make the material the hero. The reader follows one bottle, bale or kilo from waste back to use.",
    number: "A number means nothing until people can picture it. Say what it changed, and let the photo show what it is made of.",
    event: "Sell what the reader takes away, not the event. The photo shows what they will see or learn there.",
    news: "Say what changes for the reader on Monday morning, before you say what changed in the rule.",
    people: "Their most human line comes first. It sounds like a person, not a press release.",
    hiring: "The work is the hook: this person will help put waste material back into use. Show the place where they will do it.",
    carousel: "Page 1 asks a question this reader needs answered. Every page gives one more piece of the answer, and the last one completes it.",
    reel: "One question or surprise that makes a busy business reader stop scrolling.",
    screen: "One thought about circularity that the hall still remembers on the way home.",
    cover: "What should a business know about us after two seconds? Say only that.",
    issue: "Lead with the one story a busy client would forward to a colleague.",
    slide: { pitch: "The client is the hero, not Recykal. One thread runs through it: their material, lost from sight today, traced and back in use tomorrow.", proposal: "Each slide answers the next doubt in the client's mind.", review: "Start with what the leaders must decide, then show why.", training: "Start with a mistake everyone in the room has made.", event: "Tell it as the journey of one piece of material, from waste back to use.", one: "Say the point as a claim, then prove it with one thing." },
    document: { proposal: "Write page one for the person who signs. Each section answers their next doubt.", report: "The finding is the story. Everything else is its proof.", onepager: "Someone who reads only the title and the first two lines still gets the whole idea.", case: "Before and after: what nobody could see or prove then, and what they can now.", guide: "Write it for someone on their first day." },
    html: { newsletter: "Lead with the one story a busy client would forward to a colleague.", invite: "Sell what the reader takes away, not the event.", notice: "Say what changes for the reader first, and the reason after it.", page: "Answer the question the reader came with, in the first two lines." },
  };
  const ideaOf = (use, f, format) => use.id === "day" ? (dayOf(f) || [0, DAY_ANY])[1] : (IDEAS[format] && typeof IDEAS[format] === "object" ? IDEAS[format] : IDEAS)[use.id];
  function idea(use, f, format) {
    const t = ideaOf(use, f, format); if (!t || use.fix) return null;
    return block("The idea comes first", `Think like Recykal's creative brand manager. ${t} ${use.id === "day" ? "Say something that only Recykal could say." : /^(people|hiring|event|screen|number)$/.test(use.id) && SOCIAL.includes(format) ? "" : SOCIAL.includes(format) ? "Find one sharp line that only Recykal could say. Don't just repeat my topic." : ""}`.trim());
  }
  /** Words such as “hope and abundance” are a feeling, not a scene. A picture tool takes them word for word, so they need a real moment beside them. */
  const REAL_THING = /\b(m[ae]n|wom[ae]n|people|persons?|famil\w+|child(ren)?|students?|teachers?|colleagues?|team|friends?|workers?|collectors?|customers?|shop\w*|managers?|drivers?|hands?|bottles?|cans?|bales?|bins?|trucks?|machines?|plants?|factory|office|school|street|city|town|market|warehouse|beach|river|park|table|desk|phone|laptop)\b/i;
  function sceneOf(use, f, pr) {
    const own = clean(f.scene); if (!own) return suggested(use, f, pr);
    return REAL_THING.test(own) ? own : `one real moment that gives this feeling: “${own.replace(/[.\s]+$/, "")}”. For example: ${suggested(use, f, pr)}`;
  }
  function suggested(use, f, pr) {
    const ev = use.fields && use.fields[0][0] === "evName" && EVENT_SCENES.find(([re]) => re.test(clean(f.evName))); if (ev) return ev[1];
    if (use.id === "day") return dayArt(f);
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
    story: { what: "a story or reel cover", size: "1080 × 1920 px (9:16)", file: "Recykal_Story_1080x1920.png", free: "from 100 to 980 px across, and from 300 to 1640 px down", head: "88 to 104 px", sub: "40 to 46 px",
      template: ["Recykal logo with its tagline: top left, 100 px from the left and top edges, 323 px wide"], photo: [0, 690, 1080, 1090], fade: [0, 220, 140], low: [0, 960, 1080, 820], text: [100, 290, 880, 255], subW: 880, pts: [100, 730, 880, 280], dot: 76, ptSize: "38 to 42 px", bar: [100, 1480, 880, 150], pic: "square (1:1)", shape: "1:1, square", words: [7, 14] },
    landscape: { what: "a banner or screen", size: "1920 × 1080 px (16:9)", file: "Recykal_Banner_1920x1080.png", free: "from 60 to 1860 px across, and from 230 to 1020 px down", head: "78 to 92 px", sub: "34 to 40 px",
      template: ["Recykal logo with its tagline: top left, 60 px from the left and top edges, 323 px wide"], photo: [820, 0, 1100, 1080], fade: [300, 0], text: [60, 235, 820, 330], subW: 720, pts: [60, 640, 720, 220], dot: 64, ptSize: "30 to 34 px", bar: [60, 890, 760, 130], pic: "square (1:1)", shape: "1:1, square", words: [7, 14] },
    email: { what: "an email header", size: "1300 × 500 px (it shows at 650 × 250 px, so it stays sharp)", file: "Recykal_Email_Header_1300x500.png", free: "from 40 to 1260 px across, and from 156 to 470 px down", head: "52 to 60 px", sub: "30 to 32 px",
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
    { id: "explain", pic: "concept", name: "Explain a topic", desc: "Teach one idea in plain words", goal: "Explain one idea so that someone who knows nothing about it understands it.", kitLook: "", look: "The idea in the headline, what it means in one sentence, and three short points that explain it.", pts: "three short points, up to 4 words each.", bar: "what to do next, as in “Talk to our team”", ask: "The points to cover, in your own words" },
    { id: "product", pic: "concept", name: "Show a product or service", desc: "What it does and who it helps", goal: "Show what the product does and the one problem it solves for the reader.", kitLook: "The benefit is the headline. The points say what the reader gets.", look: "The benefit in the headline, what the product does in one sentence, and three things it does for the reader. The photo shows people using it.", pts: "three short points, up to 4 words each.", bar: "how to start, as in “See how it works for you”", ask: "What it does, who it helps, what to do next" },
    { id: "process", name: "Show how it works", desc: "Three or four steps, with icons", pic: "steps", goal: "Show a process so clearly that someone could explain it to a friend.", kitLook: "", look: "Three or four steps, each on its own card with a number, an icon and a few words.", bar: "what to do next, as in “Ask us how to start”", ask: "The steps, in order" },
    { id: "number", pic: "concept", name: "Share a number", desc: "One approved figure, made big", fields: NUMBER, goal: "Make one number easy to remember.", kitLook: "The sentence says what the number means for the reader.", look: "The number is the biggest thing on the page. One sentence says what it means. No chart.", bar: "what to do next, as in “See how we do it”", ask: "Anything else to add" },
    { id: "event", pic: "concept", name: "Invite people to an event", desc: "What, when, where", fields: EVENT, goal: "Tell people what is happening, when and where, and get them to come.", look: "The event name as the headline, one sentence on why to come, then the date, time and place.", pts: "the date, the time and the place, each on its own line, with a calendar, a clock and a map pin as icons. Leave out any that I didn't give you.", bar: "how to join", ask: "Anything else to add", scene: "an Indian expert holding a clear jar of recycled plastic pellets, explaining it to a few business people around a table" },
    { id: "news", pic: "concept", name: "Share news or a deadline", desc: "A rule change, award or partnership", fields: NEWS, goal: "Give the news in the first line, then say what the reader should do.", kitLook: "The news as the headline, and one sentence on who it is for. If a date has changed, the first point says it, as in “New date: 31 July (was 30 June)”.", look: "The news as the headline, and one sentence on who it is for. If a date has changed, the first point shows the old date in grey, an arrow, and the new date in the main colour.", pts: "two or three things the reader should do, up to 4 words each.", bar: "the next step, as in “Get help with your filing”", ask: "Anything else to add", scene: "an Indian compliance manager at an office desk reading a printed notice, with a tablet and samples of sorted plastic packaging beside it" },
    { id: "people", name: "Introduce a person", desc: "A quote, a team member, a partner", fields: PERSON, pic: "own", goal: "Let a real person speak for the work.", kitLook: "", look: "The person's photo on the right, their words in large text on the left, then their name and role.", ask: "Anything else to add" },
    { id: "day", pic: "concept", name: "Mark a special day", desc: "World Environment Day, a festival", fields: DAY, goal: "A sincere wish from Recykal to its business partners, about circularity.", look: "The sentence turns the idea into a wish for a business partner. Sell nothing and name no product.", ask: "Anything else to add" },
    { id: "hiring", pic: "concept", name: "We are hiring", desc: "A role, a place, how to apply", fields: HIRING, goal: "Tell the right person the role is open and how to apply.", kitLook: "The sentence says what the person will do. Leave it out if I didn't tell you.", look: "The headline says “We are hiring:” in black and then the role in colour, so people see at once that it is a job. One sentence says what the person will do, only if I told you.", pts: "the place, the experience, and the last date if I gave one, each on its own line, with a map pin, a briefcase and a calendar as icons.", solo: true, bar: "“Apply:” and then how to apply, exactly as I gave it", ask: "Anything else to add", scene: "an Indian team lead with a tablet talking to two colleagues on the floor of a modern recycling plant, beside neat bales" },
  ].concat(extra);
  const carousel = { id: "carousel", name: "Carousel (5 to 7 pages)", desc: "One idea per page, to swipe through", many: true, goal: "Walk the reader through one topic, one idea per page.", kitLook: "One idea per page.", look: "Page 1 makes people want to swipe. The last page says what to do next. Every page uses the same template, text sizes and baselines, but its own photo.", ask: "The points you want, one per page" };
  // An email header has room for a headline and one sentence. The button and the details go in the email under it.
  const HEADER = [["event", "Invite people to an event", "Webinar, workshop, launch", "The event name is the headline. The one sentence gives the date, the time and the place, as in “5 June, 10 am, Hyderabad”. Leave out any that I didn't give you."],
    ["issue", "Newsletter header", "The top of a monthly update", "The main story of this issue is the headline. The one sentence says which issue it is, as in “Recykal newsletter, June 2027”.", { goal: "Make people want to read on, and show which issue it is.", fields: [["isWhich", "Which issue?", "For example: June 2027", M], ["isStory", "The main story", "For example: deposit returns start in two new towns", M]], ask: "Anything else to add", scene: "two Indian engineers looking at a tablet beside a line of sorted clear plastic at a modern recycling plant" }],
    ["news", "Share news or a deadline", "A rule change, award or partnership", "The news is the headline. The one sentence says who it is for or what they should do. If a date has changed, the sentence gives both, as in “New date: 31 July (was 30 June)”."],
    ["product", "Show a product or service", "What it does and who it helps", "The benefit is the headline, and what the product does is the one sentence. The photo shows people using it."],
    ["explain", "Introduce a topic", "The one idea the email is about", "The one idea is the headline, and what it means for the reader is the one sentence."],
    ["number", "Share a number", "One approved figure, made big", "The sentence says what the number means for the reader."],
    ["day", "Mark a special day", "World Environment Day, a festival", "The sentence turns the idea into a wish for a business partner. Sell nothing and name no product."],
    ["hiring", "We are hiring", "A role, a place, how to apply", "The headline says “We are hiring:” in black and then the role in colour. The one sentence gives the place and the last date, if I gave one."]];
  const headers = () => { const all = social([]); return HEADER.map(([id, name, desc, look, own]) => { const u = { ...(all.find((x) => x.id === id) || { id }), pic: "concept", name, desc, look, photoOnly: true, ...own }; ["pts", "bar", "solo", "kitLook"].forEach((k) => delete u[k]); return u; }); };
  const USES = {
    square: social([carousel]), portrait: social([carousel]),
    story: social([{ id: "reel", pic: "concept", name: "Reel cover", desc: "The first picture people see", goal: "Say what the video is about in a few words, big enough to read on a phone.", kitLook: "The headline is very short.", look: "A very short headline and one strong photo. No bar and no contact line.", ask: "What the video is about" }]),
    landscape: [{ id: "screen", pic: "concept", name: "Event screen or backdrop", desc: "Read from the back of a hall", goal: "Show who we are and what the event is about, readable from far away.", fields: EVENT, kitLook: "The event name is the headline. The sentence gives the date and place.", look: "Very few words, very large. The event name as the headline, and the date and place in the sentence under it. No bar and no contact line.", ask: "Theme, or anything else to add", scene: "a large Indian business audience seated in a bright hall, seen from the side, looking towards the stage" },
      { id: "cover", pic: "concept", name: "LinkedIn or website banner", desc: "One message and one picture", goal: "Give one clear message to someone who has just landed on the page.", kitLook: "", look: "One message as the headline, one short sentence, and what to do next.", bar: "what to do next, as in “Start on Recykal.Market”", ask: "The one thing people should remember" }].concat(social([])),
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
  function writing(format, pr, use) {
    const n = pr && pr.name, day = use && use.id === "day", short = format === "email" || day;
    return [
      `For business readers: plain, confident English, Indian spelling, short sentences. Name real things, such as a bottle, a bale or a kilo, not empty words like growth, purpose or journey.${day || use && use.id === "people" ? "" : " Be specific: who does what, and what they get."}`,
      "Say “waste” and “waste collectors”, never garbage or trash. Never make up names, dates, prices, clients, quotes or numbers.",
      day || !pr ? null : n === "dDRS" ? "Say what dDRS is once: “dDRS, our digital Deposit Refund System (DRS)”." : n === "EPR Platform" && !short ? "Write “Extended Producer Responsibility (EPR)” in full once." : `Use the name “${n}” once.`,
      pr || short ? null : "Write short forms in full once, as in Extended Producer Responsibility (EPR).",
      n === "Recykal.Market" && !day ? "Never promise prices, buyers or sales. Recykal connects verified buyers and sellers. It doesn't recycle." : null,
    ].filter(Boolean);
  }
  const CONTACT = `Contact details, only if needed: ${web}, ${email}, ${phone}.`;
  function facts(pr, use) {
    const keys = pr && PRODUCT_INFO[pr.name] ? PRODUCT_INFO[pr.name].facts : GENERAL.concat("Funding", use && use.id === "number" ? ["DRS Platform", "Retearn"] : []);
    return keys.map(factOf).filter(Boolean);
  }
  /** Social pieces only need our numbers when the piece is about one and the person hasn't picked it. */
  const numbers = (use, f, pr) => use.id === "number" && !clean(f.nuFact) && !clean(f.nuOwn) ? block("Choose the number from these, word for word", facts(pr, use).filter((x) => !/^(Mission|Retearn):/.test(x))) : null;
  const OUR_NUMBERS = (use, pr) => block("Numbers about Recykal: only these, word for word", facts(pr, use));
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
    if (use.id === "number" && !clean(f.nuFact) && !clean(f.nuOwn)) have.push("Number: pick the one below that is easiest for a newcomer to understand.");
    [["Details", f.details], ["Who it is for", f.audience], ["What they should do next", use.id === "day" ? "" : f.cta]].forEach(([k, v]) => { if (clean(v)) have.push(`${k}: ${clean(v)}`); });
    if (!clean(f.audience) && SOCIAL.includes(format)) have.push("Who it is for: business readers, such as brands, recyclers and city officials, who don't know Recykal yet.");
    const out = ideaOf(use, f, format) && !use.fix ? [] : [`Goal: ${use.goal}`]; if (pr) out.push(`Product: ${pr.name}. ${PRODUCT_INFO[pr.name] ? PRODUCT_INFO[pr.name].what : ""}`.trim());
    return { text: !out.length && !have.length ? null : block("About it", out.concat(have)), ask: missing.length ? "First ask me only this, in one message:\n" + missing.map((q, i) => `${i + 1}. ${q}`).join("\n") + (use.fields || (need && missing.length) ? "\nIf I don't have one of these yet, leave that line out and carry on." : "") : use.fix ? "If my own file isn't attached, ask me for it before you start." : "" };
  }
  const WHO = "Recykal, an Indian B2B technology company that tracks waste material and brings it back into use";
  const intro = (job) => `${job} for ${WHO}. Make the choices yourself and give me a finished result. If something is missing, leave it out and tell me at the end.`;

  // ---------- pictures: realistic photos first, simple icons only for a process ----------
  const picOf = (use, f) => ({ photo: 1, own: 1, steps: !use.photoOnly, concept: !use.many })[f.pic] ? f.pic : use.pic || "photo";
  const WORLD = "It shows our world: recyclable material, the technology that tracks it, and people at work. Never a family, party or stock scene.";
  const REAL = "A real, natural photo, as in a newspaper: natural light, soft background, ordinary Indian people with correct hands. Nobody poses or looks at the camera.";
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
    return ["Every bottle, can, packet and carton shows one dummy QR code, without fail.",
      what !== "icons" ? "In a photo: a small, flat, clean white sticker with a black QR pattern, facing the camera, only a third as wide as the pack. No words or logo on it. If one is missing, covered or too big, make the photo again, once." : null,
      what !== "photo" ? "On an icon: a small square with three little squares in its corners." : null,
      points ? "In the small circles, draw a hand, a coin or a shop, never a pack." : null].filter(Boolean);
  }
  const QR_TITLE = "QR codes", QR_CHECK = "every bottle, can and packet has its small QR code";
  /** The scene in words, with the QR code in it from the start. */
  const showScene = (use, f, pr) => { const t = stop(sceneOf(use, f, pr)); return t + (qrOn(f, pr) && PACKS.test(t) ? " Each pack has a small white QR code sticker facing the camera." : ""); };

  /** The photo rules that fit this scene: a shopkeeper doesn't wear a safety vest, and a meeting table has no bottles on it. No scene: the rules for any photo. */
  function photoLook(scene, qr) {
    const t = scene || "", site = RECYCLING.test(t);
    return [WORLD, REAL + (!t || site ? " Plant workers wear gloves and safety vests, office people don't." : NO_VEST.test(t) ? " Everyday work clothes, no safety vests." : "")];
  }
  const photoOut = (qr) => [`Bottles are empty, clean and clear, ${qr ? "with the QR sticker as their only label" : "without labels"}. No${qr ? " other" : ""} words, signs or logos, no made-up machines, litter, glow or floating leaves.`];
  /** Our words need a calm part of the same picture: no fade, no cut, no blank wall. */
  function framing(format) { return WISH[format] ? calm(format, true) : `Shape: ${F[format].shape}. The main thing is in the middle, with space around it.`; }
  const ICON_LOOK = "Simple outline icons in one style, one line thickness and one colour. Show the real thing: a bottle, a hand, a shop, a coin. No cartoon people.";
  const DEPOSIT = /deposit|\bd?DRS\b|refund/i;
  /** What each icon must show for a deposit refund, so nobody draws a dustbin. */
  const depositSteps = (use, f, pr) => DEPOSIT.test([f.topic, f.details, pr && pr.name].map(clean).join(" ")) ? "For a deposit refund, draw it like this. Buy: a bottle and a coin. Return: a hand giving the empty bottle over a shop counter. Refund: a coin going back into a hand. Never a bin." : null;
  const OWN_PHOTO = "Use my photo as it is. You can crop it, but never redraw it, or change, add or remove anything in it.";
  const cap1 = (s) => s.charAt(0).toUpperCase() + s.slice(1);
  const stop = (s) => /[.!?]$/.test(s) ? s : s + ".";
  const at = ([x, y, w, hh]) => `${w} × ${hh} px (x ${x} to ${x + w}, y ${y} to ${y + hh})`;
  /** For files with many pictures (slides, documents, carousels): how many are photos, and what they look like. */
  function manyPictures(use, f, pr, unit) {
    const k = picOf(use, f), qr = qrOn(f, pr);
    if (k === "steps") return ["Use simple icons, not photos. " + ICON_LOOK, depositSteps(use, f, pr)].filter(Boolean);
    return [k === "own" ? `Use my attached photos first. ${OWN_PHOTO}` : null, `Mostly realistic photos, one for each ${unit} that needs it, showing what it says. Draw only a process, with simple outline icons.`,
      `For example: ${showScene(use, f, pr)}`].filter(Boolean).concat(photoLook("", qr), photoOut(qr));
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
  function stepLayout(format) {
    const a = { ...STEP_AREA[format], box: ROOM[format].steps, icon: { square: 120, portrait: 115, story: 170, landscape: 120 }[format] };
    return `Three or four steps fill ${at(a.box)}: equal light grey #F5F5F7 cards with rounded corners, ${a.row ? "side by side" : "one below the other"}, 24 px apart. On each: the number in Bold in the main colour, the icon about ${a.icon} px high, and up to 5 words in Medium${a.row ? ", centred" : ""}.`;
  }

  /** The brand colour for this piece: the words in colour in the headline, the short line, the icons and the bar. It reads well on white and under white text. */
  const tone = (pr) => BRAND.leadColour(pr);
  const line = (a) => a.filter(Boolean);
  function designSocial(format, use, f, pr) {
    if (kindOf(use, f)) return designWish(format, use, f, pr);
    const F0 = { ...F[format], ...ROOM[format] }, b = brief(use, f, pr, format), pic = picOf(use, f), px = F0.size.replace(/ \(.*/, ""), own = coloursOf(use, f), col = colourLabel(own.lead), steps = pic === "steps", many = use.many, qr = qrOn(f, pr), mail = format === "email";
    const footer = format === "square" || format === "portrait", person = use.id === "people", pts = steps || person ? null : use.pts, bar = many ? "what to do next" : use.bar, wide = !pts && !steps && !person && footer;
    if (format === "landscape" && !pts && !steps && !person) Object.assign(F0, { head: "76 to 96 px", sub: "36 to 42 px", text: [60, bar ? 285 : 330, 820, 330] });   // no points to fill the page, so the words are larger and sit nearer the middle
    const box = wide ? F0.wide : pts && F0.low ? F0.low : F0.photo, fade = wide ? F0.wideFade : F0.fade;
    const fades = [["left", fade[0]], ["top", fade[1]], ["bottom", fade[2]]].filter((x) => x[1]).map(([k, v]) => `${k} edge over ${v} px`).join(", ");
    const how = line([
      steps ? "Make the icons with your picture tool: all in one picture, far apart, on plain white, no words." : pic === "own" ? "Take my attached photo. If there is none, ask me for it." : `Make the photo${many ? "s, one for each page," : ""} with your picture tool, without text or logo.${pts || many ? " Make the small icons too: all in one picture, on plain white." : ""}`,
      steps ? "With code (Python), open the attached template and place each icon. Never stretch one." : `With code (Python), let each picture fill the whole ${px} page. Never fade it, stretch it or put a white panel on it. Then put the template on top with “multiply”.`,
      "Add the text and shapes with code, in real Poppins type. Never let a picture tool draw the whole design: it breaks the logo and the spelling.",
      pic === "own" ? null : "If your code can't open the picture, give it to me and I will upload it back."]);
    const head = use.id === "number" ? `The number: Bold, ${col}, as big as fits on one line (${format === "landscape" ? "150 to 200" : mail ? "110 to 140" : "130 to 180"} px)` : person ? "Their exact words inside “ ”: Bold, 38 to 46 px"
      : `Headline: Bold, ${F0.head}, up to ${F0.words[0]} words on ${steps && format === "landscape" ? "one or two" : format === "landscape" && !pts ? "two or three" : "two"} lines, black with the two to four most important words in the main colour`;
    const layout = line([`${head}. It starts ${F0.text[0]} px from the left and ${F0.text[1]} px down, up to ${person ? F0.subW : steps ? F0.steps[2] : F0.text[2]} px wide.`,
      `Under it a thin line in the ${own.day ? "second" : "main"} colour, ${mail ? 100 : 130} × 4 px.${person ? " Then their name in SemiBold, 32 to 36 px, and their role in Regular, 26 to 28 px." : ` Then one sentence: Regular, ${F0.sub}, up to ${F0.words[1]} words and ${steps ? F0.steps[2] : wide || format === "story" ? F0.text[2] : F0.subW} px wide.`}`,
      mail ? "Nothing else: no button, icons or contact details. They go in the email. Centre the text in the space under the logo." : null,
      pts ? `Then ${pts} One below the other in ${at(F0.pts)}: a ${F0.dot} px circle with a 3 px outline and a clean outline icon in the main colour, and the words to its right in Medium, ${F0.ptSize}.` : null,
      steps && !many ? stepLayout(format) : null,
      bar ? `${many ? "On the last page, a" : "At the bottom, a"} rounded bar in the main colour at ${at(F0.bar)}. In white: ${bar}${use.solo ? "" : `, up to 7 words, and under it, smaller, ${email} and ${phone}`}. At its right end, a white circle with an arrow.` : null,
      many ? `Page 1: headline, sentence and photo. Next pages: one point each, a sentence up to ${F0.subW} px wide and two or three short points with icons in ${at(F0.pts)}, with the photo at ${at(F0.photo)}. On every page but the last: a 72 px circle in the main colour with a white arrow, its middle at ${F0.next[0]} × ${F0.next[1]} px.` : null,
      `Line everything up on the left, about ${mail ? 16 : 26} px apart. Lines are 1.35 × the letter size apart (headline 1.15). Keep all text ${F0.free}, and off faces, hands and the main thing.`]);
    return [intro(`Make ${F0.what}`), b.ask, b.text, idea(use, f, format),
      block("What to give me", `${many ? "5 to 7 pages, each a" : "One"} PNG of exactly ${px}, on the attached template ${F0.file}. The template already has: ${F0.template.map((x) => x.replace(/:.*/, "").replace(/ with its tagline/, "")).join(", ")}. Never move, cover or redraw ${F0.template.length > 1 ? "them" : "it"}.`),
      block("What it shows", use.look),
      block("How to make it", how.map((x, i) => `${i + 1}. ${x}`).join("\n")),
      block("Layout", layout),
      steps ? block("Icons", line([ICON_LOOK, depositSteps(use, f, pr)])) : pic === "own" ? block("Photo", [OWN_PHOTO, "Never make up a person. Without a photo, leave a light grey #F5F5F7 box."])
        : block(many ? "Photos" : "Photo", many ? manyPictures(use, f, pr, "page").concat(framing(format)) : [`Show: ${showScene(use, f, pr)}`, framing(format)].concat(photoLook(sceneOf(use, f, pr), qr), photoOut(qr))),
      pic === "own" && !pts || !qr ? null : block(QR_TITLE, qrRules(pic === "own" || steps ? "icons" : many ? "both" : "photo", !!pts)),
      block("Colours", `${own.day ? `Main colour: ${col}. Second colour, for the thin line: ${colourLabel(own.accent)}. They are the colours of the day. Words are never gold, yellow or brown on a light background.` : use.id === "day" && !clean(f.daWhich) ? `Main colour, by the day: ${BRAND.days.map((d) => `${d.name} ${d.lead}`).join(", ")}. Any other day: ${col}.` : `Main colour: ${col}.`} White background, black text. No other colours, gradients, shadows or outlines.`),
      block("Wording", writing(format, pr, use)),
      numbers(use, f, pr),
      `Before you give it to me, look at it at full size: the logo is untouched, nothing overlaps or is cut off, the spelling is right${steps || pic === "own" ? "" : ", the photo looks real"}${qr && pic !== "own" ? ", " + QR_CHECK : ""}. Fix what isn't.`,
    ];
  }
  // ---------- presentations: keep the finished slides of the brand deck, and copy its layouts for the rest ----------
  // Slide numbers and titles as in the Recykal Brand Deck Template. Slide 5 (impact numbers) and 18 (client logos) are left out: their numbers are older than the approved ones.
  const DECK = { 2: "About Recykal", 4: "Our Solutions", 6: "Stakeholders in the Ecosystem", 7: "Deposit Refund System", 8: "DRS Platform", 9: "DRS: IoT Devices (Retearn)", 10: "Recykal.Market", 11: "Marketplace", 12: "Recommerce", 13: "Infra Business", 14: "Sustainability Suite", 15: "Extended Producer Responsibility", 16: "AFR: A Responsible End of Life", 17: "Thank You!", 19: "National and Global Recognitions" };
  const DECK_FOR = { dDRS: [7, 8, 9], Retearn: [9, 7], "Recykal.Market": [10, 11, 12, 13], "EPR Platform": [14, 15] };
  const LAYOUT = { 20: "Separator Slide: black, one big line, one slanted photo", 22: "Data Representation Temp 1: a slanted photo, points in the grey panel, four short lines with icons", 23: "Data Representation Temp 3: up to four numbers with icons", 24: "Data Representation Temp 2: a table", 25: "Explaining a Process Temp 1: up to four steps in a row", 26: "Explaining a Process Temp 2: up to six steps", 27: "Benefits of Solutions Temp 1: a slanted photo and four numbered points" };
  const keepSlide = (n) => `${DECK[n]}. Keep slide ${n}.`;
  const newSlide = (n, what) => `${what}. New: copy slide ${n}.`;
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
        if (company) out.push("Cover with the photos. Keep slide 1.");
        out.push(`${company ? "Title slide" : "Cover"}: copy slide 20. Title up to 15 letters and one line under it up to 22 (longer: two lines, clear of the slanted line), a new photo, and the white Recykal logo from slide 1 at the top left.`);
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
    const lead = colourLabel(tone(pr)), qr = qrOn(f, pr);
    return [intro(use.fix ? "Rebuild my slides on our brand template," : use.one ? "Make one slide" : `Make a presentation of ${more ? `about ${more}` : n} slides`), b.ask, b.text, idea(use, f, "slide"),
      block("How to make it", line([use.fix ? "Attached: my slides, and the Recykal Brand Deck Template (29 slides). Keep all my facts and numbers." : "Attached: the Recykal Brand Deck Template (29 slides).",
        "Work on a copy of it with code. Never start from a blank file. Give me one PowerPoint file (.pptx) I can edit.",
        plan ? "“Keep” means the slide stays exactly as it is. “New” means: copy that whole template slide, then change the words in its own text boxes and swap its photo or icons, in the same place and size." : "Copy a template slide, then change the words in its own text boxes and swap its photo or icons, in the same place and size.",
        `Delete every template slide ${plan ? "that isn't in the list" : "you didn't use"}.`])),
      plan ? block("Slides, in this order", plan.map((p, i) => `${i + 1}. ${p}`).join("\n") + (more ? `\nTo reach about ${more}, split the points that need more room. Don't repeat anything.` : ""))
        : block("Slides you can copy", layouts.concat("Choose the one that fits what the slide says, and change the layout from one slide to the next.")),
      block("New slides", ["One idea per slide. The title says the point, part light and part bold, as on the template.",
        "Fill every text box with about as many words as the sample. Too long? Use fewer words, not smaller letters. No need for a box? Delete it with its icon and space out the rest.",
        "Replace every sample icon with one from slides 4 to 16 that shows what its words say, or with a number. The short heading beside it stays on one line (up to 11 letters on the steps slides).",
        `Copy the footer and the small logo at the top right from slide 8. The footer says “Private & Confidential” and “© ${YEAR}, All rights reserved”.`,
        "Poppins only, 11 pt or larger, black on white or white on black. Use PowerPoint's own bullets.",
        pr ? `Main colour: ${lead}, the ${pr.name} colour. Use it for the big numbers or key title words, and for the template's lines, rings, dots and table heading. The green (top left) and purple (bottom right) corner shapes stay as they are.` : "Keep the template's own colours."]),
      block("Photos on new slides", line([own ? `Use my attached photos first. ${OWN_PHOTO}` : null, `Each shows what its slide says. For example: ${showScene(use, f, pr)}`, "Make a full square photo with the main thing in the middle, then crop it to the template's slanted shape. Never stretch it."]).concat(photoLook("", qr), photoOut(qr))),
      qr ? block(QR_TITLE, qrRules("photo").concat("Slides you keep and my own photos stay as they are.")) : null,
      block("Wording", writing("slide", pr).concat(CONTACT)),
      OUR_NUMBERS(use, pr),
      `Before you give it to me, make a picture of every slide and look at it. New slides are as full and tidy as the template, no sample text or sample icon is left, and nothing overlaps or is cut off${qr ? ", and " + QR_CHECK : ""}. Fix what isn't, then attach the file.`,
    ];
  }
  function designDoc(use, f, pr) {
    const b = brief(use, f, pr, "document"), n = Number(f.length) || use.n, single = use.n === 1;
    const letter = use.id === "letter", col = colourLabel(tone(pr)), qr = !letter && qrOn(f, pr);
    return [intro(use.fix ? "Rebuild my document on our brand template," : `Make ${use.name === "One-pager" ? "a one-page document" : single ? "a one-page letter" : `a ${use.name.toLowerCase()} of about ${n} pages`}`), b.ask, b.text, idea(use, f, "document"),
      block("How to make it", line([use.fix ? "Attached: my document, and the Recykal Brand Document Template. Keep all my facts and numbers." : "Attached: the Recykal Brand Document Template.",
        "Build on a copy of it, never a blank file. Give me one Word file (.docx) I can edit, on A4.",
        single ? "Keep the logo with its tagline at the top left, and the coloured shapes, as on the template's first page." : "Page 1 uses the template's cover, with the logo at the top left. Every other page has no logo, only the green shape at the top left and the purple shape at the bottom right, as on the template's inner page.",
        `Footer on every page: “Private & Confidential I © ${YEAR}, All rights reserved” on the left and ${web} on the right.`])),
      use.parts.length ? block(single ? "On the page, in this order" : "Pages, in this order", use.parts.map((p, i) => `${i + 1}. ${p}`).join("\n")) : null,
      block("Look", letter ? ["Poppins 12 pt, black, short paragraphs. No coloured text or boxes."] : line(["Poppins only, black. " + (single ? "" : "Cover title 45 pt Bold. ") + "Page titles 22 pt, first word Bold and the rest Regular. Headings 18 pt Medium. Text 12 pt, in paragraphs of up to 4 lines, at least 25 mm from the sides.",
        `Main colour: ${col}, for big numbers (28 pt Bold), links and one or two words in each page title. No other colours.`,
        `${single ? "The page has" : "The cover has one large photo under the title. Every other page has"} one thing to look at besides text: a photo, a simple table, three big numbers or steps with icons.`,
        "The line to remember goes in a light grey #F5F5F7 box with a thick line in the main colour on its left.",
        "Use Word's own headings, bullets and tables. Even gaps, no page half empty, and no heading alone at the bottom of a page."])),
      letter ? null : block("Pictures", manyPictures(use, f, pr, "section")),
      qr ? block(QR_TITLE, qrRules("both").concat("My own photos stay as they are.")) : null,
      block("Wording", writing("document", pr).concat(CONTACT)),
      letter ? null : OUR_NUMBERS(use, pr),
      `Before you give it to me, make a picture of every page and look at it. Nothing overlaps or is cut off, no sample text is left, and the footer is on every page${qr ? ", and " + QR_CHECK : ""}. Fix what isn't, then attach the file.`,
    ];
  }
  // The AI tool writes only the content. The Prompt library page puts it on our HTML template, so the logo, shapes and footer can't change.
  function designHtml(use, f, pr) {
    const b = brief(use, f, pr, "html");
    return [intro(`Write the content of ${/^[aeiou]/i.test(use.name) ? "an" : "a"} ${use.name.toLowerCase()}, as HTML,`), b.ask, b.text, idea(use, f, "html"),
      block("What goes on it, in this order", use.parts.map((p, i) => `${i + 1}. ${p}`).join("\n")),
      block("How to give it to me", ["One code block with only the content. I already have the page, with our logo, colours, fonts and footer. Notes for me go under the code block.",
        "Use only <h1>, <h2>, <p>, <blockquote>, <ul>, <ol>, <li>, <table>, <tr>, <th>, <td>, <strong>, <a href=\"…\">, <br>. No styles, scripts, pictures or emojis.",
        "One <h1> of up to 8 words, with the two or three most important words in <strong>. Then one <p> of up to 25 words with the answer or the news.",
        "Each <h2> says its point, as in “Bring your bottles back to any shop”, not “Details”. Paragraphs of up to 3 lines, lists of 3 to 5.",
        "One <blockquote>, only for something people must not miss that isn't said elsewhere.",
        "One button near the end: <a class=\"button\" href=\"…\">What happens when you click</a>. No link from me? Use https://www.recykal.com."]),
      block("Wording", writing("html", pr).concat(CONTACT)),
      OUR_NUMBERS(use, pr),
    ];
  }
  /** Social posts: the words, in a form that “Finish it here” on the Prompt library page can read, and then the photo. Short, so it also works in a quick, free chat. */
  // ---------- greetings: their own festive design ----------
  // Where things go. The picture is never cropped or faded: its plain background runs on across the page. [x, y, width] and [x, y, width, height]
  const WISH = {
    square: { text: [50, 200, 700], art: [330, 330, 750, 750], block: [0, 540, 1080, 415], big: [58, 84], sub: 28, top: 26, full: "1:1, square" },
    portrait: { text: [50, 215, 760], art: [170, 440, 910, 910], block: [0, 640, 1080, 580], big: [64, 96], sub: 32, top: 28, full: "4:5, upright" },
    story: { text: [100, 300, 860], art: [0, 800, 1080, 1080], block: [0, 940, 1080, 980], big: [84, 118], sub: 42, top: 36, full: "9:16, tall and narrow" },
    landscape: { text: [60, 280, 860], art: [860, 0, 1080, 1080], block: [980, 0, 940, 1080], big: [76, 112], sub: 38, top: 32, full: "16:9, wide" },
    email: { text: [40, 160, 590], art: [550, 0, 750, 500], block: [660, 0, 640, 500], big: [44, 66], sub: 27, top: 24, full: "13:5, very wide, as in 2600 × 1000 px" },
  };
  const isUp = (format) => !/^(landscape|email)$/.test(format);
  /** The kind of finished look: one clever picture, a real scene, or the person's own photo. Null for icons and for posts of many pages. */
  const kindOf = (use, f) => use.many || picOf(use, f) === "steps" ? null : picOf(use, f);
  const isWish = (use, f) => !!use && kindOf(use, f) === "concept";
  const isDay = (use) => use.id === "day";
  const oneDay = (d) => d && !/,| and |days|festivals/.test(d.name) ? d.name : null;
  const groundName = (d) => d.groundName + (/^pure/.test(d.groundName) ? "" : ` (${d.ground})`);
  /** A very light version of the main colour: light enough for our black logo. */
  const tint = (hex) => "#" + BRAND.hexRgb(hex).map((v) => Math.round(v * 0.13 + 255 * 0.87).toString(16).padStart(2, "0")).join("").toUpperCase();
  const conceptArt = (use, f, pr) => { if (isDay(use)) return dayArt(f); const t = [f.topic, f.neWhat, f.evName, f.isStory, f.details, f.nuFact, pr && pr.name].map(clean).join(" "), hit = CONCEPTS.find(([re]) => re.test(t)) || CONCEPTS.find(([re]) => re.test(use.id + " " + use.name));
    return hit ? hit[1] : `one object that joins two things into one: something everybody knows that stands for my topic, and something from our world, such as ${OUR_THINGS}. Play with size: a giant object and one small person who looks at it`; };
  /** Where our words go. Not a cut, a fade or a blank wall: the calm part of the same picture. */
  const calm = (format, scene) => `It fills the whole page: ${WISH[format].full}. The main thing is ${isUp(format) ? "in the lower right half, and can reach up the right side" : "in the right half, whole, with a little space above and below it"}. The ${isUp(format) ? "upper left" : "left half"} is open and calm, because our words go there${/^(square|portrait)$/.test(format) ? ", and so is the lower left corner" : ""}: ${scene ? "sky, morning haze or the soft, far-off depth of the same place, in one light tone. It belongs to the scene. Never a blank wall, a white panel or a split picture." : "only the plain background."}`;
  /** What the picture tool needs to know. */
  function wishPicture(format, use, f, pr) {
    const kind = kindOf(use, f), d = isDay(use) ? BRAND.dayIn(clean(f.daWhich)) : null, qr = qrOn(f, pr), none = "No words in the picture: no headline, greeting or logo. I add them later.";
    if (kind === "own") return [OWN_PHOTO, "Never make up a person or a place. Without a photo, ask me for it."];
    if (kind === "photo") return [none, `Show: ${showScene(use, f, pr)}`, calm(format, true), "It looks like the photo of a good magazine: one clear subject, soft light, depth, a few quiet colours and a lot of air."].concat(photoLook(sceneOf(use, f, pr), qr), photoOut(qr));
    const art = conceptArt(use, f, pr), more = clean(f.scene).replace(/[.\s]+$/, "");
    return [none, `Show: ${more && REAL_THING.test(more) ? `${more}. Turn it into one clever picture, in the way of this one: ${art}` : art}.${qr && /bottle|\bcan\b|pack/.test(art) ? " The bottle has one small white QR code sticker, a third as wide as the bottle." : ""}`,
      "It is one believable thing that people get in two seconds.",
      more && !REAL_THING.test(more) ? `The feeling to give, through light only, with no extra objects: “${more}”.` : null,
      calm(format, false) + (/One small/.test(art) ? " The person is at most a third of the page's height." : ""),
      `Background: ${d ? groundName(d) : isDay(use) ? "one very light colour that suits the day, or pure black if the day is about light at night" : `one soft, very light colour (${tint(coloursOf(use, f).lead)})`}, plain and even, ${d && d.glow ? "lit only by the object itself" : "with one soft shadow under the object"}. No room, horizon, frame or pattern.`,
      `Style: an award-winning advertisement for a large company, as real as a photograph: true materials, fine detail, ${d && d.glow ? "" : "soft daylight, "}few colours. Never a cartoon, a toy, craft work or a party poster. No confetti, sparkles, extra objects or brand labels.`].filter(Boolean);
  }
  function wishWords(format, use, f) {
    const d = isDay(use) ? dayOf(f) : null, n = F[format].words[1], or = (t) => ` Use this, or something better: “${t}”`, mail = format === "email", hiring = use.id === "hiring", person = use.id === "people", ev = /^(event|screen)$/.test(use.id);
    return { top: isDay(use) ? "the greeting or the name of the day, as people write it, as in “Happy New Year 2027” or “World Environment Day”" : ev ? "the date and the place" : hiring ? "the place, and the last date if I gave one" : use.id === "issue" ? "which issue it is, as in “Recykal newsletter, June 2027”" : use.id === "news" ? "only if a date has changed, both dates, as in “New date: 31 July (was 30 June)”" : null,
      head: person ? "their exact words, or the strongest part of them, up to 16 words" : use.id === "number" ? "the number, then two to four words that say what it counts" : hiring ? "We are hiring: and the role" : ev ? "the event name" : `a clever line of up to 6 words that belongs to the picture${isDay(use) ? ", not the greeting" : ""}.${d ? or(d[2]) : " Each needs the other to make sense"}`,
      hi: person ? null : use.id === "number" ? "the number, copied from the headline" : hiring ? "the role, copied from the headline" : d ? `the words that carry the idea, copied from the headline, as in “${d[3]}”` : "the one to three words that carry the idea, copied from the headline",
      sub: person ? "their name, then their role and company" : isDay(use) ? `one wish for a business partner, up to ${n} words.${d ? or(d[4]) : ""}` : hiring ? `what the person will do, up to ${n} words. Leave it out if I didn't tell you` : ev ? `why to come, up to ${n} words` : `what it means for the reader, in one sentence of up to ${n} words`,
      next: mail || !use.bar || /no bar/i.test(use.look || "") ? null : use.solo ? use.bar : use.bar + ", up to 6 words" };
  }
  const WISH_LOOK = "one clever picture, a short headline and a lot of empty space, like a good advertisement";
  const wishIntro = (use, f) => isDay(use) ? `It is for ${oneDay(BRAND.dayIn(clean(f.daWhich))) || (clean(f.daWhich).length < 60 && clean(f.daWhich)) || "a special day"}. It looks like a good advertisement, not a party poster: one clever picture, a short headline and a lot of empty space.` : kindOf(use, f) === "own" ? "" : kindOf(use, f) === "concept" ? `It has ${WISH_LOOK}.` : "It has one beautiful, full-page picture, a short headline and a lot of empty space.";
  const wishTone = (use) => isDay(use) ? "Sell nothing and name no product." : use.id === "people" ? "Keep the person's words exactly as I gave them." : null;
  const wishIdea = (use, f, format) => { const t = idea(use, f, format); return t && t + (kindOf(use, f) === "concept" ? " Say it with one picture that joins two things into one." : ""); };
  const wishQr = (use, f, pr) => qrOn(f, pr) && kindOf(use, f) === "photo" ? block(QR_TITLE, qrRules("photo")) : null;
  function kitWish(format, use, f, pr) {
    const b = brief(use, f, pr, format), w = wishWords(format, use, f), own = kindOf(use, f) === "own";
    return [`Write the words ${own ? "" : "and make one picture "}for ${F[format].what} by ${WHO}. ${wishIntro(use, f)} I put ${own ? "them" : "both"} on our template myself, so don't make a design.`.replace(/ {2,}/g, " "), b.ask, b.text, wishIdea(use, f, format),
      block(own ? "The words" : "1. The words", ["In exactly this form, with nothing before or after:", w.top && `Top line: ${w.top}`, `Headline: ${w.head}`, w.hi && `In colour: ${w.hi}`, `Sentence: ${w.sub}`, w.next && `Next step: ${w.next}`, wishTone(use) && "\n" + wishTone(use)].filter(Boolean).join("\n")), bullets(writing(format, pr, use)), numbers(use, f, pr),
      own ? null : block("2. The picture", wishPicture(format, use, f, pr)), wishQr(use, f, pr)];
  }
  function designWish(format, use, f, pr) {
    const F0 = F[format], L = WISH[format], b = brief(use, f, pr, format), w = wishWords(format, use, f), c = coloursOf(use, f), d = c.day, kind = kindOf(use, f), black = kind === "concept" && d && d.glow, px = F0.size.replace(/ \(.*/, ""), full = (t) => /[.”?!]$/.test(t) ? t : t + ".";
    const put = black ? "Turn the template's colours round (invert it) and put it on top with “screen”, so our logo is white on black." : "Put the template on top with “multiply”, so our logo stays black." + (d || !isDay(use) ? "" : " On a black page, invert it and use “screen”, so the logo is white.");
    return [`Make ${F0.what} for ${WHO}. ${wishIntro(use, f)} Make the choices yourself and give me a finished result.`.replace(/ {2,}/g, " "), b.ask, b.text, wishIdea(use, f, format),
      block("What to give me", `One PNG of exactly ${px}, on the attached template ${F0.file}. Never move or redraw what is on the template.`),
      block(kind === "own" ? "The photo" : "The picture", (kind === "own" ? [] : ["Make it with your picture tool, on its own."]).concat(wishPicture(format, use, f, pr).map((v) => v.replace("I add them later.", "You add them with code afterwards.")))), wishQr(use, f, pr),
      block("How to put it together", [kind === "own" ? `With code (Python), take a white page of ${px} and place my photo at ${at(L.block)}, with straight edges. Never stretch or fade it.` : `With code (Python), let the picture fill the whole page of ${px}. Never fade it, stretch it or put a white panel on it.`, put, "Add the words with code, in real Poppins type. Never let a picture tool draw them."].map((x, i) => `${i + 1}. ${x}`).join("\n")),
      block("The words", [w.top ? `Top line: ${full(w.top)} Medium, ${L.top} px, ${isUp(format) ? `at the top right, ${L.text[0]} px from the right edge and level with the logo` : "just above the headline"}.` : null,
        `Headline: ${full(w.head)} ${use.id === "people" ? `Medium, ${Math.round(L.big[0] * 0.72)} to ${L.big[0]} px` : `${L.big[0]} to ${L.big[1]} px, two to four short lines: SemiBold in ${black ? "white" : "black"}, and the ${use.id === "number" ? "number" : use.id === "hiring" ? "role" : "one to three words that carry the idea"} in Bold and in colour`}. It starts ${L.text[0]} px from the left and ${L.text[1]} px down, up to ${L.text[2]} px wide.`,
        `Under it a short thin line, 70 × 3 px, then the sentence: ${full(w.sub)} Regular, ${L.sub} px, up to three lines.`, w.next ? `Then the next step: ${full(w.next)} SemiBold, ${L.sub} px, in colour, with a small arrow after it.` : null, wishTone(use), "Nothing else: no boxes, buttons or icons."].filter(Boolean)),
      block("Colours", `${isDay(use) && !d ? "The coloured words in a strong colour known for the day. On a black page: white and one bright colour." : `The coloured words in ${black ? d.glow : colourLabel(c.lead)}, ${d ? `the thin line in ${colourLabel(d.accent)}, ` : ""}everything else in ${black ? "white" : "black"}.`} Never gold, yellow or brown words on a light background.`),
      block("Wording", writing(format, pr, use)), numbers(use, f, pr),
      `Before you give it to me, look at it at full size. It looks like one picture made in one go, never like separate parts put together: ${kind === "own" ? "" : "the picture and the headline belong together, "}the logo is untouched, no word lies on the main thing, and the spelling is right. Fix what isn't.`];
  }
  function kit(format, use, f, pr) {
    if (kindOf(use, f)) return kitWish(format, use, f, pr);
    const b = brief(use, f, pr, format), F0 = F[format], pic = picOf(use, f), steps = pic === "steps", person = use.id === "people", many = use.many, own = pic === "own", bar = many ? "what to do next" : use.bar, pts = many ? "two or three short points, up to 4 words each." : person || steps ? null : use.pts;
    const form = line([many ? "Page 1" : null, person ? "Headline: their exact words, or the strongest part of them, up to 16 words" : use.id === "number" ? "Headline: the number, then two to four words that say what it counts" : use.id === "hiring" ? "Headline: We are hiring: and the role" : use.id === "day" ? "Headline: the greeting as people write it, as in “Happy New Year 2027”" : `Headline: up to ${F0.words[0]} words, a capital only on the first word and names`, `In colour: the ${use.id === "hiring" ? "role" : use.id === "number" ? "number" : "two to four most important words"}, copied from the headline`,
      person ? "Sentence: their name, then their role and company" : use.id === "day" ? `Sentence: one warm wish, up to ${F0.words[1]} words` : `Sentence: one sentence, up to ${F0.words[1]} words`, steps ? "Steps: three or four steps, up to 4 words each, with | between them" : pts ? `Points: ${pts.replace(/, with an? .*? as icons/, "").replace(/, each on its own line/, "").replace(/\.$/, "")}, with | between them` : null,
      bar ? `Next step: ${use.solo ? bar : bar + ", up to 7 words"}` : null]);
    const what = own ? "Write the words" : `Write the words and make ${many ? "the photos" : steps ? "one picture of icons" : "one photo"}`, qr = qrOn(f, pr), day = use.id === "day";
    return [`${what} for ${F0.what}${many ? " of 5 to 7 pages" : ""} by ${WHO}. I put ${own ? "them" : "both"} on our template myself, so don't make a design.`,
      b.ask, b.text, idea(use, f, format),
      block(own ? "The words" : "1. The words", `In exactly this form, with nothing before or after:\n${form.join("\n")}` + (many ? "\nThen Page 2, Page 3 and so on, in the same form. Page 1 has no points. Only the last page has a next step." : "") + `${use.kitLook === "" ? "" : "\n\n" + (use.kitLook || use.look)}`),
      bullets((person ? ["Keep the person's words exactly as I gave them."] : []).concat(writing(format, pr, use))),
      numbers(use, f, pr),
      own ? null : steps ? block("2. The icons", line([`One icon for each step. ${ICON_LOOK} Natural hands.`, `${STEP_AREA[format].row ? "Side by side in one row, with a thin arrow between them" : "One below the other, with a short arrow pointing down between them"}, in ${colourLabel(tone(pr))} on plain white, as large as fits. No words, shadows or background shapes.`, depositSteps(use, f, pr)]))
        : block(many ? "2. The photos" : "2. The photo", line([many ? `One for each page, showing what it says. Make page 1 now, and the next one each time I write “next”. For example: ${showScene(use, f, pr)}` : `Show: ${showScene(use, f, pr)}`, framing(format)]).concat(photoLook(many ? "" : sceneOf(use, f, pr), qr), photoOut(qr))),
      own || !qr ? null : block(QR_TITLE, qrRules(steps ? "icons" : "photo")),
    ];
  }
  function picture(format, use, f, pr) {
    if (SOCIAL.includes(format)) return kit(format, use, f, pr);
    const about = subject(use, f), F0 = F[format];
    const qr = qrOn(f, pr), where = `${format === "slide" ? "a slide" : F0.what} by ${WHO}`;
    if (picOf(use, f) === "steps") return [`Make one picture of simple icons for ${where}.`,
      bullets(line([about ? `Show the steps of: ${stop(about)}` : "Show three steps: a person buys a drink and pays a small deposit, returns the empty bottle, and gets the deposit back.", clean(f.details) ? `Details: ${clean(f.details)}` : null, `One icon for each step, side by side, with a thin arrow between them. ${ICON_LOOK}`, depositSteps(use, f, pr),
        `${colourLabel(tone(pr))} on plain white, as large as fits. Shape: ${F0.pic}.`, "No words, logos, shadows, recycling symbols or background shapes."])),
      qr ? block(QR_TITLE, qrRules("icons")) : null];
    if (picOf(use, f) === "own") return ["I have attached a real photo. Get it ready for a Recykal design.",
      bullets([`Crop it to this shape: ${F0.pic}. Keep the face or the main thing whole, with space around it.`, "Make it a little brighter and sharper if it needs it, with natural colours.", OWN_PHOTO, "No words, logos, frames or effects."])];
    return [`Make one realistic photo for ${where}.`,
      bullets(line([`Show: ${showScene(use, f, pr)}`, about ? `It goes with this message: ${stop(use.id === "hiring" ? "We are hiring. Role: " + about : about)}` : null, framing(format)]).concat(photoLook(sceneOf(use, f, pr), qr), photoOut(qr))),
      qr ? block(QR_TITLE, qrRules("photo")) : null];
  }
  function words(format, use, f, pr) {
    const b = brief(use, f, pr, format); const isSocial = SOCIAL.includes(format); const w = F[format].words;
    const give = isSocial ? [`3 headlines to choose from, up to ${w[0]} words each`, `The other text for the ${format === "landscape" ? "banner" : format === "email" ? "header" : "design"}, up to ${w[1]} words${use.many ? " a page, for 5 to 7 pages" : ""}`, format === "email" ? "A subject line of up to 8 words, and the short line people see after it in their inbox, up to 12 words" : "One short line that tells people what to do next"]
      .concat(format === "email" ? ["The email itself, up to 120 words, with the news or the invitation in the first line", "The words on the button, up to 3 words"] : format === "landscape" ? [] : ["A caption: the main point in the first line, then 2 or 3 short lines, up to 80 words", "3 to 5 hashtags, starting with #Recykal", "A one-line picture description for people who can't see it (alt text)"])
      : format === "slide" ? [use.one ? "The title, up to 8 words" : use.fix ? "A new title for each slide, up to 8 words" : `For each of about ${Number(f.length) || use.n} slides: a title of up to 8 words that says the point`, "Up to 5 bullets a slide, up to 10 words each", "One line on the photo to show, or the steps if it is a process", "What the speaker says, up to 60 words a slide"]
      : format === "document" ? use.id === "letter" ? ["The full letter, ready to send, with no headings inside it", "Short paragraphs of up to 4 lines"] : [use.fix ? "My text, rewritten section by section" : "The full text, section by section, with headings", "Short paragraphs of up to 4 lines, and lists where they help", "A table where there are dates, roles or numbers to compare"]
      : ["A subject line of up to 8 words, if it is an email", "A title of up to 8 words", "The full text with short headings", "The words on the button, up to 3 words"];
    return [`${intro("Write the words")} Words only, no design.`.replace("Make the choices yourself and give me a finished result.", "Give me finished text I can use as it is."), b.ask, b.text, idea(use, f, format),
      block("What to give me", give),
      !isSocial && use.parts && use.parts.length && !use.one ? block("Cover these, in this order", use.parts.filter((p) => !/^Table of Contents$/.test(p)).map((p, i) => `${i + 1}. ${p}`).join("\n")) : null,
      block("Wording", writing(format === "email" ? "html" : format, pr, use).concat(CONTACT)),
      isSocial ? numbers(use, f, pr) : OUR_NUMBERS(use, pr),
    ];
  }

  /** build({ format, use, get: "design" | "picture" | "words", fields: { topic, details, audience, cta, product, length } }) → the prompt as plain text. */
  /** A wish is from Recykal, never about a product: no product name, facts or colour. */
  const productOf = (use, f) => use && use.id === "day" ? null : productFor(f);
  /** The colours of a piece: the day's own for a wish, or else the product's. */
  function coloursOf(use, f) { const day = use && use.id === "day" ? BRAND.dayIn(clean(f.daWhich)) : null, lead = day ? day.lead : tone(productOf(use, f)); return { day, lead, accent: day ? day.accent : lead }; }
  function build(o) {
    const use = (USES[o.format] || []).find((u) => u.id === o.use) || USES[o.format][0]; const f = o.fields || {};
    const pr = productOf(use, f);
    const parts = o.get === "picture" ? picture(o.format, use, f, pr) : o.get === "words" ? words(o.format, use, f, pr)
      : o.format === "slide" ? designSlides(use, f, pr) : o.format === "document" ? designDoc(use, f, pr) : o.format === "html" ? designHtml(use, f, pr) : designSocial(o.format, use, f, pr);
    return parts.filter(Boolean).join("\n\n");
  }
  const count = Object.values(USES).reduce((n, l) => n + l.length, 0);
  return { FORMATS: Object.keys(USES), USES, build, count, spec: F, productOf, coloursOf, isWish, upright: isUp, kindOf, conceptArt, wishSpec: WISH, colourLabel, tone: (pr) => tone(typeof pr === "string" ? BRAND.products.find((p) => p.name === pr) || null : pr || null), picOf, sceneOf: (o) => sceneOf(o.use, Object.assign({}, o.fields, { scene: "" }), productOf(o.use, Object.assign({}, o.fields, { product: o.product }))) };
})();
