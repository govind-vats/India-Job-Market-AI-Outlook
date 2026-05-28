import { useState, useMemo, useRef, useEffect, useCallback } from "react";
import * as d3 from "d3";

// ═══════════════════════════════════════════════════════════════════
// INDIA WORKFORCE DATA — 56 Occupations, ~630M Workers
// Sources: PLFS 2023-24 (MoSPI), NASSCOM FY2024, ILO India 2024,
//          India Economic Survey 2024-25, World Bank India 2025
// em = employment in millions | ai = AI exposure 0–10 | inc = ₹/mo
// gr = 5-yr projected growth % | edu = education level (1-5)
// ═══════════════════════════════════════════════════════════════════
const JOBS = [
  // ── AGRICULTURE (280M) ──────────────────────────────────────────
  { id:1,  n:"Farmers & Cultivators",    s:"Agriculture",           em:120, ai:2,  inc:8000,   gr:-2,  edu:1, desc:"120M smallholder and subsistence farmers. Precision farming AI is emerging but displacement remains minimal. Physical fieldwork, tacit knowledge, and land fragmentation create a strong AI barrier." },
  { id:2,  n:"Agricultural Labourers",   s:"Agriculture",           em:100, ai:2,  inc:6000,   gr:-3,  edu:1, desc:"100M landless workers doing seasonal manual farm labour. Informal, cash-based, and highly mobile. AI penetration is negligible. Long-run risk is from mechanisation, not AI." },
  { id:3,  n:"Livestock & Fisheries",    s:"Agriculture",           em:30,  ai:2,  inc:7000,   gr:1,   edu:1, desc:"Animal husbandry, dairy cooperatives, inland fisheries. Tactile, relational work. AI assists in disease detection but physical care remains human." },
  { id:4,  n:"Forestry & Plantation",    s:"Agriculture",           em:10,  ai:2,  inc:7500,   gr:-1,  edu:1, desc:"Tea, coffee, rubber plantation workers and forest produce collectors. Physical and location-bound. Low digitisation baseline limits AI entry." },
  { id:5,  n:"Agri-Tech Operators",      s:"Agriculture",           em:20,  ai:4,  inc:14000,  gr:12,  edu:2, desc:"Drone operators, soil sensor technicians, FPO digitisation staff, precision irrigation. Fast-growing but nascent. AI tools are workflow enablers, not replacers, here." },
  // ── CONSTRUCTION (75M) ──────────────────────────────────────────
  { id:6,  n:"Construction Labourers",   s:"Construction",          em:50,  ai:1,  inc:12000,  gr:5,   edu:1, desc:"Bricklayers, masons, painters, scaffolders. Unstructured physical environments are the hardest space for AI/robotics to enter. PM infrastructure pipeline sustains demand through 2030." },
  { id:7,  n:"Electricians & Plumbers",  s:"Construction",          em:10,  ai:2,  inc:15000,  gr:6,   edu:2, desc:"Skilled trades with strong demand from housing, commercial, and data-centre construction. Physical dexterity + problem-solving make AI displacement impractical." },
  { id:8,  n:"Site Supervisors",         s:"Construction",          em:9,   ai:3,  inc:22000,  gr:3,   edu:2, desc:"On-site construction management and quality control. AI project-scheduling tools assist but human judgment, site authority, and contextual decision-making remain essential." },
  { id:9,  n:"Civil Engineers",          s:"Construction",          em:6,   ai:5,  inc:55000,  gr:4,   edu:4, desc:"Infrastructure design and project management. Generative AI for structural design, cost estimation, and compliance review is advancing fast — especially at the junior level." },
  // ── MANUFACTURING (65M) ─────────────────────────────────────────
  { id:10, n:"Textile & Garment Workers",s:"Manufacturing",         em:12,  ai:4,  inc:10000,  gr:-1,  edu:1, desc:"India's second-largest employer post-agriculture. Automated looms are displacing low-skill weaving; AI-driven fabric inspection is replacing visual quality checks." },
  { id:11, n:"Machine Operators",        s:"Manufacturing",         em:10,  ai:4,  inc:14000,  gr:2,   edu:2, desc:"Auto, engineering, and capital goods machine operators. Industry 4.0 automation creating gradual displacement; PLI manufacturing growth partially offsets losses." },
  { id:12, n:"Food Processing Workers",  s:"Manufacturing",         em:8,   ai:3,  inc:11000,  gr:4,   edu:1, desc:"FMCG and packaged food factories. Some automation in packaging and sorting but sensory inspection and line flexibility still require human workers." },
  { id:13, n:"Chemical & Pharma Workers",s:"Manufacturing",         em:5,   ai:4,  inc:20000,  gr:5,   edu:3, desc:"Pharma manufacturing is AI-assisted in R&D but shop-floor batch work is regulated and human-supervised. India's API dominance sustains sector growth." },
  { id:14, n:"Electronics Assembly",     s:"Manufacturing",         em:8,   ai:5,  inc:13000,  gr:9,   edu:2, desc:"PLI-scheme-driven mobile phone and electronics assembly. Growing fast but medium-term automation risk as volume scales. Apple and Samsung suppliers moving to semi-automated lines." },
  { id:15, n:"Craft & Artisanal Workers",s:"Manufacturing",         em:12,  ai:2,  inc:9000,   gr:-2,  edu:1, desc:"Handlooms, handicrafts, pottery, leather goods. Artisanal uniqueness and GI tags create an AI barrier for premium markets; but demand stagnation is the structural concern." },
  { id:16, n:"Mining Workers",           s:"Manufacturing",         em:5,   ai:3,  inc:16000,  gr:1,   edu:1, desc:"Coal, iron ore, mineral extraction. Autonomous drilling and haulage equipment is emerging in large mines (CIL, NMDC) but rural small mines remain manual." },
  { id:17, n:"Printing & Packaging",     s:"Manufacturing",         em:5,   ai:5,  inc:12000,  gr:-2,  edu:2, desc:"Print media in structural decline as digital takes share. AI-generated content directly reduces demand for print production work. Packaging automation growing." },
  // ── TRADE & COMMERCE (55M) ──────────────────────────────────────
  { id:18, n:"Street Vendors & Hawkers", s:"Trade & Commerce",      em:15,  ai:2,  inc:9000,   gr:1,   edu:1, desc:"~30M estimated informal street vendors. Hyper-local, cash-informal, relationship-driven. Physical presence is the product. AI cannot replicate the neighbourhood kirana dynamic." },
  { id:19, n:"Retail Shop Workers",      s:"Trade & Commerce",      em:22,  ai:4,  inc:13000,  gr:2,   edu:2, desc:"Kirana stores and organised retail employees. Self-checkout, AI demand forecasting, and WhatsApp commerce are shifting but not eliminating this category." },
  { id:20, n:"Wholesale & Distribution", s:"Trade & Commerce",      em:10,  ai:5,  inc:20000,  gr:1,   edu:2, desc:"B2B distribution agents, stockists, and channel intermediaries. AI inventory optimisation and direct D2C channels are gradually compressing this layer." },
  { id:21, n:"E-commerce Workers",       s:"Trade & Commerce",      em:8,   ai:5,  inc:18000,  gr:18,  edu:2, desc:"Flipkart, Amazon, Meesho operations, seller support, and quick commerce fulfilment. Platform-managed at scale — growing fast but AI determines routing, pricing, and matching." },
  // ── TRANSPORT & LOGISTICS (31M) ─────────────────────────────────
  { id:22, n:"Truck & Bus Drivers",      s:"Transport & Logistics", em:10,  ai:3,  inc:18000,  gr:-1,  edu:1, desc:"5M+ commercial vehicles on India's roads. Autonomous driving is 10+ years away for Indian road conditions. ADAS adoption is the nearer-term disruption vector." },
  { id:23, n:"Taxi & Auto Drivers",      s:"Transport & Logistics", em:7,   ai:3,  inc:16000,  gr:-3,  edu:1, desc:"Urban mobility workers including app-cab partners (Ola, Uber). Algorithm-managed already; EV fleet and ride pooling reducing per-driver income. Full autonomy distant." },
  { id:24, n:"Gig Delivery Workers",     s:"Transport & Logistics", em:9,   ai:4,  inc:15000,  gr:15,  edu:1, desc:"Swiggy, Zomato, Blinkit, Amazon, Dunzo delivery partners. Entirely algorithm-managed. Growing sector but drone delivery is a real medium-term displacement risk." },
  { id:25, n:"Warehousing & Logistics",  s:"Transport & Logistics", em:5,   ai:5,  inc:18000,  gr:10,  edu:2, desc:"Fulfilment centre pickers, sortation, and supply chain coordinators. Automated conveyor and cobotic systems are deployed at Amazon, Delhivery, and Maersk warehouses in India." },
  // ── IT & DIGITAL (8M) ───────────────────────────────────────────
  { id:26, n:"Software Developers",      s:"IT & Digital",          em:3,   ai:9,  inc:80000,  gr:2,   edu:4, desc:"~5.4M IT sector workers (NASSCOM); developer subset ~3M. AI coding copilots (Copilot, Cursor, Gemini) reducing junior developer demand sharply. TCS, Infosys, Wipro cut 60K+ net FY2025." },
  { id:27, n:"IT Support & Sysadmin",    s:"IT & Digital",          em:2,   ai:7,  inc:38000,  gr:-2,  edu:3, desc:"L1/L2 helpdesk and sysadmin roles. AI agent-based ticket resolution (ServiceNow AI, Freshworks Freddy) replacing first-line support rapidly. Specialist infrastructure roles are safer." },
  { id:28, n:"Data Scientists & Analysts",s:"IT & Digital",         em:0.5, ai:8,  inc:95000,  gr:18,  edu:4, desc:"Strong hiring demand but AutoML platforms (Google AutoML, H2O) automate routine analysis work. Senior DS roles with business ownership remain high value; junior roles are eroding." },
  { id:29, n:"Cybersecurity Professionals",s:"IT & Digital",        em:0.3, ai:6,  inc:100000, gr:25,  edu:4, desc:"Supply-demand gap is extreme — India needs 1M security professionals by 2025 (NASSCOM). AI assists threat detection but human judgment is non-negotiable for response and governance." },
  { id:30, n:"AI & ML Engineers",        s:"IT & Digital",          em:0.2, ai:5,  inc:130000, gr:40,  edu:4, desc:"Building the tools that will displace other professions. High demand, highest pay in the sector. Meta-exposure: as AI becomes more capable, fewer ML engineers may be needed to build it." },
  { id:31, n:"Digital Marketing",        s:"IT & Digital",          em:2,   ai:8,  inc:30000,  gr:10,  edu:3, desc:"SEO specialists, paid ads managers, social media analysts, content strategists. GenAI tools (ChatGPT, Midjourney, Jasper) directly performing content creation tasks. Role is shifting to prompt and strategy." },
  // ── BPO / ITES (4.5M) ───────────────────────────────────────────
  { id:32, n:"BPO Customer Support",     s:"BPO / ITES",            em:2.5, ai:9,  inc:22000,  gr:-8,  edu:3, desc:"India's ~1.5M BPO voice and chat agents are in rapid transition. AI chatbots (NICE, Genesys, proprietary LLMs) handling 60%+ of Tier-1 queries. The Economic Survey 2025 explicitly flags BPO contraction ahead." },
  { id:33, n:"Data Entry Operators",     s:"BPO / ITES",            em:1.5, ai:10, inc:14000,  gr:-15, edu:2, desc:"Highest AI displacement score in India's workforce. OCR, RPA (UiPath, Automation Anywhere), and GenAI document processing eliminate this role category systematically. Already declining sharply." },
  { id:34, n:"KPO & Research Analysts",  s:"BPO / ITES",            em:0.5, ai:8,  inc:38000,  gr:-5,  edu:4, desc:"High-value BPO: legal research, financial analysis, market intelligence. LLMs (Claude, GPT-4) can now perform most junior KPO research tasks. Senior domain expertise with client relationships remains safer." },
  // ── BANKING & FINANCE (8M) ──────────────────────────────────────
  { id:35, n:"Bank Officers & Clerks",   s:"Banking & Finance",     em:4,   ai:7,  inc:36000,  gr:-3,  edu:3, desc:"PSU bank headcounts declining. Net banking, UPI, and AI credit scoring (credit underwriting bots) dramatically reduce branch transaction volumes. Recruitment freeze across major PSU banks since 2023." },
  { id:36, n:"Insurance Agents",         s:"Banking & Finance",     em:2,   ai:6,  inc:22000,  gr:-2,  edu:2, desc:"LIC's 1.3M agent network under structural pressure from Insurtech platforms (Policybazaar, Digit) and direct digital channels. Relationship sales for complex products remains human." },
  { id:37, n:"Accountants & Auditors",   s:"Banking & Finance",     em:2,   ai:8,  inc:42000,  gr:-2,  edu:4, desc:"GST automation, AI-driven reconciliation (Zoho, Tally AI, ClearTax), and tax filing software displacing routine accounting. Big4 firms deploying AI for audit sampling and compliance review." },
  // ── EDUCATION (20M) ─────────────────────────────────────────────
  { id:38, n:"School Teachers",          s:"Education",             em:12,  ai:4,  inc:26000,  gr:2,   edu:3, desc:"12M teachers across 1.4M schools. AI tutoring (Khan Academy, BYJU's AI) assists personalisation but human mentorship, classroom management, and socioemotional development remain central." },
  { id:39, n:"Higher Education Faculty", s:"Education",             em:3,   ai:4,  inc:58000,  gr:1,   edu:5, desc:"College and university professors. AI assists research synthesis and grading but original research, academic discourse, and mentorship remain irreducibly human. Tenure structures protect roles." },
  { id:40, n:"Private Tutors & EdTech",  s:"Education",             em:5,   ai:6,  inc:22000,  gr:8,   edu:3, desc:"Coaching centres, online tutors, and EdTech instructors. AI tutors (Khanmigo, Sana) create real competition for standardised subject tutoring. Competitive exam prep coaching still human-dominant." },
  // ── HEALTHCARE (8M) ─────────────────────────────────────────────
  { id:41, n:"Doctors & Specialists",    s:"Healthcare",            em:1.5, ai:4,  inc:85000,  gr:9,   edu:5, desc:"~1M registered doctors, severe undersupply (1:854 doctor-patient ratio). AI diagnostic tools in radiology, pathology, dermatology accelerating fast. Clinical judgment and accountability remain human." },
  { id:42, n:"Nurses & Paramedics",      s:"Healthcare",            em:4,   ai:3,  inc:20000,  gr:7,   edu:3, desc:"Critical national shortage of nurses and paramedics. Physical patient care, emotional support, and procedural assistance are deeply human tasks. Strong demand growth projected through 2030." },
  { id:43, n:"Pharmacists & Lab Techs",  s:"Healthcare",            em:2.5, ai:5,  inc:24000,  gr:5,   edu:3, desc:"AI drug-interaction checking and automated dispensing systems are advancing in large hospital pharmacies. Lab automation for routine diagnostics growing; complex pathology remains human." },
  // ── GOVERNMENT (15M) ────────────────────────────────────────────
  { id:44, n:"Government Admin & Clerks",s:"Government",            em:8,   ai:7,  inc:32000,  gr:-3,  edu:3, desc:"~8M government administrative staff. DigiLocker, e-governance (UMANG, eSeva), and AI document processing are structurally reducing the need for manual filing, data entry, and routine approvals." },
  { id:45, n:"Police & Defence",         s:"Government",            em:4,   ai:2,  inc:34000,  gr:1,   edu:2, desc:"Law enforcement, paramilitary, and armed forces. Physical presence, authority, and situational discretion. AI aids surveillance analysis and logistics but deployment decisions require human command." },
  { id:46, n:"Social & Welfare Workers", s:"Government",            em:3,   ai:3,  inc:22000,  gr:3,   edu:3, desc:"ASHA workers, Anganwadi workers, social welfare field staff. Community trust, local relationships, and beneficiary identification in informal settings are resistant to AI substitution." },
  // ── HOSPITALITY (20M) ───────────────────────────────────────────
  { id:47, n:"Hotel & Restaurant Staff", s:"Hospitality",           em:12,  ai:3,  inc:14000,  gr:6,   edu:1, desc:"Front desk, housekeeping, and table service. Human warmth is the product differentiation in Indian hospitality. Limited AI displacement outside robotic cleaners in high-end hotels." },
  { id:48, n:"Cooks & Kitchen Workers",  s:"Hospitality",           em:8,   ai:3,  inc:12000,  gr:4,   edu:1, desc:"Cloud kitchen growth is the major structural shift. Recipe AI and automated fryers exist but skilled cooking and kitchen management at most India price points remain human." },
  // ── PERSONAL SERVICES (29M) ─────────────────────────────────────
  { id:49, n:"Domestic Workers",         s:"Personal Services",     em:20,  ai:1,  inc:8000,   gr:1,   edu:1, desc:"20M+ domestic workers (largely undercounted in PLFS). Household cleaning, cooking, childcare, eldercare. Physical presence, trust, and relational familiarity create a decisive AI barrier." },
  { id:50, n:"Security Guards",          s:"Personal Services",     em:9,   ai:2,  inc:12500,  gr:3,   edu:1, desc:"9M security personnel across residential, commercial, and industrial properties. AI surveillance cameras supplement but rarely replace physical guarding in India's security-conscious culture." },
  // ── PROFESSIONAL SERVICES (10M) ─────────────────────────────────
  { id:51, n:"Legal Professionals",      s:"Professional Services", em:1.5, ai:6,  inc:50000,  gr:3,   edu:5, desc:"1.7M enrolled advocates. AI for legal research (ROSS Intelligence equivalent tools), contract drafting, and compliance review is threatening junior legal roles. Senior litigation and advisory remain safer." },
  { id:52, n:"Content Creators & Writers",s:"Professional Services",em:2,   ai:8,  inc:28000,  gr:15,  edu:3, desc:"Journalists, copywriters, social media managers, scriptwriters. GenAI directly competes for content production. The differentiator is shifting to editorial judgment, source access, and brand voice — not text generation." },
  { id:53, n:"HR & Management",          s:"Professional Services", em:2,   ai:6,  inc:48000,  gr:2,   edu:4, desc:"Hiring, payroll, L&D and operations management. AI screening (HireQuotient, Keka AI) and payroll automation reducing HR admin headcount. Strategic HRBP and org design roles are growing." },
  { id:54, n:"Real Estate Agents",       s:"Professional Services", em:2,   ai:5,  inc:32000,  gr:4,   edu:2, desc:"AI property valuation (MagicBricks AI, PropTech tools) and virtual tours exist but relationship-based, trust-intensive real estate transactions in India still favour human agents." },
  { id:55, n:"Architects & Designers",  s:"Professional Services",  em:0.5, ai:5,  inc:55000,  gr:5,   edu:4, desc:"AI-generated architectural designs (Midjourney, Stable Diffusion, Spacemaker) are entering the workflow. Creative direction, client relationships, and regulatory navigation remain human functions." },
  { id:56, n:"Social Workers & NGO",     s:"Professional Services", em:2,   ai:2,  inc:18000,  gr:3,   edu:3, desc:"Community organising, field outreach, beneficiary counselling. Human empathy, trust-building, and contextual navigation of informal India are the core function — AI cannot replicate them." },
];

// ── Sector Visual Identity ────────────────────────────────────────
const SECTOR_HUE = {
  "Agriculture":           "#3d8b5c",
  "Construction":          "#9c7c58",
  "Manufacturing":         "#8573b8",
  "Trade & Commerce":      "#d4956a",
  "Transport & Logistics": "#5b8dbe",
  "IT & Digital":          "#00b4d8",
  "BPO / ITES":            "#e07b54",
  "Banking & Finance":     "#45b7a8",
  "Education":             "#c4a835",
  "Healthcare":            "#6dbf72",
  "Government":            "#7a8ecc",
  "Hospitality":           "#b87856",
  "Personal Services":     "#999999",
  "Professional Services": "#c080d0",
};

// ── Color Scale Functions ─────────────────────────────────────────
const aiColor = d3.scaleLinear()
  .domain([0, 2, 4, 6, 8, 10])
  .range(["#1a6b40", "#52b788", "#f5c518", "#f4a261", "#e05540", "#b01020"])
  .clamp(true);

const growthColor = (v) => {
  if (v >= 15) return "#0d5c36";
  if (v >= 8)  return "#27996b";
  if (v >= 2)  return "#72c48c";
  if (v >= -1) return "#b0ddb8";
  if (v >= -5) return "#f4a261";
  return "#c0392b";
};

const incomeColor = d3.scaleLinear()
  .domain([6000, 16000, 40000, 130000])
  .range(["#1a2640", "#2e5da8", "#60aad9", "#e8f4fb"])
  .clamp(true);

const EDU_LABEL = ["", "No formal edu.", "Secondary (10th/12th)", "Graduate (UG)", "Post-Graduate", "Professional Degree"];
const EDU_COLOR = ["", "#4a2600", "#8b5a00", "#c27a20", "#e0a848", "#f5d070"];

const getColor = (job, mode) => {
  if (mode === "ai")     return aiColor(job.ai);
  if (mode === "growth") return growthColor(job.gr);
  if (mode === "income") return incomeColor(job.inc);
  if (mode === "edu")    return EDU_COLOR[job.edu] || "#aaa";
  return SECTOR_HUE[job.s] || "#555";
};

const fmtIncome = (v) => v >= 100000 ? `₹${(v/100000).toFixed(1)}L` : `₹${(v/1000).toFixed(0)}K`;
const fmtEm = (v) => v >= 1 ? `${v}M` : `${(v * 10).toFixed(0)}L`;

// ── Computed Summary Stats ────────────────────────────────────────
const totalEm    = JOBS.reduce((s, j) => s + j.em, 0);
const highRiskEm = JOBS.filter(j => j.ai >= 7).reduce((s, j) => s + j.em, 0);
const avgAI      = (JOBS.reduce((s, j) => s + j.ai * j.em, 0) / totalEm).toFixed(1);
const topRiskJob = [...JOBS].sort((a, b) => b.ai - a.ai)[0];
const fastGrowth = [...JOBS].sort((a, b) => b.gr - a.gr)[0];

// ═══════════════════════════════════════════════════════════════════
// COMPONENT
// ═══════════════════════════════════════════════════════════════════
export default function App() {
  const containerRef = useRef(null);
  const [size, setSize]           = useState({ w: 900, h: 580 });
  const [colorMode, setColorMode] = useState("ai");
  const [hovered, setHovered]     = useState(null);
  const [mouse, setMouse]         = useState({ x: 0, y: 0 });

  useEffect(() => {
    // Inject fonts
    const link = document.createElement("link");
    link.rel = "stylesheet";
    link.href = "https://fonts.googleapis.com/css2?family=Sora:wght@300;400;600;700&family=JetBrains+Mono:wght@400;600&display=swap";
    document.head.appendChild(link);

    // Responsive sizing
    const obs = new ResizeObserver(entries => {
      const w = entries[0].contentRect.width;
      if (w > 50) setSize({ w, h: Math.max(Math.round(w * 0.62), 420) });
    });
    if (containerRef.current) obs.observe(containerRef.current);
    return () => obs.disconnect();
  }, []);

  // ── Build treemap layout ───────────────────────────────────────
  const treemap = useMemo(() => {
    const grouped = d3.group(JOBS, d => d.s);
    const hier = d3.hierarchy({
      name: "root",
      children: Array.from(grouped, ([sector, items]) => ({
        name: sector,
        children: items,
      })),
    })
      .sum(d => d.em || 0)
      .sort((a, b) => b.value - a.value);

    d3.treemap()
      .size([size.w, size.h])
      .paddingOuter(5)
      .paddingTop(20)
      .paddingInner(2)
      .round(true)(hier);

    return hier;
  }, [size]);

  const handleMouseMove = useCallback((e) => {
    setMouse({ x: e.clientX, y: e.clientY });
  }, []);

  // ── Tooltip positioning ────────────────────────────────────────
  const tooltipStyle = useMemo(() => {
    const W = typeof window !== "undefined" ? window.innerWidth : 1200;
    const H = typeof window !== "undefined" ? window.innerHeight : 800;
    const TW = 308, TH = 320;
    let left = mouse.x + 18;
    let top  = mouse.y - 24;
    if (left + TW > W - 8) left = mouse.x - TW - 14;
    if (top + TH > H - 8)  top  = mouse.y - TH - 8;
    if (top < 8)            top  = 8;
    return { left, top };
  }, [mouse]);

  // ── Leaf text helpers ──────────────────────────────────────────
  const fitText = (name, maxW) => {
    const chars = Math.floor((maxW - 8) / 6.5);
    return name.length <= chars ? name : name.slice(0, chars - 1) + "…";
  };

  const COLOR_MODES = [
    { id: "ai",     label: "AI Exposure" },
    { id: "growth", label: "Job Growth" },
    { id: "income", label: "Monthly Income" },
    { id: "edu",    label: "Education Level" },
    { id: "sector", label: "Sector" },
  ];

  const LEGENDS = {
    ai: [
      { range: "0 – 2",  color: "#1a6b40", label: "Very Low" },
      { range: "3 – 4",  color: "#52b788", label: "Low" },
      { range: "5 – 6",  color: "#f4a261", label: "Moderate" },
      { range: "7 – 8",  color: "#e05540", label: "High" },
      { range: "9 – 10", color: "#b01020", label: "Critical" },
    ],
    growth: [
      { range: "15%+",       color: "#0d5c36", label: "Fast growth" },
      { range: "8 – 15%",    color: "#27996b", label: "Strong" },
      { range: "2 – 8%",     color: "#72c48c", label: "Stable" },
      { range: "−1 to 2%",   color: "#b0ddb8", label: "Flat" },
      { range: "−5 to −1%",  color: "#f4a261", label: "Declining" },
      { range: "< −5%",      color: "#c0392b", label: "Contracting" },
    ],
    income: [
      { range: "< ₹10K",      color: "#1a2640", label: "Very low" },
      { range: "₹10 – 20K",   color: "#2e5da8", label: "Low" },
      { range: "₹20 – 45K",   color: "#60aad9", label: "Medium" },
      { range: "₹45K+",       color: "#e8f4fb", label: "High" },
    ],
    edu: [
      { range: "No formal",          color: EDU_COLOR[1], label: "" },
      { range: "Secondary",          color: EDU_COLOR[2], label: "" },
      { range: "Graduate",           color: EDU_COLOR[3], label: "" },
      { range: "Post-Graduate",      color: EDU_COLOR[4], label: "" },
      { range: "Professional Degree",color: EDU_COLOR[5], label: "" },
    ],
    sector: Object.entries(SECTOR_HUE).map(([k, v]) => ({ range: k, color: v, label: "" })),
  };

  // ── Inline styles (avoids Tailwind dependency) ──────────────────
  const S = {
    root: {
      background: "#06060f",
      minHeight: "100vh",
      fontFamily: "'Sora', 'Outfit', system-ui, sans-serif",
      color: "#dde0e8",
      paddingBottom: 48,
    },
    header: {
      padding: "24px 24px 0",
      borderBottom: "1px solid #141428",
    },
    eyebrow: {
      fontSize: 10,
      letterSpacing: 3,
      color: "#FF9933",
      fontWeight: 700,
      textTransform: "uppercase",
      marginBottom: 6,
    },
    h1: {
      fontSize: "clamp(18px, 2.8vw, 30px)",
      fontWeight: 700,
      margin: "0 0 8px",
      color: "#ffffff",
      lineHeight: 1.2,
    },
    subtitle: {
      fontSize: 12,
      color: "#666",
      margin: "0 0 18px",
      lineHeight: 1.7,
      maxWidth: 560,
    },
    statsRow: {
      display: "flex",
      gap: 10,
      flexWrap: "wrap",
      marginBottom: 18,
    },
    statCard: {
      background: "#0d0d22",
      border: "1px solid #1a1a30",
      borderRadius: 8,
      padding: "10px 14px",
      minWidth: 108,
    },
    statLabel: { fontSize: 9, color: "#505060", textTransform: "uppercase", letterSpacing: 1.5, marginBottom: 4 },
    statVal:   { fontSize: 22, fontWeight: 700, color: "#FF9933", lineHeight: 1, fontFamily: "'JetBrains Mono', monospace" },
    statSub:   { fontSize: 9, color: "#444", marginTop: 3 },
    modeRow: {
      display: "flex",
      gap: 6,
      flexWrap: "wrap",
      alignItems: "center",
      paddingBottom: 16,
    },
    modeLabel: { fontSize: 9, color: "#444", textTransform: "uppercase", letterSpacing: 2, marginRight: 4 },
    treemapWrap: { padding: "16px 24px 0" },
    legendRow: {
      display: "flex",
      gap: 10,
      flexWrap: "wrap",
      alignItems: "center",
      padding: "12px 24px 0",
    },
    legendLabel: { fontSize: 9, color: "#444", textTransform: "uppercase", letterSpacing: 2 },
    legendItem: { display: "flex", alignItems: "center", gap: 5 },
    legendSwatch: { width: 13, height: 13, borderRadius: 3, flexShrink: 0 },
    legendText: { fontSize: 9.5, color: "#888", whiteSpace: "nowrap" },
    footer: {
      padding: "18px 24px 0",
      borderTop: "1px solid #0d0d20",
      marginTop: 20,
    },
    footerText: { fontSize: 10, color: "#383848", lineHeight: 1.75, margin: 0 },
    tooltipWrap: {
      position: "fixed",
      width: 308,
      background: "#0b0b1e",
      border: "1px solid #1a1a30",
      borderRadius: 10,
      padding: "14px 16px",
      zIndex: 9999,
      boxShadow: "0 12px 40px rgba(0,0,0,0.7)",
      pointerEvents: "none",
    },
    ttSector: { fontSize: 9, letterSpacing: 2, textTransform: "uppercase", marginBottom: 6, fontWeight: 700 },
    ttName:   { fontSize: 16, fontWeight: 700, color: "#fff", marginBottom: 12, lineHeight: 1.3 },
    ttGrid:   { display: "grid", gridTemplateColumns: "1fr 1fr", gap: "8px 14px", marginBottom: 12 },
    ttMetricLabel: { fontSize: 8.5, color: "#444", textTransform: "uppercase", letterSpacing: 1.5, marginBottom: 2 },
    ttMetricVal:   { fontSize: 12.5, fontWeight: 600, fontFamily: "'JetBrains Mono', monospace" },
    ttDesc: { fontSize: 10.5, color: "#666", lineHeight: 1.8, borderTop: "1px solid #151525", paddingTop: 10 },
    aiBar: { display: "flex", gap: 2, marginTop: 6 },
    aiPip: (filled, color) => ({
      width: 18, height: 5, borderRadius: 2,
      background: filled ? color : "#1a1a30",
    }),
  };

  return (
    <div style={S.root} onMouseMove={handleMouseMove}>
      {/* ── HEADER ─────────────────────────────────────────────── */}
      <div style={S.header}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: 16 }}>
          <div style={{ flex: 1, minWidth: 260 }}>
            <div style={S.eyebrow}>India Workforce · PLFS 2023–24</div>
            <h1 style={S.h1}>AI Exposure Across India's Job Market</h1>
            <p style={S.subtitle}>
              {Math.round(totalEm)}M workers · 56 occupation categories · 14 sectors.
              Block size = total employment. Inspired by Andrej Karpathy's US job market visualiser.
              Colour = Digital AI exposure score (0–10).
            </p>
          </div>
          {/* STAT CARDS */}
          <div style={S.statsRow}>
            {[
              { label: "Total Workforce", val: `${Math.round(totalEm)}M`, sub: "India FY2024" },
              { label: "High AI Risk (7+)",val: `${Math.round(highRiskEm)}M`, sub: `${((highRiskEm/totalEm)*100).toFixed(1)}% of workforce` },
              { label: "Avg AI Score",    val: `${avgAI}/10`, sub: "vs 5.3 USA" },
              { label: "Fastest Growing", val: `+${fastGrowth.gr}%`, sub: fastGrowth.n },
            ].map(stat => (
              <div key={stat.label} style={S.statCard}>
                <div style={S.statLabel}>{stat.label}</div>
                <div style={S.statVal}>{stat.val}</div>
                <div style={S.statSub}>{stat.sub}</div>
              </div>
            ))}
          </div>
        </div>

        {/* COLOR MODE BUTTONS */}
        <div style={S.modeRow}>
          <span style={S.modeLabel}>Colour by:</span>
          {COLOR_MODES.map(m => {
            const active = colorMode === m.id;
            return (
              <button key={m.id} onClick={() => setColorMode(m.id)} style={{
                background: active ? "#FF9933" : "#0d0d22",
                border: `1px solid ${active ? "#FF9933" : "#1a1a30"}`,
                color: active ? "#000" : "#777",
                borderRadius: 20,
                padding: "5px 13px",
                fontSize: 10.5,
                fontWeight: active ? 700 : 400,
                cursor: "pointer",
                letterSpacing: 0.4,
                transition: "all 0.18s",
                fontFamily: "'Sora', system-ui, sans-serif",
              }}>
                {m.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* ── TREEMAP ────────────────────────────────────────────── */}
      <div style={S.treemapWrap}>
        <div ref={containerRef} style={{ position: "relative" }}>
          <svg
            width={size.w}
            height={size.h}
            style={{ display: "block", borderRadius: 6, overflow: "hidden", background: "#08081a" }}
          >
            {treemap.children?.map(sector => {
              const sw = sector.x1 - sector.x0;
              const sh = sector.y1 - sector.y0;
              const hue = SECTOR_HUE[sector.data.name] || "#555";
              return (
                <g key={sector.data.name}>
                  {/* Sector background */}
                  <rect
                    x={sector.x0} y={sector.y0}
                    width={sw} height={sh}
                    fill={hue} fillOpacity={0.06} rx={3}
                  />
                  {/* Sector header label */}
                  {sw > 55 && (
                    <text
                      x={sector.x0 + 5} y={sector.y0 + 13}
                      fill={hue} fillOpacity={0.85}
                      fontSize={Math.min(9.5, sw / 9)}
                      fontWeight={700}
                      fontFamily="'Sora', system-ui"
                      letterSpacing={1.2}
                      style={{ textTransform: "uppercase", pointerEvents: "none" }}
                    >
                      {sector.data.name.toUpperCase()}
                    </text>
                  )}

                  {/* Leaf job tiles */}
                  {sector.leaves().map(node => {
                    const w = node.x1 - node.x0;
                    const h = node.y1 - node.y0;
                    const color = getColor(node.data, colorMode);
                    const isHov = hovered?.id === node.data.id;
                    const showLabel = w > 52 && h > 28;
                    const showStats = w > 52 && h > 45;
                    const showScore = w > 52 && h > 62 && colorMode === "ai";

                    return (
                      <g
                        key={node.data.id}
                        onMouseEnter={() => setHovered(node.data)}
                        onMouseLeave={() => setHovered(null)}
                        style={{ cursor: "pointer" }}
                      >
                        <rect
                          x={node.x0 + 1} y={node.y0 + 1}
                          width={Math.max(0, w - 2)} height={Math.max(0, h - 2)}
                          fill={color}
                          fillOpacity={isHov ? 1 : 0.88}
                          stroke={isHov ? "#fff" : "rgba(8,8,26,0.7)"}
                          strokeWidth={isHov ? 1.5 : 0.6}
                          rx={2}
                          style={{ transition: "fill-opacity 0.12s, stroke 0.12s" }}
                        />
                        {showLabel && (
                          <text
                            x={node.x0 + w / 2}
                            y={node.y0 + (showStats ? h / 2 - 8 : h / 2)}
                            textAnchor="middle" dominantBaseline="middle"
                            fill="#fff" fillOpacity={0.95}
                            fontSize={Math.min(10.5, w / 8.5, h / 3.2)}
                            fontWeight={600}
                            fontFamily="'Sora', system-ui"
                            style={{ pointerEvents: "none", filter: "drop-shadow(0 1px 2px rgba(0,0,0,0.9))" }}
                          >
                            {fitText(node.data.n, w)}
                          </text>
                        )}
                        {showStats && (
                          <text
                            x={node.x0 + w / 2} y={node.y0 + h / 2 + 9}
                            textAnchor="middle" dominantBaseline="middle"
                            fill="rgba(255,255,255,0.65)"
                            fontSize={Math.min(8.5, w / 10)}
                            fontFamily="'JetBrains Mono', monospace"
                            style={{ pointerEvents: "none" }}
                          >
                            {fmtEm(node.data.em)} workers
                          </text>
                        )}
                        {showScore && (
                          <text
                            x={node.x0 + w / 2} y={node.y0 + h / 2 + 24}
                            textAnchor="middle" dominantBaseline="middle"
                            fill="rgba(255,255,255,0.5)"
                            fontSize={Math.min(8, w / 11)}
                            fontFamily="'JetBrains Mono', monospace"
                            fontWeight={600}
                            style={{ pointerEvents: "none" }}
                          >
                            AI {node.data.ai}/10
                          </text>
                        )}
                      </g>
                    );
                  })}
                </g>
              );
            })}
          </svg>
        </div>
      </div>

      {/* ── LEGEND ─────────────────────────────────────────────── */}
      {LEGENDS[colorMode] && (
        <div style={S.legendRow}>
          <span style={S.legendLabel}>
            {colorMode === "ai"     ? "AI Exposure Score" :
             colorMode === "growth" ? "5-yr Job Growth" :
             colorMode === "income" ? "Median Monthly Income" :
             colorMode === "edu"    ? "Min. Education Required" :
             "Sector"}
          </span>
          {LEGENDS[colorMode].map(item => (
            <div key={item.range} style={S.legendItem}>
              <div style={{ ...S.legendSwatch, background: item.color }} />
              <span style={S.legendText}>
                {item.range}{item.label ? ` (${item.label})` : ""}
              </span>
            </div>
          ))}
        </div>
      )}

      {/* ── TOOLTIP ────────────────────────────────────────────── */}
      {hovered && (
        <div style={{ ...S.tooltipWrap, ...tooltipStyle, borderLeftColor: getColor(hovered, "ai"), borderLeftWidth: 3 }}>
          <div style={{ ...S.ttSector, color: SECTOR_HUE[hovered.s] || "#FF9933" }}>{hovered.s}</div>
          <div style={S.ttName}>{hovered.n}</div>

          {/* AI score pip bar */}
          {colorMode === "ai" && (
            <div style={{ marginBottom: 12 }}>
              <div style={S.ttMetricLabel}>AI Exposure</div>
              <div style={{ display: "flex", gap: 2, marginTop: 4 }}>
                {Array.from({ length: 10 }, (_, i) => (
                  <div key={i} style={S.aiPip(i < hovered.ai, aiColor(hovered.ai))} />
                ))}
                <span style={{ fontSize: 10, color: "#aaa", marginLeft: 6, fontFamily: "'JetBrains Mono', monospace", alignSelf: "center" }}>
                  {hovered.ai}/10
                </span>
              </div>
            </div>
          )}

          <div style={S.ttGrid}>
            {[
              { label: "Employment",    val: `${fmtEm(hovered.em)} workers`,       color: "#e0e4f0" },
              { label: "AI Exposure",   val: `${hovered.ai}/10`,                   color: getColor(hovered, "ai") },
              { label: "Median Income", val: `${fmtIncome(hovered.inc)}/month`,    color: "#e0e4f0" },
              { label: "5-yr Growth",   val: `${hovered.gr > 0 ? "+" : ""}${hovered.gr}%`, color: hovered.gr >= 0 ? "#52c488" : "#e05540" },
              { label: "Education",     val: EDU_LABEL[hovered.edu] || "Varies",   color: "#e0e4f0" },
              { label: "Share of WF",   val: `${((hovered.em / totalEm) * 100).toFixed(1)}%`, color: "#e0e4f0" },
            ].map(item => (
              <div key={item.label}>
                <div style={S.ttMetricLabel}>{item.label}</div>
                <div style={{ ...S.ttMetricVal, color: item.color }}>{item.val}</div>
              </div>
            ))}
          </div>
          <div style={S.ttDesc}>{hovered.desc}</div>
        </div>
      )}

      {/* ── FOOTER ─────────────────────────────────────────────── */}
      <div style={S.footer}>
        <p style={S.footerText}>
          <strong style={{ color: "#555" }}>Data Sources:</strong>{" "}
          MoSPI Periodic Labour Force Survey (PLFS) 2023–24 · NASSCOM India IT-BPM Industry Report FY2024 ·
          ILO India Employment Report 2024 · India Economic Survey 2024–25 · World Bank India Labour Market Assessment 2025 ·
          India Economic Survey 2025–26 · CNBC India IT hiring analysis May 2026.{" "}
          Employment in millions. AI exposure is a qualitative 0–10 index based on task digitisability,
          LLM substitutability, and current enterprise adoption evidence — not a formal econometric model.
          India's average AI score ({avgAI}/10) vs US (5.3/10) reflects the large agricultural workforce and
          informality of India's labour market, not lower systemic risk for urban formal workers.{" "}
          <strong style={{ color: "#555" }}>Inspired by:</strong> Andrej Karpathy's US job market visualiser at karpathy.ai/jobs.
        </p>
      </div>
    </div>
  );
}
