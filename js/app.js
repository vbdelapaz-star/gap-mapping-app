/**
 * Gap Mapping UI Controller (Debugged & Production-Hardened)
 * Renders all views, manages complete CRUD modals across every panel,
 * prevents XSS/quote-breakage via safe HTML escaping, enforces Human-in-the-Loop QA sign-off,
 * and coordinates multi-format exports.
 */

class GapMapApp {
  constructor() {
    this.activeTab = 'dashboard';
    this.libraryDocs = [];
    this.init();
  }

  escapeHtml(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  async init() {
    this.bindNavigation();
    this.bindGlobalSelectors();
    await this.refreshLibraryCache();
    this.render();
  }

  async refreshLibraryCache() {
    if (window.libraryStore) {
      try {
        this.libraryDocs = await window.libraryStore.getAllDocuments();
      } catch (e) {
        console.warn('Library IndexedDB read warning:', e);
        this.libraryDocs = [];
      }
    }
  }

  toast(message) {
    const container = document.getElementById('toastContainer');
    const el = document.createElement('div');
    el.className = 'toast';
    el.textContent = message;
    container.appendChild(el);
    setTimeout(() => el.remove(), 3800);
  }

  bindNavigation() {
    document.querySelectorAll('.nav-item[data-tab]').forEach(btn => {
      btn.addEventListener('click', () => {
        this.activeTab = btn.dataset.tab;
        document.getElementById('sidebar').classList.remove('open');
        this.render();
      });
    });

    document.getElementById('mobileMenuBtn').addEventListener('click', () => {
      document.getElementById('sidebar').classList.toggle('open');
    });
  }

  bindGlobalSelectors() {
    document.getElementById('programSelect').addEventListener('change', (e) => {
      window.store.setSelectedProgram(e.target.value);
      this.render();
    });

    document.getElementById('userSwitcher').addEventListener('change', (e) => {
      window.store.setCurrentUser(e.target.value);
      this.toast(`Switched active session to ${window.store.getCurrentUser().name} (${window.store.getCurrentUser().role})`);
      this.render();
    });
  }

  syncTopbarAndBadges() {
    const state = window.store.state;
    const currentUser = window.store.getCurrentUser();
    const selectedProg = window.store.getSelectedProgram();

    document.querySelectorAll('.nav-item[data-tab]').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.tab === this.activeTab);
    });

    const gaps = selectedProg ? window.store.getGapsByProgram(selectedProg.id) : [];
    const opps = selectedProg ? window.store.getOpportunitiesByProgram(selectedProg.id) : [];
    document.getElementById('badgePrograms').textContent = state.programs.length;
    document.getElementById('badgeLibrary').textContent = this.libraryDocs.length;
    document.getElementById('badgeGaps').textContent = gaps.length;
    document.getElementById('badgeOpps').textContent = `${opps.length}/5`;

    const progSel = document.getElementById('programSelect');
    progSel.innerHTML = state.programs.map(p =>
      `<option value="${this.escapeHtml(p.id)}" ${p.id === selectedProg?.id ? 'selected' : ''}>${this.escapeHtml(p.code)} — ${this.escapeHtml(p.title)}</option>`
    ).join('');

    const userSel = document.getElementById('userSwitcher');
    userSel.innerHTML = state.users.filter(u => u.status === 'Active').map(u =>
      `<option value="${this.escapeHtml(u.id)}" ${u.id === currentUser?.id ? 'selected' : ''}>${this.escapeHtml(u.name)} (${this.escapeHtml(u.role)})</option>`
    ).join('');

    const adminBtn = document.querySelector('.nav-item[data-tab="admin"]');
    if (adminBtn) {
      adminBtn.style.display = window.store.isAdmin() ? 'flex' : 'none';
      if (!window.store.isAdmin() && this.activeTab === 'admin') {
        this.activeTab = 'dashboard';
      }
    }
  }

  render() {
    this.syncTopbarAndBadges();
    const view = document.getElementById('viewContainer');
    switch (this.activeTab) {
      case 'dashboard': view.innerHTML = this.renderDashboard(); break;
      case 'programs': view.innerHTML = this.renderPrograms(); break;
      case 'library': view.innerHTML = this.renderLibrary(); break;
      case 'gapboard': view.innerHTML = this.renderGapBoard(); break;
      case 'opportunities': view.innerHTML = this.renderOpportunities(); break;
      case 'problem': view.innerHTML = this.renderProblemStatement(); break;
      case 'aiqa': view.innerHTML = this.renderAIQA(); break;
      case 'reports': view.innerHTML = this.renderReports(); break;
      case 'admin': view.innerHTML = this.renderAdmin(); break;
    }
  }

  getStatusBadge(status) {
    const safeStatus = this.escapeHtml(status);
    if (status === 'Finalized & QA Approved') return `<span class="badge badge-approved">&#10003; ${safeStatus}</span>`;
    if (status === 'Pending Human QA') return `<span class="badge badge-pending-qa">&#9888; ${safeStatus}</span>`;
    return `<span class="badge badge-draft">${safeStatus}</span>`;
  }

  /* ==================== 1. DASHBOARD ==================== */
  renderDashboard() {
    const prog = window.store.getSelectedProgram();
    if (!prog) return `<div class="card"><div class="card-body">No program found. Create a qualification first.</div></div>`;
    const gaps = window.store.getGapsByProgram(prog.id);
    const opps = window.store.getOpportunitiesByProgram(prog.id);
    const linkedDocs = this.libraryDocs.filter(d => d.programId === prog.id || d.programId === 'ALL');
    const verifiedGaps = gaps.filter(g => g.qaVerified).length;

    return `
      <div class="page-header">
        <div class="page-title">
          <h2>Workshop Overview: ${this.escapeHtml(prog.code)} — ${this.escapeHtml(prog.title)}</h2>
          <p>Theme Paper: <em>"TVET in the Future of Work: Why Innovation and Learning Must Meet"</em></p>
        </div>
        <div class="header-actions">
          ${this.getStatusBadge(prog.qaStatus)}
          <button class="btn btn-secondary" onclick="app.activeTab='library'; app.render();">Reference Library (${linkedDocs.length})</button>
          <button class="btn btn-primary" onclick="app.activeTab='gapboard'; app.render();">Open Gap Map Board</button>
        </div>
      </div>

      <div class="hitl-banner ${prog.qaStatus === 'Finalized & QA Approved' ? 'approved' : ''}">
        <div>
          <strong>Quality Assurance Governance Status: ${this.escapeHtml(prog.qaStatus)}</strong>
          <div style="font-size:0.84rem; color:#334155; margin-top:2px;">
            ${prog.qaStatus === 'Finalized & QA Approved'
              ? `Signed off by ${this.escapeHtml(prog.aiAssessment?.verifiedBy)} on ${new Date(prog.aiAssessment?.verifiedAt).toLocaleString()}.`
              : 'AI evaluation is advisory only. Human QA Evaluator or System Admin review & sign-off is required before finalization.'}
          </div>
        </div>
        <button class="btn btn-warning btn-sm" onclick="app.activeTab='aiqa'; app.render();">Review & QA Sign-Off</button>
      </div>

      <div class="kpi-grid">
        <div class="kpi-card">
          <span class="kpi-label">Identified Capability Gaps</span>
          <span class="kpi-value">${gaps.length}</span>
          <span class="kpi-sub">${verifiedGaps} of ${gaps.length} QA verified</span>
        </div>
        <div class="kpi-card">
          <span class="kpi-label">Innovation Opportunities</span>
          <span class="kpi-value">${opps.length} <small style="font-size:0.9rem;color:#64748b;">/ 3–5 target</small></span>
          <span class="kpi-sub">${opps.length >= 3 && opps.length <= 5 ? 'Within workshop target range' : 'Adjust to 3–5 opportunities'}</span>
        </div>
        <div class="kpi-card">
          <span class="kpi-label">Linked Reference Standards</span>
          <span class="kpi-value">${linkedDocs.length}</span>
          <span class="kpi-sub">Indexed in local browser library</span>
        </div>
        <div class="kpi-card">
          <span class="kpi-label">AI Advisory Score</span>
          <span class="kpi-value">${prog.aiAssessment?.score ?? '—'}<small style="font-size:0.9rem;">/100</small></span>
          <span class="kpi-sub">${prog.aiAssessment ? 'Evaluated (Human QA required)' : 'Not yet run'}</span>
        </div>
      </div>

      <div class="card">
        <div class="card-header">
          <h3>Qualification Baseline vs. Industry Demands & Learner Profile</h3>
          <button class="btn btn-secondary btn-sm" onclick="app.openProgramModal('${this.escapeHtml(prog.id)}')">Edit Baseline</button>
        </div>
        <div class="card-body">
          <div class="form-grid">
            <div>
              <strong>Current Qualification / Course Baseline</strong>
              <p style="font-size:0.86rem;color:#475569;margin-top:4px;">${this.escapeHtml(prog.currentQualificationBaseline)}</p>
            </div>
            <div>
              <strong>Industry 4.0, Green & Digital Skill Demands</strong>
              <p style="font-size:0.86rem;color:#475569;margin-top:4px;">${this.escapeHtml(prog.industrySkillDemands)}</p>
            </div>
            <div class="full-width" style="margin-top:0.5rem;">
              <strong>Learner Profile & Accessibility Needs</strong>
              <p style="font-size:0.86rem;color:#475569;margin-top:4px;">${this.escapeHtml(prog.learnerProfile)}</p>
            </div>
          </div>
        </div>
      </div>
    `;
  }

  /* ==================== 2. QUALIFICATIONS & PROGRAMS (CRUD) ==================== */
  renderPrograms() {
    const programs = window.store.state.programs;
    return `
      <div class="page-header">
        <div class="page-title">
          <h2>Qualifications & Programs Registry</h2>
          <p>Manage baseline courses, industry skill demands, and learner profiles (Full CRUD).</p>
        </div>
        <div class="header-actions">
          <button class="btn btn-primary" onclick="app.openProgramModal()">+ Add New Qualification</button>
        </div>
      </div>

      <div class="card">
        <div class="table-responsive">
          <table>
            <thead>
              <tr>
                <th>Code & Title</th>
                <th>Sector</th>
                <th>Target Flexible Modes</th>
                <th>QA Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              ${programs.map(p => `
                <tr>
                  <td>
                    <strong>${this.escapeHtml(p.code)}</strong> — ${this.escapeHtml(p.title)}
                    <div style="font-size:0.78rem;color:#64748b;margin-top:3px;">${this.escapeHtml((p.currentQualificationBaseline || '').slice(0, 95))}...</div>
                  </td>
                  <td>${this.escapeHtml(p.sector)}</td>
                  <td>${this.escapeHtml((p.targetFlexibleModes || []).join(', '))}</td>
                  <td>${this.getStatusBadge(p.qaStatus)}</td>
                  <td>
                    <div style="display:flex;gap:0.35rem;flex-wrap:wrap;">
                      <button class="btn btn-secondary btn-sm" onclick="window.store.setSelectedProgram('${this.escapeHtml(p.id)}'); app.activeTab='gapboard'; app.render();">Select</button>
                      <button class="btn btn-secondary btn-sm" onclick="app.openProgramModal('${this.escapeHtml(p.id)}')">Edit</button>
                      <button class="btn btn-danger btn-sm" onclick="app.handleDeleteProgram('${this.escapeHtml(p.id)}')">Delete</button>
                    </div>
                  </td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;
  }

  openProgramModal(id = null) {
    const prog = id ? window.store.state.programs.find(p => p.id === id) : null;
    const modes = ['Online', 'Blended', 'Modular', 'Distance'];
    const selectedModes = prog?.targetFlexibleModes || ['Blended', 'Modular'];

    this.openModal(prog ? 'Edit Qualification / Program' : 'Create Qualification / Program', `
      <form id="programForm">
        <div class="form-grid">
          <div class="form-group">
            <label>Qualification Code *</label>
            <input type="text" name="code" required value="${this.escapeHtml(prog?.code || '')}" placeholder="e.g., MTR-NCIII-2026" />
          </div>
          <div class="form-group">
            <label>Sector / Industry Cluster *</label>
            <input type="text" name="sector" required value="${this.escapeHtml(prog?.sector || '')}" placeholder="e.g., Industry 4.0 & Automation" />
          </div>
          <div class="form-group full-width">
            <label>Qualification / Course Title *</label>
            <input type="text" name="title" required value="${this.escapeHtml(prog?.title || '')}" placeholder="e.g., Mechatronics Servicing NC III" />
          </div>
          <div class="form-group full-width">
            <label>Current Qualification / Course Baseline *</label>
            <textarea name="currentQualificationBaseline" rows="3" required>${this.escapeHtml(prog?.currentQualificationBaseline || '')}</textarea>
          </div>
          <div class="form-group full-width">
            <label>Industry Skill Demands (Industry 4.0, Green & Digital Economy) *</label>
            <textarea name="industrySkillDemands" rows="3" required>${this.escapeHtml(prog?.industrySkillDemands || '')}</textarea>
          </div>
          <div class="form-group full-width">
            <label>Learner Profile & Needs *</label>
            <textarea name="learnerProfile" rows="2" required>${this.escapeHtml(prog?.learnerProfile || '')}</textarea>
          </div>
          <div class="form-group">
            <label>Current Delivery Mode</label>
            <input type="text" name="currentDeliveryMode" value="${this.escapeHtml(prog?.currentDeliveryMode || 'Face-to-Face Workshop (100% On-Site)')}" />
          </div>
          <div class="form-group">
            <label>Target Flexible Learning Modes</label>
            <div style="display:flex;gap:0.75rem;flex-wrap:wrap;padding-top:4px;">
              ${modes.map(m => `
                <label style="font-weight:400;display:flex;align-items:center;gap:4px;">
                  <input type="checkbox" name="modes" value="${m}" ${selectedModes.includes(m) ? 'checked' : ''} style="width:auto;" /> ${m}
                </label>
              `).join('')}
            </div>
          </div>
        </div>
      </form>
    `, () => {
      const form = document.getElementById('programForm');
      if (!form.reportValidity()) return;
      const fd = new FormData(form);
      const targetFlexibleModes = Array.from(form.querySelectorAll('input[name="modes"]:checked')).map(c => c.value);
      const payload = {
        code: fd.get('code'),
        title: fd.get('title'),
        sector: fd.get('sector'),
        currentQualificationBaseline: fd.get('currentQualificationBaseline'),
        industrySkillDemands: fd.get('industrySkillDemands'),
        learnerProfile: fd.get('learnerProfile'),
        currentDeliveryMode: fd.get('currentDeliveryMode'),
        targetFlexibleModes
      };
      if (prog) {
        window.store.updateProgram(prog.id, payload);
        this.toast('Qualification updated.');
      } else {
        window.store.createProgram(payload);
        this.toast('New qualification created.');
      }
      this.closeModal();
      this.render();
    });
  }

  handleDeleteProgram(id) {
    if (window.store.state.programs.length <= 1) {
      this.toast('Cannot delete the only remaining qualification.');
      return;
    }
    if (confirm('Delete this qualification and all associated gaps and opportunities?')) {
      window.store.deleteProgram(id);
      this.toast('Qualification deleted.');
      this.render();
    }
  }

  /* ==================== 3. REFERENCE & QUALIFICATION STANDARDS LIBRARY (CRUD) ==================== */
  renderLibrary() {
    const programs = window.store.state.programs;
    return `
      <div class="page-header">
        <div class="page-title">
          <h2>National Qualification Standards & Reference Library</h2>
          <p>Upload Training Regulations (PDF, DOCX, TXT, MD) or paste standards to ground Gap Mapping and AI Evaluation.</p>
        </div>
        <div class="header-actions">
          <button class="btn btn-primary" onclick="app.openLibraryUploadModal()">+ Upload / Add Reference Standard</button>
        </div>
      </div>

      <div class="card">
        <div class="card-header">
          <h3>Stored Reference Materials (${this.libraryDocs.length})</h3>
          <span style="font-size:0.78rem;color:#64748b;">Stored locally in IndexedDB</span>
        </div>
        <div class="table-responsive">
          <table>
            <thead>
              <tr>
                <th>Code & Document Title</th>
                <th>Document Type</th>
                <th>Linked Qualification</th>
                <th>Extracted Competency Units & Keywords</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              ${this.libraryDocs.length === 0 ? `
                <tr><td colspan="5" style="text-align:center;color:#64748b;padding:1.5rem;">
                  No National Qualification Standards uploaded yet. Click <strong>+ Upload / Add Reference Standard</strong> to add PDF, DOCX, or TXT standards.
                </td></tr>
              ` : this.libraryDocs.map(doc => {
                const linkedProg = programs.find(p => p.id === doc.programId);
                return `
                  <tr>
                    <td>
                      <strong>${this.escapeHtml(doc.code)}</strong> — ${this.escapeHtml(doc.title)}
                      <div style="font-size:0.76rem;color:#64748b;">File: ${this.escapeHtml(doc.fileName)} (${Math.max(1, Math.round((doc.fileSize || 0) / 1024))} KB)</div>
                    </td>
                    <td><span class="badge badge-medium">${this.escapeHtml(doc.docType)}</span></td>
                    <td>${doc.programId === 'ALL' ? 'All Qualifications (Global)' : (linkedProg ? `${this.escapeHtml(linkedProg.code)} — ${this.escapeHtml(linkedProg.title)}` : this.escapeHtml(doc.programId))}</td>
                    <td>
                      <div style="font-size:0.78rem;"><strong>${(doc.competencyUnits || []).length}</strong> competency units detected</div>
                      <div style="font-size:0.74rem;color:#475569;margin-top:2px;">Keywords: ${this.escapeHtml((doc.keywords || []).slice(0, 8).join(', '))}</div>
                    </td>
                    <td>
                      <div style="display:flex;gap:0.35rem;flex-wrap:wrap;">
                        <button class="btn btn-secondary btn-sm" onclick="app.openLibraryPreviewModal('${this.escapeHtml(doc.id)}')">Inspect</button>
                        <button class="btn btn-secondary btn-sm" onclick="app.openLibraryEditModal('${this.escapeHtml(doc.id)}')">Edit</button>
                        <button class="btn btn-danger btn-sm" onclick="app.handleDeleteLibraryDoc('${this.escapeHtml(doc.id)}')">Delete</button>
                      </div>
                    </td>
                  </tr>
                `;
              }).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;
  }

  openLibraryUploadModal() {
    const programs = window.store.state.programs;
    const docTypes = [
      'National Qualification Standard / TR',
      'Industry Skills Framework',
      'Theme Paper / Policy Brief',
      'Learner Needs / LMIR Report'
    ];

    this.openModal('Upload / Store Reference Standard', `
      <form id="libUploadForm">
        <div class="form-grid">
          <div class="form-group">
            <label>Standard / Reference Code *</label>
            <input type="text" name="code" required placeholder="e.g., TR-MTR-NCIII" />
          </div>
          <div class="form-group">
            <label>Document Category *</label>
            <select name="docType">
              ${docTypes.map(t => `<option value="${this.escapeHtml(t)}">${this.escapeHtml(t)}</option>`).join('')}
            </select>
          </div>
          <div class="form-group full-width">
            <label>Document Title *</label>
            <input type="text" name="title" required placeholder="e.g., TESDA Training Regulations - Mechatronics Servicing NC III" />
          </div>
          <div class="form-group full-width">
            <label>Link to Qualification / Program</label>
            <select name="programId">
              <option value="ALL">All Qualifications (Global Workshop Reference)</option>
              ${programs.map(p => `<option value="${this.escapeHtml(p.id)}" ${p.id === window.store.state.selectedProgramId ? 'selected' : ''}>${this.escapeHtml(p.code)} — ${this.escapeHtml(p.title)}</option>`).join('')}
            </select>
          </div>
          <div class="form-group full-width">
            <label>Upload File (PDF, DOCX, TXT, MD, CSV, JSON)</label>
            <input type="file" id="libFileInput" accept=".pdf,.docx,.txt,.md,.csv,.json" />
          </div>
          <div class="form-group full-width">
            <label>Or Paste Standard / Competency Text Directly (Optional if file uploaded)</label>
            <textarea name="rawTextOverride" rows="4" placeholder="Paste Units of Competency, Performance Criteria, or Industry Demand excerpts here..."></textarea>
          </div>
          <div class="form-group full-width">
            <label>Facilitator Notes</label>
            <input type="text" name="notes" placeholder="e.g., Section 2 Core Competencies for Industry 4.0 benchmarking" />
          </div>
        </div>
      </form>
    `, async () => {
      const form = document.getElementById('libUploadForm');
      if (!form.reportValidity()) return;
      const fd = new FormData(form);
      const fileInput = document.getElementById('libFileInput');
      const file = fileInput.files[0] || null;
      const manualText = (fd.get('rawTextOverride') || '').trim();

      if (!file && !manualText) {
        this.toast('Please upload a file (PDF/DOCX/TXT) or paste standard text.');
        return;
      }

      const saveBtn = document.getElementById('modalSaveBtn');
      saveBtn.disabled = true;
      saveBtn.textContent = 'Parsing & Indexing...';

      try {
        await window.libraryStore.createDocument({
          file,
          title: fd.get('title'),
          code: fd.get('code'),
          docType: fd.get('docType'),
          programId: fd.get('programId'),
          notes: fd.get('notes'),
          rawTextOverride: file ? undefined : manualText
        });
        await this.refreshLibraryCache();
        this.toast('Reference standard parsed and indexed in local library.');
        this.closeModal();
        this.render();
      } catch (err) {
        this.toast(`Library Upload Error: ${err.message}`);
      } finally {
        saveBtn.disabled = false;
        saveBtn.textContent = 'Save Changes';
      }
    });
  }

  openLibraryPreviewModal(id) {
    const doc = this.libraryDocs.find(d => d.id === id);
    if (!doc) return;
    const units = doc.competencyUnits || [];
    this.openModal(`Inspect Standard: ${doc.code} — ${doc.title}`, `
      <div style="margin-bottom:1rem;">
        <strong>Detected Competency Units (${units.length}):</strong>
        ${units.length === 0
          ? '<p style="font-size:0.84rem;color:#64748b;">No explicit unit headers matched; full text indexed for keyword & AI analysis.</p>'
          : `<ul style="padding-left:1.2rem;font-size:0.84rem;margin-top:4px;">
              ${units.map((u, idx) => `
                <li style="margin-bottom:4px;">
                  ${this.escapeHtml(u)}
                  <button type="button" class="btn btn-secondary btn-sm" style="margin-left:6px;padding:1px 6px;" onclick="app.convertUnitIndexToGap('${this.escapeHtml(doc.id)}', ${idx})">+ Map as Gap</button>
                </li>
              `).join('')}
            </ul>`}
      </div>
      <div>
        <strong>Extracted Plain Text Preview (First 2,500 chars):</strong>
        <pre style="white-space:pre-wrap;background:#f8fafc;border:1px solid #e2e8f0;padding:0.75rem;border-radius:6px;font-size:0.78rem;max-height:240px;overflow-y:auto;margin-top:4px;">${this.escapeHtml((doc.extractedText || '').slice(0, 2500))}</pre>
      </div>
    `, () => this.closeModal());
  }

  convertUnitIndexToGap(docId, unitIndex) {
    const doc = this.libraryDocs.find(d => d.id === docId);
    const unitTitle = doc?.competencyUnits?.[unitIndex];
    if (!unitTitle) return;
    this.convertUnitToGap(docId, unitTitle);
  }

  convertUnitToGap(docId, unitTitle) {
    const prog = window.store.getSelectedProgram();
    const doc = this.libraryDocs.find(d => d.id === docId);
    if (!prog) return;
    window.store.createGap({
      programId: prog.id,
      category: 'Competency-Based TVET',
      title: `Standard Alignment Gap: ${unitTitle.slice(0, 90)}`,
      currentState: `Current qualification baseline lacks full alignment with ${doc?.code || 'Reference Standard'}.`,
      desiredState: `Full competency mastery per ${doc?.code || 'National Qualification Standard'}: ${unitTitle}`,
      learnerImpact: 'Required for national certification readiness and industry parity.',
      severity: 'High'
    });
    this.toast('Created Gap Sticky Note from Reference Standard unit.');
    this.closeModal();
    this.activeTab = 'gapboard';
    this.render();
  }

  openLibraryEditModal(id) {
    const doc = this.libraryDocs.find(d => d.id === id);
    if (!doc) return;
    const programs = window.store.state.programs;
    this.openModal(`Edit Reference Standard: ${doc.code}`, `
      <form id="libEditForm">
        <div class="form-grid">
          <div class="form-group">
            <label>Standard Code *</label>
            <input type="text" name="code" required value="${this.escapeHtml(doc.code)}" />
          </div>
          <div class="form-group">
            <label>Linked Qualification</label>
            <select name="programId">
              <option value="ALL" ${doc.programId === 'ALL' ? 'selected' : ''}>All Qualifications</option>
              ${programs.map(p => `<option value="${this.escapeHtml(p.id)}" ${doc.programId === p.id ? 'selected' : ''}>${this.escapeHtml(p.code)} — ${this.escapeHtml(p.title)}</option>`).join('')}
            </select>
          </div>
          <div class="form-group full-width">
            <label>Document Title *</label>
            <input type="text" name="title" required value="${this.escapeHtml(doc.title)}" />
          </div>
          <div class="form-group full-width">
            <label>Indexed Standard Content *</label>
            <textarea name="extractedText" rows="6" required>${this.escapeHtml(doc.extractedText || '')}</textarea>
          </div>
        </div>
      </form>
    `, async () => {
      const form = document.getElementById('libEditForm');
      if (!form.reportValidity()) return;
      const fd = new FormData(form);
      await window.libraryStore.updateDocument(doc.id, {
        code: fd.get('code'),
        title: fd.get('title'),
        programId: fd.get('programId'),
        extractedText: fd.get('extractedText')
      });
      await this.refreshLibraryCache();
      this.toast('Reference standard updated and re-indexed.');
      this.closeModal();
      this.render();
    });
  }

  async handleDeleteLibraryDoc(id) {
    if (confirm('Delete this reference standard from local storage?')) {
      await window.libraryStore.deleteDocument(id);
      await this.refreshLibraryCache();
      this.toast('Reference document deleted.');
      this.render();
    }
  }

  /* ==================== 4. MIRO-STYLE GAP MAPPING BOARD (CRUD) ==================== */
  renderGapBoard() {
    const prog = window.store.getSelectedProgram();
    if (!prog) return '';
    const gaps = window.store.getGapsByProgram(prog.id);
    const linkedDocs = this.libraryDocs.filter(d => d.programId === prog.id || d.programId === 'ALL');
    const categories = [
      { key: 'Competency-Based TVET', cls: 'cat-competency' },
      { key: 'Industry 4.0 & Digital', cls: 'cat-industry40' },
      { key: 'Green Economy', cls: 'cat-green' },
      { key: 'Delivery Mode & Access', cls: 'cat-delivery' }
    ];

    return `
      <div class="page-header">
        <div class="page-title">
          <h2>Interactive Gap Mapping Board — ${this.escapeHtml(prog.code)}</h2>
          <p>Compare current qualification against industry demands & learner profiles across 4 TVET pillars.</p>
        </div>
        <div class="header-actions">
          <button class="btn btn-secondary" onclick="app.activeTab='library'; app.render();">Standards (${linkedDocs.length})</button>
          <button class="btn btn-primary" onclick="app.openGapModal()">+ Add Gap Sticky Note</button>
        </div>
      </div>

      ${linkedDocs.length > 0 ? `
        <div class="card" style="margin-bottom:1rem;">
          <div class="card-header">
            <h3>Linked Reference Standards for Benchmarking (${linkedDocs.length})</h3>
            <button class="btn btn-secondary btn-sm" onclick="app.openLibraryPreviewModal('${this.escapeHtml(linkedDocs[0].id)}')">Inspect Extracted Units</button>
          </div>
          <div class="card-body" style="padding:0.85rem 1.25rem;font-size:0.84rem;">
            <strong>Active Standards:</strong> ${linkedDocs.map(d => `${this.escapeHtml(d.code)} (${this.escapeHtml(d.title)})`).join(' | ')}
          </div>
        </div>
      ` : ''}

      <div class="miro-board-grid">
        ${categories.map(cat => {
          const items = gaps.filter(g => g.category === cat.key);
          return `
            <div class="board-column">
              <div class="board-col-header">
                <span class="board-col-title">${this.escapeHtml(cat.key)}</span>
                <span class="badge badge-draft">${items.length}</span>
              </div>
              ${items.length === 0 ? `<div style="font-size:0.8rem;color:#64748b;text-align:center;padding:1.5rem 0;">No gaps mapped in this pillar yet.</div>` : ''}
              ${items.map(g => `
                <div class="sticky-card ${cat.cls}">
                  <div class="sticky-meta">
                    <span class="badge badge-${this.escapeHtml((g.severity || 'high').toLowerCase())}">${this.escapeHtml(g.severity)}</span>
                    <span>${g.qaVerified ? '&#10003; QA Verified' : 'Pending QA'}</span>
                  </div>
                  <div class="sticky-title">${this.escapeHtml(g.title)}</div>
                  <div class="sticky-detail"><strong>Current:</strong> ${this.escapeHtml(g.currentState)}</div>
                  <div class="sticky-detail"><strong>Desired:</strong> ${this.escapeHtml(g.desiredState)}</div>
                  <div class="sticky-detail"><strong>Learner Impact:</strong> ${this.escapeHtml(g.learnerImpact)}</div>
                  <div class="sticky-actions">
                    ${window.store.canApproveQA() ? `<button class="btn btn-secondary btn-sm" onclick="app.toggleGapQA('${this.escapeHtml(g.id)}')">${g.qaVerified ? 'Unverify' : 'Verify QA'}</button>` : ''}
                    <button class="btn btn-secondary btn-sm" onclick="app.openGapModal('${this.escapeHtml(g.id)}')">Edit</button>
                    <button class="btn btn-danger btn-sm" onclick="app.handleDeleteGap('${this.escapeHtml(g.id)}')">Del</button>
                  </div>
                </div>
              `).join('')}
            </div>
          `;
        }).join('')}
      </div>
    `;
  }

  openGapModal(id = null) {
    const prog = window.store.getSelectedProgram();
    const gap = id ? window.store.state.gaps.find(g => g.id === id) : null;
    const categories = ['Competency-Based TVET', 'Industry 4.0 & Digital', 'Green Economy', 'Delivery Mode & Access'];

    this.openModal(gap ? 'Edit Gap Sticky Note' : 'Add Gap Sticky Note', `
      <form id="gapForm">
        <div class="form-grid">
          <div class="form-group">
            <label>TVET Pillar Category *</label>
            <select name="category">
              ${categories.map(c => `<option value="${this.escapeHtml(c)}" ${gap?.category === c ? 'selected' : ''}>${this.escapeHtml(c)}</option>`).join('')}
            </select>
          </div>
          <div class="form-group">
            <label>Gap Severity *</label>
            <select name="severity">
              ${['Critical', 'High', 'Medium'].map(s => `<option value="${s}" ${gap?.severity === s ? 'selected' : ''}>${s}</option>`).join('')}
            </select>
          </div>
          <div class="form-group full-width">
            <label>Gap Title *</label>
            <input type="text" name="title" required value="${this.escapeHtml(gap?.title || '')}" placeholder="e.g., Absence of IIoT Telemetry & Smart Sensor Diagnostics" />
          </div>
          <div class="form-group full-width">
            <label>Current Qualification State *</label>
            <textarea name="currentState" rows="2" required>${this.escapeHtml(gap?.currentState || '')}</textarea>
          </div>
          <div class="form-group full-width">
            <label>Desired Industry / Future-of-Work State *</label>
            <textarea name="desiredState" rows="2" required>${this.escapeHtml(gap?.desiredState || '')}</textarea>
          </div>
          <div class="form-group full-width">
            <label>Learner Profile Impact *</label>
            <textarea name="learnerImpact" rows="2" required>${this.escapeHtml(gap?.learnerImpact || '')}</textarea>
          </div>
        </div>
      </form>
    `, () => {
      const form = document.getElementById('gapForm');
      if (!form.reportValidity()) return;
      const fd = new FormData(form);
      const payload = {
        programId: prog.id,
        category: fd.get('category'),
        severity: fd.get('severity'),
        title: fd.get('title'),
        currentState: fd.get('currentState'),
        desiredState: fd.get('desiredState'),
        learnerImpact: fd.get('learnerImpact')
      };
      if (gap) {
        window.store.updateGap(gap.id, payload);
        this.toast('Gap sticky note updated.');
      } else {
        window.store.createGap(payload);
        this.toast('New gap added to board.');
      }
      this.closeModal();
      this.render();
    });
  }

  toggleGapQA(id) {
    const gap = window.store.state.gaps.find(g => g.id === id);
    if (!gap) return;
    window.store.updateGap(id, { qaVerified: !gap.qaVerified });
    this.toast(`Gap "${gap.title}" marked ${!gap.qaVerified ? 'QA Verified' : 'Pending QA'}.`);
    this.render();
  }

  handleDeleteGap(id) {
    if (confirm('Delete this gap card?')) {
      window.store.deleteGap(id);
      this.toast('Gap removed.');
      this.render();
    }
  }

  /* ==================== 5. INNOVATION OPPORTUNITIES (3-5 TARGET CRUD) ==================== */
  renderOpportunities() {
    const prog = window.store.getSelectedProgram();
    if (!prog) return '';
    const opps = window.store.getOpportunitiesByProgram(prog.id);
    const inRange = opps.length >= 3 && opps.length <= 5;

    return `
      <div class="page-header">
        <div class="page-title">
          <h2>Innovation Opportunities (3–5 Workshop Synthesis)</h2>
          <p>Prioritize 3 to 5 actionable TVET innovations addressing mapped gaps and flexible learning needs.</p>
        </div>
        <div class="header-actions">
          <span class="badge ${inRange ? 'badge-approved' : 'badge-pending-qa'}">${opps.length} of 3–5 Opportunities Defined</span>
          <button class="btn btn-primary" onclick="app.openOpportunityModal()">+ Add Innovation Opportunity</button>
        </div>
      </div>

      <div class="card">
        <div class="table-responsive">
          <table>
            <thead>
              <tr>
                <th>Innovation Opportunity</th>
                <th>Theme Pillar</th>
                <th>Flexible Mode</th>
                <th>Impact / Feasibility</th>
                <th>QA Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              ${opps.map(o => `
                <tr>
                  <td>
                    <strong>${this.escapeHtml(o.title)}</strong>
                    <div style="font-size:0.8rem;color:#475569;margin-top:3px;">${this.escapeHtml(o.description)}</div>
                  </td>
                  <td>${this.escapeHtml(o.themePillar)}</td>
                  <td><span class="badge badge-medium">${this.escapeHtml(o.learningMode)}</span></td>
                  <td>Impact: <strong>${o.impactScore}/5</strong><br/>Feasibility: <strong>${o.feasibilityScore}/5</strong></td>
                  <td><span class="badge ${o.status === 'Human QA Verified' ? 'badge-approved' : 'badge-pending-qa'}">${this.escapeHtml(o.status)}</span></td>
                  <td>
                    <div style="display:flex;gap:0.35rem;flex-wrap:wrap;">
                      <button class="btn btn-secondary btn-sm" onclick="app.openOpportunityModal('${this.escapeHtml(o.id)}')">Edit</button>
                      <button class="btn btn-danger btn-sm" onclick="app.handleDeleteOpp('${this.escapeHtml(o.id)}')">Delete</button>
                    </div>
                  </td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;
  }

  openOpportunityModal(id = null) {
    const prog = window.store.getSelectedProgram();
    const opp = id ? window.store.state.opportunities.find(o => o.id === id) : null;
    const gaps = window.store.getGapsByProgram(prog.id);
    const pillars = ['Industry 4.0 & Digital Economy', 'Green Economy', 'Competency-Based TVET', 'Flexible Learning Modes'];
    const modes = ['Online', 'Blended', 'Modular', 'Distance'];

    this.openModal(opp ? 'Edit Innovation Opportunity' : 'Add Innovation Opportunity', `
      <form id="oppForm">
        <div class="form-grid">
          <div class="form-group full-width">
            <label>Opportunity Title *</label>
            <input type="text" name="title" required value="${this.escapeHtml(opp?.title || '')}" placeholder="e.g., Cloud PLC & IIoT Digital Twin Sandbox Lab" />
          </div>
          <div class="form-group">
            <label>Theme Pillar *</label>
            <select name="themePillar">
              ${pillars.map(p => `<option value="${this.escapeHtml(p)}" ${opp?.themePillar === p ? 'selected' : ''}>${this.escapeHtml(p)}</option>`).join('')}
            </select>
          </div>
          <div class="form-group">
            <label>Flexible Learning Mode *</label>
            <select name="learningMode">
              ${modes.map(m => `<option value="${m}" ${opp?.learningMode === m ? 'selected' : ''}>${m}</option>`).join('')}
            </select>
          </div>
          <div class="form-group full-width">
            <label>Linked Gap Item</label>
            <select name="linkedGapId">
              <option value="">-- General / Cross-Cutting --</option>
              ${gaps.map(g => `<option value="${this.escapeHtml(g.id)}" ${opp?.linkedGapId === g.id ? 'selected' : ''}>${this.escapeHtml(g.title)}</option>`).join('')}
            </select>
          </div>
          <div class="form-group full-width">
            <label>Intervention Description *</label>
            <textarea name="description" rows="3" required>${this.escapeHtml(opp?.description || '')}</textarea>
          </div>
          <div class="form-group">
            <label>Industry & Learner Impact (1–5)</label>
            <input type="number" name="impactScore" min="1" max="5" value="${opp?.impactScore || 4}" />
          </div>
          <div class="form-group">
            <label>Institutional Feasibility (1–5)</label>
            <input type="number" name="feasibilityScore" min="1" max="5" value="${opp?.feasibilityScore || 4}" />
          </div>
        </div>
      </form>
    `, () => {
      const form = document.getElementById('oppForm');
      if (!form.reportValidity()) return;
      const fd = new FormData(form);
      const payload = {
        programId: prog.id,
        title: fd.get('title'),
        themePillar: fd.get('themePillar'),
        learningMode: fd.get('learningMode'),
        linkedGapId: fd.get('linkedGapId'),
        description: fd.get('description'),
        impactScore: fd.get('impactScore'),
        feasibilityScore: fd.get('feasibilityScore')
      };
      if (opp) {
        window.store.updateOpportunity(opp.id, payload);
        this.toast('Innovation opportunity updated.');
      } else {
        window.store.createOpportunity(payload);
        this.toast('Innovation opportunity added.');
      }
      this.closeModal();
      this.render();
    });
  }

  handleDeleteOpp(id) {
    if (confirm('Delete this innovation opportunity?')) {
      window.store.deleteOpportunity(id);
      this.toast('Innovation opportunity deleted.');
      this.render();
    }
  }

  /* ==================== 6. ONE-PAGE PROBLEM STATEMENT (CRUD) ==================== */
  renderProblemStatement() {
    const prog = window.store.getSelectedProgram();
    if (!prog) return '';
    const ps = prog.problemStatement || {};
    const opps = window.store.getOpportunitiesByProgram(prog.id);

    return `
      <div class="page-header">
        <div class="page-title">
          <h2>One-Page Program Problem Statement</h2>
          <p>Synthesize gap findings and innovation opportunities into a formal one-page executive brief.</p>
        </div>
        <div class="header-actions">
          <button class="btn btn-secondary" onclick="window.exporter.printReport()">Print One-Pager</button>
          <button class="btn btn-primary" onclick="app.saveProblemStatement()">Save Problem Statement</button>
        </div>
      </div>

      <div class="card no-print">
        <div class="card-header"><h3>Edit Problem Statement Components</h3></div>
        <div class="card-body">
          <form id="psForm" class="form-grid">
            <div class="form-group full-width">
              <label>1. Core Curriculum & Delivery Problem *</label>
              <textarea name="coreProblem" rows="2">${this.escapeHtml(ps.coreProblem || '')}</textarea>
            </div>
            <div class="form-group">
              <label>2. Target Learner Profile & Barriers *</label>
              <textarea name="targetLearners" rows="3">${this.escapeHtml(ps.targetLearners || '')}</textarea>
            </div>
            <div class="form-group">
              <label>3. Industry 4.0 / Green / Digital Economy Driver *</label>
              <textarea name="industryDriver" rows="3">${this.escapeHtml(ps.industryDriver || '')}</textarea>
            </div>
            <div class="form-group">
              <label>4. Proposed Flexible TVET Intervention *</label>
              <textarea name="proposedIntervention" rows="3">${this.escapeHtml(ps.proposedIntervention || '')}</textarea>
            </div>
            <div class="form-group">
              <label>5. Expected Measurable Outcomes & KPIs *</label>
              <textarea name="expectedOutcomes" rows="3">${this.escapeHtml(ps.expectedOutcomes || '')}</textarea>
            </div>
          </form>
        </div>
      </div>

      <div class="one-pager-sheet">
        <div class="one-pager-header">
          <div>
            <div style="font-size:0.75rem;text-transform:uppercase;color:#0284c7;font-weight:700;">TVET Innovation Workshop — One-Page Problem Statement</div>
            <h3 style="font-size:1.3rem;margin-top:2px;">${this.escapeHtml(prog.code)}: ${this.escapeHtml(prog.title)}</h3>
          </div>
          <div>${this.getStatusBadge(prog.qaStatus)}</div>
        </div>
        <div class="one-pager-section"><h4>1. Core Problem Statement</h4><p>${this.escapeHtml(ps.coreProblem) || '<em>Pending entry...</em>'}</p></div>
        <div class="one-pager-section"><h4>2. Target Learners & Accessibility Context</h4><p>${this.escapeHtml(ps.targetLearners) || '<em>Pending entry...</em>'}</p></div>
        <div class="one-pager-section"><h4>3. Industry & Future-of-Work Drivers</h4><p>${this.escapeHtml(ps.industryDriver) || '<em>Pending entry...</em>'}</p></div>
        <div class="one-pager-section"><h4>4. Proposed TVET Innovation & Flexible Delivery Model</h4><p>${this.escapeHtml(ps.proposedIntervention) || '<em>Pending entry...</em>'}</p></div>
        <div class="one-pager-section">
          <h4>5. Linked Innovation Opportunities (${opps.length})</h4>
          <ul style="padding-left:1.2rem;font-size:0.88rem;">
            ${opps.map(o => `<li><strong>${this.escapeHtml(o.title)}</strong> (${this.escapeHtml(o.learningMode)} — ${this.escapeHtml(o.themePillar)})</li>`).join('')}
          </ul>
        </div>
        <div class="one-pager-section"><h4>6. Expected Measurable Outcomes</h4><p>${this.escapeHtml(ps.expectedOutcomes) || '<em>Pending entry...</em>'}</p></div>
      </div>
    `;
  }

  saveProblemStatement() {
    const prog = window.store.getSelectedProgram();
    const form = document.getElementById('psForm');
    const fd = new FormData(form);
    window.store.updateProgram(prog.id, {
      problemStatement: {
        coreProblem: fd.get('coreProblem'),
        targetLearners: fd.get('targetLearners'),
        industryDriver: fd.get('industryDriver'),
        proposedIntervention: fd.get('proposedIntervention'),
        expectedOutcomes: fd.get('expectedOutcomes')
      }
    });
    window.store.invalidateHumanSignoff(prog.id, 'Problem statement modified; re-verification required.');
    this.toast('One-Page Problem Statement saved.');
    this.render();
  }

  /* ==================== 7. AI EVALUATION + MANDATORY HUMAN QA ==================== */
  renderAIQA() {
    const prog = window.store.getSelectedProgram();
    if (!prog) return '';
    const qa = prog.aiAssessment;
    const canApprove = window.store.canApproveQA();
    const linkedDocs = this.libraryDocs.filter(d => d.programId === prog.id || d.programId === 'ALL');

    return `
      <div class="page-header">
        <div class="page-title">
          <h2>AI Assessment & Human-in-the-Loop Quality Assurance</h2>
          <p>Optional AI evaluation grounded in your Reference Library assists analysis; human QA verification is required for finalization.</p>
        </div>
        <div class="header-actions">
          <button class="btn btn-primary" id="runAiBtn" onclick="app.handleRunAI()">Run AI Evaluation</button>
        </div>
      </div>

      <div class="card">
        <div class="card-header">
          <h3>Step 1: AI-Assisted Evaluation Output (Advisory Only)</h3>
          <span class="badge badge-ai">${linkedDocs.length} Library Standard(s) Linked</span>
        </div>
        <div class="card-body">
          ${!qa ? `<p style="color:#64748b;">No AI assessment has been run on this qualification yet. Click <strong>Run AI Evaluation</strong> above to generate quality & alignment insights.</p>` : `
            <div style="display:flex;align-items:center;gap:1.5rem;margin-bottom:1rem;flex-wrap:wrap;">
              <div>
                <div style="font-size:0.75rem;color:#64748b;text-transform:uppercase;font-weight:700;">AI Alignment Score</div>
                <div style="font-size:2rem;font-weight:800;color:#4f46e5;">${qa.score !== null ? qa.score + '/100' : 'Manual Review'}</div>
              </div>
              <div>
                <div style="font-size:0.82rem;"><strong>Engine:</strong> ${this.escapeHtml(qa.engine)}</div>
                <div style="font-size:0.82rem;"><strong>Evaluated:</strong> ${qa.evaluatedAt ? new Date(qa.evaluatedAt).toLocaleString() : 'N/A'}</div>
                ${(qa.referencedDocs || []).length > 0 ? `<div style="font-size:0.82rem;"><strong>Standards Grounded:</strong> ${this.escapeHtml(qa.referencedDocs.join(', '))}</div>` : ''}
              </div>
            </div>
            <div class="form-grid">
              <div>
                <strong>Identified Strengths</strong>
                <ul style="padding-left:1.2rem;margin-top:0.4rem;font-size:0.86rem;">
                  ${(qa.strengths || []).map(s => `<li>${this.escapeHtml(s)}</li>`).join('')}
                </ul>
              </div>
              <div>
                <strong>AI Recommendations for Improvement</strong>
                <ul style="padding-left:1.2rem;margin-top:0.4rem;font-size:0.86rem;">
                  ${(qa.recommendations || []).map(r => `<li>${this.escapeHtml(r)}</li>`).join('')}
                </ul>
              </div>
            </div>
          `}
        </div>
      </div>

      <div class="card">
        <div class="card-header">
          <h3>Step 2: Mandatory Human Intervention & Final QA Sign-Off</h3>
          ${this.getStatusBadge(prog.qaStatus)}
        </div>
        <div class="card-body">
          <p style="font-size:0.86rem;color:#334155;margin-bottom:1rem;">
            Per TVET Quality Assurance governance, automated AI assessments cannot finalize curriculum or gap mapping outputs. An authorized <strong>QA Evaluator</strong> or <strong>System Admin</strong> must review the mapped gaps, 3–5 innovation opportunities, and problem statement before signing off.
          </p>
          <div class="form-group">
            <label>Human QA Reviewer Notes & Verification Comments</label>
            <textarea id="humanQaNotes" rows="3" ${!canApprove ? 'disabled' : ''}>${this.escapeHtml(qa?.qaNotes || '')}</textarea>
          </div>
          ${canApprove ? `
            <button class="btn btn-success" onclick="app.handleApproveQA()">&#10003; Finalize & Approve Quality Assurance</button>
          ` : `
            <div class="badge badge-pending-qa">Current role (${this.escapeHtml(window.store.getCurrentUser().role)}) is view-only for QA sign-off. Switch to QA Evaluator or System Admin in top bar to finalize.</div>
          `}
        </div>
      </div>
    `;
  }

  async handleRunAI() {
    const prog = window.store.getSelectedProgram();
    const gaps = window.store.getGapsByProgram(prog.id);
    const opps = window.store.getOpportunitiesByProgram(prog.id);
    const btn = document.getElementById('runAiBtn');
    btn.disabled = true;
    btn.textContent = 'Evaluating...';
    try {
      const assessment = await window.aiEvaluator.evaluateProgram(prog, gaps, opps, window.store.state.settings);
      window.store.updateProgram(prog.id, {
        aiAssessment: assessment,
        qaStatus: 'Pending Human QA'
      });
      window.store.logAction('AI_EVALUATION_RUN', `AI evaluated "${prog.title}" (Score: ${assessment.score}/100). Pending Human QA.`);
      this.toast('AI Evaluation completed. Human QA verification required for finalization.');
      this.render();
    } catch (err) {
      this.toast(`AI Evaluation Error: ${err.message}`);
      btn.disabled = false;
      btn.textContent = 'Run AI Evaluation';
    }
  }

  handleApproveQA() {
    const prog = window.store.getSelectedProgram();
    const notes = document.getElementById('humanQaNotes').value;
    try {
      window.store.finalizeHumanQA(prog.id, notes);
      this.toast('Human QA Sign-Off recorded. Program is now Finalized & QA Approved.');
      this.render();
    } catch (err) {
      this.toast(err.message);
    }
  }

  /* ==================== 8. PROFESSIONAL REPORTS & MULTI-FORMAT EXPORT ==================== */
  renderReports() {
    const prog = window.store.getSelectedProgram();
    if (!prog) return '';
    const gaps = window.store.getGapsByProgram(prog.id);
    const opps = window.store.getOpportunitiesByProgram(prog.id);
    const ps = prog.problemStatement || {};

    return `
      <div class="page-header">
        <div class="page-title">
          <h2>Formal Workshop Report & Multi-Format Export</h2>
          <p>View, print, or export complete Gap Map & One-Page Problem Statement to PDF, Word (.doc), or Excel (.xlsx).</p>
        </div>
        <div class="header-actions">
          <button class="btn btn-secondary" onclick="window.exporter.printReport()">&#128424; Print / View</button>
          <button class="btn btn-danger" onclick="window.exporter.exportPDF()">Download PDF</button>
          <button class="btn btn-primary" onclick="window.exporter.exportWordDoc()">Download Word (.doc)</button>
          <button class="btn btn-success" onclick="window.exporter.exportExcel()">Download Excel (.xlsx)</button>
        </div>
      </div>

      <div class="one-pager-sheet">
        <div class="one-pager-header">
          <div>
            <div style="font-size:0.75rem;text-transform:uppercase;color:#0284c7;font-weight:700;">${this.escapeHtml(window.store.state.settings.organizationName)}</div>
            <h3 style="font-size:1.35rem;margin-top:2px;">TVET Innovation Gap Map & Problem Statement</h3>
            <div style="font-size:0.84rem;color:#475569;">${this.escapeHtml(prog.code)} — ${this.escapeHtml(prog.title)} (${this.escapeHtml(prog.sector)})</div>
          </div>
          <div>${this.getStatusBadge(prog.qaStatus)}</div>
        </div>

        <div class="one-pager-section">
          <h4>A. Qualification Baseline, Industry Demands & Learner Needs</h4>
          <p style="font-size:0.86rem;margin-bottom:6px;"><strong>Baseline:</strong> ${this.escapeHtml(prog.currentQualificationBaseline)}</p>
          <p style="font-size:0.86rem;margin-bottom:6px;"><strong>Industry Demands:</strong> ${this.escapeHtml(prog.industrySkillDemands)}</p>
          <p style="font-size:0.86rem;"><strong>Learner Profile:</strong> ${this.escapeHtml(prog.learnerProfile)}</p>
        </div>

        <div class="one-pager-section">
          <h4>B. Mapped Capability & Delivery Gaps (${gaps.length})</h4>
          <table>
            <thead><tr><th>Pillar</th><th>Gap</th><th>Current &rarr; Desired</th><th>Severity</th></tr></thead>
            <tbody>
              ${gaps.map(g => `
                <tr>
                  <td>${this.escapeHtml(g.category)}</td>
                  <td><strong>${this.escapeHtml(g.title)}</strong></td>
                  <td>${this.escapeHtml(g.currentState)} &rarr; <em>${this.escapeHtml(g.desiredState)}</em></td>
                  <td>${this.escapeHtml(g.severity)}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>

        <div class="one-pager-section">
          <h4>C. Prioritized Innovation Opportunities (${opps.length})</h4>
          <table>
            <thead><tr><th>Opportunity</th><th>Theme Pillar</th><th>Mode</th><th>Scores</th></tr></thead>
            <tbody>
              ${opps.map(o => `
                <tr>
                  <td><strong>${this.escapeHtml(o.title)}</strong>: ${this.escapeHtml(o.description)}</td>
                  <td>${this.escapeHtml(o.themePillar)}</td>
                  <td>${this.escapeHtml(o.learningMode)}</td>
                  <td>I:${o.impactScore}/5, F:${o.feasibilityScore}/5</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>

        <div class="one-pager-section">
          <h4>D. One-Page Executive Problem Statement</h4>
          <p style="font-size:0.86rem;margin-bottom:5px;"><strong>Core Problem:</strong> ${this.escapeHtml(ps.coreProblem) || 'N/A'}</p>
          <p style="font-size:0.86rem;margin-bottom:5px;"><strong>Proposed Intervention:</strong> ${this.escapeHtml(ps.proposedIntervention) || 'N/A'}</p>
          <p style="font-size:0.86rem;"><strong>Expected Outcomes:</strong> ${this.escapeHtml(ps.expectedOutcomes) || 'N/A'}</p>
        </div>

        <div class="one-pager-section" style="margin-bottom:0;">
          <h4>E. Quality Assurance & Governance Sign-Off</h4>
          <p style="font-size:0.84rem;">
            <strong>Status:</strong> ${this.escapeHtml(prog.qaStatus)} |
            <strong>Verified By:</strong> ${this.escapeHtml(prog.aiAssessment?.verifiedBy || 'Pending Human QA Sign-Off')} |
            <strong>Notes:</strong> ${this.escapeHtml(prog.aiAssessment?.qaNotes || 'N/A')}
          </p>
        </div>
      </div>
    `;
  }

  /* ==================== 9. USER MANAGEMENT & SYSTEM ADMIN ==================== */
  renderAdmin() {
    const { users, settings, auditLogs } = window.store.state;
    return `
      <div class="page-header">
        <div class="page-title">
          <h2>System Administration & User Management</h2>
          <p>Manage RBAC users, AI engine settings, local storage backup/restore, and QA audit logs.</p>
        </div>
        <div class="header-actions">
          <button class="btn btn-secondary" onclick="app.handleExportBackup()">Export JSON Backup</button>
          <label class="btn btn-secondary" style="cursor:pointer;">
            Import JSON Backup <input type="file" accept=".json" style="display:none;" onchange="app.handleImportBackup(event)" />
          </label>
          <button class="btn btn-danger" onclick="app.handleFactoryReset()">Factory Reset</button>
        </div>
      </div>

      <div class="card">
        <div class="card-header">
          <h3>User Management & Role-Based Access Control (CRUD)</h3>
          <button class="btn btn-primary btn-sm" onclick="app.openUserModal()">+ Add User</button>
        </div>
        <div class="table-responsive">
          <table>
            <thead><tr><th>Name</th><th>Email</th><th>Role</th><th>Department</th><th>Status</th><th>Actions</th></tr></thead>
            <tbody>
              ${users.map(u => `
                <tr>
                  <td><strong>${this.escapeHtml(u.name)}</strong></td>
                  <td>${this.escapeHtml(u.email)}</td>
                  <td><span class="badge badge-medium">${this.escapeHtml(u.role)}</span></td>
                  <td>${this.escapeHtml(u.department)}</td>
                  <td><span class="badge ${u.status === 'Active' ? 'badge-approved' : 'badge-draft'}">${this.escapeHtml(u.status)}</span></td>
                  <td>
                    <button class="btn btn-secondary btn-sm" onclick="app.openUserModal('${this.escapeHtml(u.id)}')">Edit</button>
                    <button class="btn btn-danger btn-sm" onclick="app.handleDeleteUser('${this.escapeHtml(u.id)}')">Delete</button>
                  </td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>

      <div class="card">
        <div class="card-header">
          <h3>AI Integration & QA Governance Configuration</h3>
          <button class="btn btn-primary btn-sm" onclick="app.saveSystemSettings()">Save Settings</button>
        </div>
        <div class="card-body">
          <form id="settingsForm" class="form-grid">
            <div class="form-group">
              <label>Organization / Institution Name</label>
              <input type="text" name="organizationName" value="${this.escapeHtml(settings.organizationName)}" />
            </div>
            <div class="form-group">
              <label>AI Evaluation Engine Provider</label>
              <select name="aiProvider">
                <option value="builtin" ${settings.aiProvider === 'builtin' ? 'selected' : ''}>Built-in TVET Heuristic Engine (Offline + Library Standards)</option>
                <option value="openai_compatible" ${settings.aiProvider === 'openai_compatible' ? 'selected' : ''}>External OpenAI-Compatible REST API (OpenAI / Gemini / OpenRouter)</option>
                <option value="anthropic" ${settings.aiProvider === 'anthropic' ? 'selected' : ''}>Anthropic Claude Messages API (Direct sk-ant-...)</option>
              </select>
            </div>
            <div class="form-group">
              <label>External API Endpoint URL (Optional)</label>
              <input type="text" name="aiEndpoint" value="${this.escapeHtml(settings.aiEndpoint)}" />
            </div>
            <div class="form-group">
              <label>External Model Name</label>
              <input type="text" name="aiModel" value="${this.escapeHtml(settings.aiModel)}" />
            </div>
            <div class="form-group full-width">
              <label>External API Key (Stored locally in browser device storage only)</label>
              <input type="password" name="aiApiKey" value="${this.escapeHtml(settings.aiApiKey)}" placeholder="sk-... or sk-ant-..." />
            </div>
          </form>
        </div>
      </div>

      <div class="card">
        <div class="card-header"><h3>System Audit Trail (Recent Activity)</h3></div>
        <div class="table-responsive">
          <table>
            <thead><tr><th>Timestamp</th><th>Action</th><th>Details</th></tr></thead>
            <tbody>
              ${auditLogs.slice(0, 15).map(l => `
                <tr>
                  <td style="white-space:nowrap;">${new Date(l.timestamp).toLocaleString()}</td>
                  <td><code>${this.escapeHtml(l.action)}</code></td>
                  <td>${this.escapeHtml(l.details)}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;
  }

  openUserModal(id = null) {
    const user = id ? window.store.state.users.find(u => u.id === id) : null;
    const roles = ['System Admin', 'QA Evaluator', 'Participant'];
    this.openModal(user ? 'Edit System User' : 'Add System User', `
      <form id="userForm">
        <div class="form-grid">
          <div class="form-group">
            <label>Full Name *</label>
            <input type="text" name="name" required value="${this.escapeHtml(user?.name || '')}" />
          </div>
          <div class="form-group">
            <label>Email Address *</label>
            <input type="email" name="email" required value="${this.escapeHtml(user?.email || '')}" />
          </div>
          <div class="form-group">
            <label>System Role *</label>
            <select name="role">
              ${roles.map(r => `<option value="${r}" ${user?.role === r ? 'selected' : ''}>${r}</option>`).join('')}
            </select>
          </div>
          <div class="form-group">
            <label>Status</label>
            <select name="status">
              <option value="Active" ${user?.status === 'Active' ? 'selected' : ''}>Active</option>
              <option value="Inactive" ${user?.status === 'Inactive' ? 'selected' : ''}>Inactive</option>
            </select>
          </div>
          <div class="form-group full-width">
            <label>Department / TVET Trade Area *</label>
            <input type="text" name="department" required value="${this.escapeHtml(user?.department || '')}" />
          </div>
        </div>
      </form>
    `, () => {
      const form = document.getElementById('userForm');
      if (!form.reportValidity()) return;
      const fd = new FormData(form);
      const payload = {
        name: fd.get('name'),
        email: fd.get('email'),
        role: fd.get('role'),
        status: fd.get('status'),
        department: fd.get('department')
      };
      if (user) {
        window.store.updateUser(user.id, payload);
        this.toast('User updated.');
      } else {
        window.store.createUser(payload);
        this.toast('New user created.');
      }
      this.closeModal();
      this.render();
    });
  }

  handleDeleteUser(id) {
    try {
      if (confirm('Delete this user account?')) {
        window.store.deleteUser(id);
        this.toast('User deleted.');
        this.render();
      }
    } catch (err) {
      this.toast(err.message);
    }
  }

  saveSystemSettings() {
    const form = document.getElementById('settingsForm');
    const fd = new FormData(form);
    Object.assign(window.store.state.settings, {
      organizationName: fd.get('organizationName'),
      aiProvider: fd.get('aiProvider'),
      aiEndpoint: fd.get('aiEndpoint'),
      aiModel: fd.get('aiModel'),
      aiApiKey: fd.get('aiApiKey')
    });
    window.store.logAction('SYSTEM_SETTINGS_UPDATED', 'Updated AI engine and organization settings.');
    this.toast('System settings saved to local storage.');
    this.render();
  }

  handleExportBackup() {
    const blob = new Blob([window.store.exportJSON()], { type: 'application/json' });
    window.exporter.triggerDownload(blob, `gap-mapping-backup-${new Date().toISOString().slice(0, 10)}.json`);
    this.toast('JSON backup exported.');
  }

  handleImportBackup(event) {
    const file = event.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        window.store.importJSON(e.target.result);
        this.toast('Workspace restored from backup.');
        this.render();
      } catch (err) {
        this.toast(err.message);
      }
    };
    reader.readAsText(file);
  }

  handleFactoryReset() {
    if (confirm('Reset all local data to factory workshop defaults? This cannot be undone.')) {
      window.store.resetToFactory();
      this.toast('Database reset to defaults.');
      this.render();
    }
  }

  /* ==================== MODAL HELPERS ==================== */
  openModal(title, bodyHtml, onSave) {
    document.getElementById('modalTitle').textContent = title;
    document.getElementById('modalBody').innerHTML = bodyHtml;
    const saveBtn = document.getElementById('modalSaveBtn');
    saveBtn.onclick = onSave;
    document.getElementById('crudModal').classList.add('open');
  }

  closeModal() {
    document.getElementById('crudModal').classList.remove('open');
  }
}

window.addEventListener('DOMContentLoaded', () => {
  window.app = new GapMapApp();
});
