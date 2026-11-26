# FolioVerse — Digital Student Portfolio & Achievement Showcase

A full-stack web platform enabling students to create and showcase their academic achievements, skills, projects, certificates, and extracurricular activities in one unified digital portfolio, featuring **cryptographic certificate verification**, **dynamic resume generation**, and **skill-based student discovery**.

## Project Structure

```
Micro Project 3/
├── package.json            # Project manifest & start script
├── server.js               # Node.js HTTP server, REST API & static file host
├── db/
│   └── database.js         # SQLite schema (node:sqlite) & seeded sample data
├── utils/
│   └── auth.js             # scrypt password hashing, HMAC tokens & SHA-256 cert hashing
├── data/
│   └── portfolio.db        # Auto-generated SQLite database
└── public/
    ├── index.html          # Single-page application shell
    ├── css/
    │   └── styles.css      # Responsive design system, dark/light theme & print CSS
    └── js/
        ├── api.js          # REST API client
        └── app.js          # Frontend SPA views, router, resume builder & dashboards
```

## Key Features

1. **Skill-Based Student Discovery**: Search and filter students by multi-select skills, department, minimum GPA, verified certificate status, and sort order.
2. **Public Digital Student Portfolio**: Shareable portfolio showcasing bio, academic metrics, skills matrix, featured projects, academic honors, certificates, and extracurricular leadership.
3. **Certificate Verification Portal**: Public credential lookup validating certificate authenticity, student ownership, faculty verifier status, and SHA-256 integrity hash.
4. **Faculty Verifier Panel**: Authorized verifier workflow to approve (`verified`) or `revoke` student-submitted certificates.
5. **Dynamic Resume Generator**: Live A4 preview with 3 templates (*Modern Minimal*, *Executive Classic*, *Tech Compact*), section toggles, **Print / Save as PDF**, and **Markdown (.md) export**.
6. **Student Dashboard**: Secure authentication (`scrypt` + HMAC-SHA256) with full CRUD management for profile, skills, projects, certificates, achievements, and extracurriculars.

## Running Locally

Requires **Node.js >= 22.5** (uses built-in `node:sqlite` — zero external `npm` dependencies required):

```bash
node server.js
```

Then open **http://localhost:3000** in your browser.

### Demo Accounts
- **Student**: `arjun@student.edu` / `Student@123` (or click **Demo Student** in Sign In)
- **Faculty Verifier**: `verifier@folioverse.edu` / `Verifier@123` (or click **Demo Faculty Verifier** in Sign In)
