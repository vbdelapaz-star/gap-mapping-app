/**
 * Gap Mapping UI Controller
 * Renders all views, manages complete CRUD modals across every panel,
 * enforces Human-in-the-Loop QA sign-off, and coordinates exports.
 */

class GapMapApp {
  constructor() {
    this.activeTab = 'dashboard';
    this.init();
  }

  init() {
    this.bindNavigation();
    this.bindGlobalSelectors();
    this.render();
  }

  toast(message) {
    const container = document.getElementById('toastContainer');
    const el = document.createElement('div');
    el.className = 'toast';
    el.textContent = message;
    container.appendChild(el);
    setTimeout(() => el.remove(), 3600);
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

    // Update Nav Active States
    document.querySelectorAll('.nav-item[data-tab]').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.tab === this.activeTab);
    });

    // Update Badges
    const gaps = selectedProg ? window.store.getGapsByProgram(selectedProg.id) : [];
    const opps = selectedProg ? window.store.getOpportunitiesByProgram(selectedProg.id) : [];
    document.getElementById('badgePrograms').textContent = state.programs.length;
    document.getElementById('badgeGaps').textContent = gaps.length;
    document.getElementById('badgeOpps').textContent = `${opps.length}/5`;

    // Populate Program Selector
    const progSel = document.getElementById('programSelect');
    progSel.innerHTML = state.programs.map(p =>
      `<option value="${p.id}" ${p.id === selectedProg?.id ? 'selected' : ''}>${p.code} — ${p.title}</option>`
    ).join('');

    // Populate User Role Switcher
    const userSel = document.getElementById('userSwitcher');
    userSel.innerHTML = state.users.filter(u => u.status === 'Active').map(u =>
      `<option value="${u.id}" ${u.id === currentUser?.id ? 'selected' : ''}>${u.name} (${u.role})</option>`
    ).join('');

    // Hide/show admin tab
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
      case 'gapboard': view.innerHTML = this.renderGapBoard(); break;
      case 'opportunities': view.innerHTML = this.renderOpportunities(); break;
      case 'problem': view.innerHTML = this.renderProblemStatement(); break;
      case 'aiqa': view.innerHTML = this.renderAIQA(); break;
      case 'reports': view.innerHTML = this.renderReports(); break;
      case 'admin': view.innerHTML = this.renderAdmin(); break;
    }
  }

  getStatusBadge(status) {
    if (status === 'Finalized & QA Approved') return `<span class="badge badge-approved">&#10003; ${status}</span>`;
    if (status === 'Pending Human QA') return `<span class="badge badge-pending-qa">&#9888; ${status}</span>`;
    return `<span class="badge badge-draft">${status}</span>`;
  }

  /* ==================== 1. DASHBOARD ==================== */
  renderDashboard() {
    const prog = window.store.getSelectedProgram();
    if (!prog) return `<div class="card"><div class="card-body">No program found. Create a qualification first.</div></div>`;
    const gaps = window.store.getGapsByProgram(prog.id);
    const opps = window.store.getOpportunitiesByProgram(prog.id);
    const verifiedGaps = gaps.filter(g => g.qaVerified).length;

    return `
      <div class="page-header">
        <div class="page-title">
          <h2>Workshop Overview: ${prog.code} — ${prog.title}</h2>
          <p>Theme Paper: <em>"TVET in the Future of Work: Why Innovation and Learning Must Meet"</em></p>
        </div>
        <div class="header-actions">
          ${this.getStatusBadge(prog.qaStatus)}
          <button class="btn btn-primary" onclick="app.activeTab='gapboard'; app.render();">Open Gap Map Board</button>
        </div>
      </div>

      <div class="hitl-banner ${prog.qaStatus === 'Finalized & QA Approved' ? 'approved' : ''}">
        <div>
          <strong>Quality Assurance Governance Status: ${prog.qaStatus}</strong>
          <div style="font-size:0.84rem; color:#334155; margin-top:2px;">
            ${prog.qaStatus === 'Finalized & QA Approved'
              ? `Signed off by ${prog.aiAssessment?.verifiedBy} on ${new Date(prog.aiAssessment?.verifiedAt).toLocaleString()}.`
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
          <span class="kpi-label">AI Advisory Score</span>
          <span class="kpi-value">${prog.aiAssessment?.score ?? '—'}<small style="font-size:0.9rem;">/100</small></span>
          <span class="kpi-sub">${prog.aiAssessment ? 'Evaluated (Human QA required)' : 'Not yet run'}</span>
        </div>
        <div class="kpi-card">
          <span class="kpi-label">Target Flexible Modes</span>
          <span class="kpi-value" style="font-size:1.15rem;margin:0.65rem 0;">${(prog.targetFlexibleModes || []).join(', ')}</span>
          <span class="kpi-sub">From: ${prog.currentDeliveryMode}</span>
        </div>
      </div>

      <div class="card">
        <div class="card-header">
          <h3>Qualification Baseline vs. Industry Demands & Learner Profile</h3>
          <button class="btn btn-secondary btn-sm" onclick="app.openProgramModal('${prog.id}')">Edit Baseline</button>
        </div>
        <div class="card-body">
          <div class="form-grid">
            <div>
              <strong>Current Qualification / Course Baseline</strong>
              <p style="font-size:0.86rem;color:#475569;margin-top:4px;">${prog.currentQualificationBaseline}</p>
            </div>
            <div>
              <strong>Industry 4.0, Green & Digital Skill Demands</strong>
              <p style="font-size:0.86rem;color:#475569;margin-top:4px;">${prog.industrySkillDemands}</p>
            </div>
            <div class="full-width" style="margin-top:0.5rem;">
              <strong>Learner Profile & Accessibility Needs</strong>
              <p style="font-size:0.86rem;color:#475569;margin-top:4px;">${prog.learnerProfile}</p>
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
                    <strong>${p.code}</strong> — ${p.title}
                    <div style="font-size:0.78rem;color:#64748b;margin-top:3px;">${p.currentQualificationBaseline.slice(0, 95)}...</div>
                  </td>
                  <td>${p.sector}</td>
                  <td>${(p.targetFlexibleModes || []).join(', ')}</td>
                  <td>${this.getStatusBadge(p.qaStatus)}</td>
                  <td>
                    <div style="display:flex;gap:0.35rem;flex-wrap:wrap;">
                      <button class="btn btn-secondary btn-sm" onclick="window.store.setSelectedProgram('${p.id}'); app.activeTab='gapboard'; app.render();">Select</button>
                      <button class="btn btn-secondary btn-sm" onclick="app.openProgramModal('${p.id}')">Edit</button>
                      <button class="btn btn-danger btn-sm" onclick="app.handleDeleteProgram('${p.id}')">Delete</button>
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
            <input type="text" name="code" required value="${prog?.code || ''}" placeholder="e.g., MTR-NCIII-2026" />
          </div>
          <div class="form-group">
            <label>Sector / Industry Cluster *</label>
            <input type="text" name="sector" required value="${prog?.sector || ''}" placeholder="e.g., Industry 4.0 & Automation" />
          </div>
          <div class="form-group full-width">
            <label>Qualification / Course Title *</label>
            <input type="text" name="title" required value="${prog?.title || ''}" placeholder="e.g., Mechatronics Servicing NC III" />
          </div>
          <div class="form-group full-width">
            <label>Current Qualification / Course Baseline *</label>
            <textarea name="currentQualificationBaseline" rows="3" required>${prog?.currentQualificationBaseline || ''}</textarea>
          </div>
          <div class="form-group full-width">
            <label>Industry Skill Demands (Industry 4.0, Green & Digital Economy) *</label>
            <textarea name="industrySkillDemands" rows="3" required>${prog?.industrySkillDemands || ''}</textarea>
          </div>
          <div class="form-group full-width">
            <label>Learner Profile & Needs *</label>
            <textarea name="learnerProfile" rows="2" required>${prog?.learnerProfile || ''}</textarea>
          </div>
          <div class="form-group">
            <label>Current Delivery Mode</label>
            <input type="text" name="currentDeliveryMode" value="${prog?.currentDeliveryMode || 'Face-to-Face Workshop (100% On-Site)'}" />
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

  /* ==================== 3. MIRO-STYLE GAP MAPPING BOARD (CRUD) ==================== */
  renderGapBoard() {
    const prog = window.store.getSelectedProgram();
    if (!prog) return '';
    const gaps = window.store.getGapsByProgram(prog.id);
    const categories = [
      { key: 'Competency-Based TVET', cls: 'cat-competency' },
      { key: 'Industry 4.0 & Digital', cls: 'cat-industry40' },
      { key: 'Green Economy', cls: 'cat-green' },
      { key: 'Delivery Mode & Access', cls: 'cat-delivery' }
    ];

    return `
      <div class="page-header">
        <div class="page-title">
          <h2>Interactive Gap Mapping Board — ${prog.code}</h2>
          <p>Compare current qualification against industry demands & learner profiles across 4 TVET pillars.</p>
        </div>
        <div class="header-actions">
          <button class="btn btn-primary" onclick="app.openGapModal()">+ Add Gap Sticky Note</button>
        </div>
      </div>

      <div class="miro-board-grid">
        ${categories.map(cat => {
          const items = gaps.filter(g => g.category === cat.key);
          return `
            <div class="board-column">
              <div class="board-col-header">
                <span class="board-col-title">${cat.key}</span>
                <span class="badge badge-draft">${items.length}</span>
              </div>
              ${items.length === 0 ? `<div style="font-size:0.8rem;color:#64748b;text-align:center;padding:1.5rem 0;">No gaps mapped in this pillar yet.</div>` : ''}
              ${items.map(g => `
                <div class="sticky-card ${cat.cls}">
                  <div class="sticky-meta">
                    <span class="badge badge-${g.severity.toLowerCase()}">${g.severity}</span>
                    <span>${g.qaVerified ? '&#10003; QA Verified' : 'Pending QA'}</span>
                  </div>
                  <div class="sticky-title">${g.title}</div>
                  <div class="sticky-detail"><strong>Current:</strong> ${g.currentState}</div>
                  <div class="sticky-detail"><strong>Desired:</strong> ${g.desiredState}</div>
                  <div class="sticky-detail"><strong>Learner Impact:</strong> ${g.learnerImpact}</div>
                  <div class="sticky-actions">
                    ${window.store.canApproveQA() ? `<button class="btn btn-secondary btn-sm" onclick="app.toggleGapQA('${g.id}')">${g.qaVerified ? 'Unverify' : 'Verify QA'}</button>` : ''}
                    <button class="btn btn-secondary btn-sm" onclick="app.openGapModal('${g.id}')">Edit</button>
                    <button class="btn btn-danger btn-sm" onclick="app.handleDeleteGap('${g.id}')">Del</button>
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
              ${categories.map(c => `<option value="${c}" ${gap?.category === c ? 'selected' : ''}>${c}</option>`).join('')}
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
            <input type="text" name="title" required value="${gap?.title || ''}" placeholder="e.g., Absence of IIoT Telemetry & Smart Sensor Diagnostics" />
          </div>
          <div class="form-group full-width">
            <label>Current Qualification State *</label>
            <textarea name="currentState" rows="2" required>${gap?.currentState || ''}</textarea>
          </div>
          <div class="form-group full-width">
            <label>Desired Industry / Future-of-Work State *</label>
            <textarea name="desiredState" rows="2" required>${gap?.desiredState || ''}</textarea>
          </div>
          <div class="form-group full-width">
            <label>Learner Profile Impact *</label>
            <textarea name="learnerImpact" rows="2" required>${gap?.learnerImpact || ''}</textarea>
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

  /* ==================== 4. INNOVATION OPPORTUNITIES (3-5 TARGET CRUD) ==================== */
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
                    <strong>${o.title}</strong>
                    <div style="font-size:0.8rem;color:#475569;margin-top:3px;">${o.description}</div>
                  </td>
                  <td>${o.themePillar}</td>
                  <td><span class="badge badge-medium">${o.learningMode}</span></td>
                  <td>Impact: <strong>${o.impactScore}/5</strong><br/>Feasibility: <strong>${o.feasibilityScore}/5</strong></td>
                  <td><span class="badge ${o.status === 'Human QA Verified' ? 'badge-approved' : 'badge-pending-qa'}">${o.status}</span></td>
                  <td>
                    <div style="display:flex;gap:0.35rem;flex-wrap:wrap;">
                      <button class="btn btn-secondary btn-sm" onclick="app.openOpportunityModal('${o.id}')">Edit</button>
                      <button class="btn btn-danger btn-sm" onclick="app.handleDeleteOpp('${o.id}')">Delete</button>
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
            <input type="text" name="title" required value="${opp?.title || ''}" placeholder="e.g., Cloud PLC & IIoT Digital Twin Sandbox Lab" />
          </div>
          <div class="form-group">
            <label>Theme Pillar *</label>
            <select name="themePillar">
              ${pillars.map(p => `<option value="${p}" ${opp?.themePillar === p ? 'selected' : ''}>${p}</option>`).join('')}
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
              ${gaps.map(g => `<option value="${g.id}" ${opp?.linkedGapId === g.id ? 'selected' : ''}>${g.title}</option>`).join('')}
            </select>
          </div>
          <div class="form-group full-width">
            <label>Intervention Description *</label>
            <textarea name="description" rows="3" required>${opp?.description || ''}</textarea>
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

  /* ==================== 5. ONE-PAGE PROBLEM STATEMENT (CRUD) ==================== */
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
              <textarea name="coreProblem" rows="2">${ps.coreProblem || ''}</textarea>
            </div>
            <div class="form-group">
              <label>2. Target Learner Profile & Barriers *</label>
              <textarea name="targetLearners" rows="3">${ps.targetLearners || ''}</textarea>
            </div>
            <div class="form-group">
              <label>3. Industry 4.0 / Green / Digital Economy Driver *</label>
              <textarea name="industryDriver" rows="3">${ps.industryDriver || ''}</textarea>
            </div>
            <div class="form-group">
              <label>4. Proposed Flexible TVET Intervention *</label>
              <textarea name="proposedIntervention" rows="3">${ps.proposedIntervention || ''}</textarea>
            </div>
            <div class="form-group">
              <label>5. Expected Measurable Outcomes & KPIs *</label>
              <textarea name="expectedOutcomes" rows="3">${ps.expectedOutcomes || ''}</textarea>
            </div>
          </form>
        </div>
      </div>

      <div class="one-pager-sheet">
        <div class="one-pager-header">
          <div>
            <div style="font-size:0.75rem;text-transform:uppercase;color:#0284c7;font-weight:700;">TVET Innovation Workshop — One-Page Problem Statement</div>
            <h3 style="font-size:1.3rem;margin-top:2px;">${prog.code}: ${prog.title}</h3>
          </div>
          <div>${this.getStatusBadge(prog.qaStatus)}</div>
        </div>
        <div class="one-pager-section"><h4>1. Core Problem Statement</h4><p>${ps.coreProblem || '<em>Pending entry...</em>'}</p></div>
        <div class="one-pager-section"><h4>2. Target Learners & Accessibility Context</h4><p>${ps.targetLearners || '<em>Pending entry...</em>'}</p></div>
        <div class="one-pager-section"><h4>3. Industry & Future-of-Work Drivers</h4><p>${ps.industryDriver || '<em>Pending entry...</em>'}</p></div>
        <div class="one-pager-section"><h4>4. Proposed TVET Innovation & Flexible Delivery Model</h4><p>${ps.proposedIntervention || '<em>Pending entry...</em>'}</p></div>
        <div class="one-pager-section">
          <h4>5. Linked Innovation Opportunities (${opps.length})</h4>
          <ul style="padding-left:1.2rem;font-size:0.88rem;">
            ${opps.map(o => `<li><strong>${o.title}</strong> (${o.learningMode} — ${o.themePillar})</li>`).join('')}
          </ul>
        </div>
        <div class="one-pager-section"><h4>6. Expected Measurable Outcomes</h4><p>${ps.expectedOutcomes || '<em>Pending entry...</em>'}</p></div>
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

  /* ==================== 6. AI EVALUATION + MANDATORY HUMAN QA ==================== */
  renderAIQA() {
    const prog = window.store.getSelectedProgram();
    if (!prog) return '';
    const qa = prog.aiAssessment;
    const canApprove = window.store.canApproveQA();

    return `
      <div class="page-header">
        <div class="page-title">
          <h2>AI Assessment & Human-in-the-Loop Quality Assurance</h2>
          <p>Optional AI evaluation assists analysis; human QA verification is strictly required for finalization.</p>
        </div>
        <div class="header-actions">
          <button class="btn btn-primary" id="runAiBtn" onclick="app.handleRunAI()">Run AI Evaluation</button>
        </div>
      </div>

      <div class="card">
        <div class="card-header">
          <h3>Step 1: AI-Assisted Evaluation Output (Advisory Only)</h3>
          <span class="badge badge-ai">${window.store.state.settings.aiProvider === 'openai_compatible' ? 'External LLM API' : 'Built-in TVET Heuristic Engine'}</span>
        </div>
        <div class="card-body">
          ${!qa ? `<p style="color:#64748b;">No AI assessment has been run on this qualification yet. Click <strong>Run AI Evaluation</strong> above to generate quality & alignment insights.</p>` : `
            <div style="display:flex;align-items:center;gap:1.5rem;margin-bottom:1rem;flex-wrap:wrap;">
              <div>
                <div style="font-size:0.75rem;color:#64748b;text-transform:uppercase;font-weight:700;">AI Alignment Score</div>
                <div style="font-size:2rem;font-weight:800;color:#4f46e5;">${qa.score !== null ? qa.score + '/100' : 'Manual Review'}</div>
              </div>
              <div>
                <div style="font-size:0.82rem;"><strong>Engine:</strong> ${qa.engine}</div>
                <div style="font-size:0.82rem;"><strong>Evaluated:</strong> ${qa.evaluatedAt ? new Date(qa.evaluatedAt).toLocaleString() : 'N/A'}</div>
              </div>
            </div>
            <div class="form-grid">
              <div>
                <strong>Identified Strengths</strong>
                <ul style="padding-left:1.2rem;margin-top:0.4rem;font-size:0.86rem;">
                  ${(qa.strengths || []).map(s => `<li>${s}</li>`).join('')}
                </ul>
              </div>
              <div>
                <strong>AI Recommendations for Improvement</strong>
                <ul style="padding-left:1.2rem;margin-top:0.4rem;font-size:0.86rem;">
                  ${(qa.recommendations || []).map(r => `<li>${r}</li>`).join('')}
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
            <textarea id="humanQaNotes" rows="3" ${!canApprove ? 'disabled' : ''}>${qa?.qaNotes || ''}</textarea>
          </div>
          ${canApprove ? `
            <button class="btn btn-success" onclick="app.handleApproveQA()">&#10003; Finalize & Approve Quality Assurance</button>
          ` : `
            <div class="badge badge-pending-qa">Current role (${window.store.getCurrentUser().role}) is view-only for QA sign-off. Switch to QA Evaluator or System Admin in top bar to finalize.</div>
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

  /* ==================== 7. PROFESSIONAL REPORTS & MULTI-FORMAT EXPORT ==================== */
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
            <div style="font-size:0.75rem;text-transform:uppercase;color:#0284c7;font-weight:700;">${window.store.state.settings.organizationName}</div>
            <h3 style="font-size:1.35rem;margin-top:2px;">TVET Innovation Gap Map & Problem Statement</h3>
            <div style="font-size:0.84rem;color:#475569;">${prog.code} — ${prog.title} (${prog.sector})</div>
          </div>
          <div>${this.getStatusBadge(prog.qaStatus)}</div>
        </div>

        <div class="one-pager-section">
          <h4>A. Qualification Baseline, Industry Demands & Learner Needs</h4>
          <p style="font-size:0.86rem;margin-bottom:6px;"><strong>Baseline:</strong> ${prog.currentQualificationBaseline}</p>
          <p style="font-size:0.86rem;margin-bottom:6px;"><strong>Industry Demands:</strong> ${prog.industrySkillDemands}</p>
          <p style="font-size:0.86rem;"><strong>Learner Profile:</strong> ${prog.learnerProfile}</p>
        </div>

        <div class="one-pager-section">
          <h4>B. Mapped Capability & Delivery Gaps (${gaps.length})</h4>
          <table>
            <thead><tr><th>Pillar</th><th>Gap</th><th>Current &rarr; Desired</th><th>Severity</th></tr></thead>
            <tbody>
              ${gaps.map(g => `
                <tr>
                  <td>${g.category}</td>
                  <td><strong>${g.title}</strong></td>
                  <td>${g.currentState} &rarr; <em>${g.desiredState}</em></td>
                  <td>${g.severity}</td>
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
                  <td><strong>${o.title}</strong>: ${o.description}</td>
                  <td>${o.themePillar}</td>
                  <td>${o.learningMode}</td>
                  <td>I:${o.impactScore}/5, F:${o.feasibilityScore}/5</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>

        <div class="one-pager-section">
          <h4>D. One-Page Executive Problem Statement</h4>
          <p style="font-size:0.86rem;margin-bottom:5px;"><strong>Core Problem:</strong> ${ps.coreProblem || 'N/A'}</p>
          <p style="font-size:0.86rem;margin-bottom:5px;"><strong>Proposed Intervention:</strong> ${ps.proposedIntervention || 'N/A'}</p>
          <p style="font-size:0.86rem;"><strong>Expected Outcomes:</strong> ${ps.expectedOutcomes || 'N/A'}</p>
        </div>

        <div class="one-pager-section" style="margin-bottom:0;">
          <h4>E. Quality Assurance & Governance Sign-Off</h4>
          <p style="font-size:0.84rem;">
            <strong>Status:</strong> ${prog.qaStatus} |
            <strong>Verified By:</strong> ${prog.aiAssessment?.verifiedBy || 'Pending Human QA Sign-Off'} |
            <strong>Notes:</strong> ${prog.aiAssessment?.qaNotes || 'N/A'}
          </p>
        </div>
      </div>
    `;
  }

  /* ==================== 8. USER MANAGEMENT & SYSTEM ADMIN ==================== */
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
                  <td><strong>${u.name}</strong></td>
                  <td>${u.email}</td>
                  <td><span class="badge badge-medium">${u.role}</span></td>
                  <td>${u.department}</td>
                  <td><span class="badge ${u.status === 'Active' ? 'badge-approved' : 'badge-draft'}">${u.status}</span></td>
                  <td>
                    <button class="btn btn-secondary btn-sm" onclick="app.openUserModal('${u.id}')">Edit</button>
                    <button class="btn btn-danger btn-sm" onclick="app.handleDeleteUser('${u.id}')">Delete</button>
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
              <input type="text" name="organizationName" value="${settings.organizationName}" />
            </div>
            <div class="form-group">
              <label>AI Evaluation Engine Provider</label>
              <select name="aiProvider">
                <option value="builtin" ${settings.aiProvider === 'builtin' ? 'selected' : ''}>Built-in TVET Heuristic Engine (Offline-Ready)</option>
                <option value="openai_compatible" ${settings.aiProvider === 'openai_compatible' ? 'selected' : ''}>External OpenAI-Compatible REST API</option>
              </select>
            </div>
            <div class="form-group">
              <label>External API Endpoint URL (Optional)</label>
              <input type="text" name="aiEndpoint" value="${settings.aiEndpoint}" />
            </div>
            <div class="form-group">
              <label>External Model Name</label>
              <input type="text" name="aiModel" value="${settings.aiModel}" />
            </div>
            <div class="form-group full-width">
              <label>External API Key (Stored locally in browser device storage only)</label>
              <input type="password" name="aiApiKey" value="${settings.aiApiKey}" placeholder="sk-..." />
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
                  <td><code>${l.action}</code></td>
                  <td>${l.details}</td>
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
            <input type="text" name="name" required value="${user?.name || ''}" />
          </div>
          <div class="form-group">
            <label>Email Address *</label>
            <input type="email" name="email" required value="${user?.email || ''}" />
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
            <input type="text" name="department" required value="${user?.department || ''}" />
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
