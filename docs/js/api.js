const Api = {
  getToken() {
    return localStorage.getItem('folioverse_token') || '';
  },

  setToken(token) {
    if (token) localStorage.setItem('folioverse_token', token);
    else localStorage.removeItem('folioverse_token');
  },

  async request(path, options = {}) {
    const headers = { 'Content-Type': 'application/json', ...(options.headers || {}) };
    const token = this.getToken();
    if (token) headers.Authorization = `Bearer ${token}`;

    const res = await fetch(path, {
      ...options,
      headers,
      body: options.body ? JSON.stringify(options.body) : undefined,
    });

    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(data.error || `Request failed (${res.status})`);
    }
    return data;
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
