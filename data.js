/* ═══════════════════════════════════════════════════════════════════════════
   PROJECT DATA — single source of truth, sourced from Vansh's resume.

   Cards render a metrics panel when `metrics` is present and screenshots when
   `images` is present, so real screenshots can be dropped in later without
   touching the renderer.
   ═══════════════════════════════════════════════════════════════════════════ */

const TAG_COLORS = {
  /* AI / agents */
  'LangChain':  'var(--torch-500)',
  'LangMem':    'var(--torch-500)',
  'RAG':        'var(--torch-500)',
  'MCP':        'var(--torch-500)',
  'AutoGen':    'var(--torch-500)',
  'Groq LLM':   'var(--torch-500)',
  'GPT-4o':     'var(--torch-500)',

  /* Languages & backend */
  'Python':     'var(--grass)',
  'FastAPI':    'var(--grass)',
  'Flask':      'var(--grass)',
  'Streamlit':  'var(--grass)',
  'REST API':   'var(--grass)',

  /* Data */
  'ChromaDB':   'var(--lapis)',
  'SQLite':     'var(--lapis)',
  'Notion API': 'var(--lapis)',

  /* Infra */
  'Docker':     'var(--diamond)',
  'AWS EC2':    'var(--diamond)',
  'ngrok':      'var(--diamond)',
};

const projects = [
  {
    title: 'Insurance Claims Copilot',
    tagline: 'LLM agents for end-to-end claims processing',
    tags: ['Python', 'FastAPI', 'LangChain', 'RAG', 'ChromaDB', 'Groq LLM', 'Docker', 'AWS EC2'],
    description:
      'An LLM-powered copilot that unifies policy retrieval, customer context and claim drafting into one system. LangChain agents plus RAG and LangMem replace the manual back-and-forth of reading policies and assembling a claim by hand.',
    metrics: [
      { value: '89.6%', label: 'faster claim processing' },
      { value: '26.5ms', label: 'semantic clause retrieval' },
      { value: '88%',    label: 'draft quality score' },
    ],
    keyFeatures: [
      'Semantic search engine over insurance policies using Google Embeddings and ChromaDB, surfacing the relevant clauses instead of manual document lookup.',
      'Human-in-the-loop approval workflow so no draft reaches a customer unreviewed.',
      'Productionised with Docker, FastAPI, Streamlit and SQLite, deployed to AWS EC2 for reproducible cloud runs.',
    ],
    links: [
      { label: 'GitHub ↗', href: 'https://github.com/VanshTheJudged/Insurance-claim-rag' },
    ],
  },
  {
    title: 'Notion MCP Agent',
    tagline: 'Multi-agent automation over the Notion API',
    tags: ['Python', 'AutoGen', 'MCP', 'GPT-4o', 'Notion API', 'Flask', 'ngrok'],
    description:
      'A RoundRobinGroupChat agent built in Microsoft AutoGen that reads a task, picks its own tools, and carries out multi-step Notion operations — search, create, summarise — inside a bounded reasoning loop.',
    metrics: [
      { value: '≤2',   label: 'LLM turns per operation' },
      { value: '≤12s', label: 'end-to-end page creation' },
      { value: '5',    label: 'turn bounded loop' },
    ],
    keyFeatures: [
      'Bridges the agent to Notion and Time MCP servers via StdioServerParams and mcp_server_tools.',
      'Routes tool calls asynchronously over a stdio HTTP proxy using asyncio.',
      'Exposed as a Flask REST API (/run, /health) tunnelled through ngrok, with optional AWS EC2 deployment.',
    ],
    links: [
      { label: 'GitHub ↗', href: 'https://github.com/VanshTheJudged/Notion-MCP' },
    ],
  },
];
