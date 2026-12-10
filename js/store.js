/**
 * Gap Mapping Local State Store (localStorage)
 * Manages Qualifications/Programs, Capability Gaps, Innovation Opportunities (3-5),
 * RBAC Users, System Settings (OpenAI-compatible + Anthropic), and Audit Logs.
 */

const STORAGE_KEY = 'tvet_gap_mapping_db_v1';

class GapMapStore {
  constructor() {
    this.state = this.loadState();
  }

  getDefaultState() {
    return {
      selectedProgramId: 'prog-mtr-01',
      currentUserId: 'usr-admin-01',
      settings: {
        organizationName: 'TVET Curriculum & Innovation Workshop',
        aiEnabled: true,
        aiProvider: 'builtin',
        aiEndpoint: 'https://api.openai.com/v1/chat/completions',
        aiModel: 'gpt-4o-mini',
        aiApiKey: '',
        minOpportunities: 3,
        maxOpportunities: 5
      },
      users: [
        {
          id: 'usr-admin-01',
          name: 'Engr. Elena Reyes',
          email: 'elena.reyes@tvet-innovation.org',
          role: 'System Admin',
          department: 'TVET Curriculum & Standards Division',
          status: 'Active'
        },
        {
          id: 'usr-qa-01',
          name: 'Dr. Marco Santos',
          email: 'marco.santos@tvet-innovation.org',
          role: 'QA Evaluator',
          department: 'Quality Assurance & Accreditation',
          status: 'Active'
        },
        {
          id: 'usr-part-01',
          name: 'Prof. Liza Mendoza',
          email: 'liza.mendoza@tvet-innovation.org',
          role: 'Participant',
          department: 'Industrial Automation & Mechatronics',
          status: 'Active'
        }
      ],
      programs: [
        {
          id: 'prog-mtr-01',
          code: 'MTR-NCIII-2026',
          title: 'Mechatronics Servicing NC III',
          sector: 'Industry 4.0 & Smart Manufacturing',
          currentQualificationBaseline: 'Focuses on standalone electro-pneumatics, relay logic, and basic PLC ladder programming on isolated benchtop trainers without network telemetry.',
          industrySkillDemands: 'Smart factories require Industrial IoT (IIoT) sensor integration, predictive maintenance analytics, energy-efficient variable frequency drives (VFDs), and digital twin commissioning.',
          learnerProfile: 'Working technicians and rural TVET trainees requiring modular weekend/evening schedules, mobile-accessible micro-credentials, and remote simulation labs.',
          currentDeliveryMode: 'Face-to-Face Workshop (100% On-Site)',
          targetFlexibleModes: ['Blended', 'Modular', 'Online'],
          qaStatus: 'Draft',
          aiAssessment: null,
          problemStatement: {
            coreProblem: 'Graduates of Mechatronics Servicing NC III lack hands-on IIoT telemetry, smart sensor diagnostics, and energy-efficiency optimization skills demanded by Industry 4.0 manufacturing lines.',
            targetLearners: 'Employed factory operators and regional TVET learners unable to attend full-time 6-month on-campus daytime classes.',
            industryDriver: 'Rapid adoption of Industry 4.0 automation, predictive maintenance, and green energy management across export manufacturing zones.',
            proposedIntervention: 'Redesign NC III into stackable competency micro-credentials delivered via a Blended Digital Twin Sandbox and weekend regional hub labs.',
            expectedOutcomes: '85% competency certification pass rate within 16 weeks; 40% increase in working-learner enrollment; verified industry readiness.'
          }
        }
      ],
      gaps: [
        {
          id: 'gap-01',
          programId: 'prog-mtr-01',
          category: 'Industry 4.0 & Digital',
          title: 'Absence of IIoT Telemetry & Predictive Maintenance Diagnostics',
          currentState: 'Training covers isolated PLC I/O wiring with no MQTT/OPC-UA cloud data logging.',
          desiredState: 'Learners configure smart sensors, edge gateways, and real-time condition monitoring dashboards.',
          learnerImpact: 'Graduates require 4–6 months of remedial vendor training upon hiring.',
          severity: 'Critical',
          qaVerified: false
        },
        {
          id: 'gap-02',
          programId: 'prog-mtr-01',
          category: 'Green Economy',
          title: 'Missing Industrial Energy Audit & VFD Optimization Competencies',
          currentState: 'Motor control modules omit power-factor correction and regenerative VFD tuning.',
          desiredState: 'Learners measure kWh load profiles and optimize pneumatic/motor systems for carbon reduction.',
          learnerImpact: 'Inability to support company ISO 50001 energy-efficiency targets.',
          severity: 'High',
          qaVerified: false
        },
        {
          id: 'gap-03',
          programId: 'prog-mtr-01',
          category: 'Delivery Mode & Access',
          title: 'Rigid Full-Time On-Site Schedule Excludes Working Learners',
          currentState: '100% synchronous daytime laboratory attendance required.',
          desiredState: 'Blended asynchronous digital-twin pre-labs paired with modular weekend competency assessments.',
          learnerImpact: 'High dropout rate among employed technicians and geographically remote trainees.',
          severity: 'High',
          qaVerified: false
        }
      ],
      opportunities: [
        {
          id: 'opp-01',
          programId: 'prog-mtr-01',
          linkedGapId: 'gap-01',
          title: 'Cloud PLC & IIoT Digital Twin Sandbox Lab',
          themePillar: 'Industry 4.0 & Digital Economy',
          learningMode: 'Blended',
          description: 'Browser-accessible PLC & IIoT simulation environment allowing learners to test sensor telemetry and fault diagnostics prior to physical lab hours.',
          impactScore: 5,
          feasibilityScore: 4,
          status: 'Pending Human QA'
        },
        {
          id: 'opp-02',
          programId: 'prog-mtr-01',
          linkedGapId: 'gap-02',
          title: 'Green Automation & Smart Energy Efficiency Micro-Credential',
          themePillar: 'Green Economy',
          learningMode: 'Modular',
          description: 'Stackable 40-hour competency module on VFD energy optimization, compressed-air leak auditing, and smart power metering.',
          impactScore: 4,
          feasibilityScore: 5,
          status: 'Pending Human QA'
        },
        {
          id: 'opp-03',
          programId: 'prog-mtr-01',
          linkedGapId: 'gap-03',
          title: 'Recognition of Prior Learning (RPL) & Weekend Competency Hub',
          themePillar: 'Flexible Learning Modes',
          learningMode: 'Online',
          description: 'Digital portfolio RPL assessment paired with Saturday mobile fab-lab clinics for working industrial technicians.',
          impactScore: 5,
          feasibilityScore: 4,
          status: 'Pending Human QA'
        }
      ],
      auditLogs: [
        {
          id: 'log-01',
          timestamp: new Date().toISOString(),
          action: 'SYSTEM_INITIALIZED',
          details: 'Loaded default TVET Gap Mapping workshop workspace.'
        }
      ]
    };
  }

  loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        const def = this.getDefaultState();
        localStorage.setItem(STORAGE_KEY, JSON.stringify(def));
        return def;
      }
      const parsed = JSON.parse(raw);
      const def = this.getDefaultState();
      return {
        ...def,
        ...parsed,
        settings: { ...def.settings, ...(parsed.settings || {}) }
      };
    } catch (e) {
      console.error('Failed to parse localStorage state, resetting to defaults:', e);
      return this.getDefaultState();
    }
  }

  saveState() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(this.state));
  }

  generateId(prefix) {
    return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
  }

  logAction(action, details) {
    const user = this.getCurrentUser();
    this.state.auditLogs.unshift({
      id: this.generateId('log'),
      timestamp: new Date().toISOString(),
      action,
      details: `[${user ? user.name : 'System'}] ${details}`
    });
    if (this.state.auditLogs.length > 100) {
      this.state.auditLogs = this.state.auditLogs.slice(0, 100);
    }
    this.saveState();
  }

  /* User & RBAC Helpers */
  getCurrentUser() {
    return this.state.users.find(u => u.id === this.state.currentUserId) || this.state.users[0];
  }

  setCurrentUser(userId) {
    this.state.currentUserId = userId;
    this.saveState();
  }

  isAdmin() {
    return this.getCurrentUser()?.role === 'System Admin';
  }

  canApproveQA() {
    const role = this.getCurrentUser()?.role;
    return role === 'System Admin' || role === 'QA Evaluator';
  }

  /* Programs CRUD */
  getSelectedProgram() {
    return this.state.programs.find(p => p.id === this.state.selectedProgramId) || this.state.programs[0] || null;
  }

  setSelectedProgram(programId) {
    this.state.selectedProgramId = programId;
    this.saveState();
  }

  createProgram(data) {
    const prog = {
      id: this.generateId('prog'),
      code: data.code.trim(),
      title: data.title.trim(),
      sector: data.sector.trim(),
      currentQualificationBaseline: data.currentQualificationBaseline.trim(),
      industrySkillDemands: data.industrySkillDemands.trim(),
      learnerProfile: data.learnerProfile.trim(),
      currentDeliveryMode: data.currentDeliveryMode || 'Face-to-Face Workshop',
      targetFlexibleModes: data.targetFlexibleModes || ['Blended'],
      qaStatus: 'Draft',
      aiAssessment: null,
      problemStatement: {
        coreProblem: '',
        targetLearners: '',
        industryDriver: '',
        proposedIntervention: '',
        expectedOutcomes: ''
      }
    };
    this.state.programs.push(prog);
    this.state.selectedProgramId = prog.id;
    this.logAction('PROGRAM_CREATED', `Created qualification "${prog.code} - ${prog.title}".`);
    return prog;
  }

  updateProgram(id, updates) {
    const idx = this.state.programs.findIndex(p => p.id === id);
    if (idx === -1) return null;
    this.state.programs[idx] = { ...this.state.programs[idx], ...updates };
    this.saveState();
    return this.state.programs[idx];
  }

  deleteProgram(id) {
    this.state.programs = this.state.programs.filter(p => p.id !== id);
    this.state.gaps = this.state.gaps.filter(g => g.programId !== id);
    this.state.opportunities = this.state.opportunities.filter(o => o.programId !== id);
    if (this.state.selectedProgramId === id) {
      this.state.selectedProgramId = this.state.programs[0]?.id || null;
    }
    this.logAction('PROGRAM_DELETED', `Deleted qualification (${id}).`);
  }

  /* Gaps CRUD */
  getGapsByProgram(programId) {
    return this.state.gaps.filter(g => g.programId === programId);
  }

  createGap(data) {
    const gap = {
      id: this.generateId('gap'),
      programId: data.programId,
      category: data.category,
      title: data.title.trim(),
      currentState: data.currentState.trim(),
      desiredState: data.desiredState.trim(),
      learnerImpact: data.learnerImpact.trim(),
      severity: data.severity || 'High',
      qaVerified: false
    };
    this.state.gaps.push(gap);
    this.invalidateHumanSignoff(data.programId, 'New gap mapped; Human QA re-verification required.');
    this.logAction('GAP_CREATED', `Added gap "${gap.title}".`);
    return gap;
  }

  updateGap(id, updates) {
    const idx = this.state.gaps.findIndex(g => g.id === id);
    if (idx === -1) return null;
    this.state.gaps[idx] = { ...this.state.gaps[idx], ...updates };
    this.saveState();
    return this.state.gaps[idx];
  }

  deleteGap(id) {
    const gap = this.state.gaps.find(g => g.id === id);
    this.state.gaps = this.state.gaps.filter(g => g.id !== id);
    if (gap) {
      this.invalidateHumanSignoff(gap.programId, 'Gap removed; Human QA re-verification required.');
    }
    this.logAction('GAP_DELETED', `Deleted gap (${id}).`);
  }

  /* Opportunities CRUD */
  getOpportunitiesByProgram(programId) {
    return this.state.opportunities.filter(o => o.programId === programId);
  }

  createOpportunity(data) {
    const opp = {
      id: this.generateId('opp'),
      programId: data.programId,
      linkedGapId: data.linkedGapId || '',
      title: data.title.trim(),
      themePillar: data.themePillar,
      learningMode: data.learningMode,
      description: data.description.trim(),
      impactScore: Number(data.impactScore) || 4,
      feasibilityScore: Number(data.feasibilityScore) || 4,
      status: 'Pending Human QA'
    };
    this.state.opportunities.push(opp);
    this.invalidateHumanSignoff(data.programId, 'New innovation opportunity added; Human QA re-verification required.');
    this.logAction('OPPORTUNITY_CREATED', `Added innovation opportunity "${opp.title}".`);
    return opp;
  }

  updateOpportunity(id, updates) {
    const idx = this.state.opportunities.findIndex(o => o.id === id);
    if (idx === -1) return null;
    this.state.opportunities[idx] = { ...this.state.opportunities[idx], ...updates };
    this.saveState();
    return this.state.opportunities[idx];
  }

  deleteOpportunity(id) {
    const opp = this.state.opportunities.find(o => o.id === id);
    this.state.opportunities = this.state.opportunities.filter(o => o.id !== id);
    if (opp) {
      this.invalidateHumanSignoff(opp.programId, 'Opportunity deleted; Human QA re-verification required.');
    }
    this.logAction('OPPORTUNITY_DELETED', `Deleted innovation opportunity (${id}).`);
  }

  /* Human-in-the-Loop QA Governance */
  invalidateHumanSignoff(programId, reason) {
    const prog = this.state.programs.find(p => p.id === programId);
    if (!prog) return;
    if (prog.qaStatus === 'Finalized & QA Approved') {
      prog.qaStatus = 'Pending Human QA';
      if (prog.aiAssessment) {
        prog.aiAssessment.humanVerified = false;
        prog.aiAssessment.qaNotes = reason;
      }
      this.saveState();
    }
  }

  finalizeHumanQA(programId, qaNotes) {
    if (!this.canApproveQA()) {
      throw new Error('Only a QA Evaluator or System Admin can finalize Quality Assurance.');
    }
    const prog = this.state.programs.find(p => p.id === programId);
    if (!prog) throw new Error('Program not found.');
    const reviewer = this.getCurrentUser();
    const now = new Date().toISOString();

    if (!prog.aiAssessment) {
      prog.aiAssessment = {
        score: null,
        evaluatedAt: null,
        engine: 'Manual Human QA Review (No AI Run)',
        strengths: ['Reviewed directly by authorized Human QA Evaluator.'],
        recommendations: []
      };
    }

    prog.aiAssessment.humanVerified = true;
    prog.aiAssessment.verifiedBy = `${reviewer.name} (${reviewer.role})`;
    prog.aiAssessment.verifiedAt = now;
    prog.aiAssessment.qaNotes = (qaNotes || 'Verified and approved for publication.').trim();
    prog.qaStatus = 'Finalized & QA Approved';

    this.state.opportunities.forEach(o => {
      if (o.programId === programId) o.status = 'Human QA Verified';
    });
    this.state.gaps.forEach(g => {
      if (g.programId === programId) g.qaVerified = true;
    });

    this.logAction('HUMAN_QA_APPROVED', `Finalized & QA Approved "${prog.code} - ${prog.title}".`);
  }

  /* Users CRUD */
  createUser(data) {
    const user = {
      id: this.generateId('usr'),
      name: data.name.trim(),
      email: data.email.trim(),
      role: data.role,
      department: data.department.trim(),
      status: data.status || 'Active'
    };
    this.state.users.push(user);
    this.logAction('USER_CREATED', `Created user "${user.name}" (${user.role}).`);
    return user;
  }

  updateUser(id, updates) {
    const idx = this.state.users.findIndex(u => u.id === id);
    if (idx === -1) return null;
    this.state.users[idx] = { ...this.state.users[idx], ...updates };
    this.logAction('USER_UPDATED', `Updated user "${this.state.users[idx].name}".`);
    return this.state.users[idx];
  }

  deleteUser(id) {
    if (id === this.state.currentUserId) {
      throw new Error('Cannot delete the currently logged-in user.');
    }
    this.state.users = this.state.users.filter(u => u.id !== id);
    this.logAction('USER_DELETED', `Deleted user (${id}).`);
  }

  /* Backup & Restore */
  exportJSON() {
    return JSON.stringify(this.state, null, 2);
  }

  importJSON(rawText) {
    const parsed = JSON.parse(rawText);
    if (!Array.isArray(parsed.programs) || !Array.isArray(parsed.users)) {
      throw new Error('Invalid Gap Mapping backup JSON structure.');
    }
    const def = this.getDefaultState();
    this.state = {
      ...def,
      ...parsed,
      settings: { ...def.settings, ...(parsed.settings || {}) }
    };
    this.logAction('WORKSPACE_RESTORED', 'Imported workspace state from JSON backup.');
  }

  resetToFactory() {
    this.state = this.getDefaultState();
    this.saveState();
  }
}

window.store = new GapMapStore();
