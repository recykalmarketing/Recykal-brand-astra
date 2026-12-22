// Prompt Library: ready-made, brand-aligned prompts for AI tools (ChatGPT, Gemini, Claude, Canva and others).
// Every prompt is put together from rules.js (colours, product palettes, approved facts, contact details, year), so when a brand rule
// changes there, the prompts change with it. build.py puts this file into app.html at /*@BRAND_PROMPTS@*/.
// Three prompts per idea: "design" (the finished piece), "picture" (only the picture) and "words" (only the text).
const BRAND_PROMPTS = (() => {
  const { web, email, phone } = BRAND.contact, YEAR = BRAND.year;
  const nameHex = ([n, hex]) => `${n} ${hex}`;
  const byName = (n) => BRAND.primary.find((p) => p[0] === n);

  // ---------- colour: which text colour reads well on which brand colour ----------
  const lum = (hex) => { const c = BRAND.hexRgb(hex).map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };
  const ratio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
  const NAMES = {}; BRAND.primary.concat(BRAND.secondary).forEach(([n, hex]) => { NAMES[hex.toUpperCase()] = n; }); NAMES["#FFFFFF"] = "White"; NAMES["#000000"] = "Black";
  const colourLabel = (hex) => (NAMES[hex.toUpperCase()] ? NAMES[hex.toUpperCase()] + " " : "") + hex;
  function colourRules(pr, format) {
    const main = pr ? pr.primary.filter((c) => !/^#(000000|FFFFFF)$/i.test(c)) : ["Bright Blue", "Bright Green", "Dark Green"].map((n) => byName(n)[1]);
    const support = pr ? pr.secondary : [];
    const all = main.concat(support);
    const need = SOCIAL.includes(format) ? 3.5 : 4.5;   // text on posts and banners is large, so a little less contrast still reads well
    const whiteText = all.filter((c) => ratio(c, "#FFFFFF") >= need), blackText = all.filter((c) => ratio(c, "#FFFFFF") < need);
    const list = (a) => a.map(colourLabel).join(", ");
    return [
      format === "slide" ? "Background: plain white #FFFFFF with black #000000 text. The cover and section slides stay black with white text, as on the template." : "Background: plain white #FFFFFF. Text: black #000000.",
      `Colour for shapes and highlights: ${list(main)}.${main.length > 1 ? " Use one or two of them, not all." : ""}`,
      support.length ? `Small touches only: ${list(support)}.` : `Small touches only, under ${BRAND.SECONDARY_SHARE}% of the design: ${list(["#F5F5F7", "#E5E5EA", "#D9E8E2"])}.`,
      whiteText.length ? `White text is fine on: ${list(whiteText)}.` : null,
      blackText.length ? `Use black text on: ${list(blackText)}. Never put these colours on white as text.` : null,
      "No other colours. No gradients, shadows, glows or see-through colour layers.",
    ].filter(Boolean);
  }

  // ---------- products: what they are, and the approved facts that go with them ----------
  const factOf = (k) => { const f = BRAND.facts.find((x) => x[0] === k); return f ? `${k.replace(" (website)", "")}: ${f[1].replace(", the only figure to use", "")}` : null; };
  const GENERAL = ["Mission", "Material channelised", "Ecosystem", "Enterprises", "Impact"];
  const PRODUCT_INFO = {
    "Recykal.Market": { what: "Recykal.Market is a verified B2B marketplace for recyclable materials.", facts: ["Recykal.Market", "Recykal.Market (website)"], scene: "neat stacks of baled plastic bottles and sorted metal in a clean Indian warehouse, with a buyer checking the material" },
    "EPR Platform": { what: "The EPR Platform helps brands meet their Extended Producer Responsibility (EPR) targets.", facts: GENERAL, scene: "an Indian office team going through product packaging samples and a printed report at a desk" },
    dDRS: { what: "dDRS is Recykal's digital Deposit Refund System (DRS): people pay a small deposit with a product and get it back when they return the empty pack.", facts: ["DRS", "DRS Platform"], scene: "a person in India handing an empty bottle over a collection counter near a hill town market" },
    Retearn: { what: "Retearn is Recykal's hardware arm. It makes machines that take back empty bottles and cans.", facts: ["Retearn"], scene: "a close view of hands holding clean empty bottles in an Indian railway station" },
    Restyle: { what: "Restyle is a Recykal product.", facts: GENERAL, scene: "neatly folded used clothes and fabric sorted by hand on a table in India" },
    "Rethink+": { what: "Rethink+ is Recykal's awareness programme.", facts: GENERAL, scene: "Indian school students sorting dry waste into bins with a teacher" },
    Rezolv: { what: "Rezolv is a Recykal product.", facts: GENERAL, scene: "a well-kept Indian facility with sorted electronic waste on a workbench" },
    "Smart Center": { what: "Smart Center is part of Recykal's smart city solutions.", facts: GENERAL, scene: "a clean, well-lit waste sorting centre in India with workers in safety gloves and vests" },
  };
  const DEFAULT_SCENE = "people in safety gloves and vests sorting plastic bottles at a clean, well-run recycling facility in India";

  // ---------- formats ----------
  // area: where the picture goes; free: the space the design may use (px). Positions match the official templates.
  const F = {
    square: { what: "a social media post", size: "1080 × 1080 px (square, 1:1)", file: "Recykal_Social_1080x1080.png", free: "from 50 to 1030 px across, and from 190 to 950 px down", head: "76 to 92 px", sub: "32 to 38 px",
      template: ["Recykal logo with its tagline: top left, 50 px from the left and top edges, 227 px wide", `${web}: bottom left, in line with the logo`, "Black strip: bottom left, 227 px wide and 10 px thick, touching the bottom edge"], pic: "about twice as wide as it is tall (2:1)", shape: "2:1, wide", words: [8, 20] },
    portrait: { what: "a portrait social media post", size: "1080 × 1350 px (4:5)", file: "Recykal_Portrait_1080x1350.png", free: "from 50 to 1030 px across, and from 190 to 1220 px down. Keep the main message between 190 and 1160 px so it still shows in the profile grid", head: "84 to 100 px", sub: "34 to 40 px",
      template: ["Recykal logo with its tagline: top left, 50 px from the left and top edges, 227 px wide", `${web}: bottom left, in line with the logo`, "Black strip: bottom left, 227 px wide and 10 px thick, touching the bottom edge"], pic: "one and a half times as wide as it is tall (3:2)", shape: "3:2, wide", words: [9, 25] },
    story: { what: "a story or reel cover", size: "1080 × 1920 px (9:16)", file: "Recykal_Story_1080x1920.png", free: "from 100 to 980 px across, and from 300 to 1640 px down. App buttons cover the top and bottom 250 px, so keep text out of there", head: "96 to 116 px", sub: "42 to 48 px",
      template: ["Recykal logo with its tagline: top left, 100 px from the left and top edges, 323 px wide"], pic: "square (1:1)", shape: "1:1, square", words: [7, 14] },
    landscape: { what: "a banner or screen", size: "1920 × 1080 px (16:9)", file: "Recykal_Banner_1920x1080.png", free: "from 60 to 1860 px across, and from 240 to 1020 px down", head: "92 to 120 px", sub: "38 to 46 px",
      template: ["Recykal logo with its tagline: top left, 60 px from the left and top edges, 323 px wide"], pic: "slightly wider than it is tall (5:4)", shape: "5:4", words: [8, 18] },
    slide: { what: "a presentation", size: "16:9 slides (1920 × 1080 px)", pic: "square (1:1), so it can be cropped into the template's slanted picture shape", shape: "1:1, square" },
    document: { what: "a document", size: "A4 pages, upright (210 × 297 mm)", pic: "one and a half times as wide as it is tall (3:2)", shape: "3:2, wide" },
    html: { what: "a web page or email", size: "one HTML file", pic: "twice as wide as it is tall (2:1)", shape: "2:1, wide" },
  };
  const SOCIAL = ["square", "portrait", "story", "landscape"];

  // ---------- the ideas in the library ----------
  // { id, name, desc, goal (what the piece must do), look (layout), words (what the text covers), ask (what the "details" box is for), scene? }
  const social = (extra) => [
    { id: "explain", name: "Explain a topic", desc: "Teach one idea in plain words", goal: "Explain one idea so that someone who knows nothing about it understands it.", look: "Headline first, then one short line, then one clear picture or up to three small steps with simple outline icons.", ask: "The points to cover, in your own words" },
    { id: "product", name: "Show a product or service", desc: "What it does and who it helps", goal: "Show what the product does and the one problem it solves for the reader.", look: "Headline about the benefit, one short line, then one large picture of the product in use.", ask: "What it does, who it helps, what to do next" },
    { id: "number", name: "Share a number", desc: "One approved figure, made big", goal: "Make one number easy to remember.", look: "The number is the biggest thing on the page, in one brand colour that reads well on white. Under it, one line saying what it means. No chart.", ask: "Which number, and what it means" },
    { id: "event", name: "Invite people to an event", desc: "What, when, where", goal: "Tell people what is happening, when and where, and get them to come.", look: "Event name as the headline. Date, time and place in a tidy block under it, each on its own line. One picture.", ask: "Event name, date, time, place, speakers" },
    { id: "news", name: "Share news or a deadline", desc: "A rule change, award or partnership", goal: "Give the news in the first line, then say what the reader should do.", look: "The news as the headline. The old date and the new date side by side if a date has changed. One line on what to do next.", ask: "What changed, the dates, and where the news comes from" },
    { id: "people", name: "Introduce a person", desc: "A quote, a team member, a partner", goal: "Let a real person speak for the work.", look: "A real photo of the person that I will add, so leave a plain light grey #F5F5F7 box for it. Their words in large text, then name and role under it.", ask: "Name, role and their exact words", photo: true },
    { id: "day", name: "Mark a special day", desc: "World Environment Day, a festival", goal: "Link the day to one small action people can take on waste.", look: "One simple picture or drawing about the day, a short warm headline, and one line that links it to responsible waste management.", ask: "Which day, and the thought behind the post", scene: "a calm, simple scene of an Indian home or street on a festive morning, with clean, separate bins for wet and dry waste" },
    { id: "hiring", name: "We are hiring", desc: "A role, a place, how to apply", goal: "Tell the right person the role is open and how to apply.", look: "The role as the headline. Place and experience under it on separate lines. How to apply at the end.", ask: "Role, place, experience, how to apply", scene: "a friendly, real-looking Indian team talking around a table in a bright office" },
  ].concat(extra);
  const carousel = { id: "carousel", name: "Carousel (5 to 7 pages)", desc: "One idea per page, to swipe through", many: true, goal: "Walk the reader through one topic, one idea per page.", look: "Page 1: a headline that makes people swipe. Pages 2 to 6: one point each, with a small picture or outline icon. Last page: what to do next. Every page uses the same template, the same text sizes and the same positions.", ask: "The points you want, one per page" };
  const USES = {
    square: social([carousel]), portrait: social([carousel]),
    story: social([{ id: "reel", name: "Reel cover", desc: "The first picture people see", goal: "Say what the video is about in a few words, big enough to read on a phone.", look: "A very short headline in the middle of the page and one strong picture under it.", ask: "What the video is about" }]),
    landscape: [{ id: "screen", name: "Event screen or backdrop", desc: "Read from the back of a hall", goal: "Show who we are and what the event is about, readable from far away.", look: "Very few words. Headline on the left, one large picture on the right.", ask: "Event name, theme, date" },
      { id: "cover", name: "LinkedIn or website banner", desc: "One message and one picture", goal: "Give one clear message to someone who has just landed on the page.", look: "Headline and one short line on the left, one picture on the right, plenty of empty space.", ask: "The one thing people should remember" }].concat(social([])),
    slide: [
      { id: "pitch", name: "Company or sales presentation", desc: "Who we are and how we help", goal: "Show a client the problem they have, how Recykal solves it, proof that it works, and the next step.", n: 10, parts: ["Cover", "About Recykal", "The problem the client has", "Our solution", "How it works, in 3 to 5 steps", "What the client gets", "Proof: approved numbers", "Plan and timeline", "Next steps", "Thank You!"], ask: "The client, their problem, what we offer" },
      { id: "proposal", name: "Project proposal", desc: "Scope, plan and cost", goal: "Get a yes to one specific project.", n: 12, parts: ["Cover", "Summary on one slide", "What the client needs", "What we will do", "What is not included", "How it works, step by step", "Timeline", "Team and roles", "What we need from the client", "Cost (leave the amounts blank for me to fill)", "Next steps", "Thank You!"], ask: "Client, scope, dates, what is included" },
      { id: "review", name: "Monthly or project update", desc: "What happened and what's next", goal: "Tell leaders what happened, what it means and what you need from them.", n: 8, parts: ["Cover", "Summary: 3 points", "Goals and where we stand", "What went well", "What didn't, and why", "Numbers, as a table or simple chart", "What's next, and what we need", "Thank You!"], ask: "The period, results, problems, next steps" },
      { id: "training", name: "Training or awareness", desc: "Teach a team or a community", goal: "Teach people one skill they can use the same day.", n: 10, parts: ["Cover", "What you will learn", "Why it matters", "Step 1", "Step 2", "Step 3", "Common mistakes", "Try it: a short exercise", "Remember these 3 things", "Thank You!"], ask: "Who you're training and what they should do after" },
      { id: "event", name: "Talk or event", desc: "Few words, big pictures", goal: "Support a speaker. The audience should listen, not read.", n: 10, parts: ["Cover", "One surprising fact or question", "The problem", "A real story", "The idea", "How it works", "Proof: one approved number", "What each of us can do", "One line to remember", "Thank You!"], ask: "The event, the audience, your main message" },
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
      { id: "invite", name: "Event invitation", desc: "What, when, where, how to join", goal: "Get the reader to say yes to the event.", parts: ["Event name", "One line on why to come", "Date, time and place, each on its own line", "One button to register"], ask: "Event, date, time, place, link to register" },
      { id: "notice", name: "Announcement", desc: "News for the team or partners", goal: "Give the news in the first line, then what the reader should do.", parts: ["The news as the title", "What is changing, and from when", "What you need to do", "Who to ask"], ask: "What's changing, from when, who to ask" },
      { id: "page", name: "Information page", desc: "A simple page on one topic", goal: "Answer the reader's main question at the top of the page.", parts: ["Title", "The answer in two lines", "Three to five short sections with headings", "Contact"], ask: "The topic and the questions people ask" },
    ],
  };

  // ---------- writing rules, the same for every prompt ----------
  function writing(o, format, pr) {
    const market = pr && pr.name === "Recykal.Market";
    return [
      "Simple English that anyone can follow. Short sentences. Write to the reader as “you”.",
      "Indian/British spelling: behaviour, colour, organisation, recognise.",
      "Write the company name as “Recykal”: only the R is a capital letter.",
      "Write short forms in full the first time: Extended Producer Responsibility (EPR), Deposit Refund System (DRS), Alternative Fuel & Raw Material (AFR).",
      "Say “waste” and “waste collectors”. Never garbage, trash, junk or rag pickers.",
      "Don't write whole sentences in capitals. No double exclamation marks.",
      "Don't use words like best, world-class or revolutionary. Say what happens, or give a number.",
      market ? "Use words like source, procure, list and enquire. Don't promise prices, buyers or sales. Don't say Recykal recycles the material: it connects verified buyers and sellers." : null,
      `If you give contact details, use only these: ${web}, ${email}, ${phone}.`,
    ].filter(Boolean);
  }
  function facts(pr) {
    const keys = pr && PRODUCT_INFO[pr.name] ? PRODUCT_INFO[pr.name].facts : GENERAL.concat("Funding");
    return keys.map(factOf).filter(Boolean);
  }
  const bullets = (a) => a.map((x) => "- " + x).join("\n");
  const block = (title, body) => title.toUpperCase() + "\n" + (Array.isArray(body) ? bullets(body) : body);
  const clean = (t) => String(t || "").replace(/\s+\n/g, "\n").trim();

  /** What the person typed, or a request for the tool to ask first when the topic is empty. */
  function brief(use, f, pr, format) {
    const topic = clean(f.topic), details = clean(f.details), who = clean(f.audience), cta = clean(f.cta);
    const have = [["Topic", topic], ["Details", details], ["Who it is for", who], [format === "slide" || format === "document" ? "What they should do next" : "What people should do next", cta]].filter(([, v]) => v).map(([k, v]) => `${k}: ${v}`);
    const missing = [topic ? null : "What is it about?", details ? null : `Details: ${use.ask.charAt(0).toLowerCase() + use.ask.slice(1)}?`, who ? null : "Who is it for?"].filter(Boolean);
    const out = [];
    out.push(`Goal: ${use.goal}`); if (pr) out.push(`Product: ${pr.name}. ${PRODUCT_INFO[pr.name] ? PRODUCT_INFO[pr.name].what : ""}`.trim());
    out.push(...have);
    return { text: block("The brief", out), ask: missing.length ? "Before you start, ask me these questions and wait for my answers:\n" + missing.map((q, i) => `${i + 1}. ${q}`).join("\n") : "" };
  }
  const INTRO = "You are helping Recykal, an Indian technology company on a mission to change how people and businesses deal with waste. Follow every rule below exactly. If a rule stops you from doing something I asked for, tell me instead of breaking it.";
  const NO_INVENT = "Don't make up numbers, names, quotes, client names or awards. If something is missing, leave it out and tell me at the end.";

  function designSocial(format, use, f, pr) {
    const F0 = F[format], b = brief(use, f, pr, format);
    return [INTRO, b.ask,
      block("What to make", `${F0.what.charAt(0).toUpperCase() + F0.what.slice(1)}${use.many ? ": a carousel of 5 to 7 pages, one file per page" : ""}, exactly ${F0.size}. Give me ${use.many ? "each page as a" : "a"} PNG at that exact size. If you can't make a PNG, give me an SVG file at that size.`),
      b.text,
      block("Our template (attached)", `I have attached our template, ${F0.file}. Put it at the back${use.many ? " of every page" : ""}, full size, and design only in the empty space. These parts are already on it. Don't move, resize, recolour, redraw or cover them, and don't add them again:\n` + bullets(F0.template)),
      block("Layout", [`Keep everything you add inside this space: ${F0.free}.`, use.look, "Line everything up on the left with the logo. Same gap between items. Plenty of empty white space.",
        "No borders, no line across the page, no extra shapes for decoration.", "Pictures: sharp, not stretched, straight or with one slanted side like our templates."]),
      block("Text", ["Font: Poppins only.", `Headline: Poppins Bold, ${F0.head}, up to ${F0.words[0]} words.`, `Other text: Poppins Regular or Medium, ${F0.sub}, up to ${F0.words[1]} words${use.many ? " on each page" : " in total"}.`, "No outlined, underlined or shadowed text."].concat(pr ? [`${pr.name === "EPR Platform" ? "Write “Extended Producer Responsibility (EPR)”" : `Write the name “${pr.name}”`} somewhere in the text.`] : [])),
      block("Colours", colourRules(pr, format)),
      block("Wording", writing({}, format, pr)),
      block("Numbers you may use", ["Use only these, word for word. Leave them out if they don't fit."].concat(facts(pr))),
      block("Check before you give it to me", [`The size is exactly ${F0.size.replace(/ \(.*/, "")}.`, "The logo" + (format === "square" || format === "portrait" ? ", website and black strip look" : " looks") + " exactly like the attached template.", "Every word is spelled correctly and nothing is cut off.", NO_INVENT]),
    ];
  }
  function designSlides(use, f, pr) {
    const b = brief(use, f, pr, "slide"), n = Number(f.length) || use.n;
    return [INTRO, b.ask,
      block("What to make", use.fix ? "I have attached two PowerPoint files: my slides, and the Recykal Brand Deck Template. Rebuild my slides on the template. Keep all my facts and numbers. Give me one PowerPoint file (.pptx) I can edit."
        : use.one ? "One slide for an existing Recykal presentation. Give me a PowerPoint file (.pptx) I can edit." : `A presentation of about ${n} slides. Give me one PowerPoint file (.pptx) I can edit.`),
      b.text,
      block("Our template (attached)", ["I have attached the Recykal Brand Deck Template. Open it and build on its own slides. Don't start from a blank file or another theme.",
        `Page size: ${F.slide.size}.`,
        use.one ? null : "Cover: the template's black cover, with the white Recykal logo and tagline at the top left, and the title in white Bold.",
        "Every content slide: white, title at the top left, the green shape in the top-left corner and the purple shape in the bottom-right corner, as they are on the template.",
        use.one ? null : "Section slides, if you need them: the template's black separator slide.",
        use.one ? null : `Last slide: the template's “Thank You!” slide with ${web}, ${email} and ${phone}.`,
        `Footer on every slide: “Private & Confidential” at the bottom left and “© ${YEAR}, All rights reserved” at the bottom right. Keep the exact words.`,
        "Don't stretch, recolour or retype the logo."].filter(Boolean)),
      use.parts.length && !use.one ? block("Slides, in this order", `Change the number of slides if you need to.\n` + use.parts.map((p, i) => `${i + 1}. ${p}`).join("\n")) : null,
      block("Layout", ["One idea per slide. The title says the point, not only the topic.", "Up to 5 bullets a slide, up to 10 words each. If there is more, make another slide.", "Use the template's own table, steps and picture layouts. Pictures go in its slanted picture shape and are never stretched.", "Icons: thin outline, all in one style and one colour.", "Keep text away from the edges and the corner shapes."]),
      block("Text", ["Font: Poppins only.", "Titles: 28 pt, one light word or line and one bold, as in “Our **Solutions**”.", "Headings: 14 to 16 pt SemiBold. Body text: 11 to 14 pt Regular.", "No underlined, outlined or shadowed text."].concat(pr ? [`Write “${pr.name === "EPR Platform" ? "EPR" : pr.name}” in the text of every slide that uses its colours.`] : [])),
      block("Colours", colourRules(pr, "slide")),
      block("Wording", writing({}, "slide", pr)),
      block("Numbers you may use", ["For numbers about Recykal, use only these, word for word."].concat(facts(pr))),
      block("Check before you give it to me", ["No sample text from the template is left.", "The footer is on every slide and the year is " + YEAR + ".", "All text is in Poppins.", NO_INVENT]),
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
      block("Text", ["Font: Poppins only, in black #000000.", single ? null : "Title on the cover: 45 pt Bold.", "Page titles: 22 pt, first word Bold and the rest Regular, as in “**About** Recykal”.", "Headings: 18 pt Medium. Small headings: 12 pt Medium.", "Body text: 12 pt Regular (10 to 15 pt is fine). Short paragraphs of up to 4 lines.", "Links in Bright Blue #005DFF.", "No underlined, outlined or shadowed text."].filter(Boolean)),
      block("Colours", ["Text stays black. Use colour only for table headings, thin lines and charts."].concat(colourRules(pr).slice(1))),
      block("Wording", writing({}, "document", pr)),
      block("Numbers you may use", ["For numbers about Recykal, use only these, word for word."].concat(facts(pr))),
      block("Check before you give it to me", ["No sample text from the template is left.", "The footer is on every page and the year is " + YEAR + ".", "All text is in Poppins.", NO_INVENT]),
    ];
  }
  function designHtml(use, f, pr) {
    const b = brief(use, f, pr, "html");
    return [INTRO, b.ask,
      block("What to make", `${/^[aeiou]/i.test(use.name) ? "An" : "A"} ${use.name.toLowerCase()} as one HTML file. Give me the complete file, from <!DOCTYPE html> to </html>.`),
      b.text,
      block("Our template (attached)", ["I have attached Recykal_HTML_Template.html. Start from that file.", "Change only the text and content inside <section class=\"content\">, and the page <title>. You can add a few styles for tables, buttons or lists.",
        "Keep the logo, the green, blue and purple shapes, the fonts and the text sizes exactly as they are.", `Keep the footer: “Private & Confidential | © ${YEAR}, All rights reserved” and the link to ${web}.`]),
      block("What goes on the page, in this order", use.parts.map((p, i) => `${i + 1}. ${p}`).join("\n")),
      block("Text", ["Font: Poppins only, in black #000000.", "Title: 22 pt, first word Bold and the rest Regular.", "Headings: 18 pt Medium. Body text: 12 pt Regular (10 to 15 pt is fine).", "Links in Bright Blue #005DFF. Buttons: Bright Blue #005DFF with white SemiBold text and square or lightly rounded corners.", "No shadowed text, no animation."]),
      block("Colours", colourRules(pr)),
      block("Phones", ["The page must read well on a phone 375 px wide: one column, nothing cut off, no sideways scrolling.", "Every picture needs a short description (alt text)."]),
      block("Wording", writing({}, "html", pr)),
      block("Numbers you may use", ["For numbers about Recykal, use only these, word for word."].concat(facts(pr))),
      block("Check before you give it to me", ["The logo, shapes and footer look exactly like the template.", "No sample text from the template is left.", NO_INVENT]),
    ];
  }
  function picture(format, use, f, pr) {
    const scene = use.scene && !pr ? use.scene : pr && PRODUCT_INFO[pr.name] ? PRODUCT_INFO[pr.name].scene : DEFAULT_SCENE;
    const topic = clean(f.topic);
    return [
      `Make one realistic photo for ${format === "slide" ? "a slide" : F[format].what} by Recykal, an Indian technology company that works on waste and recycling.`,
      block("What to show", [`${scene.charAt(0).toUpperCase() + scene.slice(1)}.`, topic ? `It goes with this message: ${topic}` : "Keep it simple: one subject that is easy to understand in a second.", "A real Indian place and ordinary people, treated with respect. Workers wear clean gloves, vests or masks."]),
      block("How it should look", [`Shape: ${F[format].pic}.`, "At least 2000 px wide, sharp, with natural daylight and true-to-life colours.", "One clear subject, with a calm background.", "Leave space around the subject so I can crop it."]),
      block("Leave these out", ["Any text, letters, numbers or signs.", "Any logo, brand name or watermark, including Recykal's. I will add our logo from the template.", "Machines or devices that look like a real product.", "Dirty, sad or shocking scenes. Children working. Famous people.", "Clip art, 3D cartoons, glowing effects, colour filters and gradients.", "Large plain areas in one bright colour."]),
    ];
  }
  function words(format, use, f, pr) {
    const b = brief(use, f, pr, format); const isSocial = SOCIAL.includes(format); const w = F[format].words;
    const give = isSocial ? [`3 headlines to choose from, up to ${w[0]} words each`, `The other text for the ${format === "landscape" ? "banner" : "design"}, up to ${w[1]} words${use.many ? " a page, for 5 to 7 pages" : ""}`, "One short line that tells people what to do next"]
      .concat(format === "landscape" ? [] : ["A caption: the main point in the first line, then 2 or 3 short lines, up to 80 words", "3 to 5 hashtags, starting with #Recykal", "A one-line picture description for people who can't see it (alt text)"])
      : format === "slide" ? [use.one ? "The title, up to 8 words" : use.fix ? "A new title for each slide, up to 8 words" : `For each of about ${Number(f.length) || use.n} slides: a title of up to 8 words that says the point`, "Up to 5 bullets a slide, up to 10 words each", "One line on which picture, table or icon to show", "What the speaker says, up to 60 words a slide"]
      : format === "document" ? [use.fix ? "My text, rewritten section by section" : "The full text, section by section, with headings", "Short paragraphs of up to 4 lines, and lists where they help", "A table where there are dates, roles or numbers to compare"]
      : ["A subject line of up to 8 words, if it is an email", "A title of up to 8 words", "The full text with short headings", "The words on the button, up to 3 words"];
    return [INTRO.replace("Follow every rule below exactly. ", "Write the words only, no design. Follow every rule below. "), b.ask, b.text,
      block("What to give me", give),
      !isSocial && use.parts && use.parts.length && !use.one ? block("Cover these, in this order", use.parts.filter((p) => !/^Table of Contents$/.test(p)).map((p, i) => `${i + 1}. ${p}`).join("\n")) : null,
      block("Wording", writing({}, format, pr)),
      block("Numbers you may use", ["For numbers about Recykal, use only these, word for word. Leave them out if they don't fit."].concat(facts(pr))),
      block("Check before you give it to me", ["Read it once as someone who has never heard of Recykal. Replace any word they wouldn't know.", NO_INVENT]),
    ];
  }

  /** build({ format, use, get: "design" | "picture" | "words", fields: { topic, details, audience, cta, product, length } }) → the prompt as plain text. */
  function build(o) {
    const use = (USES[o.format] || []).find((u) => u.id === o.use) || USES[o.format][0]; const f = o.fields || {};
    const pr = BRAND.products.find((p) => p.name === f.product) || null;
    const parts = o.get === "picture" ? picture(o.format, use, f, pr) : o.get === "words" ? words(o.format, use, f, pr)
      : o.format === "slide" ? designSlides(use, f, pr) : o.format === "document" ? designDoc(use, f, pr) : o.format === "html" ? designHtml(use, f, pr) : designSocial(o.format, use, f, pr);
    return parts.filter(Boolean).join("\n\n").replace(/\*\*/g, "");
  }
  const count = Object.values(USES).reduce((n, l) => n + l.length, 0);
  return { FORMATS: Object.keys(USES), USES, build, count, spec: F };
})();
