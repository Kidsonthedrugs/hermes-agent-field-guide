// v4 data — content extracted verbatim from v2/index.html (nothing reworded).
// Only structure is new: sections carry a `tone` so the renderer can vary the texture.
window.GUIDE = {
  meta: {
    kicker: "A FIELD GUIDE / 11 PARTS / OFFICIAL DOCS",
    title1: "HERMES",
    title2: "AGENT",
    versionBadge: "V UNCOMMON",
  },
  lead:
    "New to Hermes? Follow the 6-step install, then stop at the gate before you add anything else. Already running? Paste the prompt below and it configures the rest: the right model, one working bot, a tested routine, and approval limits that hold.",

  sendPrompt:
    "Read https://run-hermes-agent.vercel.app/llms.txt and do exactly what it says. Work one step at a time, show me the real output after each step, and wait for my go-ahead. Do not invent commands, do not change my model settings without asking, and assume I am a beginner on the free tier.",

  sendNotes: ["Works on the free tier", "No account needed", "Stops before anything risky"],

  cta: [
    { label: "New here? Install Hermes", href: "#start", solid: true },
    { label: "Get the 10 prompts", href: "#bots" },
    { label: "Read llms.txt", href: "llms.txt" },
  ],

  stats: [
    { value: "11", label: "Parts" },
    { value: "10", label: "Ready prompts" },
    { value: "7", label: "Field reports" },
    { value: "$0", label: "To start" },
  ],

  parts: [
    { id: "basics", n: "01", nav: "Basics", title: "Basics", desc: "What an agent is and why it is not a chat.", lvl: "Beginner", src: "Hermes Agent docs, Nous Research", tone: "dither" },
    { id: "start", n: "02", nav: "Start", title: "Get started", desc: "Install, set up, and the gate you must pass first.", lvl: "Beginner", src: "hermes-agent.nousresearch.com/docs", tone: "ascii" },
    { id: "how", n: "03", nav: "How", title: "How it works", desc: "Sandboxes, memory, skills, routines, approvals.", lvl: "Core", src: "Hermes Agent docs", tone: "plain" },
    { id: "cost", n: "04", nav: "Cost", title: "What it costs", desc: "The $0 stack, and the one thing that bills.", lvl: "Beginner", src: "Hermes Agent docs, field reports", tone: "grain" },
    { id: "skills", n: "05", nav: "Skills", title: "Skills that pay", desc: "Ten real skills, and the numbers behind them.", lvl: "Core", src: "Hermes Agent docs, community", tone: "plain" },
    { id: "agents", n: "06", nav: "Agents", title: "Subagents or a team", desc: "The four-step ladder, and why one agent wins first.", lvl: "Intermediate", src: "Hermes Agent docs", tone: "plain" },
    { id: "brain", n: "07", nav: "Brain", title: "Build a second brain", desc: "Turn your notes into finished work.", lvl: "Intermediate", src: "Hermes Agent docs, field reports", tone: "dither" },
    { id: "system", n: "08", nav: "System", title: "Run a system", desc: "Harness, loop, graph, autonomy ladder.", lvl: "Advanced", src: "Hermes Agent docs", tone: "plain" },
    { id: "team", n: "09", nav: "Team", title: "A 14 bot team", desc: "One person, four leads, ten helpers.", lvl: "Advanced", src: "Hermes Agent docs, community", tone: "grain" },
    { id: "bots", n: "10", nav: "Bots", title: "10 ready bots", desc: "Copy a prompt, fill the gaps, send.", lvl: "Templates", src: "Hermes Agent docs, community prompts", tone: "plain" },
    { id: "rules", n: "11", nav: "Rules", title: "Write your own", desc: "The rules every good agent prompt shares.", lvl: "Intermediate", src: "Hermes Agent docs, field reports", tone: "ascii" },
    { id: "sources", n: "—", nav: "Sources", title: "Sources", desc: "Official docs, GitHub, and seven field reports.", lvl: "Reference", src: "Read the originals", tone: "plain" },
  ],

  footer: {
    left: "Hermes Agent Field Guide <b>v uncommon</b> · Built from the Hermes Agent docs plus seven field reports",
    links: [
      { label: "Back to top ↑", href: "#top" },
      { label: "llms.txt", href: "llms.txt" },
      { label: "Official docs", href: "https://hermes-agent.nousresearch.com/docs" },
      { label: "GitHub", href: "https://github.com/NousResearch/hermes-agent" },
    ],
  },
};

// Section bodies live in bodies.js as verbatim HTML (h3/h4/p/ul/table/pre/div blocks),
// rendered inside the new shell. Kept separate so a copy edit never touches the design.
