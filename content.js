/* Everything the site shows lives here. Every page reads this one file.
   Image paths are from the top of the project (about/, art/, microscopy/). */
var CONTENT = {

  /* How many items each section shows on the home page before a
     "See all" link appears. Change a number and every page follows. */
  limits: {
    quests: 3,            // quest log on the home page: the first three below
    gallery: 8,           // microscope and art: rows of 4, so 8 or 12 fill rows
    reading: 3,
    tools: 3
  },

  /* ---------------- QUEST LOG ----------------
     Listed in this order: newest first, by end date. Still going = on top,
     newest start first. No dates yet = last.
     cur:  1 = still going, 0 = completed (gets the stamp)
     from: month or months, yr: the year. "Mar – Nov", "2026"
     page: a page on this site for the quest. Its title gets an arrow (→).
     l:    links that leave the site, shown as SMALL CAPS ↗. Any number. */
  quests: [
    { t: "SideQuest", cur: 1, from: "Jul", yr: "2026 – present",
      d: "Host biweekly coworking sessions for side projects, from apps and blogposts to chainmail jewelry and murder mystery games.",
      n: "Bake ube brownies for the next session.",
      l: [["Join us", "https://luma.com/sidequest"]] },
    { t: "Artificial Reef Project", slug: "artificial-reef", cur: 0, from: "Mar – Nov", yr: "2026",
      d: "Help sink a decommissioned ship for fish housing.",
      page: "quests/artificial-reef",
      l: [["Read the article", "https://www.thecityreporter.nyc/2026/04/20/artificial-reef-ferry-sea-creatures-sink-volunteers/"]] },
    { t: "First Friendsgiving", cur: 0, from: "Nov", yr: "2026",
      d: "Host my first ever Friendsgiving (beef bourguignon, mashed potatoes, and French green beans). 3 hour cook time but well worth it!" },
    { t: "Integration: An Inception Parody", cur: 0, from: "Oct", yr: "2026",
      d: "Vibe code an Inception parody about integrals within integrals. Best with sound on.",
      l: [["Watch it", "https://youtu.be/T67-AMJug6w"]] },
    { t: "Safety Training Analysis", cur: 0, from: "Aug", yr: "2026",
      d: "Learn causal inference by investigating whether mandatory safety training reduced medical resident injuries." },
    { t: "Cemetery Fungi Dig", cur: 0, from: "Jul", yr: "2026",
      d: "Collect cemetery soil samples for citizen science project on mycorrhizal fungi and urban fungal biodiversity.",
      n: "Maybe a data analysis sequel?" },
    { t: "Bayesian Statistics Bookclub", cur: 0, from: "Jul – Dec", yr: "2025",
      d: "Work through Statistical Rethinking by Richard McElreath with friends.",
      l: [["Browse the repo", "https://github.com/erictleung/statistical-rethinking-book-club"]] },
    { t: "Nature Religious Art", cur: 1, from: "", yr: "",
      d: "Create devotional pantheist art to express reverence for nature.",
      n: "Identify themes, motifs, and other elements of religious art." },
    { t: "Foxfire Forecast", cur: 1, from: "", yr: "",
      d: "Apply ML to predict when and where to find glowing mushrooms.",
      n: "Use MaxEnt to predict the where part" }
  ],

  /* ---------------- MICROSCOPE ---------------- */
  microscopy: [
    { t: "Snake skin", m: "shed", img: "microscopy/snake-skin.jpg" },
    { t: "Nematode", img: "microscopy/parasite-salmon.jpg", video: "microscopy/parasite-salmon.mp4" },
    { t: "Dog tick", img: "microscopy/dog-tick.jpg", video: "microscopy/dog-tick.mp4" },
    { t: "Earwig and aphids", img: "microscopy/earwig-aphids.jpg", video: "microscopy/earwig-aphids.mp4" },
    { t: "Tardigrade", img: "microscopy/tardigrade.jpg", video: "microscopy/tardigrade.mp4" },
    { t: "Unknown specimen", img: "microscopy/unknown-specimen.jpg", video: "microscopy/unknown-specimen.mp4" },
    { t: "Fungus gnat", m: "larva", img: "microscopy/fungal-gnat.jpg", video: "microscopy/fungal-gnat.mp4" }
  ],

  /* ---------------- ART ----------------
     r: width ÷ height of the picture (4:3 landscape = 1.333, 3:4 portrait = 0.75). */
  art: [
    { t: "Plaster Cast Study", m: "oil paint on canvas", img: "art/plaster-cast-study.jpg", r: 1.006 },
    { t: "Vegetarian Menu", m: "gold ink on cardstock", img: "art/vegetarian-menu.jpg", full: "art/vegetarian-menu-full.jpg", r: 1.333 },
    { t: "Insect Tote", m: "fabric paint on canvas", img: "art/insect-tote.jpg", full: "art/insect-tote-full.jpg", r: 1.333 },
    { t: "Carrier Pigeon", m: "pencil and marker on paper", img: "art/pigeon.jpg", full: "art/pigeon-full.jpg", r: 0.75 }
  ],

  /* ---------------- TOOLS ----------------
     Little apps I've built. img: a screenshot (the top of it shows on the page;
     click to see the whole thing). l: links, same as the quest log.
     d: a blank line (\n\n) starts a new paragraph.
     building: 1 shows an "In progress" tag. Remove it once people can use it,
     and add l: [["Try it", "https://..."]]. */
  tools: [
    { t: "Kapok Club", img: "tools/kapok-club.webp", building: 1,
      d: "Type or say something in English and get what Cantonese people would actually say, not the formal textbook version. Each word comes with jyutping and audio, plus a note on why it's said that way.\n\nNamed after the kapok (木棉), the red-flowering tree that is the city flower of Guangzhou." },
    { t: "Bite Size", img: "tools/bite-size.webp",
      d: "Simplify recipes for when you just want to cook. Paste a recipe or a link and get the steps without a wall of text, each trimmed to a line or so, with its ingredients right next to each step.",
      l: [["Try it", "https://bite-size-recipes.vercel.app/"]] },
    { t: "Visual Bookmarks", img: "tools/collections.webp",
      d: "Things I find interesting, beautiful, or inspiring. Bookmark descriptions are AI-generated.",
      l: [["Personal websites", "personal-web/"], ["Tasty Vibes", "tasty-vibes/"], ["Wonderkin", "wonderkin/"], ["Numinous", "numinous/"]] },
    { t: "Cooking Notes", img: "tools/cooking-notes.webp",
      d: "Notes for making food more delicious. Learning the building blocks of flavor. Part of my grand scheme to trick people into eating their veggies.",
      l: [["Open the notes", "flavor/"]] }
  ],

  /* ---------------- READING ----------------
     Newest first. status: "read" puts a red check beside it when you've
     finished it; "reading" or "next" leave it blank.
     topics: one or two words to find it by, e.g. ["Biology"]. A new word here
     adds a new topic to the filter on the reading page.
     note: your short comment, or "" for none. */
  reading: [
    { title: "You don't have to be smart if you can think clearly", source: "Sean Goedecke",
      url: "https://www.seangoedecke.com/you-dont-have-to-be-smart-if-you-think-clearly/", status: "read", note: "Oh, thank God." },
    { title: "Meet the Anthrobots: A New Living Entity with Much to Teach Us", source: "Michael Levin",
      topics: ["Biology"],
      url: "https://thoughtforms.life/meet-the-anthrobots-a-new-living-entity-with-much-to-teach-us/", status: "reading", note: "" },
    { title: "Why Are Conversations Limited to About Four People? A Theoretical Exploration of the Conversation Size Constraint",
      topics: ["Psychology"],
      source: "Krems & Wilkes", url: "https://www.sciencedirect.com/science/article/pii/S1090513818301491",
      status: "reading", note: "" },
    { title: "Swarms4Sci: How swarms act on scientific tasks", source: "Amanda Dsouza (Snorkel AI)",
      topics: ["AI", "Research"],
      url: "https://research.snorkel.ai/thoughts/swarms4sci-agent-swarms-scientific-tasks/", status: "reading", note: "" },
    { title: "Biology is a Burrito", source: "Niko McCarty (Asimov Press)",
      topics: ["Biology"],
      url: "https://www.asimov.press/p/burrito-biology", status: "read", note: "The biology-to-math-appreciation pipeline is real. Loved the caveat about moonlighting. This line resonated with me: “Cells...are...chaotic swarms of energy and fortuitous accidents... It’s a wonder that cells get anything done at all.”" },
    { title: "DNA seen through the eyes of a coder", source: "Bert Hubert",
      topics: ["Biology", "Software"],
      url: "https://berthub.eu/articles/posts/amazing-dna/", status: "reading", note: "" },
    { title: "Do Things that Don't Scale", source: "Paul Graham",
      topics: ["Work"],
      url: "https://paulgraham.com/ds.html", status: "reading", note: "" },
    { title: "Grit Your Teeth and Ship It", source: "Sean Goedecke",
      topics: ["Software", "Work"],
      url: "https://www.seangoedecke.com/grit-your-teeth-and-ship-it/", status: "read",
      note: "Be momentum-based, not outcome-based." },
    { title: "How to Love Technology Without Getting Devoured by It", source: "ananta",
      topics: ["Attention"],
      url: "https://meansinfinity.substack.com/p/how-to-love-technology-without-getting", status: "reading", note: "" },
    { title: "An Open Agentic AI Co-Scientist for Clinical and Biomedical Discovery", source: "Roberts et al.",
      topics: ["AI", "Biology"],
      url: "https://www.nature.com/articles/s41591-026-04808-6", status: "reading", note: "" },
    { title: "bioinformatics-agent-skills", source: "ssinder",
      topics: ["AI", "Biology"],
      url: "https://github.com/ssinder/bioinformatics-agent-skills", status: "reading", note: "" },
    { title: "See Randomness", source: "Paul Graham",
      topics: ["Thinking"],
      url: "https://paulgraham.com/randomness.html", status: "reading", note: "" },
    { title: "Twelve Quick Tips for AI-Assisted Coding in Science", source: "Bridgeford et al.",
      topics: ["AI", "Research"],
      url: "https://journals.plos.org/ploscompbiol/article?id=10.1371%2Fjournal.pcbi.1014428", status: "reading", note: "" },
    { title: "AI Agents for Biology", source: "Alber & Zou",
      topics: ["AI", "Biology"],
      url: "https://www.nature.com/articles/s41592-026-03418-x", status: "reading", note: "" },
    { title: "How the F Do You Feel Your Feelings?", source: "Introspecting Perfectionist",
      topics: ["Psychology"],
      url: "https://introspectingperfectionist.substack.com/p/how-the-f-do-you-feel-your-feelings", status: "reading", note: "" },
    { title: "Pre-Adapted Translation-Inert Cytoplasm Underlies Tardigrade Anhydrobiosis", source: "Nogales Moral et al.",
      topics: ["Biology"],
      url: "https://www.nature.com/articles/s41586-026-11365-y", status: "reading", note: "" },
    { title: "Extending Minds with Generative AI", source: "Andy Clark",
      topics: ["AI", "Thinking"],
      url: "https://www.nature.com/articles/s41467-025-59906-9", status: "reading", note: "" },
    { title: "Why You Need Your Whole Body – From Head to Toes – to Think", source: "Anna Ciaunica",
      topics: ["Psychology", "Biology"],
      url: "https://aeon.co/essays/why-you-need-your-whole-body-from-head-to-toes-to-think", status: "reading", note: "" },
    { title: "How to Be More Ambitious: A Tutorial for Humans with Models", source: "Felix Rieseberg",
      topics: ["AI", "Work"],
      url: "https://felixrieseberg.com/how-to-be-more-ambitious-a-tutorial-for-humans-with-models/", status: "reading", note: "" },
    { title: "Better Design Tips", source: "@AshAmplifies",
      topics: ["Design"],
      url: "https://betterdesigntips.com/", status: "read", note: "" },
    { title: "Evaluating Empirical Claims: Practical Advice", source: "Sean Trott",
      topics: ["Research"],
      url: "https://seantrott.substack.com/p/evaluating-empirical-claims-practical", status: "reading", note: "" },
    { title: "Reality Has a Surprising Amount of Detail", source: "John Salvatier",
      topics: ["Thinking"],
      url: "https://johnsalvatier.org/blog/2017/reality-has-a-surprising-amount-of-detail", status: "reading", note: "" },
    { title: "You Can't Escape Construct Validity", source: "Sean Trott",
      topics: ["Research"],
      url: "https://seantrott.substack.com/p/you-cant-escape-construct-validity", status: "reading", note: "" },
    { title: "Record Low Crime Rates Are Real, Not Just Reporting Bias or Improved Medical Care", source: "Scott Alexander",
      topics: ["Research"],
      url: "https://www.astralcodexten.com/p/record-low-crime-rates-are-real-not", status: "reading", note: "" },
    { title: "Eternal Sunshine of a Slopless Mind", source: "Surya Narreddi",
      topics: ["AI", "Software"],
      url: "https://surya.website/a-blog/eternal-sunshine-of-a-slopless-mind", status: "read", note: "Build for and with others." },
    { title: "Improv Teaches Status and Spontaneity", source: "Life Improvement Schemes",
      topics: ["Psychology"],
      url: "https://lifeimprovementschemes.substack.com/p/improv-teaches-status-and-spontaneity", status: "reading", note: "" },
    { title: "Lowering the Barr: Rethinking Causality in Complex Autoimmunity Through Epstein-Barr Virus in Multiple Sclerosis",
      topics: ["Biology", "Research"],
      source: "Neurology: Neuroimmunology & Neuroinflammation", url: "https://www.neurology.org/doi/10.1212/NXI.0000000000200680",
      status: "reading", note: "" },
    { title: "Which Kind of Science Reform", source: "Richard McElreath",
      topics: ["Research"],
      url: "https://elevanth.org/blog/2025/07/09/which-kind-of-science-reform/", status: "reading", note: "" },
    { title: "Holding a Program in One's Head", source: "Paul Graham",
      topics: ["Software", "Thinking"],
      url: "https://paulgraham.com/head.html", status: "reading", note: "" },
    { title: "The Work Between the Tasks", source: "Kevin L. Michel",
      topics: ["Attention"],
      url: "https://www.kevinmichel.com/forecaster/read/mind-not-feed/03-the-work-between-the-tasks/", status: "reading", note: "" },
    { title: "On Deep Breaks", source: "Cal Newport",
      topics: ["Attention", "Work"],
      url: "https://calnewport.com/on-deep-breaks/", status: "read",
      note: "Aim for 10-15 min deep breaks. Examples: take a walk, daydream, summarize the knowns and goals of a task, or complete a household task." },
    { title: "The Top Idea in Your Mind", source: "Paul Graham",
      topics: ["Attention", "Thinking"],
      url: "https://paulgraham.com/top.html", status: "reading", note: "" },
    { title: "Why Is It So Hard to Do My Work? The Challenge of Attention Residue When Switching Between Work Tasks",
      topics: ["Attention", "Psychology"],
      source: "Sophie Leroy", url: "https://www.sciencedirect.com/science/article/abs/pii/S0749597809000399",
      status: "reading", note: "" },
    { title: "Do the Simplest Thing That Could Possibly Work", source: "Sean Goedecke",
      topics: ["Software", "System design"],
      url: "https://www.seangoedecke.com/the-simplest-thing-that-could-possibly-work/", status: "reading", note: "" },
    { title: "Everything I Know About Good System Design", source: "Sean Goedecke",
      topics: ["Software", "System design"],
      url: "https://www.seangoedecke.com/good-system-design/", status: "reading", note: "" },
    { title: "Queuing Theory, Slack and Utilisation", source: "Tom Geraghty",
      topics: ["System design", "Work"],
      url: "https://psychsafety.com/queueing-theory-slack-and-resilience/", status: "read",
      note: "Resonates with how I've been thinking about the importance of mental space." },
    { title: "The Intent Debt", source: "Addy Osmani",
      topics: ["Software", "System design"],
      url: "https://addyosmani.com/blog/intent-debt/", status: "read",
      note: "Externalize intent. Log the goals, constraints, and rationale for why systems are the way that they are." },
    { title: "How I Write Papers", source: "thoughtforms.life",
      topics: ["Research"],
      url: "https://thoughtforms.life/how-i-write-papers/", status: "reading", note: "" },
    { title: "Time in the Chaos", source: "Sharon Li",
      topics: ["Work"],
      url: "https://pages.cs.wisc.edu/~sharonli/time-in-the-chaos.html", status: "read",
      note: "I am trying to live by this line: “Optimize for your ability to adapt across many possible futures.”" },
    { title: "Bumbition", source: "Noahpinion",
      topics: ["Work"],
      url: "https://www.noahpinion.blog/p/bumbition", status: "read", note: "I don't aspire to be a billionaire but I found this validating. A friend and I recently talked about the pressure we feel to be productive. In this season of my life, I am embracing play and exploration." },
    { title: "The Great Convergence", source: "Nicholas Charriere",
      topics: ["AI", "Software"],
      url: "https://nicholascharriere.com/blog/the-great-convergence/", status: "read",
      note: "Everything will converge to \"self-improving software systems that can take a goal, use tools, and produce business outcomes.\"" },
    { title: "Welcome to the B2A Economy", source: "a16z",
      topics: ["AI", "Work"],
      url: "https://www.a16z.news/p/welcome-to-the-b2a-economy", status: "reading", note: "" }
  ],

  /* ---------------- THINGS I'M INTO ----------------
     Each one links to the home-page section it shows up in. */
  into: [
    ["aphids", "microscopy"], ["Bayesian statistics", "quests"], ["biodiversity", "about"], ["Cantonese", "tools"], ["causal inference", "quests"],
    ["cemeteries", "quests"], ["chainmail jewelry", "quests"], ["community", "about"], ["coworking", "quests"],
    ["epistemology", "about"], ["glowing mushrooms", "quests"], ["gold ink", "art"], ["machine learning", "quests"],
    ["murder mysteries", "quests"], ["nematodes", "microscopy"], ["nutrition", "about"], ["pigeons", "art"], ["recipes", "tools"],
    ["remixing ideas", "reading"], ["shipwrecks, on purpose", "quests"], ["tardigrades", "microscopy"],
    ["ube brownies", "quests"], ["veggies", "about"]
  ]
};
