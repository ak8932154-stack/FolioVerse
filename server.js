const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const { URL } = require('node:url');
const { db } = require('./db/database');
const {
  hashPassword,
  verifyPassword,
  signToken,
  verifyToken,
  computeCertificateHash,
  generateCredentialCode,
} = require('./utils/auth');

const PORT = Number(process.env.PORT) || 3000;
const PUBLIC_DIR = path.join(__dirname, 'public');

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
};

function sendJson(res, statusCode, data) {
  const payload = JSON.stringify(data);
  res.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': Buffer.byteLength(payload),
    'Cache-Control': 'no-store',
  });
  res.end(payload);
}

function parseBody(req) {
  return new Promise((resolve, reject) => {
    let raw = '';
    req.on('data', (chunk) => {
      raw += chunk;
      if (raw.length > 1e6) {
        reject(new Error('Payload too large'));
        req.destroy();
      }
    });
    req.on('end', () => {
      if (!raw) return resolve({});
      try {
        resolve(JSON.parse(raw));
      } catch {
        reject(new Error('Invalid JSON body'));
      }
    });
    req.on('error', reject);
  });
}

function getAuthUser(req) {
  const authHeader = req.headers.authorization || '';
  if (!authHeader.startsWith('Bearer ')) return null;
  const token = authHeader.slice(7).trim();
  const payload = verifyToken(token);
  if (!payload || !payload.id) return null;
  return db
    .prepare(
      `SELECT id, username, email, role, full_name, headline, university, department,
              grad_year, gpa, location, bio, avatar_color, github_url, linkedin_url,
              website_url, views, created_at
       FROM users WHERE id = ?`
    )
    .get(payload.id);
}

function getFullPortfolioByUserId(userId) {
  const user = db
    .prepare(
      `SELECT id, username, email, role, full_name, headline, university, department,
              grad_year, gpa, location, bio, avatar_color, github_url, linkedin_url,
              website_url, views, created_at
       FROM users WHERE id = ?`
    )
    .get(userId);
  if (!user) return null;

  const skills = db.prepare('SELECT * FROM skills WHERE user_id = ? ORDER BY id DESC').all(userId);
  const achievements = db
    .prepare('SELECT * FROM achievements WHERE user_id = ? ORDER BY date_awarded DESC, id DESC')
    .all(userId);
  const projects = db
    .prepare('SELECT * FROM projects WHERE user_id = ? ORDER BY featured DESC, id DESC')
    .all(userId);
  const certificates = db
    .prepare('SELECT * FROM certificates WHERE user_id = ? ORDER BY issue_date DESC, id DESC')
    .all(userId);
  const extracurriculars = db
    .prepare('SELECT * FROM extracurriculars WHERE user_id = ? ORDER BY id DESC')
    .all(userId);

  return {
    ...user,
    skills,
    achievements,
    projects,
    certificates,
    extracurriculars,
  };
}

function serveStatic(req, res, pathname) {
  const safePath = pathname === '/' ? '/index.html' : pathname;
  const resolved = path.normalize(path.join(PUBLIC_DIR, safePath));
  if (!resolved.startsWith(PUBLIC_DIR)) {
    res.writeHead(403);
    return res.end('Forbidden');
  }

  fs.readFile(resolved, (err, content) => {
    if (err) {
      // Fallback to index.html for SPA routes
      fs.readFile(path.join(PUBLIC_DIR, 'index.html'), (idxErr, idxContent) => {
        if (idxErr) {
          res.writeHead(404);
          return res.end('Not Found');
        }
        res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
        res.end(idxContent);
      });
      return;
    }
    const ext = path.extname(resolved).toLowerCase();
    res.writeHead(200, { 'Content-Type': MIME_TYPES[ext] || 'application/octet-stream' });
    res.end(content);
  });
}

async function handleApi(req, res, urlObj) {
  const { pathname, searchParams } = urlObj;
  const method = req.method;

  // Health & platform stats
  if (method === 'GET' && pathname === '/api/health') {
    const stats = {
      students: db.prepare("SELECT COUNT(*) AS c FROM users WHERE role = 'student'").get().c,
      projects: db.prepare('SELECT COUNT(*) AS c FROM projects').get().c,
      verifiedCertificates: db
        .prepare("SELECT COUNT(*) AS c FROM certificates WHERE status = 'verified'")
        .get().c,
      skills: db.prepare('SELECT COUNT(DISTINCT LOWER(name)) AS c FROM skills').get().c,
    };
    return sendJson(res, 200, { status: 'ok', stats });
  }

  // Auth: Register
  if (method === 'POST' && pathname === '/api/auth/register') {
    const body = await parseBody(req);
    const username = String(body.username || '')
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9_]/g, '');
    const email = String(body.email || '').trim().toLowerCase();
    const password = String(body.password || '');
    const fullName = String(body.full_name || '').trim();

    if (!username || username.length < 3 || !email || password.length < 6 || !fullName) {
      return sendJson(res, 400, {
        error: 'Username (3+ chars), valid email, full name, and password (6+ chars) are required.',
      });
    }

    const existing = db
      .prepare('SELECT id FROM users WHERE username = ? OR email = ?')
      .get(username, email);
    if (existing) {
      return sendJson(res, 409, { error: 'Username or email is already registered.' });
    }

    const colors = ['#6366f1', '#ec4899', '#10b981', '#f59e0b', '#0ea5e9', '#8b5cf6'];
    const color = colors[Math.floor(Math.random() * colors.length)];

    const result = db
      .prepare(
        `INSERT INTO users (
          username, email, password_hash, role, full_name, headline,
          university, department, grad_year, gpa, location, bio, avatar_color
        ) VALUES (?, ?, ?, 'student', ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        username,
        email,
        hashPassword(password),
        fullName,
        String(body.headline || 'Undergraduate Student').trim(),
        String(body.university || 'National Institute of Technology').trim(),
        String(body.department || 'Computer Science & Engineering').trim(),
        Number(body.grad_year) || 2026,
        Number(body.gpa) || 8.5,
        String(body.location || '').trim(),
        String(body.bio || '').trim(),
        color
      );

    const userId = result.lastInsertRowid;
    const token = signToken({ id: Number(userId), username, role: 'student' });
    const portfolio = getFullPortfolioByUserId(userId);
    return sendJson(res, 201, { token, user: portfolio });
  }

  // Auth: Login
  if (method === 'POST' && pathname === '/api/auth/login') {
    const body = await parseBody(req);
    const identifier = String(body.identifier || body.email || body.username || '')
      .trim()
      .toLowerCase();
    const password = String(body.password || '');

    const user = db
      .prepare('SELECT * FROM users WHERE LOWER(email) = ? OR LOWER(username) = ?')
      .get(identifier, identifier);

    if (!user || !verifyPassword(password, user.password_hash)) {
      return sendJson(res, 401, { error: 'Invalid credentials.' });
    }

    const token = signToken({ id: user.id, username: user.username, role: user.role });
    const portfolio = getFullPortfolioByUserId(user.id);
    return sendJson(res, 200, { token, user: portfolio });
  }

  // Auth: Current user
  if (method === 'GET' && pathname === '/api/auth/me') {
    const authUser = getAuthUser(req);
    if (!authUser) return sendJson(res, 401, { error: 'Unauthorized' });
    return sendJson(res, 200, { user: getFullPortfolioByUserId(authUser.id) });
  }

  // Update Profile
  if (method === 'PUT' && pathname === '/api/profile') {
    const authUser = getAuthUser(req);
    if (!authUser) return sendJson(res, 401, { error: 'Unauthorized' });
    const body = await parseBody(req);

    db.prepare(
      `UPDATE users SET
        full_name = ?, headline = ?, university = ?, department = ?,
        grad_year = ?, gpa = ?, location = ?, bio = ?, avatar_color = ?,
        github_url = ?, linkedin_url = ?, website_url = ?
       WHERE id = ?`
    ).run(
      String(body.full_name ?? authUser.full_name).trim(),
      String(body.headline ?? authUser.headline).trim(),
      String(body.university ?? authUser.university).trim(),
      String(body.department ?? authUser.department).trim(),
      Number(body.grad_year ?? authUser.grad_year) || 2026,
      Math.min(10, Math.max(0, Number(body.gpa ?? authUser.gpa) || 0)),
      String(body.location ?? authUser.location).trim(),
      String(body.bio ?? authUser.bio).trim(),
      String(body.avatar_color ?? authUser.avatar_color).trim(),
      String(body.github_url ?? authUser.github_url).trim(),
      String(body.linkedin_url ?? authUser.linkedin_url).trim(),
      String(body.website_url ?? authUser.website_url).trim(),
      authUser.id
    );

    return sendJson(res, 200, { user: getFullPortfolioByUserId(authUser.id) });
  }

  // Skill-based Student Discovery
  if (method === 'GET' && pathname === '/api/discovery') {
    const q = (searchParams.get('q') || '').trim().toLowerCase();
    const skillFilter = (searchParams.get('skill') || '').trim().toLowerCase();
    const deptFilter = (searchParams.get('department') || '').trim().toLowerCase();
    const gradYear = Number(searchParams.get('gradYear')) || 0;
    const minGpa = Number(searchParams.get('minGpa')) || 0;
    const verifiedOnly = searchParams.get('verifiedOnly') === 'true';
    const sort = searchParams.get('sort') || 'featured';

    const students = db
      .prepare(
        `SELECT id, username, full_name, headline, university, department, grad_year,
                gpa, location, bio, avatar_color, views
         FROM users WHERE role = 'student'`
      )
      .all();

    const allSkills = db.prepare('SELECT user_id, name, category, level FROM skills').all();
    const projectCounts = db
      .prepare('SELECT user_id, COUNT(*) AS cnt FROM projects GROUP BY user_id')
      .all();
    const certCounts = db
      .prepare(
        `SELECT user_id,
                COUNT(*) AS total,
                SUM(CASE WHEN status = 'verified' THEN 1 ELSE 0 END) AS verified
         FROM certificates GROUP BY user_id`
      )
      .all();
    const achCounts = db
      .prepare('SELECT user_id, COUNT(*) AS cnt FROM achievements GROUP BY user_id')
      .all();

    const skillsByUser = new Map();
    const skillFacetMap = new Map();
    for (const s of allSkills) {
      if (!skillsByUser.has(s.user_id)) skillsByUser.set(s.user_id, []);
      skillsByUser.get(s.user_id).push(s);
      skillFacetMap.set(s.name, (skillFacetMap.get(s.name) || 0) + 1);
    }

    const projMap = new Map(projectCounts.map((r) => [r.user_id, r.cnt]));
    const certMap = new Map(certCounts.map((r) => [r.user_id, r]));
    const achMap = new Map(achCounts.map((r) => [r.user_id, r.cnt]));

    const departments = [...new Set(students.map((s) => s.department).filter(Boolean))].sort();
    const topSkills = [...skillFacetMap.entries()]
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
      .slice(0, 18)
      .map(([name, count]) => ({ name, count }));

    let enriched = students.map((st) => {
      const stSkills = skillsByUser.get(st.id) || [];
      const cInfo = certMap.get(st.id) || { total: 0, verified: 0 };
      return {
        ...st,
        skills: stSkills,
        projectCount: projMap.get(st.id) || 0,
        achievementCount: achMap.get(st.id) || 0,
        certificateCount: cInfo.total || 0,
        verifiedCertificateCount: cInfo.verified || 0,
      };
    });

    // Apply filters
    enriched = enriched.filter((st) => {
      if (deptFilter && st.department.toLowerCase() !== deptFilter) return false;
      if (gradYear && st.grad_year !== gradYear) return false;
      if (minGpa && st.gpa < minGpa) return false;
      if (verifiedOnly && st.verifiedCertificateCount < 1) return false;

      if (skillFilter) {
        const selected = skillFilter
          .split(',')
          .map((x) => x.trim())
          .filter(Boolean);
        const userSkillNames = st.skills.map((s) => s.name.toLowerCase());
        const hasAll = selected.every((sel) =>
          userSkillNames.some((us) => us.includes(sel))
        );
        if (!hasAll) return false;
      }

      if (q) {
        const haystack = [
          st.full_name,
          st.username,
          st.headline,
          st.department,
          st.university,
          st.bio,
          ...st.skills.map((s) => s.name),
        ]
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }

      return true;
    });

    // Sort
    if (sort === 'gpa') {
      enriched.sort((a, b) => b.gpa - a.gpa);
    } else if (sort === 'verified') {
      enriched.sort((a, b) => b.verifiedCertificateCount - a.verifiedCertificateCount || b.gpa - a.gpa);
    } else if (sort === 'projects') {
      enriched.sort((a, b) => b.projectCount - a.projectCount || b.views - a.views);
    } else {
      enriched.sort(
        (a, b) =>
          b.verifiedCertificateCount * 20 +
          b.projectCount * 10 +
          b.views -
          (a.verifiedCertificateCount * 20 + a.projectCount * 10 + a.views)
      );
    }

    return sendJson(res, 200, {
      students: enriched,
      facets: { departments, topSkills },
    });
  }

  // Public Student Portfolio
  if (method === 'GET' && pathname.startsWith('/api/portfolio/')) {
    const username = decodeURIComponent(pathname.slice('/api/portfolio/'.length)).toLowerCase();
    const user = db.prepare("SELECT id FROM users WHERE LOWER(username) = ? AND role = 'student'").get(username);
    if (!user) return sendJson(res, 404, { error: 'Student portfolio not found.' });

    db.prepare('UPDATE users SET views = views + 1 WHERE id = ?').run(user.id);
    const portfolio = getFullPortfolioByUserId(user.id);
    return sendJson(res, 200, { portfolio });
  }

  // Public Certificate Verification
  if (method === 'GET' && pathname.startsWith('/api/verify/')) {
    const code = decodeURIComponent(pathname.slice('/api/verify/'.length)).trim().toUpperCase();
    if (!code) return sendJson(res, 400, { error: 'Credential code is required.' });

    const cert = db
      .prepare(
        `SELECT c.*, u.username, u.full_name, u.university, u.department, u.avatar_color
         FROM certificates c
         JOIN users u ON c.user_id = u.id
         WHERE UPPER(c.credential_code) = ?`
      )
      .get(code);

    if (!cert) {
      return sendJson(res, 404, {
        valid: false,
        status: 'not_found',
        message: `No certificate found matching credential code "${code}".`,
      });
    }

    const expectedHash = computeCertificateHash({
      username: cert.username,
      title: cert.title,
      issuer: cert.issuer,
      issueDate: cert.issue_date,
      credentialCode: cert.credential_code,
    });
    const hashMatches = expectedHash === cert.integrity_hash;

    return sendJson(res, 200, {
      valid: cert.status === 'verified' && hashMatches,
      hashMatches,
      checkedAt: new Date().toISOString(),
      certificate: cert,
    });
  }

  // Authenticated Student CRUD
  if (pathname === '/api/skills' && method === 'POST') {
    const authUser = getAuthUser(req);
    if (!authUser) return sendJson(res, 401, { error: 'Unauthorized' });
    const body = await parseBody(req);
    const name = String(body.name || '').trim();
    if (!name) return sendJson(res, 400, { error: 'Skill name is required.' });

    db.prepare('INSERT INTO skills (user_id, name, category, level, years) VALUES (?, ?, ?, ?, ?)').run(
      authUser.id,
      name,
      String(body.category || 'Technical').trim(),
      ['Beginner', 'Intermediate', 'Advanced', 'Expert'].includes(body.level) ? body.level : 'Intermediate',
      Number(body.years) || 1
    );
    return sendJson(res, 201, { user: getFullPortfolioByUserId(authUser.id) });
  }

  if (pathname.startsWith('/api/skills/') && method === 'DELETE') {
    const authUser = getAuthUser(req);
    if (!authUser) return sendJson(res, 401, { error: 'Unauthorized' });
    const id = Number(pathname.split('/').pop());
    db.prepare('DELETE FROM skills WHERE id = ? AND user_id = ?').run(id, authUser.id);
    return sendJson(res, 200, { user: getFullPortfolioByUserId(authUser.id) });
  }

  if (pathname === '/api/achievements' && method === 'POST') {
    const authUser = getAuthUser(req);
    if (!authUser) return sendJson(res, 401, { error: 'Unauthorized' });
    const body = await parseBody(req);
    if (!body.title || !body.issuer || !body.date_awarded) {
      return sendJson(res, 400, { error: 'Title, issuer, and date awarded are required.' });
    }
    db.prepare(
      'INSERT INTO achievements (user_id, title, issuer, date_awarded, category, description) VALUES (?, ?, ?, ?, ?, ?)'
    ).run(
      authUser.id,
      String(body.title).trim(),
      String(body.issuer).trim(),
      String(body.date_awarded).trim(),
      String(body.category || 'Academic').trim(),
      String(body.description || '').trim()
    );
    return sendJson(res, 201, { user: getFullPortfolioByUserId(authUser.id) });
  }

  if (pathname.startsWith('/api/achievements/') && method === 'DELETE') {
    const authUser = getAuthUser(req);
    if (!authUser) return sendJson(res, 401, { error: 'Unauthorized' });
    const id = Number(pathname.split('/').pop());
    db.prepare('DELETE FROM achievements WHERE id = ? AND user_id = ?').run(id, authUser.id);
    return sendJson(res, 200, { user: getFullPortfolioByUserId(authUser.id) });
  }

  if (pathname === '/api/projects' && method === 'POST') {
    const authUser = getAuthUser(req);
    if (!authUser) return sendJson(res, 401, { error: 'Unauthorized' });
    const body = await parseBody(req);
    if (!body.title || !body.summary) {
      return sendJson(res, 400, { error: 'Project title and summary are required.' });
    }
    db.prepare(
      `INSERT INTO projects (user_id, title, role, tech_stack, summary, highlights, repo_url, demo_url, featured)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      authUser.id,
      String(body.title).trim(),
      String(body.role || 'Developer').trim(),
      String(body.tech_stack || '').trim(),
      String(body.summary).trim(),
      String(body.highlights || '').trim(),
      String(body.repo_url || '').trim(),
      String(body.demo_url || '').trim(),
      body.featured ? 1 : 0
    );
    return sendJson(res, 201, { user: getFullPortfolioByUserId(authUser.id) });
  }

  if (pathname.startsWith('/api/projects/') && method === 'DELETE') {
    const authUser = getAuthUser(req);
    if (!authUser) return sendJson(res, 401, { error: 'Unauthorized' });
    const id = Number(pathname.split('/').pop());
    db.prepare('DELETE FROM projects WHERE id = ? AND user_id = ?').run(id, authUser.id);
    return sendJson(res, 200, { user: getFullPortfolioByUserId(authUser.id) });
  }

  if (pathname === '/api/certificates' && method === 'POST') {
    const authUser = getAuthUser(req);
    if (!authUser) return sendJson(res, 401, { error: 'Unauthorized' });
    const body = await parseBody(req);
    if (!body.title || !body.issuer || !body.issue_date) {
      return sendJson(res, 400, { error: 'Certificate title, issuer, and issue date are required.' });
    }
    const title = String(body.title).trim();
    const issuer = String(body.issuer).trim();
    const issueDate = String(body.issue_date).trim();
    const code = String(body.credential_code || generateCredentialCode(authUser.username))
      .trim()
      .toUpperCase();
    const hash = computeCertificateHash({
      username: authUser.username,
      title,
      issuer,
      issueDate,
      credentialCode: code,
    });

    try {
      db.prepare(
        `INSERT INTO certificates (user_id, title, issuer, issue_date, expiry_date, credential_code, integrity_hash, status, description)
         VALUES (?, ?, ?, ?, ?, ?, ?, 'pending', ?)`
      ).run(
        authUser.id,
        title,
        issuer,
        issueDate,
        String(body.expiry_date || '').trim(),
        code,
        hash,
        String(body.description || '').trim()
      );
    } catch {
      return sendJson(res, 409, { error: 'Credential code already exists. Please try another.' });
    }

    return sendJson(res, 201, { user: getFullPortfolioByUserId(authUser.id) });
  }

  if (pathname.startsWith('/api/certificates/') && method === 'DELETE') {
    const authUser = getAuthUser(req);
    if (!authUser) return sendJson(res, 401, { error: 'Unauthorized' });
    const id = Number(pathname.split('/').pop());
    db.prepare('DELETE FROM certificates WHERE id = ? AND user_id = ?').run(id, authUser.id);
    return sendJson(res, 200, { user: getFullPortfolioByUserId(authUser.id) });
  }

  if (pathname === '/api/extracurriculars' && method === 'POST') {
    const authUser = getAuthUser(req);
    if (!authUser) return sendJson(res, 401, { error: 'Unauthorized' });
    const body = await parseBody(req);
    if (!body.activity || !body.organization || !body.role || !body.duration) {
      return sendJson(res, 400, { error: 'Activity, organization, role, and duration are required.' });
    }
    db.prepare(
      `INSERT INTO extracurriculars (user_id, activity, organization, role, duration, description)
       VALUES (?, ?, ?, ?, ?, ?)`
    ).run(
      authUser.id,
      String(body.activity).trim(),
      String(body.organization).trim(),
      String(body.role).trim(),
      String(body.duration).trim(),
      String(body.description || '').trim()
    );
    return sendJson(res, 201, { user: getFullPortfolioByUserId(authUser.id) });
  }

  if (pathname.startsWith('/api/extracurriculars/') && method === 'DELETE') {
    const authUser = getAuthUser(req);
    if (!authUser) return sendJson(res, 401, { error: 'Unauthorized' });
    const id = Number(pathname.split('/').pop());
    db.prepare('DELETE FROM extracurriculars WHERE id = ? AND user_id = ?').run(id, authUser.id);
    return sendJson(res, 200, { user: getFullPortfolioByUserId(authUser.id) });
  }

  // Faculty Verifier Endpoints
  if (method === 'GET' && pathname === '/api/verifier/certificates') {
    const authUser = getAuthUser(req);
    if (!authUser || authUser.role !== 'verifier') {
      return sendJson(res, 403, { error: 'Verifier role required.' });
    }
    const status = searchParams.get('status');
    let query = `
      SELECT c.*, u.username, u.full_name, u.department, u.university
      FROM certificates c
      JOIN users u ON c.user_id = u.id
    `;
    const params = [];
    if (status && ['pending', 'verified', 'revoked'].includes(status)) {
      query += ' WHERE c.status = ?';
      params.push(status);
    }
    query += ' ORDER BY CASE c.status WHEN "pending" THEN 0 WHEN "verified" THEN 1 ELSE 2 END, c.id DESC';
    const certificates = db.prepare(query).all(...params);
    return sendJson(res, 200, { certificates });
  }

  if (method === 'PATCH' && pathname.startsWith('/api/verifier/certificates/')) {
    const authUser = getAuthUser(req);
    if (!authUser || authUser.role !== 'verifier') {
      return sendJson(res, 403, { error: 'Verifier role required.' });
    }
    const id = Number(pathname.split('/').pop());
    const body = await parseBody(req);
    const nextStatus = body.status;
    if (!['verified', 'revoked', 'pending'].includes(nextStatus)) {
      return sendJson(res, 400, { error: 'Invalid status.' });
    }
    db.prepare(
      `UPDATE certificates
       SET status = ?, verified_by = ?, verified_at = ?
       WHERE id = ?`
    ).run(
      nextStatus,
      nextStatus === 'pending' ? '' : authUser.full_name,
      nextStatus === 'pending' ? '' : new Date().toISOString(),
      id
    );
    return sendJson(res, 200, { ok: true });
  }

  return sendJson(res, 404, { error: 'API endpoint not found.' });
}

const server = http.createServer(async (req, res) => {
  try {
    const urlObj = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
    if (urlObj.pathname.startsWith('/api/')) {
      await handleApi(req, res, urlObj);
      return;
    }
    serveStatic(req, res, urlObj.pathname);
  } catch (err) {
    console.error('Server error:', err);
    sendJson(res, 500, { error: err.message || 'Internal Server Error' });
  }
});

server.listen(PORT, () => {
  console.log(`FolioVerse — Digital Student Portfolio & Achievement Showcase running at http://localhost:${PORT}`);
});
