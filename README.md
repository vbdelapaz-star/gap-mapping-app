# Gap Mapping — TVET Innovation Landscape & Learner Needs

A client-side web application built for **GitHub Pages** deployment to support TVET curriculum workshops, qualification gap mapping, National Qualification Standards benchmarking, AI-assisted evaluation, and mandatory Human-in-the-Loop (HITL) Quality Assurance sign-off.

## Features
- **Qualifications & Inputs Registry (CRUD):** Manage baseline qualifications, Industry 4.0 / Green / Digital skill demands, learner profiles, and target flexible learning modes.
- **Reference & Qualification Standards Library (IndexedDB + PDF.js / Mammoth.js):** Upload Training Regulations (`.pdf`, `.docx`, `.txt`, `.md`, `.csv`, `.json`) or paste competency standards directly in the browser. Automatically extracts Units of Competency and keywords, allows one-click conversion of standard units into Gap sticky notes, and grounds AI evaluations.
- **Interactive Gap Mapping Board:** Four-pillar Miro-style sticky-note board (*Competency-Based TVET*, *Industry 4.0 & Digital*, *Green Economy*, *Delivery Mode & Access*) with severity badges and QA verification toggles.
- **Innovation Opportunities Synthesis (3–5 Target):** Prioritizes 3 to 5 interventions with impact and feasibility scoring.
- **One-Page Executive Problem Statement:** Structured 5-part problem statement builder with instant executive sheet preview and print layout.
- **AI Assessment & Mandatory Human QA:** Supports both the offline **Built-in TVET Heuristic Evaluator v1.1** (grounded with Reference Library standards) and live **OpenAI-Compatible** or **Native Anthropic Claude** REST APIs. Enforces Human-in-the-Loop governance so AI outputs remain strictly advisory until signed off by a **QA Evaluator** or **System Admin**.
- **Multi-Format Exports:** Print/View, PDF (`.pdf`), Word (`.doc`), Excel (`.xlsx`), and full JSON workspace backup/restore.

## GitHub Pages Deployment
1. Push all files in this folder (`index.html`, `README.md`, `css/styles.css`, and `js/*.js`) to the root of your GitHub repository.
2. Go to **Settings → Pages**, set **Source** to **Deploy from a branch**, select `main` and `/ (root)`, and click **Save**.
3. Open your published GitHub Pages URL. All data persists locally in the browser (`localStorage` and `IndexedDB`).
