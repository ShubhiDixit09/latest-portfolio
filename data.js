
const github = "https://github.com/ShubhiDixit09/";
const repo = name => github + name;
const publicProfile = github.slice(0, -1);
const projects = [
  {
    id: "taal", name: "TAAL", category: "Civic tech", kind: "Challenge prototype", image: "taal-dashboard",
    title: "Can a city change when it moves?", summary: "A decision-support simulator for crowd, transit, and energy demand in Old Delhi.",
    stack: ["Python", "SQLite", "REST", "Server-Sent Events"], links: [["Try it", "https://taal-uznh.onrender.com/"], ["Watch demo", "https://youtu.be/AvT05BO6oPg"], ["See the repo", repo("taal")]],
    build: "Team ShriHariVansh built a web interface and simulation engine for testing staggered arrivals, transit load, and energy demand. The guided scenario compares interventions and records resident safeguards and visitor feedback.",
    evidence: "Built for Seva First Innovation Challenge 2026. The repository documents synthetic experiments and a working prototype. Field impact and competition placement are unverified."
  },
  {
    id: "muskmelon", name: "MuskMelon", category: "AI & ML", kind: "Hackathon project", image: "muskmelon",
    title: "A knowledge twin with a sense of time.", summary: "Temporal RAG that traces how documented positions change over time.",
    stack: ["Next.js", "TypeScript", "Temporal RAG", "Weaviate"], links: [["Try it", "https://muskmelon-shubhidixit09.vercel.app/"], ["See the repo", repo("muskmelon")], ["Alternate build", repo("musk-melon")]],
    build: "Knowledge Commits preserve dated source material. Time Lens and Belief Diff let readers compare positions across time, while Answer Receipts show the evidence available to the model. December work added retrieval evaluation and temporal-leakage checks.",
    evidence: "Fourth at VibeWright, NSUT Oblivion ’26. The hosted version uses a bundled archive. Source citations require independent verification."
  },
  {
    id: "chiraag", name: "CHIRAAG", category: "Civic tech", kind: "Archived data pilot", image: "chiraag-dashboard",
    title: "A map of the road after dark.", summary: "Night walking routes with explicit evidence, darkness exposure, and bounded detours.",
    stack: ["FastAPI", "PostGIS", "NetworkX", "MapLibre"], links: [["Try it", "https://chiraag-shubhidixit09.vercel.app/"], ["See the repo", repo("chiraag-ig")]],
    build: "A detour-constrained shortest-path search weighs exposure and missing evidence across an archived Central Delhi street graph. The map distinguishes segments where lighting is unknown from segments with mapped dark gaps.",
    evidence: "The documented 50-journey pilot found lower-exposure alternatives in 72% of journeys, with a median 136 m of unlit road avoided. These are archived pilot results from 3,970 segments and 7,120 mapped lamps."
  },
  {
    id: "dharti", name: "DHARTI", category: "Civic tech", kind: "SIH prototype",
    title: "Land acquisition with an evidence trail.", summary: "A workflow prototype for tracking corridor readiness and the evidence behind each decision.",
    stack: ["C++", "FastAPI", "PostGIS"], links: [["See the repo", "https://github.com/BhaveshBhardwaj/DHARTI"], ["View merged work", "https://github.com/BhaveshBhardwaj/DHARTI/pull/34"]],
    build: "I built much of the internal SIH prototype and pitch, then worked on the demo, UI, features, and fixes. Later engineering added a FastAPI/PostGIS backend and improvements to evidence handling and frontend integration.",
    evidence: "Team ShriHariVansh qualified at DTU’s internal stage for PS26016. Upstream PR #34 merged in December 2026."
  },
  {
    id: "grove-vcr", name: "GROVE-VCR", category: "AI & ML", kind: "Research prototype", image: "vcr",
    title: "Ground visual reasoning in the image.", summary: "A two-stage visual commonsense model that chooses an answer and ranks rationales.",
    stack: ["Python", "PyTorch", "Qwen2.5-VL", "Grouped validation"], links: [["See the repo", repo("updated_VCR_AIMS_R2")], ["Original work", repo("VCR-Model-R2-AIMS-")]],
    build: "Combines the full frame and a question-guided crop around referenced objects. A constrained answer stage locks the choice before a feature-based ranker compares supplied rationales.",
    evidence: "On a 20-question image-disjoint internal holdout, answer accuracy moved 60% → 80%, rationale accuracy 40% → 55%, and joint accuracy 15% → 40%."
  },
  {
    id: "pramaanbot", name: "PramaanBot", category: "AI & ML", kind: "Legal workspace", image: "pramaanbot-dashboard",
    title: "Keep the case and its sources together.", summary: "A privacy-first case workspace for Indian legal research, evidence, and draft preparation.",
    stack: ["TypeScript", "React", "Retrieval", "Gemini"], links: [["Try it", "https://pramaan-bot-shubhidixit09.vercel.app/"], ["See the repo", repo("PramaanBot")]],
    build: "Organizes case facts, drafts, and supporting statutory sources in a browser-based workspace. The December updates cover Hinglish normalization, corpus hashes and dates, encrypted vault handling, and checks on generated output.",
    evidence: "The linked app and repository illustrate the workspace. It provides information and drafting support."
  },
  {
    id: "jeevanmesh", name: "JeevanMesh", category: "Systems", kind: "Simulation", image: "jeevanmesh",
    title: "Coordinate a swarm through a partition.", summary: "A leaderless rescue-drone simulation for areas with unreliable communications.",
    stack: ["Next.js", "TypeScript", "Distributed coordination"], links: [["Try it", "https://jeevanmesh-shubhidixit09.vercel.app/"], ["See the repo", repo("JMesh")]],
    build: "Scout, relay, and rescue roles self-organize. BubbleNet search directs coverage, and store-carry-forward lets agents move messages between disconnected parts of the mesh.",
    evidence: "The interactive prototype demonstrates coordination and search in simulation."
  },
  {
    id: "chronosync", name: "ChronoSync", category: "Systems", kind: "Optimization app", image: "chronosync",
    title: "A timetable is a constraint problem.", summary: "A university scheduler that balances hard constraints, room features, and faculty preferences.",
    stack: ["TypeScript", "Web Workers", "FastAPI", "Genetic algorithms"], links: [["Try it", "https://chronosync-shubhidixit09.vercel.app/"], ["See the repo", repo("ChronoSync-updated")], ["Original scaffold", repo("ChronoSync--Timetable-Scheduler")]],
    build: "The solver combines genetic search with greedy seeding, repair, and local refinement. The current browser implementation runs in a cancellable worker and supports workspace import and versions.",
    evidence: "The linked browser deployment runs the TypeScript solver. The optional Python engine requires a separately hosted API."
  },
  {
    id: "nyayabot", name: "NyayaBot", category: "AI & ML", kind: "Local-first prototype", image: "nyayabot",
    title: "A legal assistant that runs locally.", summary: "On-device statutory retrieval and legal workflow assistance with Gemma and ShieldAI.",
    stack: ["Gemma", "Ollama", "ChromaDB", "SQLite"], links: [["See the repo", repo("NyayaBot.ShieldAI")], ["AIMS Gemma work", repo("Gemma-AIMS")]],
    build: "A hierarchical Act-to-Section index supplies citations. An eight-tool ReAct workflow coordinates case operations through SQLite, with verification and transactional writes.",
    evidence: "The repository describes an offline MVP and a sub-6 GB VRAM target for its chosen model configuration."
  },
  {
    id: "ghartak", name: "Ghar Tak", category: "Civic tech", kind: "Team project", image: "ghartak-dashboard-light",
    title: "Compare the late-night trip home.", summary: "A collaborative Delhi NCR route explorer with time-sensitive route comparisons.",
    stack: ["TypeScript", "MapLibre", "Geospatial UI"], links: [["See the repo", repo("rasta-delhi-ncr-copy")], ["View merged work", "https://github.com/ShubhiDixit09/rasta-delhi-ncr-copy/commit/a9fa9db2"]],
    build: "My documented contributions focused on map visibility, light and dark themes, mobile viewport behavior, and map interactions. The project compares routes using mapped features, time, and mode.",
    evidence: "The public repository contains the project documentation and team demo. Crowd activity is represented through proxies."
  },
  {
    id: "oon-nirnay", name: "Oon Nirnay", category: "Civic tech", kind: "Zonal round entry", image: "oon-nirnay",
    title: "Make a small wool venture testable.", summary: "A bilingual decision navigator for rural wool entrepreneurs.",
    stack: ["AWS PartyRock", "LLM workflows", "Prompt engineering"], links: [["Try it", "https://partyrock.aws/u/shubhidixit/YF8fKzGqq/or-Oon-Nirnay"], ["See the repo", repo("Oon-Nirnay-AWS")]],
    build: "Compares raw selling, cleaned wool, yarn tests, and collective selling. The decision card records costs, buyer evidence, uncertainty, and a next action.",
    evidence: "Built for Women Who Master GenAI. Reached the zonal round."
  },
  {
    id: "skillforge", name: "SkillForge", category: "AI & ML", kind: "Agent runtime", image: "skillforge",
    title: "Turn a goal into a verifiable run.", summary: "A software-first agent runtime for planning, permitted execution, and verification.",
    stack: ["Next.js", "FastAPI", "LangGraph", "SQLite"], links: [["See the repo", repo("SkillForge-updated")], ["Initial runtime", repo("SkillForge")]],
    build: "Routes steps through a workflow with bounded tools, streamed progress, and recorded evidence. Deterministic demo mode lets the basic flow run without an API key.",
    evidence: "The updated repository documents the orchestrator, demos, and optional local-model integration."
  }
];

const additional = [
  ["signalmesh", "SIGNALMESH", "Systems", "Campus project", "Make society contributions visible.", "DTU Times recruitment project combining check-in, contribution evidence, and admin dashboards.", "Attendance and contribution events feed explainable activity scores. QR and temporary-code check-in capture attendance.", "Built as the DTU Times Developer recruitment assignment.", "dtuTimes_R2", "https://signalmesh-dtu-times.onrender.com/", ["Full stack", "Dashboards"]],
  ["times-ag", "DTU Times Edition Portal", "Systems", "Campus project", "Give an edition one editorial home.", "A workspace for submissions, revisions, design, approvals, and archives.", "The planning pack documents editorial workflows. The later portal represents team roles and tracks material through editorial stages.", "Developed for DTU Times workflows. See the repository for configuration and scope.", "times-ag", "", ["Workflow design", "Editorial tooling"]],
  ["tinyfish", "TinyFish Web Agents", "AI & ML", "Hackathon experiments", "Use agents to navigate web tasks.", "BITCAMP-era browser-agent experiments and a citizen-facing Next.js workspace.", "The two repositories document different pieces of TinyFish work, including an autonomous agent scaffold and a citizen-facing UI.", "BITCAMP Track 1, October 2026.", "aims.tinyfish", "", ["TinyFish", "Next.js", "Browser agents"]],
  ["ntl", "Name That LLM", "Research", "Kaggle competition", "Identify a model from its response.", "Versioned model attribution experiments, baselines, and validation decisions.", "The research workflow compares prompt-sensitive diagnostics, held-out evaluation, correction rules, and provenance of public baselines.", "See the competition for task and submission rules. Research and competition results use different evaluation sets.", "", "", ["Python", "Kaggle", "Model evaluation"]],
  ["ntl-study", "LLM Attribution Study", "Research", "Empirical study", "Test whether seed adjustment transfers.", "A fixed-benchmark comparison of training seed-group adjustment for single-response attribution.", "Compared frozen encoder and logistic classifier arms against unadjusted, random, PCA, and privileged controls.", "The joint benchmark showed no meaningful improvement for the tested adjustment. This is a completed internal experiment.", "", "", ["Embeddings", "Logistic regression", "Grouped evaluation"]],
  ["casmi", "CASMI ’26", "Research", "Kaggle competition", "Rank molecules from mass spectra.", "A workspace that ranks molecules from mass spectra, with pinned experiments and a submission ledger.", "Uses candidate ranking and MRR@25, with reproducibility notes for baseline and ensemble experiments.", "The master tracker distinguishes offline tests, team scores, and public reproductions.", "casmi", "", ["Python", "RDKit", "Ranking"]],
  ["gemma-agent", "Gemma Developer Agent", "Research", "Kaggle competition", "Measure a coding agent’s budget trade-offs.", "Experiments across model sizes, tool budgets, runtime, and verification.", "The project preserves agent manifests, experiment records, and tests for comparing model and tool settings.", "The repository separates baseline scores from rejected candidates.", "kgl.gma", "", ["Gemma", "Python", "Agent evaluation"]],
  ["santaelf", "Santa Elf", "Research", "Kaggle competition", "Optimize and replay puzzle solutions.", "Solver experiments with independent Python and C++ verifiers.", "Candidates are replayed across the complete puzzle set, with ablations and source provenance recorded in the repo.", "The repo identifies 127648 as a verified candidate and documents its source-data improvement separately.", "santaelf", "", ["C++", "Python", "Optimization"]],
  ["mykgl", "Dataset QA Toolkit", "Research", "Learning tools", "Make tabular quality checks repeatable.", "Synthetic dataset quality checks, example notebooks, and regression tests.", "Packages reproducible tabular checks and notebook walkthroughs for exploratory data validation.", "The repository preserves tests and deterministic outputs.", "mykgl", "", ["Python", "Kaggle", "Data validation"]],
  ["jocky", "JOCKY", "Systems", "Defensive research", "Describe telemetry with a domain language.", "An authorized digital-forensics and telemetry DSL research project.", "The public project explores a compiler and evidence representation for controlled environments.", "See the repository documentation for the read-only model and synthetic lab scope.", "JOCKY-", "", ["DSL", "Digital forensics", "Telemetry"]],
  ["me-vs-me", "ME VS ME · Sim", "Creative", "Game", "The next edge could lose the game.", "An orbital reimagining of Sim with a tactical bot and local two-player play.", "Players join beacons and lose by closing a monochrome triangle. The browser game includes a minimax opponent and keyboard controls.", "Built for Neural Nash at DTU.", "mygame", "", ["Canvas", "Minimax", "JavaScript"]],
  ["mirror-duel", "ME VS ME · Mirror Duel", "Creative", "Game", "Two players in a mirrored arena.", "A 3D browser arcade game with local multiplayer and an AI opponent.", "The gameplay explores momentum, collision-heavy movement, mirror controls, and multiple match modes.", "The live game and source are available for exploration.", "mygameA", "https://mygame-one-theta.vercel.app/", ["Three.js", "WebGL", "JavaScript"]],
  ["portfolio", "Portfolio Editions", "Creative", "Design iteration", "Two earlier ways to present the work.", "A static four-theme portfolio followed by a component-driven React/Vite edition.", "The two versions captured project screenshots and credentials. The later edition implemented case studies and a command palette.", "Source repositories are available for both versions.", "Portfolio_Latest", "", ["React", "Vite", "Static web"]],
  ["mergetober", "Cognee Mergetober", "Open source", "Proposal work", "Evaluate integration ideas against real usage.", "An evidence journal for five proposed Cognee integrations.", "I recorded proposal scope, assignment requests, and draft integration notes.", "The journal tracks proposals and requests.", "open-s", "", ["Cognee", "Technical writing"]]
];
for (const [id,name,category,kind,title,summary,build,evidence,repository,demo,stack] of additional) {
  const links = [];
  if (demo) links.push(["Try it", demo]);
  if (repository) links.push(["See the repo", repo(repository)]);
  projects.push({id,name,category,kind,title,summary,build,evidence,stack,links});
}
const caseById = id => projects.find(project => project.id === id);
caseById("times-ag").links.push(["Planning pack",repo("times")]);
caseById("tinyfish").links.push(["Agent scaffold",repo("me.tinyfish")]);
caseById("ntl").links.push(["View competition","https://www.kaggle.com/competitions/name-that-llm"]);
caseById("ntl-study").links.push(["View competition context","https://www.kaggle.com/competitions/name-that-llm"]);
caseById("casmi").links.push(["View experiment ledger",repo("casmi/blob/main/casmi26/MASTER_TRACKER.md")]);
caseById("portfolio").links.push(["First edition",repo("Portfolio")]);
const proposals = [
  ["dense-grounding","Vision-Language Grounding","Dense-image-Object-detection","Proposed modularizing the visual grounding transformer and adding CLI, ONNX, and Gradio workflows.",["Vision-language models","ONNX"]],
  ["job-matching","Job Recommendation System","Job-recommender-system","Proposed changes to skill extraction, ranking across sources, and résumé matching.",["FastAPI","Ranking"]],
  ["precedent","Precedent","Precedent","Proposed incident memory graph controls, timeline filtering, and postmortem exports.",["Cognee","Incident memory"]],
  ["namaste","NAMASTE to ICD-11","NAMASTE-TO-ICD-11","Proposed architecture and review improvements for clinical terminology mapping.",["Terminology mapping","FHIR"]],
  ["report-generator","Research Report Generator","Research-Report-Generator","Proposed multi-format retrieval, source citations, report editing, and exports.",["RAG","Document processing"]],
  ["threws","THREWS Membership Site","threws-membership-website","Proposed changes across the member portal, public directories, and administration.",["Next.js","Membership"]]
];
for (const [id,name,upstream,summary,stack] of proposals) {
  const base = "https://github.com/BhaveshBhardwaj/" + upstream;
  projects.push({id,name,category:"Open source",kind:"Pull request",title:name,summary,build:summary,evidence:"Open contribution when reviewed in December 2026. The upstream project is maintained by its repository owner.",stack,links:[["View pull request",base+"/pull/1"],["See upstream repo",base]]});
}

const milestones = [
  ["99.08","JEE Main percentile","Qualified JEE Advanced.","Entrance exams"],
  ["12th","MVPP scholarship rank","Delhi State Scholarship Examination · ₹5,000 scholarship.","Mathematics"],
  ["1st","Guessapalooza","IEEE DTU INVICTUS · ₹3,000 prize.","Competition"],
  ["2nd","State mental maths","State-level mental mathematics competition · ₹10,500 prize.","Mathematics"],
  ["4th","VibeWright","MuskMelon · NSUT Oblivion ’26.","Hackathon"],
  ["200+","DSA problems solved","Count recorded on the supplied résumé.","Problem-solving"]
];
const credentials = [
  [
    "McKinsey.org Forward",
    "McKinsey.org",
    "Dec 16, 2026",
    "drive-forward",
    "Professional development",
    "Program completion",
    "drive-forward-badge"
  ],
  [
    "Guessapalooza",
    "IEEE DTU INVICTUS",
    "2026",
    "invictus_winner",
    "Competition",
    "First place"
  ],
  [
    "CodeBuild 1.0",
    "CoBuild",
    "2026",
    "cobuild",
    "Competition",
    "Selected in the top 35 teams"
  ],
  [
    "VibeWright · Oblivion ’26",
    "D’Code NSUT",
    "2026",
    "viberight",
    "Competition",
    "Participation certificate"
  ],
  [
    "Women Who Master · Excellence",
    "Logitech × Aspire For Her",
    "Aug 2026",
    "logitech_excellence",
    "Competition",
    "Certificate of excellence"
  ],
  [
    "Women Who Master · Zonal round",
    "Logitech × Aspire For Her",
    "Aug 2026",
    "logitech_zonal",
    "Competition",
    "Zonal participation"
  ],
  [
    "InfraShift Hackathon",
    "Infrasity",
    "",
    "drive-infrashift",
    "Competition",
    "Team participation"
  ],
  [
    "Vihaan X · Software Track",
    "IEEE DTU",
    "",
    "drive-vihaan",
    "Competition",
    "Team participation"
  ],
  [
    "Adobe University Hackathon",
    "Adobe × Unstop",
    "Aug 2026",
    "adobe",
    "Competition",
    "Participation certificate"
  ],
  [
    "ONEHACK",
    "Hackers Cult × NSUT",
    "2026",
    "invictus_dtu",
    "Competition",
    "Participation certificate"
  ],
  [
    "Master Full Stack Web Development",
    "Coding Blocks",
    "",
    "cb_mern",
    "Course",
    "Course completion"
  ],
  [
    "Master DSA with C++ & System Design",
    "Coding Blocks",
    "",
    "cb_dsa",
    "Course",
    "Course completion"
  ],
  [
    "Python (Basic)",
    "HackerRank",
    "Jul 2026",
    "hackerrank_python",
    "Course",
    "Skill assessment"
  ],
  [
    "Intro to Machine Learning",
    "Kaggle Learn",
    "",
    "kaggle_intro_ml",
    "Course",
    "Course completion"
  ],
  [
    "Intermediate Machine Learning",
    "Kaggle Learn",
    "",
    "kaggle_intermediate_ml",
    "Course",
    "Course completion"
  ]
];
