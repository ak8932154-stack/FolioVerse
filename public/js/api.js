const LocalStore = (() => {
  const STORAGE_KEY = 'folioverse_static_db_v1';

  async function sha256Hex(str) {
    if (window.crypto && window.crypto.subtle) {
      const buf = new TextEncoder().encode(str);
      const hashBuf = await window.crypto.subtle.digest('SHA-256', buf);
      return Array.from(new Uint8Array(hashBuf))
        .map((b) => b.toString(16).padStart(2, '0'))
        .join('');
    }
    let h = 2166136261;
    for (let i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return Math.abs(h).toString(16).padStart(64, '0');
  }

  async function certHash({ username, title, issuer, issue_date, credential_code }) {
    const canonical = `${username}|${title}|${issuer}|${issue_date}|${credential_code}`.toLowerCase();
    return sha256Hex(canonical);
  }

  async function createSeedData() {
    const users = [
      {
        id: 1,
        username: 'dr_meera',
        email: 'verifier@folioverse.edu',
        password: 'Verifier@123',
        role: 'verifier',
        full_name: 'Dr. Meera Kulkarni',
        headline: 'Academic Dean & Credential Verifier',
        university: 'National Institute of Technology',
        department: 'Academic Affairs',
        grad_year: 2026,
        gpa: 0,
        location: 'Bengaluru, India',
        bio: 'Authorized faculty credential verifier for student certificates and academic honors.',
        avatar_color: '#0ea5e9',
        github_url: '',
        linkedin_url: 'https://linkedin.com',
        website_url: '',
        views: 0,
      },
      {
        id: 2,
        username: 'arjun_sharma',
        email: 'arjun@student.edu',
        password: 'Student@123',
        role: 'student',
        full_name: 'Arjun Sharma',
        headline: 'AI & Full-Stack Engineering Student | Smart Campus Builder',
        university: 'National Institute of Technology',
        department: 'Computer Science & Engineering',
        grad_year: 2026,
        gpa: 9.34,
        location: 'Bengaluru, India',
        bio: 'Final-year CS undergrad passionate about applied machine learning, scalable web platforms, and open-source developer tools. Published researcher and 3x national hackathon finalist.',
        avatar_color: '#6366f1',
        github_url: 'https://github.com/arjun-sharma',
        linkedin_url: 'https://linkedin.com/in/arjun-sharma',
        website_url: 'https://arjunsharma.dev',
        views: 248,
      },
      {
        id: 3,
        username: 'priya_nair',
        email: 'priya@student.edu',
        password: 'Student@123',
        role: 'student',
        full_name: 'Priya Nair',
        headline: 'Product Designer & Frontend Engineer | Design Systems',
        university: 'National Institute of Technology',
        department: 'Information Technology',
        grad_year: 2026,
        gpa: 9.12,
        location: 'Kochi, India',
        bio: 'Bridging human-centered UX research with accessible, high-performance frontend engineering. Enthusiastic about inclusive design and micro-interactions.',
        avatar_color: '#ec4899',
        github_url: 'https://github.com/priya-nair',
        linkedin_url: 'https://linkedin.com/in/priya-nair',
        website_url: 'https://priyanair.design',
        views: 194,
      },
      {
        id: 4,
        username: 'rohan_verma',
        email: 'rohan@student.edu',
        password: 'Student@123',
        role: 'student',
        full_name: 'Rohan Verma',
        headline: 'Cybersecurity & Cloud Systems Enthusiast | CTF Player',
        university: 'National Institute of Technology',
        department: 'Computer Science & Engineering',
        grad_year: 2027,
        gpa: 8.85,
        location: 'Pune, India',
        bio: 'Exploring network security, zero-trust cloud infrastructure, and automated vulnerability scanning. Active Capture-The-Flag competitor.',
        avatar_color: '#10b981',
        github_url: 'https://github.com/rohan-verma',
        linkedin_url: 'https://linkedin.com/in/rohan-verma',
        website_url: '',
        views: 162,
      },
      {
        id: 5,
        username: 'ananya_iyer',
        email: 'ananya@student.edu',
        password: 'Student@123',
        role: 'student',
        full_name: 'Ananya Iyer',
        headline: 'Data Science & Quantitative Analytics | Python & SQL',
        university: 'National Institute of Technology',
        department: 'Data Science & Engineering',
        grad_year: 2026,
        gpa: 9.48,
        location: 'Chennai, India',
        bio: 'Turning noisy datasets into clear, actionable decisions. Interested in time-series forecasting, causal inference, and interactive data storytelling.',
        avatar_color: '#f59e0b',
        github_url: 'https://github.com/ananya-iyer',
        linkedin_url: 'https://linkedin.com/in/ananya-iyer',
        website_url: 'https://ananyaiyer.io',
        views: 215,
      },
    ];

    const skills = [
      { id: 1, user_id: 2, name: 'Python', category: 'Languages', level: 'Expert' },
      { id: 2, user_id: 2, name: 'React', category: 'Frontend', level: 'Advanced' },
      { id: 3, user_id: 2, name: 'Node.js', category: 'Backend', level: 'Advanced' },
      { id: 4, user_id: 2, name: 'Machine Learning', category: 'AI & Data', level: 'Advanced' },
      { id: 5, user_id: 2, name: 'SQL', category: 'Databases', level: 'Advanced' },
      { id: 6, user_id: 2, name: 'Docker', category: 'DevOps', level: 'Intermediate' },
      { id: 7, user_id: 3, name: 'UI/UX Design', category: 'Design', level: 'Expert' },
      { id: 8, user_id: 3, name: 'Figma', category: 'Design', level: 'Expert' },
      { id: 9, user_id: 3, name: 'React', category: 'Frontend', level: 'Advanced' },
      { id: 10, user_id: 3, name: 'TypeScript', category: 'Languages', level: 'Advanced' },
      { id: 11, user_id: 4, name: 'Cybersecurity', category: 'Security', level: 'Advanced' },
      { id: 12, user_id: 4, name: 'Linux', category: 'Systems', level: 'Expert' },
      { id: 13, user_id: 4, name: 'Python', category: 'Languages', level: 'Advanced' },
      { id: 14, user_id: 4, name: 'Docker', category: 'DevOps', level: 'Advanced' },
      { id: 15, user_id: 5, name: 'Data Science', category: 'AI & Data', level: 'Expert' },
      { id: 16, user_id: 5, name: 'Python', category: 'Languages', level: 'Expert' },
      { id: 17, user_id: 5, name: 'SQL', category: 'Databases', level: 'Expert' },
      { id: 18, user_id: 5, name: 'Machine Learning', category: 'AI & Data', level: 'Advanced' },
    ];

    const achievements = [
      {
        id: 1,
        user_id: 2,
        title: "Dean's Academic Excellence Award",
        issuer: 'National Institute of Technology',
        date_awarded: '2025-11-15',
        category: 'Academic Honor',
        description: 'Awarded for maintaining top 2% GPA (9.34/10) across 6 consecutive semesters.',
      },
      {
        id: 2,
        user_id: 2,
        title: '1st Place — Smart India Hackathon (AI Track)',
        issuer: 'Ministry of Education Innovation Cell',
        date_awarded: '2025-08-22',
        category: 'Hackathon',
        description: 'Led a 4-member team to build an automated regional-language lecture summarizer used by 1,200+ students.',
      },
      {
        id: 3,
        user_id: 3,
        title: 'Best UI/UX Design Award — Designathon 2025',
        issuer: 'ACM SIGCHI Student Chapter',
        date_awarded: '2025-04-18',
        category: 'Design Competition',
        description: 'Recognized among 90 teams for an accessible telemedicine interface for elderly patients.',
      },
      {
        id: 4,
        user_id: 4,
        title: 'Top 5 Finalist — National Cyber Defense CTF',
        issuer: 'CERT-In & IIT Kanpur',
        date_awarded: '2025-10-05',
        category: 'Cybersecurity',
        description: 'Ranked 4th out of 420 collegiate teams in web exploitation and forensics challenges.',
      },
      {
        id: 5,
        user_id: 5,
        title: 'Undergraduate Research Fellowship',
        issuer: 'Indian Academy of Sciences',
        date_awarded: '2025-05-12',
        category: 'Research',
        description: 'Selected for summer research on urban air quality forecasting using ensemble gradient boosting.',
      },
    ];

    const projects = [
      {
        id: 1,
        user_id: 2,
        title: 'CampusPulse AI',
        role: 'Full-Stack & ML Lead',
        tech_stack: 'React, Node.js, Python, SQLite, PyTorch',
        summary: 'An intelligent academic companion that transcribes lectures, generates flashcards, and predicts exam readiness.',
        highlights: 'Reduced study prep time by 40% across 350 beta testers; sub-200ms semantic search.',
        repo_url: 'https://github.com/arjun-sharma/campuspulse-ai',
        demo_url: 'https://campuspulse.demo.dev',
        featured: 1,
      },
      {
        id: 2,
        user_id: 2,
        title: 'EcoRoute Transit Optimizer',
        role: 'Backend Architect',
        tech_stack: 'Node.js, PostgreSQL, GraphQL, Docker',
        summary: 'Real-time campus shuttle routing engine minimizing wait times and fuel consumption using live GPS telemetry.',
        highlights: 'Cut average shuttle wait time from 14 mins to 5.5 mins during peak hours.',
        repo_url: 'https://github.com/arjun-sharma/ecoroute',
        demo_url: '',
        featured: 1,
      },
      {
        id: 3,
        user_id: 3,
        title: 'AetherUI Design System',
        role: 'Creator & Maintainer',
        tech_stack: 'React, TypeScript, CSS Variables, Storybook',
        summary: 'WCAG 2.1 AA compliant component library with 32 accessible primitives and automated contrast checking.',
        highlights: 'Adopted by 4 student clubs and downloaded 1,800+ times on npm.',
        repo_url: 'https://github.com/priya-nair/aether-ui',
        demo_url: 'https://aether-ui.design',
        featured: 1,
      },
      {
        id: 4,
        user_id: 4,
        title: 'NetSentinel Scanner',
        role: 'Security Engineer',
        tech_stack: 'Python, Scapy, FastAPI, SQLite',
        summary: 'Lightweight campus lab vulnerability scanner detecting open ports, weak TLS ciphers, and misconfigured headers.',
        highlights: 'Identified and helped patch 18 configuration issues in student-hosted lab servers.',
        repo_url: 'https://github.com/rohan-verma/netsentinel',
        demo_url: '',
        featured: 1,
      },
      {
        id: 5,
        user_id: 5,
        title: 'AirSense India Dashboard',
        role: 'Data Scientist',
        tech_stack: 'Python, Pandas, Scikit-Learn, D3.js',
        summary: 'Interactive forecasting platform predicting 72-hour AQI trends across 25 Indian cities.',
        highlights: 'Achieved 91.4% directional accuracy and published open dataset on GitHub.',
        repo_url: 'https://github.com/ananya-iyer/airsense-india',
        demo_url: 'https://airsense.ananyaiyer.io',
        featured: 1,
      },
    ];

    const rawCerts = [
      {
        id: 1,
        user_id: 2,
        username: 'arjun_sharma',
        title: 'Deep Learning Specialization',
        issuer: 'DeepLearning.AI & Coursera',
        issue_date: '2025-06-10',
        credential_code: 'CERT-2025-ARJUN-DL01',
        status: 'verified',
        verified_by: 'Dr. Meera Kulkarni',
        verified_at: '2025-06-15T10:30:00Z',
        description: '5-course specialization covering neural networks, CNNs, RNNs, and Transformers.',
      },
      {
        id: 2,
        user_id: 2,
        username: 'arjun_sharma',
        title: 'AWS Certified Cloud Practitioner',
        issuer: 'Amazon Web Services',
        issue_date: '2025-09-01',
        credential_code: 'CERT-2025-ARJUN-AWS2',
        status: 'verified',
        verified_by: 'Dr. Meera Kulkarni',
        verified_at: '2025-09-05T14:15:00Z',
        description: 'Validated cloud fluency, IAM security, and core AWS architecture.',
      },
      {
        id: 3,
        user_id: 2,
        username: 'arjun_sharma',
        title: 'Open Source Contributor Badge',
        issuer: 'Hacktoberfest',
        issue_date: '2025-10-31',
        credential_code: 'CERT-2025-ARJUN-OS03',
        status: 'pending',
        verified_by: '',
        verified_at: '',
        description: 'Merged 6 pull requests to civic-tech and education repositories.',
      },
      {
        id: 4,
        user_id: 3,
        username: 'priya_nair',
        title: 'Google UX Design Professional Certificate',
        issuer: 'Google & Coursera',
        issue_date: '2025-03-14',
        credential_code: 'CERT-2025-PRIYA-UX01',
        status: 'verified',
        verified_by: 'Dr. Meera Kulkarni',
        verified_at: '2025-03-20T09:00:00Z',
        description: 'End-to-end UX process: user research, wireframing, prototyping, and usability testing.',
      },
      {
        id: 5,
        user_id: 4,
        username: 'rohan_verma',
        title: 'CompTIA Security+ (SY0-701)',
        issuer: 'CompTIA',
        issue_date: '2025-07-20',
        credential_code: 'CERT-2025-ROHAN-SEC1',
        status: 'verified',
        verified_by: 'Dr. Meera Kulkarni',
        verified_at: '2025-07-25T11:20:00Z',
        description: 'Core cybersecurity skills in threat analysis, cryptography, and risk management.',
      },
      {
        id: 6,
        user_id: 5,
        username: 'ananya_iyer',
        title: 'IBM Data Science Professional Certificate',
        issuer: 'IBM & Coursera',
        issue_date: '2025-02-11',
        credential_code: 'CERT-2025-ANANYA-DS1',
        status: 'verified',
        verified_by: 'Dr. Meera Kulkarni',
        verified_at: '2025-02-15T16:45:00Z',
        description: 'Applied data science methodology, SQL querying, Python visualization, and predictive modeling.',
      },
    ];

    const certificates = await Promise.all(
      rawCerts.map(async (c) => ({
        ...c,
        integrity_hash: await certHash(c),
      }))
    );

    const extracurriculars = [
      {
        id: 1,
        user_id: 2,
        activity: 'Google Developer Student Club (GDSC)',
        organization: 'NIT Tech Society',
        role: 'AI/ML Lead',
        duration: '2024 - 2026',
        description: 'Mentored 120+ freshmen in Python, Git, and introductory machine learning through 8 hands-on workshops.',
      },
      {
        id: 2,
        user_id: 3,
        activity: 'Campus Literary & Design Magazine',
        organization: 'NIT Editorial Board',
        role: 'Creative Director',
        duration: '2024 - 2026',
        description: 'Led layout, typography, and digital publishing for the annual university magazine reaching 4,000+ readers.',
      },
      {
        id: 3,
        user_id: 4,
        activity: 'InfoSec Student Club',
        organization: 'NIT Cybersecurity Wing',
        role: 'CTF Team Captain',
        duration: '2024 - 2026',
        description: 'Organized weekly security briefings and hands-on ethical hacking labs for 60+ members.',
      },
      {
        id: 4,
        user_id: 5,
        activity: 'Women in Tech Mentorship Circle',
        organization: 'NIT Chapter',
        role: 'Peer Mentor',
        duration: '2024 - 2026',
        description: 'Guided 15 sophomore women students in data structures, internships, and research paper writing.',
      },
    ];

    return { users, skills, achievements, projects, certificates, extracurriculars, nextId: 100 };
  }

  async function loadDb() {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      try {
        return JSON.parse(raw);
      } catch {
        // re-seed if corrupted
      }
    }
    const seed = await createSeedData();
    localStorage.setItem(STORAGE_KEY, JSON.stringify(seed));
    return seed;
  }

  function saveDb(db) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
  }

  function buildPortfolio(db, user) {
    const { password: _, ...safeUser } = user;
    return {
      ...safeUser,
      skills: db.skills.filter((s) => s.user_id === user.id),
      achievements: db.achievements.filter((a) => a.user_id === user.id),
      projects: db.projects.filter((p) => p.user_id === user.id),
      certificates: db.certificates.filter((c) => c.user_id === user.id),
      extracurriculars: db.extracurriculars.filter((e) => e.user_id === user.id),
    };
  }

  function getAuthUser(db, token) {
    if (!token || !token.startsWith('local-')) return null;
    const id = Number(token.slice(6));
    return db.users.find((u) => u.id === id) || null;
  }

  async function handle(path, options = {}, token = '') {
    const db = await loadDb();
    const method = (options.method || 'GET').toUpperCase();
    const body = options.body || {};
    const url = new URL(path, 'http://localhost');
    const { pathname, searchParams } = url;

    if (method === 'GET' && pathname === '/api/health') {
      return {
        status: 'ok',
        mode: 'static-localstorage',
        stats: {
          students: db.users.filter((u) => u.role === 'student').length,
          projects: db.projects.length,
          verifiedCertificates: db.certificates.filter((c) => c.status === 'verified').length,
          skills: new Set(db.skills.map((s) => s.name.toLowerCase())).size,
        },
      };
    }

    if (method === 'POST' && pathname === '/api/auth/login') {
      const ident = String(body.identifier || '').trim().toLowerCase();
      const user = db.users.find(
        (u) => (u.email.toLowerCase() === ident || u.username.toLowerCase() === ident) && u.password === body.password
      );
      if (!user) throw new Error('Invalid credentials.');
      return { token: `local-${user.id}`, user: buildPortfolio(db, user) };
    }

    if (method === 'POST' && pathname === '/api/auth/register') {
      const username = String(body.username || '').trim().toLowerCase().replace(/[^a-z0-9_]/g, '');
      const email = String(body.email || '').trim().toLowerCase();
      if (!username || username.length < 3 || !email || !body.password || body.password.length < 6 || !body.full_name) {
        throw new Error('Username (3+ chars), valid email, full name, and password (6+ chars) are required.');
      }
      if (db.users.some((u) => u.username === username || u.email === email)) {
        throw new Error('Username or email is already registered.');
      }
      const colors = ['#6366f1', '#ec4899', '#10b981', '#f59e0b', '#0ea5e9', '#8b5cf6'];
      const newUser = {
        id: ++db.nextId,
        username,
        email,
        password: body.password,
        role: 'student',
        full_name: String(body.full_name).trim(),
        headline: String(body.headline || 'Undergraduate Student').trim(),
        university: 'National Institute of Technology',
        department: String(body.department || 'Computer Science & Engineering').trim(),
        grad_year: Number(body.grad_year) || 2026,
        gpa: 8.5,
        location: '',
        bio: '',
        avatar_color: colors[Math.floor(Math.random() * colors.length)],
        github_url: '',
        linkedin_url: '',
        website_url: '',
        views: 0,
      };
      db.users.push(newUser);
      saveDb(db);
      return { token: `local-${newUser.id}`, user: buildPortfolio(db, newUser) };
    }

    if (method === 'GET' && pathname === '/api/auth/me') {
      const u = getAuthUser(db, token);
      if (!u) throw new Error('Unauthorized');
      return { user: buildPortfolio(db, u) };
    }

    if (method === 'PUT' && pathname === '/api/profile') {
      const u = getAuthUser(db, token);
      if (!u) throw new Error('Unauthorized');
      Object.assign(u, {
        full_name: String(body.full_name ?? u.full_name).trim(),
        headline: String(body.headline ?? u.headline).trim(),
        university: String(body.university ?? u.university).trim(),
        department: String(body.department ?? u.department).trim(),
        grad_year: Number(body.grad_year ?? u.grad_year) || 2026,
        gpa: Math.min(10, Math.max(0, Number(body.gpa ?? u.gpa) || 0)),
        location: String(body.location ?? u.location).trim(),
        bio: String(body.bio ?? u.bio).trim(),
        github_url: String(body.github_url ?? u.github_url).trim(),
        linkedin_url: String(body.linkedin_url ?? u.linkedin_url).trim(),
        website_url: String(body.website_url ?? u.website_url).trim(),
      });
      saveDb(db);
      return { user: buildPortfolio(db, u) };
    }

    if (method === 'GET' && pathname === '/api/discovery') {
      const q = (searchParams.get('q') || '').trim().toLowerCase();
      const skillFilter = (searchParams.get('skill') || '').trim().toLowerCase();
      const deptFilter = (searchParams.get('department') || '').trim().toLowerCase();
      const minGpa = Number(searchParams.get('minGpa')) || 0;
      const verifiedOnly = searchParams.get('verifiedOnly') === 'true';
      const sort = searchParams.get('sort') || 'featured';

      const studentsOnly = db.users.filter((u) => u.role === 'student');
      const departments = [...new Set(studentsOnly.map((s) => s.department).filter(Boolean))].sort();
      const facetMap = new Map();
      db.skills.forEach((s) => facetMap.set(s.name, (facetMap.get(s.name) || 0) + 1));
      const topSkills = [...facetMap.entries()]
        .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
        .slice(0, 18)
        .map(([name, count]) => ({ name, count }));

      let enriched = studentsOnly.map((st) => {
        const stSkills = db.skills.filter((s) => s.user_id === st.id);
        const stCerts = db.certificates.filter((c) => c.user_id === st.id);
        const stProjs = db.projects.filter((p) => p.user_id === st.id);
        return {
          ...st,
          skills: stSkills,
          projectCount: stProjs.length,
          certificateCount: stCerts.length,
          verifiedCertificateCount: stCerts.filter((c) => c.status === 'verified').length,
        };
      });

      enriched = enriched.filter((st) => {
        if (deptFilter && st.department.toLowerCase() !== deptFilter) return false;
        if (minGpa && st.gpa < minGpa) return false;
        if (verifiedOnly && st.verifiedCertificateCount < 1) return false;
        if (skillFilter) {
          const selected = skillFilter.split(',').map((x) => x.trim()).filter(Boolean);
          const names = st.skills.map((s) => s.name.toLowerCase());
          if (!selected.every((sel) => names.some((n) => n.includes(sel)))) return false;
        }
        if (q) {
          const hay = [st.full_name, st.username, st.headline, st.department, st.bio, ...st.skills.map((s) => s.name)]
            .join(' ')
            .toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      });

      if (sort === 'gpa') enriched.sort((a, b) => b.gpa - a.gpa);
      else if (sort === 'verified') enriched.sort((a, b) => b.verifiedCertificateCount - a.verifiedCertificateCount || b.gpa - a.gpa);
      else if (sort === 'projects') enriched.sort((a, b) => b.projectCount - a.projectCount);
      else enriched.sort((a, b) => b.verifiedCertificateCount * 20 + b.views - (a.verifiedCertificateCount * 20 + a.views));

      return { students: enriched, facets: { departments, topSkills } };
    }

    if (method === 'GET' && pathname.startsWith('/api/portfolio/')) {
      const username = decodeURIComponent(pathname.slice('/api/portfolio/'.length)).toLowerCase();
      const user = db.users.find((u) => u.username.toLowerCase() === username && u.role === 'student');
      if (!user) throw new Error('Student portfolio not found.');
      user.views += 1;
      saveDb(db);
      return { portfolio: buildPortfolio(db, user) };
    }

    if (method === 'GET' && pathname.startsWith('/api/verify/')) {
      const code = decodeURIComponent(pathname.slice('/api/verify/'.length)).trim().toUpperCase();
      const cert = db.certificates.find((c) => c.credential_code.toUpperCase() === code);
      if (!cert) throw new Error(`No certificate found matching credential code "${code}".`);
      const owner = db.users.find((u) => u.id === cert.user_id);
      const expected = await certHash({ ...cert, username: owner.username });
      const hashMatches = expected === cert.integrity_hash;
      return {
        valid: cert.status === 'verified' && hashMatches,
        hashMatches,
        checkedAt: new Date().toISOString(),
        certificate: {
          ...cert,
          username: owner.username,
          full_name: owner.full_name,
          university: owner.university,
          department: owner.department,
        },
      };
    }

    const u = getAuthUser(db, token);
    if (!u) throw new Error('Unauthorized');

    if (pathname === '/api/skills' && method === 'POST') {
      db.skills.push({
        id: ++db.nextId,
        user_id: u.id,
        name: String(body.name || '').trim(),
        category: String(body.category || 'Technical').trim(),
        level: body.level || 'Intermediate',
      });
      saveDb(db);
      return { user: buildPortfolio(db, u) };
    }
    if (pathname.startsWith('/api/skills/') && method === 'DELETE') {
      const id = Number(pathname.split('/').pop());
      db.skills = db.skills.filter((s) => !(s.id === id && s.user_id === u.id));
      saveDb(db);
      return { user: buildPortfolio(db, u) };
    }
    if (pathname === '/api/projects' && method === 'POST') {
      db.projects.push({ id: ++db.nextId, user_id: u.id, ...body, featured: body.featured ? 1 : 0 });
      saveDb(db);
      return { user: buildPortfolio(db, u) };
    }
    if (pathname.startsWith('/api/projects/') && method === 'DELETE') {
      const id = Number(pathname.split('/').pop());
      db.projects = db.projects.filter((p) => !(p.id === id && p.user_id === u.id));
      saveDb(db);
      return { user: buildPortfolio(db, u) };
    }
    if (pathname === '/api/certificates' && method === 'POST') {
      const code = String(
        body.credential_code || `CERT-${new Date().getFullYear()}-${u.username.slice(0, 5).toUpperCase()}-${Math.floor(100 + Math.random() * 900)}`
      ).trim().toUpperCase();
      const newCert = {
        id: ++db.nextId,
        user_id: u.id,
        username: u.username,
        title: String(body.title).trim(),
        issuer: String(body.issuer).trim(),
        issue_date: String(body.issue_date).trim(),
        credential_code: code,
        status: 'pending',
        verified_by: '',
        verified_at: '',
        description: String(body.description || '').trim(),
      };
      newCert.integrity_hash = await certHash(newCert);
      db.certificates.push(newCert);
      saveDb(db);
      return { user: buildPortfolio(db, u) };
    }
    if (pathname.startsWith('/api/certificates/') && method === 'DELETE') {
      const id = Number(pathname.split('/').pop());
      db.certificates = db.certificates.filter((c) => !(c.id === id && c.user_id === u.id));
      saveDb(db);
      return { user: buildPortfolio(db, u) };
    }
    if (pathname === '/api/achievements' && method === 'POST') {
      db.achievements.push({ id: ++db.nextId, user_id: u.id, ...body });
      saveDb(db);
      return { user: buildPortfolio(db, u) };
    }
    if (pathname.startsWith('/api/achievements/') && method === 'DELETE') {
      const id = Number(pathname.split('/').pop());
      db.achievements = db.achievements.filter((a) => !(a.id === id && a.user_id === u.id));
      saveDb(db);
      return { user: buildPortfolio(db, u) };
    }
    if (pathname === '/api/extracurriculars' && method === 'POST') {
      db.extracurriculars.push({ id: ++db.nextId, user_id: u.id, ...body });
      saveDb(db);
      return { user: buildPortfolio(db, u) };
    }
    if (pathname.startsWith('/api/extracurriculars/') && method === 'DELETE') {
      const id = Number(pathname.split('/').pop());
      db.extracurriculars = db.extracurriculars.filter((e) => !(e.id === id && e.user_id === u.id));
      saveDb(db);
      return { user: buildPortfolio(db, u) };
    }
    if (method === 'GET' && pathname === '/api/verifier/certificates') {
      if (u.role !== 'verifier') throw new Error('Verifier role required.');
      return {
        certificates: db.certificates.map((c) => {
          const owner = db.users.find((x) => x.id === c.user_id);
          return { ...c, username: owner?.username, full_name: owner?.full_name, department: owner?.department };
        }),
      };
    }
    if (method === 'PATCH' && pathname.startsWith('/api/verifier/certificates/')) {
      if (u.role !== 'verifier') throw new Error('Verifier role required.');
      const id = Number(pathname.split('/').pop());
      const cert = db.certificates.find((c) => c.id === id);
      if (cert) {
        cert.status = body.status;
        cert.verified_by = body.status === 'pending' ? '' : u.full_name;
        cert.verified_at = body.status === 'pending' ? '' : new Date().toISOString();
        saveDb(db);
      }
      return { ok: true };
    }

    throw new Error('Endpoint not found.');
  }

  return { handle };
})();

const Api = {
  forceStaticMode:
    window.location.hostname.endsWith('github.io') || window.location.protocol === 'file:',

  getToken() {
    return localStorage.getItem('folioverse_token') || '';
  },

  setToken(token) {
    if (token) localStorage.setItem('folioverse_token', token);
    else localStorage.removeItem('folioverse_token');
  },

  async request(path, options = {}) {
    if (this.forceStaticMode) {
      return LocalStore.handle(path, options, this.getToken());
    }

    const headers = { 'Content-Type': 'application/json', ...(options.headers || {}) };
    const token = this.getToken();
    if (token) headers.Authorization = `Bearer ${token}`;

    try {
      const res = await fetch(path, {
        ...options,
        headers,
        body: options.body ? JSON.stringify(options.body) : undefined,
      });

      const contentType = res.headers.get('content-type') || '';
      if (!contentType.includes('application/json')) {
        this.forceStaticMode = true;
        return LocalStore.handle(path, options, this.getToken());
      }

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || `Request failed (${res.status})`);
      }
      return data;
    } catch (err) {
      if (err instanceof TypeError) {
        this.forceStaticMode = true;
        return LocalStore.handle(path, options, this.getToken());
      }
      throw err;
    }
  },

  getHealth: () => Api.request('/api/health'),
  login: (body) => Api.request('/api/auth/login', { method: 'POST', body }),
  register: (body) => Api.request('/api/auth/register', { method: 'POST', body }),
  me: () => Api.request('/api/auth/me'),
  updateProfile: (body) => Api.request('/api/profile', { method: 'PUT', body }),

  discover: (params) => {
    const qs = new URLSearchParams(params).toString();
    return Api.request(`/api/discovery?${qs}`);
  },

  getPortfolio: (username) => Api.request(`/api/portfolio/${encodeURIComponent(username)}`),
  verifyCertificate: (code) => Api.request(`/api/verify/${encodeURIComponent(code)}`),

  addSkill: (body) => Api.request('/api/skills', { method: 'POST', body }),
  deleteSkill: (id) => Api.request(`/api/skills/${id}`, { method: 'DELETE' }),

  addAchievement: (body) => Api.request('/api/achievements', { method: 'POST', body }),
  deleteAchievement: (id) => Api.request(`/api/achievements/${id}`, { method: 'DELETE' }),

  addProject: (body) => Api.request('/api/projects', { method: 'POST', body }),
  deleteProject: (id) => Api.request(`/api/projects/${id}`, { method: 'DELETE' }),

  addCertificate: (body) => Api.request('/api/certificates', { method: 'POST', body }),
  deleteCertificate: (id) => Api.request(`/api/certificates/${id}`, { method: 'DELETE' }),

  addExtracurricular: (body) => Api.request('/api/extracurriculars', { method: 'POST', body }),
  deleteExtracurricular: (id) => Api.request(`/api/extracurriculars/${id}`, { method: 'DELETE' }),

  listVerifierCertificates: (status = '') =>
    Api.request(`/api/verifier/certificates${status ? `?status=${status}` : ''}`),
  updateCertificateStatus: (id, status) =>
    Api.request(`/api/verifier/certificates/${id}`, { method: 'PATCH', body: { status } }),
};
