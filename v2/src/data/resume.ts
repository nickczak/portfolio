export interface ResumeEntry {
  role: string;
  org?: string;
  meta?: string;
  dates?: string;
  bullets?: string[];
}

export const contact = [
  { text: "Eldersburg, MD" },
  { text: "(443) 586.6341", href: "tel:+14435866341" },
  { text: "nlsobchak@gmail.com", href: "mailto:nlsobchak@gmail.com" },
  { text: "LinkedIn", href: "https://www.linkedin.com/in/nicholas-sobchak-b4aa2a329" },
  { text: "GitHub", href: "https://github.com/nickczak" },
  { text: "U.S. Citizen" },
];

export const experience: ResumeEntry[] = [
  {
    role: "Founding Software Developer",
    org: "ZipTip",
    meta: "Remote / Westminster, MD",
    dates: "Dec 2025 — Present",
    bullets: [
      "Designed a serverless scan API with AWS Lambda, API Gateway, and DynamoDB, implementing authentication, custom-domain routing, and ID-to-account redirects for a real-time tipping platform.",
      "Built AWS SAM CI/CD pipelines with OIDC authentication, automated Route 53 DNS updates, and rollback support for development and production environments.",
      "Wrote pytest unit and integration tests to validate backend services and support automated AWS SAM deployments.",
      "Refactored Angular services and typed API clients; introduced shared linting tooling across the codebase.",
    ],
  },
];

export const skills = [
  { area: "Languages", detail: "C++17, Python, Java, SQL, TypeScript, JavaScript" },
  { area: "Systems & tools", detail: "Linux, Git, Docker, CMake, GitHub Actions, Valgrind" },
  { area: "Testing", detail: "Catch2, pytest, JUnit" },
  { area: "Backend & data", detail: "Spring Boot, JPA, PostgreSQL, SQLite, DynamoDB" },
  { area: "Cloud", detail: "AWS Lambda, API Gateway, Cognito, SAM, CloudFormation, boto3" },
  { area: "Frontend", detail: "Angular, React, HTML, CSS" },
];

export const projects: ResumeEntry[] = [
  {
    role: "QuickQuill",
    meta: "C++17, Java, Spring Boot, SQLite, PostgreSQL, Docker",
    bullets: [
      "Built a trie-based C++ dictionary engine supporting lookup, spell-check suggestions, and autocomplete across a 1.28M-word dictionary.",
      "Used std::mutex for thread-safe LRU caching and thread_local SQLite connections for concurrent lookups; managed trie nodes and database handles using std::unique_ptr.",
      'Integrated the native engine with a Spring Boot REST API through Java\'s Foreign Function & Memory API and an extern "C" interface.',
      "Tested data structures, dictionary operations, and concurrent lookups with Catch2; packaged C++ and Java services in a multi-stage Docker build.",
    ],
  },
  {
    role: "On The Money",
    meta: "C++17, Java, Spring Boot, PostgreSQL, React, Docker",
    bullets: [
      "Integrated a C++ Monte Carlo engine with a Spring Boot REST API to run 10,000 simulations per request for retirement and portfolio growth projections.",
      "Wrote Catch2 tests for percentile calculations, trajectory consistency, and simulation edge cases.",
      "Integrated Plaid Link for bank-account connections and transaction synchronization; deployed a Dockerized Java API and React PWA backed by PostgreSQL.",
    ],
  },
];

export const education: ResumeEntry[] = [
  {
    role: "University of Maryland, Baltimore County (UMBC)",
    org: "Bachelor of Science in Computer Science",
    meta: "Relevant coursework: Operating Systems, Neurosymbolic AI, Database Management Systems, Data Visualization",
    dates: "Expected May 2027",
  },
  {
    role: "Carroll Community College",
    org: "Associate of Arts in Computer Science",
    dates: "May 2025",
  },
];

export const activities = [
  { role: "UMBC Ice Hockey", meta: "Player" },
  { role: "Community Orchestra", meta: "Section Leader" },
];
