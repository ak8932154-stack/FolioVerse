const fs = require('node:fs');
const path = require('node:path');
const { DatabaseSync } = require('node:sqlite');
const { hashPassword, computeCertificateHash } = require('../utils/auth');

const DATA_DIR = path.join(__dirname, '..', 'data');
const DB_PATH = path.join(DATA_DIR, 'portfolio.db');

fs.mkdirSync(DATA_DIR, { recursive: true });

const db = new DatabaseSync(DB_PATH);
db.exec('PRAGMA foreign_keys = ON;');
db.exec('PRAGMA journal_mode = WAL;');

function initSchema() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT NOT NULL UNIQUE,
      email TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'student' CHECK (role IN ('student', 'verifier')),
      full_name TEXT NOT NULL,
      headline TEXT DEFAULT '',
      university TEXT DEFAULT '',
      department TEXT DEFAULT '',
      grad_year INTEGER DEFAULT 2026,
      gpa REAL DEFAULT 0.0,
      location TEXT DEFAULT '',
      bio TEXT DEFAULT '',
      avatar_color TEXT DEFAULT '#6366f1',
      github_url TEXT DEFAULT '',
      linkedin_url TEXT DEFAULT '',
      website_url TEXT DEFAULT '',
      views INTEGER DEFAULT 0,
      created_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS skills (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      name TEXT NOT NULL,
      category TEXT NOT NULL DEFAULT 'Technical',
      level TEXT NOT NULL DEFAULT 'Intermediate' CHECK (level IN ('Beginner', 'Intermediate', 'Advanced', 'Expert')),
      years REAL DEFAULT 1,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS achievements (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      title TEXT NOT NULL,
      issuer TEXT NOT NULL,
      date_awarded TEXT NOT NULL,
      category TEXT NOT NULL DEFAULT 'Academic',
      description TEXT DEFAULT '',
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS projects (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      title TEXT NOT NULL,
      role TEXT DEFAULT 'Lead Developer',
      tech_stack TEXT NOT NULL DEFAULT '',
      summary TEXT NOT NULL,
      highlights TEXT DEFAULT '',
      repo_url TEXT DEFAULT '',
      demo_url TEXT DEFAULT '',
      featured INTEGER DEFAULT 0,
      created_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS certificates (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      title TEXT NOT NULL,
      issuer TEXT NOT NULL,
      issue_date TEXT NOT NULL,
      expiry_date TEXT DEFAULT '',
      credential_code TEXT NOT NULL UNIQUE,
      integrity_hash TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('verified', 'pending', 'revoked')),
      verified_by TEXT DEFAULT '',
      verified_at TEXT DEFAULT '',
      description TEXT DEFAULT '',
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS extracurriculars (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      activity TEXT NOT NULL,
      organization TEXT NOT NULL,
      role TEXT NOT NULL,
      duration TEXT NOT NULL,
      description TEXT DEFAULT '',
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE INDEX IF NOT EXISTS idx_skills_user ON skills(user_id);
    CREATE INDEX IF NOT EXISTS idx_skills_name ON skills(name);
    CREATE INDEX IF NOT EXISTS idx_certs_code ON certificates(credential_code);
    CREATE INDEX IF NOT EXISTS idx_users_role ON users(role);
  `);
}

function seedDatabase() {
  const count = db.prepare('SELECT COUNT(*) AS c FROM users').get().c;
  if (count > 0) return;

  const insertUser = db.prepare(`
    INSERT INTO users (
      username, email, password_hash, role, full_name, headline,
      university, department, grad_year, gpa, location, bio, avatar_color,
      github_url, linkedin_url, website_url, views
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const insertSkill = db.prepare(`
    INSERT INTO skills (user_id, name, category, level, years) VALUES (?, ?, ?, ?, ?)
  `);

  const insertAchievement = db.prepare(`
    INSERT INTO achievements (user_id, title, issuer, date_awarded, category, description) VALUES (?, ?, ?, ?, ?, ?)
  `);

  const insertProject = db.prepare(`
    INSERT INTO projects (user_id, title, role, tech_stack, summary, highlights, repo_url, demo_url, featured)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const insertCertificate = db.prepare(`
    INSERT INTO certificates (user_id, title, issuer, issue_date, expiry_date, credential_code, integrity_hash, status, verified_by, verified_at, description)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const insertExtra = db.prepare(`
    INSERT INTO extracurriculars (user_id, activity, organization, role, duration, description)
    VALUES (?, ?, ?, ?, ?, ?)
  `);

  const defaultPass = hashPassword('Student@123');
  const verifierPass = hashPassword('Verifier@123');

  // Faculty Verifier
  insertUser.run(
    'dr_meera',
    'verifier@folioverse.edu',
    verifierPass,
    'verifier',
    'Dr. Meera Kulkarni',
    'Academic Dean & Credential Verifier',
    'National Institute of Technology',
    'Academic Affairs',
    2026,
    0,
    'Bengaluru, India',
    'Authorized faculty credential verifier for student certificates and academic honors.',
    '#0ea5e9',
    '',
    'https://linkedin.com',
    '',
    0
  );

  // Student 1: Arjun Sharma
  const s1 = insertUser.run(
    'arjun_sharma',
    'arjun@student.edu',
    defaultPass,
    'student',
    'Arjun Sharma',
    'AI & Full-Stack Engineering Student | Smart Campus Builder',
    'National Institute of Technology',
    'Computer Science & Engineering',
    2026,
    9.34,
    'Bengaluru, India',
    'Final-year CS undergrad passionate about applied machine learning, scalable web platforms, and open-source developer tools. Published researcher and 3x national hackathon finalist.',
    '#6366f1',
    'https://github.com/arjun-sharma',
    'https://linkedin.com/in/arjun-sharma',
    'https://arjunsharma.dev',
    248
  ).lastInsertRowid;

  const s1Skills = [
    ['Python', 'Languages', 'Expert', 3.5],
    ['React', 'Frontend', 'Advanced', 2.5],
    ['Node.js', 'Backend', 'Advanced', 2.5],
    ['Machine Learning', 'AI & Data', 'Advanced', 2.0],
    ['SQL', 'Databases', 'Advanced', 3.0],
    ['Docker', 'DevOps', 'Intermediate', 1.5],
  ];
  s1Skills.forEach((sk) => insertSkill.run(s1, ...sk));

  insertAchievement.run(
    s1,
    "Dean's Academic Excellence Award",
    'National Institute of Technology',
    '2025-11-15',
    'Academic Honor',
    'Awarded for maintaining top 2% GPA (9.34/10) across 6 consecutive semesters.'
  );
  insertAchievement.run(
    s1,
    '1st Place — Smart India Hackathon (AI Track)',
    'Ministry of Education Innovation Cell',
    '2025-08-22',
    'Hackathon',
    'Led a 4-member team to build an automated regional-language lecture summarizer used by 1,200+ students.'
  );

  insertProject.run(
    s1,
    'CampusPulse AI',
    'Full-Stack & ML Lead',
    'React, Node.js, Python, SQLite, PyTorch',
    'An intelligent academic companion that transcribes lectures, generates flashcards, and predicts exam readiness.',
    'Reduced study prep time by 40% across 350 beta testers; sub-200ms semantic search.',
    'https://github.com/arjun-sharma/campuspulse-ai',
    'https://campuspulse.demo.dev',
    1
  );
  insertProject.run(
    s1,
    'EcoRoute Transit Optimizer',
    'Backend Architect',
    'Node.js, PostgreSQL, GraphQL, Docker',
    'Real-time campus shuttle routing engine minimizing wait times and fuel consumption using live GPS telemetry.',
    'Cut average shuttle wait time from 14 mins to 5.5 mins during peak hours.',
    'https://github.com/arjun-sharma/ecoroute',
    '',
    1
  );

  const s1Certs = [
    [
      'Deep Learning Specialization',
      'DeepLearning.AI & Coursera',
      '2025-06-10',
      '',
      'CERT-2025-ARJUN-DL01',
      'verified',
      'Dr. Meera Kulkarni',
      '2025-06-15T10:30:00Z',
      '5-course specialization covering neural networks, CNNs, RNNs, and Transformers.',
    ],
    [
      'AWS Certified Cloud Practitioner',
      'Amazon Web Services',
      '2025-09-01',
      '2028-09-01',
      'CERT-2025-ARJUN-AWS2',
      'verified',
      'Dr. Meera Kulkarni',
      '2025-09-05T14:15:00Z',
      'Validated cloud fluency, IAM security, and core AWS architecture.',
    ],
    [
      'Open Source Contributor Badge',
      'Hacktoberfest',
      '2025-10-31',
      '',
      'CERT-2025-ARJUN-OS03',
      'pending',
      '',
      '',
      'Merged 6 pull requests to civic-tech and education repositories.',
    ],
  ];
  s1Certs.forEach(([title, issuer, issueDate, expiry, code, status, vBy, vAt, desc]) => {
    const hash = computeCertificateHash({
      username: 'arjun_sharma',
      title,
      issuer,
      issueDate,
      credentialCode: code,
    });
    insertCertificate.run(s1, title, issuer, issueDate, expiry, code, hash, status, vBy, vAt, desc);
  });

  insertExtra.run(
    s1,
    'Google Developer Student Club (GDSC)',
    'NIT Tech Society',
    'AI/ML Lead',
    '2024 - 2026',
    'Mentored 120+ freshmen in Python, Git, and introductory machine learning through 8 hands-on workshops.'
  );
  insertExtra.run(
    s1,
    'National Service Scheme (NSS)',
    'NIT Community Outreach',
    'Digital Literacy Volunteer',
    '2023 - 2025',
    'Taught basic computer and internet safety skills to 80+ local high school students.'
  );

  // Student 2: Priya Nair
  const s2 = insertUser.run(
    'priya_nair',
    'priya@student.edu',
    defaultPass,
    'student',
    'Priya Nair',
    'Product Designer & Frontend Engineer | Design Systems',
    'National Institute of Technology',
    'Information Technology',
    2026,
    9.12,
    'Kochi, India',
    'Bridging human-centered UX research with accessible, high-performance frontend engineering. Enthusiastic about inclusive design and micro-interactions.',
    '#ec4899',
    'https://github.com/priya-nair',
    'https://linkedin.com/in/priya-nair',
    'https://priyanair.design',
    194
  ).lastInsertRowid;

  const s2Skills = [
    ['UI/UX Design', 'Design', 'Expert', 3.0],
    ['Figma', 'Design', 'Expert', 3.0],
    ['React', 'Frontend', 'Advanced', 2.5],
    ['TypeScript', 'Languages', 'Advanced', 2.0],
    ['CSS / Tailwind', 'Frontend', 'Expert', 3.0],
    ['Accessibility (WCAG)', 'Design', 'Advanced', 2.0],
  ];
  s2Skills.forEach((sk) => insertSkill.run(s2, ...sk));

  insertAchievement.run(
    s2,
    'Best UI/UX Design Award — Designathon 2025',
    'ACM SIGCHI Student Chapter',
    '2025-04-18',
    'Design Competition',
    'Recognized among 90 teams for an accessible telemedicine interface for elderly patients.'
  );

  insertProject.run(
    s2,
    'AetherUI Design System',
    'Creator & Maintainer',
    'React, TypeScript, CSS Variables, Storybook',
    'WCAG 2.1 AA compliant component library with 32 accessible primitives and automated contrast checking.',
    'Adopted by 4 student clubs and downloaded 1,800+ times on npm.',
    'https://github.com/priya-nair/aether-ui',
    'https://aether-ui.design',
    1
  );

  const s2Hash = computeCertificateHash({
    username: 'priya_nair',
    title: 'Google UX Design Professional Certificate',
    issuer: 'Google & Coursera',
    issueDate: '2025-03-14',
    credentialCode: 'CERT-2025-PRIYA-UX01',
  });
  insertCertificate.run(
    s2,
    'Google UX Design Professional Certificate',
    'Google & Coursera',
    '2025-03-14',
    '',
    'CERT-2025-PRIYA-UX01',
    s2Hash,
    'verified',
    'Dr. Meera Kulkarni',
    '2025-03-20T09:00:00Z',
    'End-to-end UX process: user research, wireframing, prototyping, and usability testing.'
  );

  insertExtra.run(
    s2,
    'Campus Literary & Design Magazine',
    'NIT Editorial Board',
    'Creative Director',
    '2024 - 2026',
    'Led layout, typography, and digital publishing for the annual university magazine reaching 4,000+ readers.'
  );

  // Student 3: Rohan Verma
  const s3 = insertUser.run(
    'rohan_verma',
    'rohan@student.edu',
    defaultPass,
    'student',
    'Rohan Verma',
    'Cybersecurity & Cloud Systems Enthusiast | CTF Player',
    'National Institute of Technology',
    'Computer Science & Engineering',
    2027,
    8.85,
    'Pune, India',
    'Exploring network security, zero-trust cloud infrastructure, and automated vulnerability scanning. Active Capture-The-Flag competitor.',
    '#10b981',
    'https://github.com/rohan-verma',
    'https://linkedin.com/in/rohan-verma',
    '',
    162
  ).lastInsertRowid;

  const s3Skills = [
    ['Cybersecurity', 'Security', 'Advanced', 2.5],
    ['Linux', 'Systems', 'Expert', 3.0],
    ['Python', 'Languages', 'Advanced', 2.5],
    ['Docker', 'DevOps', 'Advanced', 2.0],
    ['Node.js', 'Backend', 'Intermediate', 1.5],
    ['Cloud Security', 'Security', 'Intermediate', 1.5],
  ];
  s3Skills.forEach((sk) => insertSkill.run(s3, ...sk));

  insertAchievement.run(
    s3,
    'Top 5 Finalist — National Cyber Defense CTF',
    'CERT-In & IIT Kanpur',
    '2025-10-05',
    'Cybersecurity',
    'Ranked 4th out of 420 collegiate teams in web exploitation and forensics challenges.'
  );

  insertProject.run(
    s3,
    'NetSentinel Scanner',
    'Security Engineer',
    'Python, Scapy, FastAPI, SQLite',
    'Lightweight campus lab vulnerability scanner detecting open ports, weak TLS ciphers, and misconfigured headers.',
    'Identified and helped patch 18 configuration issues in student-hosted lab servers.',
    'https://github.com/rohan-verma/netsentinel',
    '',
    1
  );

  const s3Hash = computeCertificateHash({
    username: 'rohan_verma',
    title: 'CompTIA Security+ (SY0-701)',
    issuer: 'CompTIA',
    issueDate: '2025-07-20',
    credentialCode: 'CERT-2025-ROHAN-SEC1',
  });
  insertCertificate.run(
    s3,
    'CompTIA Security+ (SY0-701)',
    'CompTIA',
    '2025-07-20',
    '2028-07-20',
    'CERT-2025-ROHAN-SEC1',
    s3Hash,
    'verified',
    'Dr. Meera Kulkarni',
    '2025-07-25T11:20:00Z',
    'Core cybersecurity skills in threat analysis, cryptography, and risk management.'
  );

  insertExtra.run(
    s3,
    'InfoSec Student Club',
    'NIT Cybersecurity Wing',
    'CTF Team Captain',
    '2024 - 2026',
    'Organized weekly security briefings and hands-on ethical hacking labs for 60+ members.'
  );

  // Student 4: Ananya Iyer
  const s4 = insertUser.run(
    'ananya_iyer',
    'ananya@student.edu',
    defaultPass,
    'student',
    'Ananya Iyer',
    'Data Science & Quantitative Analytics | Python & SQL',
    'National Institute of Technology',
    'Data Science & Engineering',
    2026,
    9.48,
    'Chennai, India',
    'Turning noisy datasets into clear, actionable decisions. Interested in time-series forecasting, causal inference, and interactive data storytelling.',
    '#f59e0b',
    'https://github.com/ananya-iyer',
    'https://linkedin.com/in/ananya-iyer',
    'https://ananyaiyer.io',
    215
  ).lastInsertRowid;

  const s4Skills = [
    ['Data Science', 'AI & Data', 'Expert', 3.0],
    ['Python', 'Languages', 'Expert', 3.5],
    ['SQL', 'Databases', 'Expert', 3.0],
    ['Machine Learning', 'AI & Data', 'Advanced', 2.0],
    ['Tableau', 'Visualization', 'Advanced', 2.0],
    ['TypeScript', 'Languages', 'Intermediate', 1.0],
  ];
  s4Skills.forEach((sk) => insertSkill.run(s4, ...sk));

  insertAchievement.run(
    s4,
    'Undergraduate Research Fellowship',
    'Indian Academy of Sciences',
    '2025-05-12',
    'Research',
    'Selected for summer research on urban air quality forecasting using ensemble gradient boosting.'
  );

  insertProject.run(
    s4,
    'AirSense India Dashboard',
    'Data Scientist',
    'Python, Pandas, Scikit-Learn, D3.js',
    'Interactive forecasting platform predicting 72-hour AQI trends across 25 Indian cities.',
    'Achieved 91.4% directional accuracy and published open dataset on GitHub.',
    'https://github.com/ananya-iyer/airsense-india',
    'https://airsense.ananyaiyer.io',
    1
  );

  const s4Hash = computeCertificateHash({
    username: 'ananya_iyer',
    title: 'IBM Data Science Professional Certificate',
    issuer: 'IBM & Coursera',
    issueDate: '2025-02-11',
    credentialCode: 'CERT-2025-ANANYA-DS1',
  });
  insertCertificate.run(
    s4,
    'IBM Data Science Professional Certificate',
    'IBM & Coursera',
    '2025-02-11',
    '',
    'CERT-2025-ANANYA-DS1',
    s4Hash,
    'verified',
    'Dr. Meera Kulkarni',
    '2025-02-15T16:45:00Z',
    'Applied data science methodology, SQL querying, Python visualization, and predictive modeling.'
  );

  insertExtra.run(
    s4,
    'Women in Tech Mentorship Circle',
    'NIT Chapter',
    'Peer Mentor',
    '2024 - 2026',
    'Guided 15 sophomore women students in data structures, internships, and research paper writing.'
  );
}

initSchema();
seedDatabase();

module.exports = { db, DB_PATH };
