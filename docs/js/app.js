const state = {
  user: null,
  stats: { students: 0, projects: 0, verifiedCertificates: 0, skills: 0 },
  discovery: {
    q: '',
    selectedSkills: [],
    department: '',
    gradYear: '',
    minGpa: '',
    verifiedOnly: false,
    sort: 'featured',
    students: [],
    facets: { departments: [], topSkills: [] },
  },
  dashboardTab: 'profile',
  resumeConfig: {
    username: '',
    template: 'modern',
    includeSummary: true,
    includeSkills: true,
    includeProjects: true,
    includeAchievements: true,
    includeCertificates: true,
    includeExtracurriculars: true,
  },
};

const appEl = document.getElementById('app');

function esc(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function initials(name) {
  return String(name || 'ST')
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || '')
    .join('');
}

function toast(message, type = 'info') {
  const container = document.getElementById('toast-container');
  const el = document.createElement('div');
  el.className = `toast ${type}`;
  el.textContent = message;
  container.appendChild(el);
  setTimeout(() => el.remove(), 3400);
}

function navigate(hash) {
  window.location.hash = hash;
}

/* Theme */
function initTheme() {
  const saved = localStorage.getItem('folioverse_theme') || 'light';
  document.documentElement.setAttribute('data-theme', saved);
  const btn = document.getElementById('theme-toggle');
  btn.textContent = saved === 'dark' ? '☀️' : '🌙';
  btn.addEventListener('click', () => {
    const next = document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', next);
    localStorage.setItem('folioverse_theme', next);
    btn.textContent = next === 'dark' ? '☀️' : '🌙';
  });
}

/* Auth Modal & Header */
function openAuthModal(tab = 'login') {
  const modal = document.getElementById('auth-modal');
  modal.classList.remove('hidden');
  switchAuthTab(tab);
}

function closeAuthModal() {
  document.getElementById('auth-modal').classList.add('hidden');
}

function switchAuthTab(tab) {
  document.querySelectorAll('.auth-tab').forEach((b) => {
    b.classList.toggle('active', b.dataset.authTab === tab);
  });
  document.getElementById('login-form').classList.toggle('hidden', tab !== 'login');
  document.getElementById('register-form').classList.toggle('hidden', tab !== 'register');
}

function renderAuthControls() {
  const el = document.getElementById('auth-controls');
  if (!state.user) {
    el.innerHTML = `
      <button class="btn btn-outline btn-sm" id="btn-signin">Sign In</button>
      <button class="btn btn-primary btn-sm" id="btn-signup">Create Portfolio</button>
    `;
    document.getElementById('btn-signin').onclick = () => openAuthModal('login');
    document.getElementById('btn-signup').onclick = () => openAuthModal('register');
    return;
  }

  const dashRoute = state.user.role === 'verifier' ? '#/verifier' : '#/dashboard';
  const dashLabel = state.user.role === 'verifier' ? 'Verifier Panel' : 'My Dashboard';

  el.innerHTML = `
    <a href="${dashRoute}" class="btn btn-primary btn-sm">${dashLabel}</a>
    <button class="btn btn-ghost btn-sm" id="btn-logout">Sign Out</button>
  `;
  document.getElementById('btn-logout').onclick = () => {
    Api.setToken('');
    state.user = null;
    renderAuthControls();
    toast('Signed out successfully');
    if (window.location.hash.startsWith('#/dashboard') || window.location.hash.startsWith('#/verifier')) {
      navigate('#/');
    } else {
      route();
    }
  };
}

function initAuthModal() {
  document.querySelectorAll('[data-close-modal]').forEach((el) => {
    el.addEventListener('click', closeAuthModal);
  });
  document.querySelectorAll('.auth-tab').forEach((btn) => {
    btn.addEventListener('click', () => switchAuthTab(btn.dataset.authTab));
  });

  document.getElementById('login-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    try {
      const res = await Api.login({
        identifier: fd.get('identifier'),
        password: fd.get('password'),
      });
      Api.setToken(res.token);
      state.user = res.user;
      closeAuthModal();
      renderAuthControls();
      toast(`Welcome back, ${res.user.full_name}!`, 'success');
      navigate(res.user.role === 'verifier' ? '#/verifier' : '#/dashboard');
    } catch (err) {
      toast(err.message, 'error');
    }
  });

  document.getElementById('register-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    try {
      const res = await Api.register({
        full_name: fd.get('full_name'),
        username: fd.get('username'),
        email: fd.get('email'),
        password: fd.get('password'),
        department: fd.get('department'),
        grad_year: Number(fd.get('grad_year')),
        headline: fd.get('headline'),
      });
      Api.setToken(res.token);
      state.user = res.user;
      closeAuthModal();
      renderAuthControls();
      toast('Portfolio created! Add your skills and projects.', 'success');
      navigate('#/dashboard');
    } catch (err) {
      toast(err.message, 'error');
    }
  });

  document.getElementById('demo-student-btn').addEventListener('click', async () => {
    try {
      const res = await Api.login({ identifier: 'arjun@student.edu', password: 'Student@123' });
      Api.setToken(res.token);
      state.user = res.user;
      closeAuthModal();
      renderAuthControls();
      toast('Signed in as Demo Student (Arjun Sharma)', 'success');
      navigate('#/dashboard');
    } catch (err) {
      toast(err.message, 'error');
    }
  });

  document.getElementById('demo-verifier-btn').addEventListener('click', async () => {
    try {
      const res = await Api.login({ identifier: 'verifier@folioverse.edu', password: 'Verifier@123' });
      Api.setToken(res.token);
      state.user = res.user;
      closeAuthModal();
      renderAuthControls();
      toast('Signed in as Faculty Verifier (Dr. Meera Kulkarni)', 'success');
      navigate('#/verifier');
    } catch (err) {
      toast(err.message, 'error');
    }
  });
}

/* View: Discovery */
async function renderDiscovery() {
  const health = await Api.getHealth().catch(() => ({ stats: state.stats }));
  state.stats = health.stats || state.stats;

  appEl.innerHTML = `
    <section class="hero">
      <div class="container hero-grid">
        <div>
          <span class="hero-pill">✨ Verified Student Talent & Achievement Showcase</span>
          <h1>Discover Verified Student Portfolios, Projects & Skills</h1>
          <p>
            A unified digital portfolio platform for students to showcase academic achievements,
            projects, verified certificates, and extracurricular leadership—with instant resume generation
            and skill-based talent discovery.
          </p>
          <div style="display:flex; gap:10px; flex-wrap:wrap;">
            <a href="#/verify" class="btn btn-primary">Verify a Certificate</a>
            <a href="#/resume" class="btn btn-outline">Open Resume Generator</a>
          </div>
        </div>
        <div class="hero-stats">
          <div class="stat-card"><strong>${state.stats.students}</strong><span>Student Portfolios</span></div>
          <div class="stat-card"><strong>${state.stats.verifiedCertificates}</strong><span>Verified Certificates</span></div>
          <div class="stat-card"><strong>${state.stats.projects}</strong><span>Showcased Projects</span></div>
          <div class="stat-card"><strong>${state.stats.skills}</strong><span>Indexed Skills</span></div>
        </div>
      </div>
    </section>

    <section class="section">
      <div class="container">
        <div class="filter-panel">
          <div class="filter-row">
            <input id="disc-q" class="input" type="search" placeholder="Search by name, skill, project, or department..." value="${esc(state.discovery.q)}" />
            <select id="disc-dept">
              <option value="">All Departments</option>
            </select>
            <select id="disc-gpa">
              <option value="">Any GPA</option>
              <option value="8.5">GPA 8.5+</option>
              <option value="9.0">GPA 9.0+</option>
            </select>
            <select id="disc-sort">
              <option value="featured">Sort: Featured</option>
              <option value="verified">Sort: Most Verified</option>
              <option value="gpa">Sort: Highest GPA</option>
              <option value="projects">Sort: Most Projects</option>
            </select>
            <label style="display:flex; align-items:center; gap:6px; font-size:0.85rem; white-space:nowrap; cursor:pointer;">
              <input type="checkbox" id="disc-verified" ${state.discovery.verifiedOnly ? 'checked' : ''} />
              Verified Only
            </label>
          </div>
          <div class="skill-facets" id="skill-facets"></div>
        </div>

        <div id="discovery-results" class="cards-grid"></div>
      </div>
    </section>
  `;

  document.getElementById('disc-gpa').value = state.discovery.minGpa;
  document.getElementById('disc-sort').value = state.discovery.sort;

  const qInput = document.getElementById('disc-q');
  const deptSel = document.getElementById('disc-dept');
  const gpaSel = document.getElementById('disc-gpa');
  const sortSel = document.getElementById('disc-sort');
  const verCheck = document.getElementById('disc-verified');

  let debounceTimer;
  qInput.addEventListener('input', () => {
    clearTimeout(debounceTimer);
    debounceTimer = setTimeout(() => {
      state.discovery.q = qInput.value;
      loadDiscoveryResults();
    }, 220);
  });

  deptSel.addEventListener('change', () => {
    state.discovery.department = deptSel.value;
    loadDiscoveryResults();
  });

  gpaSel.addEventListener('change', () => {
    state.discovery.minGpa = gpaSel.value;
    loadDiscoveryResults();
  });

  sortSel.addEventListener('change', () => {
    state.discovery.sort = sortSel.value;
    loadDiscoveryResults();
  });

  verCheck.addEventListener('change', () => {
    state.discovery.verifiedOnly = verCheck.checked;
    loadDiscoveryResults();
  });

  await loadDiscoveryResults();
}

async function loadDiscoveryResults() {
  const params = {
    q: state.discovery.q,
    skill: state.discovery.selectedSkills.join(','),
    department: state.discovery.department,
    minGpa: state.discovery.minGpa,
    verifiedOnly: state.discovery.verifiedOnly ? 'true' : 'false',
    sort: state.discovery.sort,
  };

  const data = await Api.discover(params);
  state.discovery.students = data.students;
  state.discovery.facets = data.facets;

  // Populate department dropdown
  const deptSel = document.getElementById('disc-dept');
  if (deptSel) {
    const current = state.discovery.department;
    deptSel.innerHTML =
      '<option value="">All Departments</option>' +
      data.facets.departments
        .map((d) => `<option value="${esc(d)}" ${d === current ? 'selected' : ''}>${esc(d)}</option>`)
        .join('');
  }

  // Render skill pills
  const facetsEl = document.getElementById('skill-facets');
  if (facetsEl) {
    facetsEl.innerHTML =
      '<span class="muted" style="font-size:0.82rem; font-weight:600;">Filter by Skill:</span>' +
      data.facets.topSkills
        .map((sk) => {
          const active = state.discovery.selectedSkills.includes(sk.name);
          return `<button class="chip ${active ? 'active' : ''}" data-skill-chip="${esc(sk.name)}">${esc(sk.name)} (${sk.count})</button>`;
        })
        .join('') +
      (state.discovery.selectedSkills.length
        ? '<button class="btn btn-ghost btn-sm" id="clear-skills">Clear Skills</button>'
        : '');

    facetsEl.querySelectorAll('[data-skill-chip]').forEach((btn) => {
      btn.onclick = () => {
        const name = btn.dataset.skillChip;
        const idx = state.discovery.selectedSkills.indexOf(name);
        if (idx >= 0) state.discovery.selectedSkills.splice(idx, 1);
        else state.discovery.selectedSkills.push(name);
        loadDiscoveryResults();
      };
    });

    const clearBtn = document.getElementById('clear-skills');
    if (clearBtn) {
      clearBtn.onclick = () => {
        state.discovery.selectedSkills = [];
        loadDiscoveryResults();
      };
    }
  }

  const grid = document.getElementById('discovery-results');
  if (!grid) return;

  if (!data.students.length) {
    grid.innerHTML = `
      <div class="card" style="grid-column: 1 / -1; text-align:center; padding: 36px;">
        <h3>No matching student portfolios found</h3>
        <p class="muted">Try removing a skill filter or broadening your search query.</p>
      </div>
    `;
    return;
  }

  grid.innerHTML = data.students
    .map(
      (st) => `
      <article class="card">
        <div class="student-header">
          <div class="avatar" style="background:${esc(st.avatar_color)}">${initials(st.full_name)}</div>
          <div>
            <h3 style="margin:0; font-size:1.05rem;">${esc(st.full_name)}</h3>
            <div class="muted" style="font-size:0.82rem;">${esc(st.department)} • Class of ${esc(st.grad_year)}</div>
          </div>
        </div>
        <div style="font-size:0.9rem; font-weight:500;">${esc(st.headline)}</div>
        <div class="tags">
          ${st.skills
            .slice(0, 5)
            .map((sk) => `<span class="badge badge-primary">${esc(sk.name)}</span>`)
            .join('')}
          ${st.skills.length > 5 ? `<span class="badge badge-neutral">+${st.skills.length - 5}</span>` : ''}
        </div>
        <div class="card-metrics">
          <span>GPA: <strong>${Number(st.gpa).toFixed(2)}</strong></span>
          <span>Projects: <strong>${st.projectCount}</strong></span>
          <span>Verified Certs: <strong>${st.verifiedCertificateCount}</strong></span>
        </div>
        <div class="card-actions">
          <a href="#/portfolio/${esc(st.username)}" class="btn btn-primary btn-sm" style="flex:1;">View Portfolio</a>
          <a href="#/resume/${esc(st.username)}" class="btn btn-outline btn-sm">Resume</a>
        </div>
      </article>
    `
    )
    .join('');
}

/* View: Public Portfolio */
async function renderPortfolio(username) {
  appEl.innerHTML = `<div class="container section"><p class="muted">Loading portfolio...</p></div>`;
  try {
    const { portfolio: p } = await Api.getPortfolio(username);

    appEl.innerHTML = `
      <div class="container section">
        <div class="portfolio-banner">
          <div class="portfolio-identity">
            <div class="avatar avatar-lg" style="background:${esc(p.avatar_color)}">${initials(p.full_name)}</div>
            <div>
              <div style="display:flex; align-items:center; gap:10px; flex-wrap:wrap;">
                <h1 style="margin:0; font-size:1.75rem;">${esc(p.full_name)}</h1>
                <span class="badge badge-verified">✓ Verified Student</span>
              </div>
              <p style="margin:4px 0 8px; font-weight:600; color:var(--primary);">${esc(p.headline)}</p>
              <div class="muted" style="font-size:0.88rem; margin-bottom:10px;">
                ${esc(p.university)} • ${esc(p.department)} • Class of ${esc(p.grad_year)} • GPA: <strong>${Number(p.gpa).toFixed(2)}/10</strong>
                ${p.location ? ` • ${esc(p.location)}` : ''}
              </div>
              <p style="margin:0 0 12px; font-size:0.94rem;">${esc(p.bio)}</p>
              <div class="tags">
                ${p.github_url ? `<a href="${esc(p.github_url)}" target="_blank" rel="noopener" class="badge badge-neutral">GitHub ↗</a>` : ''}
                ${p.linkedin_url ? `<a href="${esc(p.linkedin_url)}" target="_blank" rel="noopener" class="badge badge-neutral">LinkedIn ↗</a>` : ''}
                ${p.website_url ? `<a href="${esc(p.website_url)}" target="_blank" rel="noopener" class="badge badge-neutral">Website ↗</a>` : ''}
                <span class="badge badge-neutral">👁 ${p.views} profile views</span>
              </div>
            </div>
          </div>

          <div style="display:flex; flex-direction:column; gap:8px; min-width:190px;">
            <a href="#/resume/${esc(p.username)}" class="btn btn-primary">Generate Resume</a>
            <button id="copy-portfolio-link" class="btn btn-outline">Copy Share Link</button>
            <a href="#/" class="btn btn-ghost">← Back to Discovery</a>
          </div>
        </div>

        <div class="portfolio-section">
          <h2>Skills & Proficiency <span class="muted" style="font-size:0.85rem;">${p.skills.length} skills</span></h2>
          <div class="tags">
            ${
              p.skills.length
                ? p.skills
                    .map(
                      (sk) =>
                        `<span class="badge badge-primary" style="padding:6px 12px; font-size:0.84rem;">${esc(sk.name)} · ${esc(sk.level)}</span>`
                    )
                    .join('')
                : '<span class="muted">No skills added yet.</span>'
            }
          </div>
        </div>

        <div class="portfolio-section">
          <h2>Projects Showcase <span class="muted" style="font-size:0.85rem;">${p.projects.length} projects</span></h2>
          <div class="cards-grid">
            ${
              p.projects.length
                ? p.projects
                    .map(
                      (pr) => `
                  <div class="item-box" style="margin-top:0; display:flex; flex-direction:column; gap:8px;">
                    <div style="display:flex; justify-content:space-between; align-items:flex-start; gap:8px;">
                      <strong style="font-size:1.02rem;">${esc(pr.title)}</strong>
                      ${pr.featured ? '<span class="badge badge-primary">Featured</span>' : ''}
                    </div>
                    <div class="muted" style="font-size:0.82rem;">Role: ${esc(pr.role)}</div>
                    <p style="margin:0; font-size:0.9rem;">${esc(pr.summary)}</p>
                    ${pr.highlights ? `<div style="font-size:0.84rem; color:var(--success);">★ ${esc(pr.highlights)}</div>` : ''}
                    <div class="tags">
                      ${pr.tech_stack
                        .split(',')
                        .map((t) => t.trim())
                        .filter(Boolean)
                        .map((t) => `<span class="badge badge-neutral">${esc(t)}</span>`)
                        .join('')}
                    </div>
                    <div style="display:flex; gap:10px; margin-top:auto; padding-top:6px;">
                      ${pr.repo_url ? `<a href="${esc(pr.repo_url)}" target="_blank" rel="noopener" class="btn btn-outline btn-sm">Source Code ↗</a>` : ''}
                      ${pr.demo_url ? `<a href="${esc(pr.demo_url)}" target="_blank" rel="noopener" class="btn btn-primary btn-sm">Live Demo ↗</a>` : ''}
                    </div>
                  </div>
                `
                    )
                    .join('')
                : '<p class="muted">No projects added yet.</p>'
            }
          </div>
        </div>

        <div class="two-col">
          <div class="portfolio-section">
            <h2>Certificates & Credentials</h2>
            ${
              p.certificates.length
                ? p.certificates
                    .map(
                      (c) => `
                  <div class="item-box">
                    <div style="display:flex; justify-content:space-between; gap:8px; align-items:center;">
                      <strong>${esc(c.title)}</strong>
                      <span class="badge badge-${esc(c.status)}">${esc(c.status.toUpperCase())}</span>
                    </div>
                    <div class="muted" style="font-size:0.84rem; margin:4px 0;">
                      ${esc(c.issuer)} • Issued ${esc(c.issue_date)}
                    </div>
                    ${c.description ? `<p style="margin:6px 0; font-size:0.86rem;">${esc(c.description)}</p>` : ''}
                    <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; margin-top:8px; flex-wrap:wrap;">
                      <code style="font-size:0.78rem;">${esc(c.credential_code)}</code>
                      <a href="#/verify/${esc(c.credential_code)}" class="btn btn-outline btn-sm">Verify Credential →</a>
                    </div>
                  </div>
                `
                    )
                    .join('')
                : '<p class="muted">No certificates listed yet.</p>'
            }
          </div>

          <div>
            <div class="portfolio-section">
              <h2>Academic Achievements</h2>
              ${
                p.achievements.length
                  ? p.achievements
                      .map(
                        (a) => `
                    <div class="item-box">
                      <div style="display:flex; justify-content:space-between; gap:8px;">
                        <strong>${esc(a.title)}</strong>
                        <span class="badge badge-primary">${esc(a.category)}</span>
                      </div>
                      <div class="muted" style="font-size:0.83rem; margin:4px 0;">${esc(a.issuer)} • ${esc(a.date_awarded)}</div>
                      <p style="margin:4px 0 0; font-size:0.88rem;">${esc(a.description)}</p>
                    </div>
                  `
                      )
                      .join('')
                  : '<p class="muted">No academic achievements listed yet.</p>'
              }
            </div>

            <div class="portfolio-section">
              <h2>Extracurricular Activities</h2>
              ${
                p.extracurriculars.length
                  ? p.extracurriculars
                      .map(
                        (ex) => `
                    <div class="item-box">
                      <strong>${esc(ex.activity)}</strong>
                      <div class="muted" style="font-size:0.83rem; margin:3px 0;">${esc(ex.organization)} • ${esc(ex.role)} (${esc(ex.duration)})</div>
                      <p style="margin:4px 0 0; font-size:0.88rem;">${esc(ex.description)}</p>
                    </div>
                  `
                      )
                      .join('')
                  : '<p class="muted">No extracurricular activities listed yet.</p>'
              }
            </div>
          </div>
        </div>
      </div>
    `;

    document.getElementById('copy-portfolio-link').onclick = () => {
      navigator.clipboard?.writeText(window.location.href);
      toast('Portfolio link copied to clipboard!', 'success');
    };
  } catch (err) {
    appEl.innerHTML = `<div class="container section"><div class="card"><h2>Portfolio Not Found</h2><p class="muted">${esc(err.message)}</p><a href="#/" class="btn btn-primary">Return Home</a></div></div>`;
  }
}

/* View: Certificate Verification Portal */
async function renderVerify(prefillCode = '') {
  appEl.innerHTML = `
    <div class="container section">
      <div class="verify-box">
        <span class="hero-pill">🛡️ Cryptographic Credential Verification</span>
        <h1 style="margin:0 0 8px;">Verify Student Certificate</h1>
        <p class="muted" style="margin:0;">
          Enter a certificate credential code to validate its authenticity, issuing body, student ownership,
          and SHA-256 integrity hash against the institutional registry.
        </p>

        <form id="verify-form" class="verify-search">
          <input id="verify-code-input" class="input" type="text" placeholder="e.g. CERT-2025-ARJUN-DL01" value="${esc(prefillCode)}" required />
          <button type="submit" class="btn btn-primary">Verify</button>
        </form>

        <div style="display:flex; gap:8px; flex-wrap:wrap; align-items:center;">
          <span class="muted" style="font-size:0.8rem;">Sample Codes:</span>
          <button class="chip" data-sample-code="CERT-2025-ARJUN-DL01">CERT-2025-ARJUN-DL01 (Verified)</button>
          <button class="chip" data-sample-code="CERT-2025-PRIYA-UX01">CERT-2025-PRIYA-UX01 (Verified)</button>
          <button class="chip" data-sample-code="CERT-2025-ARJUN-OS03">CERT-2025-ARJUN-OS03 (Pending)</button>
        </div>

        <div id="verify-result"></div>
      </div>
    </div>
  `;

  const input = document.getElementById('verify-code-input');
  document.querySelectorAll('[data-sample-code]').forEach((btn) => {
    btn.onclick = () => {
      input.value = btn.dataset.sampleCode;
      runVerify(input.value);
    };
  });

  document.getElementById('verify-form').addEventListener('submit', (e) => {
    e.preventDefault();
    runVerify(input.value);
  });

  if (prefillCode) {
    runVerify(prefillCode);
  }
}

async function runVerify(code) {
  const resultEl = document.getElementById('verify-result');
  resultEl.innerHTML = `<p class="muted" style="margin-top:16px;">Checking registry...</p>`;
  try {
    const data = await Api.verifyCertificate(code.trim());
    const c = data.certificate;
    const isVerified = data.valid;
    resultEl.innerHTML = `
      <div class="receipt ${isVerified ? '' : 'invalid'}">
        <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; margin-bottom:12px;">
          <strong style="font-size:1.15rem;">
            ${isVerified ? '✅ Authentic & Verified Certificate' : c.status === 'pending' ? '⏳ Pending Faculty Verification' : '❌ Revoked or Invalid Certificate'}
          </strong>
          <span class="badge badge-${esc(c.status)}">${esc(c.status.toUpperCase())}</span>
        </div>

        <div class="grid-2" style="margin-bottom:12px; font-size:0.92rem;">
          <div><strong>Certificate:</strong> ${esc(c.title)}</div>
          <div><strong>Issuer:</strong> ${esc(c.issuer)}</div>
          <div><strong>Student:</strong> <a href="#/portfolio/${esc(c.username)}">${esc(c.full_name)}</a></div>
          <div><strong>Department:</strong> ${esc(c.department)}</div>
          <div><strong>Issue Date:</strong> ${esc(c.issue_date)}</div>
          <div><strong>Verified By:</strong> ${esc(c.verified_by || 'Awaiting review')}</div>
        </div>

        <div style="margin-top:10px;">
          <span class="muted" style="font-size:0.8rem;">SHA-256 Integrity Hash (${data.hashMatches ? 'Match Confirmed' : 'Mismatch'}):</span>
          <code class="hash-code">${esc(c.integrity_hash)}</code>
        </div>
        <div class="muted" style="font-size:0.78rem; margin-top:8px;">
          Checked at ${new Date(data.checkedAt).toLocaleString()}
        </div>
      </div>
    `;
  } catch (err) {
    resultEl.innerHTML = `
      <div class="receipt invalid">
        <strong>❌ Verification Failed</strong>
        <p style="margin:6px 0 0;">${esc(err.message)}</p>
      </div>
    `;
  }
}

/* View: Resume Generator */
async function renderResume(usernameParam = '') {
  const disc = await Api.discover({});
  const students = disc.students;
  const targetUsername =
    usernameParam ||
    state.resumeConfig.username ||
    (state.user?.role === 'student' ? state.user.username : students[0]?.username || '');

  state.resumeConfig.username = targetUsername;

  appEl.innerHTML = `
    <div class="container section">
      <div class="resume-layout">
        <aside class="resume-controls no-print">
          <h2 style="margin:0 0 12px; font-size:1.15rem;">Resume Generator</h2>
          <label class="field">
            <span>Select Student Portfolio</span>
            <select id="res-student">
              ${students
                .map(
                  (s) =>
                    `<option value="${esc(s.username)}" ${s.username === targetUsername ? 'selected' : ''}>${esc(s.full_name)} (${esc(s.department)})</option>`
                )
                .join('')}
            </select>
          </label>

          <label class="field">
            <span>Resume Template</span>
            <select id="res-template">
              <option value="modern">Modern Minimal</option>
              <option value="classic">Executive Classic</option>
              <option value="compact">Tech Compact</option>
            </select>
          </label>

          <div style="margin:14px 0; display:flex; flex-direction:column; gap:8px; font-size:0.88rem;">
            <strong>Include Sections:</strong>
            <label><input type="checkbox" id="chk-summary" ${state.resumeConfig.includeSummary ? 'checked' : ''} /> Professional Summary</label>
            <label><input type="checkbox" id="chk-skills" ${state.resumeConfig.includeSkills ? 'checked' : ''} /> Technical Skills</label>
            <label><input type="checkbox" id="chk-projects" ${state.resumeConfig.includeProjects ? 'checked' : ''} /> Projects</label>
            <label><input type="checkbox" id="chk-achievements" ${state.resumeConfig.includeAchievements ? 'checked' : ''} /> Academic Achievements</label>
            <label><input type="checkbox" id="chk-certs" ${state.resumeConfig.includeCertificates ? 'checked' : ''} /> Verified Certificates</label>
            <label><input type="checkbox" id="chk-extra" ${state.resumeConfig.includeExtracurriculars ? 'checked' : ''} /> Extracurriculars</label>
          </div>

          <button id="btn-print-resume" class="btn btn-primary btn-full" style="margin-bottom:8px;">
            🖨️ Print / Save as PDF
          </button>
          <button id="btn-download-md" class="btn btn-outline btn-full">
            ⬇ Export Markdown (.md)
          </button>
        </aside>

        <div id="resume-preview-area"></div>
      </div>
    </div>
  `;

  document.getElementById('res-template').value = state.resumeConfig.template;

  let currentPortfolio = null;

  async function refreshPreview() {
    if (!state.resumeConfig.username) return;
    const { portfolio } = await Api.getPortfolio(state.resumeConfig.username);
    currentPortfolio = portfolio;
    renderResumeSheet(portfolio);
  }

  function renderResumeSheet(p) {
    const cfg = state.resumeConfig;
    const tplClass =
      cfg.template === 'classic'
        ? 'template-classic'
        : cfg.template === 'compact'
        ? 'template-compact'
        : '';

    const links = [p.email, p.location, p.github_url, p.linkedin_url, p.website_url]
      .filter(Boolean)
      .map((l) => esc(l))
      .join(' • ');

    document.getElementById('resume-preview-area').innerHTML = `
      <div class="resume-sheet ${tplClass}">
        <div class="resume-header">
          <h1>${esc(p.full_name)}</h1>
          <div style="font-weight:600; color:#334155; margin-bottom:4px;">${esc(p.headline)}</div>
          <div style="font-size:0.84rem; color:#475569;">${links}</div>
          <div style="font-size:0.84rem; color:#475569; margin-top:4px;">
            <strong>${esc(p.university)}</strong> — ${esc(p.department)} (Class of ${esc(p.grad_year)}) • GPA: <strong>${Number(p.gpa).toFixed(2)}/10</strong>
          </div>
        </div>

        ${
          cfg.includeSummary && p.bio
            ? `<div class="resume-sec"><h3>Summary</h3><p style="margin:0; font-size:0.92rem;">${esc(p.bio)}</p></div>`
            : ''
        }

        ${
          cfg.includeSkills && p.skills.length
            ? `<div class="resume-sec">
                <h3>Skills</h3>
                <div style="font-size:0.9rem;">
                  ${p.skills.map((s) => `<strong>${esc(s.name)}</strong> (${esc(s.level)})`).join(' • ')}
                </div>
              </div>`
            : ''
        }

        ${
          cfg.includeProjects && p.projects.length
            ? `<div class="resume-sec">
                <h3>Projects</h3>
                ${p.projects
                  .map(
                    (pr) => `
                  <div style="margin-bottom:10px;">
                    <div style="display:flex; justify-content:space-between;">
                      <strong>${esc(pr.title)} — <span style="font-weight:normal;">${esc(pr.role)}</span></strong>
                      <span style="font-size:0.82rem; color:#475569;">${esc(pr.tech_stack)}</span>
                    </div>
                    <div style="font-size:0.9rem;">${esc(pr.summary)} ${pr.highlights ? `<em>(${esc(pr.highlights)})</em>` : ''}</div>
                  </div>
                `
                  )
                  .join('')}
              </div>`
            : ''
        }

        ${
          cfg.includeAchievements && p.achievements.length
            ? `<div class="resume-sec">
                <h3>Academic Achievements</h3>
                <ul style="margin:0; padding-left:18px; font-size:0.9rem;">
                  ${p.achievements
                    .map(
                      (a) =>
                        `<li><strong>${esc(a.title)}</strong> — ${esc(a.issuer)} (${esc(a.date_awarded)}): ${esc(a.description)}</li>`
                    )
                    .join('')}
                </ul>
              </div>`
            : ''
        }

        ${
          cfg.includeCertificates && p.certificates.length
            ? `<div class="resume-sec">
                <h3>Certificates & Verified Credentials</h3>
                <ul style="margin:0; padding-left:18px; font-size:0.9rem;">
                  ${p.certificates
                    .map(
                      (c) =>
                        `<li><strong>${esc(c.title)}</strong> — ${esc(c.issuer)} (${esc(c.issue_date)}) · ID: <code>${esc(c.credential_code)}</code> [${esc(c.status.toUpperCase())}]</li>`
                    )
                    .join('')}
                </ul>
              </div>`
            : ''
        }

        ${
          cfg.includeExtracurriculars && p.extracurriculars.length
            ? `<div class="resume-sec">
                <h3>Extracurricular Leadership</h3>
                <ul style="margin:0; padding-left:18px; font-size:0.9rem;">
                  ${p.extracurriculars
                    .map(
                      (e) =>
                        `<li><strong>${esc(e.role)}</strong>, ${esc(e.activity)} (${esc(e.organization)}, ${esc(e.duration)}) — ${esc(e.description)}</li>`
                    )
                    .join('')}
                </ul>
              </div>`
            : ''
        }
      </div>
    `;
  }

  document.getElementById('res-student').onchange = (e) => {
    state.resumeConfig.username = e.target.value;
    refreshPreview();
  };
  document.getElementById('res-template').onchange = (e) => {
    state.resumeConfig.template = e.target.value;
    if (currentPortfolio) renderResumeSheet(currentPortfolio);
  };

  const bindChk = (id, key) => {
    document.getElementById(id).onchange = (e) => {
      state.resumeConfig[key] = e.target.checked;
      if (currentPortfolio) renderResumeSheet(currentPortfolio);
    };
  };
  bindChk('chk-summary', 'includeSummary');
  bindChk('chk-skills', 'includeSkills');
  bindChk('chk-projects', 'includeProjects');
  bindChk('chk-achievements', 'includeAchievements');
  bindChk('chk-certs', 'includeCertificates');
  bindChk('chk-extra', 'includeExtracurriculars');

  document.getElementById('btn-print-resume').onclick = () => window.print();

  document.getElementById('btn-download-md').onclick = () => {
    if (!currentPortfolio) return;
    const p = currentPortfolio;
    const md = [
      `# ${p.full_name}`,
      `**${p.headline}**`,
      `${p.university} | ${p.department} | Class of ${p.grad_year} | GPA: ${p.gpa}/10`,
      '',
      `## Summary`,
      p.bio,
      '',
      `## Skills`,
      p.skills.map((s) => `- **${s.name}** (${s.level})`).join('\n'),
      '',
      `## Projects`,
      p.projects.map((pr) => `- **${pr.title}** (${pr.tech_stack}): ${pr.summary}`).join('\n'),
      '',
      `## Certificates`,
      p.certificates.map((c) => `- **${c.title}** — ${c.issuer} (Code: \`${c.credential_code}\`, ${c.status})`).join('\n'),
    ].join('\n');

    const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `${p.username}-resume.md`;
    a.click();
  };

  await refreshPreview();
}

/* View: Student Dashboard */
async function renderDashboard() {
  if (!state.user) {
    openAuthModal('login');
    appEl.innerHTML = `<div class="container section"><div class="card"><h2>Sign In Required</h2><p class="muted">Please sign in or create a portfolio to access your dashboard.</p></div></div>`;
    return;
  }

  const u = state.user;
  const completeness = Math.min(
    100,
    20 +
      (u.skills.length ? 20 : 0) +
      (u.projects.length ? 20 : 0) +
      (u.certificates.length ? 20 : 0) +
      (u.achievements.length || u.extracurriculars.length ? 20 : 0)
  );

  appEl.innerHTML = `
    <div class="container section">
      <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:12px; margin-bottom:20px;">
        <div>
          <h1 style="margin:0;">Student Portfolio Dashboard</h1>
          <p class="muted" style="margin:4px 0 0;">Completeness: <strong>${completeness}%</strong> • Profile Views: <strong>${u.views}</strong></p>
        </div>
        <div style="display:flex; gap:8px;">
          <a href="#/portfolio/${esc(u.username)}" class="btn btn-outline">View Public Portfolio ↗</a>
          <a href="#/resume/${esc(u.username)}" class="btn btn-primary">Generate Resume</a>
        </div>
      </div>

      <div class="dash-tabs">
        ${[
          ['profile', 'Profile'],
          ['skills', `Skills (${u.skills.length})`],
          ['projects', `Projects (${u.projects.length})`],
          ['certificates', `Certificates (${u.certificates.length})`],
          ['achievements', `Achievements (${u.achievements.length})`],
          ['extracurriculars', `Extracurriculars (${u.extracurriculars.length})`],
        ]
          .map(
            ([id, label]) =>
              `<button class="dash-tab ${state.dashboardTab === id ? 'active' : ''}" data-dtab="${id}">${label}</button>`
          )
          .join('')}
      </div>

      <div id="dash-panel" class="portfolio-section"></div>
    </div>
  `;

  document.querySelectorAll('[data-dtab]').forEach((btn) => {
    btn.onclick = () => {
      state.dashboardTab = btn.dataset.dtab;
      renderDashboard();
    };
  });

  renderDashboardTab(u);
}

function renderDashboardTab(u) {
  const panel = document.getElementById('dash-panel');
  const tab = state.dashboardTab;

  if (tab === 'profile') {
    panel.innerHTML = `
      <h2>Edit Profile</h2>
      <form id="profile-form">
        <div class="grid-2">
          <label class="field"><span>Full Name</span><input name="full_name" class="input" value="${esc(u.full_name)}" required /></label>
          <label class="field"><span>Headline</span><input name="headline" class="input" value="${esc(u.headline)}" /></label>
          <label class="field"><span>University</span><input name="university" class="input" value="${esc(u.university)}" /></label>
          <label class="field"><span>Department</span><input name="department" class="input" value="${esc(u.department)}" /></label>
          <label class="field"><span>Graduation Year</span><input name="grad_year" type="number" class="input" value="${esc(u.grad_year)}" /></label>
          <label class="field"><span>GPA (out of 10)</span><input name="gpa" type="number" step="0.01" min="0" max="10" class="input" value="${esc(u.gpa)}" /></label>
          <label class="field"><span>Location</span><input name="location" class="input" value="${esc(u.location)}" /></label>
          <label class="field"><span>GitHub URL</span><input name="github_url" class="input" value="${esc(u.github_url)}" /></label>
          <label class="field"><span>LinkedIn URL</span><input name="linkedin_url" class="input" value="${esc(u.linkedin_url)}" /></label>
          <label class="field"><span>Personal Website</span><input name="website_url" class="input" value="${esc(u.website_url)}" /></label>
        </div>
        <label class="field"><span>Bio / Summary</span><textarea name="bio" rows="3" class="input">${esc(u.bio)}</textarea></label>
        <button type="submit" class="btn btn-primary">Save Profile</button>
      </form>
    `;
    document.getElementById('profile-form').onsubmit = async (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      try {
        const res = await Api.updateProfile(Object.fromEntries(fd.entries()));
        state.user = res.user;
        toast('Profile updated!', 'success');
        renderDashboard();
      } catch (err) {
        toast(err.message, 'error');
      }
    };
  } else if (tab === 'skills') {
    panel.innerHTML = `
      <h2>Manage Skills</h2>
      <form id="skill-form" class="grid-2" style="margin-bottom:18px;">
        <input name="name" class="input" placeholder="Skill name (e.g. React, Python)" required />
        <select name="level" class="input">
          <option>Beginner</option><option selected>Intermediate</option><option>Advanced</option><option>Expert</option>
        </select>
        <input name="category" class="input" placeholder="Category (e.g. Frontend, AI)" value="Technical" />
        <button type="submit" class="btn btn-primary">+ Add Skill</button>
      </form>
      <div class="tags">
        ${u.skills
          .map(
            (s) => `
          <span class="badge badge-primary" style="padding:7px 12px; gap:8px;">
            ${esc(s.name)} (${esc(s.level)})
            <button data-del-skill="${s.id}" style="border:none; background:none; color:inherit; cursor:pointer; font-weight:700;">&times;</button>
          </span>
        `
          )
          .join('')}
      </div>
    `;
    document.getElementById('skill-form').onsubmit = async (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      const res = await Api.addSkill(Object.fromEntries(fd.entries()));
      state.user = res.user;
      toast('Skill added!', 'success');
      renderDashboard();
    };
    panel.querySelectorAll('[data-del-skill]').forEach((b) => {
      b.onclick = async () => {
        const res = await Api.deleteSkill(b.dataset.delSkill);
        state.user = res.user;
        renderDashboard();
      };
    });
  } else if (tab === 'projects') {
    panel.innerHTML = `
      <h2>Manage Projects</h2>
      <form id="proj-form" style="margin-bottom:20px;">
        <div class="grid-2">
          <label class="field"><span>Project Title</span><input name="title" class="input" required /></label>
          <label class="field"><span>Role</span><input name="role" class="input" value="Lead Developer" /></label>
          <label class="field"><span>Tech Stack (comma separated)</span><input name="tech_stack" class="input" placeholder="React, Node.js, SQLite" /></label>
          <label class="field"><span>Impact / Highlights</span><input name="highlights" class="input" placeholder="e.g. 500+ active users" /></label>
          <label class="field"><span>GitHub Repo URL</span><input name="repo_url" class="input" /></label>
          <label class="field"><span>Live Demo URL</span><input name="demo_url" class="input" /></label>
        </div>
        <label class="field"><span>Project Summary</span><textarea name="summary" rows="2" class="input" required></textarea></label>
        <label style="display:flex; gap:8px; align-items:center; margin-bottom:12px;">
          <input type="checkbox" name="featured" /> Feature on top of portfolio
        </label>
        <button type="submit" class="btn btn-primary">+ Add Project</button>
      </form>
      ${u.projects
        .map(
          (pr) => `
        <div class="item-box" style="display:flex; justify-content:space-between; gap:12px; align-items:flex-start;">
          <div>
            <strong>${esc(pr.title)}</strong> <span class="muted">(${esc(pr.tech_stack)})</span>
            <p style="margin:4px 0 0; font-size:0.88rem;">${esc(pr.summary)}</p>
          </div>
          <button class="btn btn-danger btn-sm" data-del-proj="${pr.id}">Delete</button>
        </div>
      `
        )
        .join('')}
    `;
    document.getElementById('proj-form').onsubmit = async (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      const body = Object.fromEntries(fd.entries());
      body.featured = fd.get('featured') === 'on';
      const res = await Api.addProject(body);
      state.user = res.user;
      toast('Project added!', 'success');
      renderDashboard();
    };
    panel.querySelectorAll('[data-del-proj]').forEach((b) => {
      b.onclick = async () => {
        const res = await Api.deleteProject(b.dataset.delProj);
        state.user = res.user;
        renderDashboard();
      };
    });
  } else if (tab === 'certificates') {
    panel.innerHTML = `
      <h2>Manage Certificates</h2>
      <p class="muted" style="margin-top:0;">New certificates receive a unique credential code & SHA-256 hash and enter the Faculty Verifier queue.</p>
      <form id="cert-form" style="margin-bottom:20px;">
        <div class="grid-2">
          <label class="field"><span>Certificate Title</span><input name="title" class="input" required /></label>
          <label class="field"><span>Issuing Organization</span><input name="issuer" class="input" required /></label>
          <label class="field"><span>Issue Date</span><input name="issue_date" type="date" class="input" required /></label>
          <label class="field"><span>Custom Code (optional)</span><input name="credential_code" class="input" placeholder="Auto-generated if blank" /></label>
        </div>
        <label class="field"><span>Description</span><input name="description" class="input" /></label>
        <button type="submit" class="btn btn-primary">+ Submit Certificate</button>
      </form>
      ${u.certificates
        .map(
          (c) => `
        <div class="item-box" style="display:flex; justify-content:space-between; gap:12px; align-items:center; flex-wrap:wrap;">
          <div>
            <strong>${esc(c.title)}</strong> <span class="badge badge-${esc(c.status)}">${esc(c.status)}</span>
            <div class="muted" style="font-size:0.83rem;">${esc(c.issuer)} • <code>${esc(c.credential_code)}</code></div>
          </div>
          <div style="display:flex; gap:8px;">
            <a href="#/verify/${esc(c.credential_code)}" class="btn btn-outline btn-sm">Verify Link</a>
            <button class="btn btn-danger btn-sm" data-del-cert="${c.id}">Delete</button>
          </div>
        </div>
      `
        )
        .join('')}
    `;
    document.getElementById('cert-form').onsubmit = async (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      try {
        const res = await Api.addCertificate(Object.fromEntries(fd.entries()));
        state.user = res.user;
        toast('Certificate submitted with SHA-256 hash!', 'success');
        renderDashboard();
      } catch (err) {
        toast(err.message, 'error');
      }
    };
    panel.querySelectorAll('[data-del-cert]').forEach((b) => {
      b.onclick = async () => {
        const res = await Api.deleteCertificate(b.dataset.delCert);
        state.user = res.user;
        renderDashboard();
      };
    });
  } else if (tab === 'achievements') {
    panel.innerHTML = `
      <h2>Academic Achievements</h2>
      <form id="ach-form" style="margin-bottom:20px;">
        <div class="grid-2">
          <label class="field"><span>Achievement Title</span><input name="title" class="input" required /></label>
          <label class="field"><span>Issuer / Organization</span><input name="issuer" class="input" required /></label>
          <label class="field"><span>Date Awarded</span><input name="date_awarded" type="date" class="input" required /></label>
          <label class="field"><span>Category</span><input name="category" class="input" value="Academic Honor" /></label>
        </div>
        <label class="field"><span>Description</span><input name="description" class="input" /></label>
        <button type="submit" class="btn btn-primary">+ Add Achievement</button>
      </form>
      ${u.achievements
        .map(
          (a) => `
        <div class="item-box" style="display:flex; justify-content:space-between; gap:12px;">
          <div>
            <strong>${esc(a.title)}</strong> <span class="muted">(${esc(a.issuer)}, ${esc(a.date_awarded)})</span>
            <p style="margin:4px 0 0; font-size:0.86rem;">${esc(a.description)}</p>
          </div>
          <button class="btn btn-danger btn-sm" data-del-ach="${a.id}">Delete</button>
        </div>
      `
        )
        .join('')}
    `;
    document.getElementById('ach-form').onsubmit = async (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      const res = await Api.addAchievement(Object.fromEntries(fd.entries()));
      state.user = res.user;
      toast('Achievement added!', 'success');
      renderDashboard();
    };
    panel.querySelectorAll('[data-del-ach]').forEach((b) => {
      b.onclick = async () => {
        const res = await Api.deleteAchievement(b.dataset.delAch);
        state.user = res.user;
        renderDashboard();
      };
    });
  } else if (tab === 'extracurriculars') {
    panel.innerHTML = `
      <h2>Extracurricular Activities</h2>
      <form id="extra-form" style="margin-bottom:20px;">
        <div class="grid-2">
          <label class="field"><span>Activity / Club</span><input name="activity" class="input" required /></label>
          <label class="field"><span>Organization</span><input name="organization" class="input" required /></label>
          <label class="field"><span>Role</span><input name="role" class="input" required /></label>
          <label class="field"><span>Duration</span><input name="duration" class="input" placeholder="2024 - 2026" required /></label>
        </div>
        <label class="field"><span>Impact / Description</span><input name="description" class="input" /></label>
        <button type="submit" class="btn btn-primary">+ Add Activity</button>
      </form>
      ${u.extracurriculars
        .map(
          (ex) => `
        <div class="item-box" style="display:flex; justify-content:space-between; gap:12px;">
          <div>
            <strong>${esc(ex.activity)}</strong> — ${esc(ex.role)} (${esc(ex.duration)})
            <p style="margin:4px 0 0; font-size:0.86rem;">${esc(ex.description)}</p>
          </div>
          <button class="btn btn-danger btn-sm" data-del-extra="${ex.id}">Delete</button>
        </div>
      `
        )
        .join('')}
    `;
    document.getElementById('extra-form').onsubmit = async (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      const res = await Api.addExtracurricular(Object.fromEntries(fd.entries()));
      state.user = res.user;
      toast('Activity added!', 'success');
      renderDashboard();
    };
    panel.querySelectorAll('[data-del-extra]').forEach((b) => {
      b.onclick = async () => {
        const res = await Api.deleteExtracurricular(b.dataset.delExtra);
        state.user = res.user;
        renderDashboard();
      };
    });
  }
}

/* View: Faculty Verifier Panel */
async function renderVerifierPanel() {
  if (!state.user || state.user.role !== 'verifier') {
    appEl.innerHTML = `<div class="container section"><div class="card"><h2>Faculty Verifier Access Only</h2><p class="muted">Sign in with a Faculty Verifier account (or click "Demo Faculty Verifier" in Sign In) to review student certificates.</p></div></div>`;
    return;
  }

  const { certificates } = await Api.listVerifierCertificates();
  appEl.innerHTML = `
    <div class="container section">
      <h1 style="margin:0 0 6px;">Faculty Credential Verification Panel</h1>
      <p class="muted" style="margin:0 0 20px;">Review, verify, or revoke student-submitted certificates across the institution.</p>
      <div class="portfolio-section">
        ${certificates
          .map(
            (c) => `
          <div class="item-box" style="display:flex; justify-content:space-between; align-items:center; gap:14px; flex-wrap:wrap;">
            <div>
              <strong>${esc(c.title)}</strong> <span class="badge badge-${esc(c.status)}">${esc(c.status.toUpperCase())}</span>
              <div class="muted" style="font-size:0.85rem;">
                Student: <a href="#/portfolio/${esc(c.username)}">${esc(c.full_name)}</a> (${esc(c.department)}) • Issuer: ${esc(c.issuer)}
              </div>
              <code style="font-size:0.78rem;">${esc(c.credential_code)}</code>
            </div>
            <div style="display:flex; gap:8px;">
              ${
                c.status !== 'verified'
                  ? `<button class="btn btn-success btn-sm" data-verify-id="${c.id}" data-status="verified">✓ Verify</button>`
                  : ''
              }
              ${
                c.status !== 'revoked'
                  ? `<button class="btn btn-danger btn-sm" data-verify-id="${c.id}" data-status="revoked">Revoke</button>`
                  : ''
              }
            </div>
          </div>
        `
          )
          .join('')}
      </div>
    </div>
  `;

  document.querySelectorAll('[data-verify-id]').forEach((btn) => {
    btn.onclick = async () => {
      await Api.updateCertificateStatus(btn.dataset.verifyId, btn.dataset.status);
      toast(`Certificate marked as ${btn.dataset.status}`, 'success');
      renderVerifierPanel();
    };
  });
}

/* Router */
function setActiveNav(routeKey) {
  document.querySelectorAll('.nav-link').forEach((link) => {
    link.classList.toggle('active', link.dataset.route === routeKey);
  });
}

async function route() {
  const hash = window.location.hash || '#/';
  const parts = hash.slice(2).split('/').filter(Boolean);
  const root = parts[0] || '';

  if (!root) {
    setActiveNav('discover');
    await renderDiscovery();
  } else if (root === 'portfolio' && parts[1]) {
    setActiveNav('discover');
    await renderPortfolio(parts[1]);
  } else if (root === 'verify') {
    setActiveNav('verify');
    await renderVerify(parts[1] || '');
  } else if (root === 'resume') {
    setActiveNav('resume');
    await renderResume(parts[1] || '');
  } else if (root === 'dashboard') {
    setActiveNav('');
    await renderDashboard();
  } else if (root === 'verifier') {
    setActiveNav('');
    await renderVerifierPanel();
  } else {
    setActiveNav('discover');
    await renderDiscovery();
  }
}

async function bootstrap() {
  initTheme();
  initAuthModal();

  if (Api.getToken()) {
    try {
      const res = await Api.me();
      state.user = res.user;
    } catch {
      Api.setToken('');
    }
  }

  renderAuthControls();
  window.addEventListener('hashchange', route);
  await route();
}

bootstrap();
