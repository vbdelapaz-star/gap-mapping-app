/**
 * Gap Mapping Local Storage & State Management Engine
 * Handles complete client-side persistence, RBAC sessions, audit trails, and CRUD operations.
 */

const STORAGE_KEY = 'tvet_gap_mapping_db_v1';

const DEFAULT_SEED_DATA = {
  meta: {
    version: '1.0.0',
    lastUpdated: new Date().toISOString(),
    themePaperTitle: 'TVET in the Future of Work: Why Innovation and Learning Must Meet',
    workshopTitle: 'Gap Mapping: Innovation Landscape and Learner Needs'
  },
  settings: {
    aiEnabled: true,
    aiProvider: 'builtin', // 'builtin' | 'openai_compatible'
    aiEndpoint: 'https://api.openai.com/v1/chat/completions',
    aiModel: 'gpt-4o-mini',
    aiApiKey: '',
    requireHumanSignoff: true,
    minOpportunities: 3,
    maxOpportunities: 5,
    organizationName: 'TVET Innovation & Curriculum Development Center'
  },
  currentUserId: 'usr-admin-01',
  selectedProgramId: 'prog-01',
  users: [
    {
      id: 'usr-admin-01',
      name: 'Engr. Elena Reyes',
      email: 'admin@tvet-gapmap.org',
      role: 'System Admin',
      department: 'TVET Quality Assurance & Systems',
      status: 'Active',
      createdAt: '2026-01-15T08:00:00Z'
    },
    {
      id: 'usr-qa-02',
      name: 'Dr. Marco Santos',
      email: 'qa.evaluator@tvet-gapmap.org',
      role: 'QA Evaluator',
      department: 'Curriculum Standards Board',
      status: 'Active',
      createdAt: '2026-01-18T09:30:00Z'
    },
    {
      id: 'usr-part-03',
      name: 'Prof. Lianne Cruz',
      email: 'participant@tvet-gapmap.org',
      role: 'Participant',
      department: 'Industrial Automation & Mechatronics',
      status: 'Active',
      createdAt: '2026-02-02T10:15:00Z'
    }
  ],
  programs: [
    {
      id: 'prog-01',
      code: 'MTR-NCIII-2026',
      title: 'Mechatronics Servicing NC III',
      sector: 'Metals, Engineering & Industry 4.0',
      ownerUserId: 'usr-part-03',
      currentQualificationBaseline: 'Focuses on traditional pneumatic/hydraulic wiring, relay logic, and manual PLC ladder programming using legacy bench trainers (2018 Training Regulations).',
      industrySkillDemands: 'Smart factory IIoT sensor integration, predictive maintenance analytics, collaborative robotics (cobots), energy-efficient motor drives, and digital twin diagnostics.',
      learnerProfile: '68% working technicians and out-of-school youth requiring evening/weekend modular access, mobile-first simulation labs, and micro-credential stacking.',
      currentDeliveryMode: 'Face-to-Face Workshop (100% On-Site)',
      targetFlexibleModes: ['Blended', 'Modular', 'Online'],
      qaStatus: 'Pending Human QA',
      aiAssessment: {
        score: 84,
        evaluatedAt: '2026-12-08T14:20:00Z',
        engine: 'Built-in TVET Heuristic Evaluator v1.0',
        strengths: [
          'Strong alignment with Industry 4.0 smart manufacturing & predictive maintenance trends.',
          'Clearly quantified working-learner constraints justifying blended & modular delivery.'
        ],
        recommendations: [
          'Explicitly embed Green Economy metrics (energy efficiency & e-waste handling) into Gap #3.',
          'Define assessment rubrics for remote/virtual PLC simulation labs before final approval.'
        ],
        humanVerified: false,
        verifiedBy: null,
        verifiedAt: null,
        qaNotes: 'Awaiting Lead QA Evaluator review of simulation equipment budget.'
      },
      problemStatement: {
        coreProblem: 'Graduates of Mechatronics Servicing NC III lack hands-on competency in IIoT telemetry, predictive maintenance, and green energy optimization, while rigid 100% on-site schedules exclude 68% of working adult learners.',
        targetLearners: 'Employed junior technicians, career shifters, and regional TVET trainees needing flexible, stackable upskilling pathways.',
        industryDriver: 'Rapid transition of manufacturing partners toward Industry 4.0 smart factories and low-carbon industrial operations.',
        proposedIntervention: 'Redesign NC III into a 4-module blended curriculum integrating cloud PLC simulators, IIoT retrofitting kits, and green energy audit micro-credentials.',
        expectedOutcomes: 'Increase graduate job placement in automated facilities by 35%, reduce on-site lab seat bottlenecks by 40%, and certify 120 learners within 12 months.'
      },
      updatedAt: '2026-12-08T14:20:00Z'
    },
    {
      id: 'prog-02',
      code: 'EIM-SOLAR-NCII',
      title: 'Electrical Installation & Maintenance (Solar PV Track) NC II',
      sector: 'Green Economy & Renewable Energy',
      ownerUserId: 'usr-part-03',
      currentQualificationBaseline: 'Covers residential/commercial building wiring, circuit breakers, and basic conduit installation without grid-tied solar PV or battery storage diagnostics.',
      industrySkillDemands: 'Hybrid solar PV commissioning, lithium-iron-phosphate (LiFePO4) BMS safety, smart net-metering, and circular battery lifecycle management.',
      learnerProfile: 'Rural and peri-urban learners facing high transport costs; 75% own smartphones with intermittent bandwidth, favoring offline-capable digital modules + intensive weekend bootcamps.',
      currentDeliveryMode: 'Traditional Classroom + Lab',
      targetFlexibleModes: ['Blended', 'Modular', 'Distance'],
      qaStatus: 'Draft',
      aiAssessment: null,
      problemStatement: {
        coreProblem: 'Current EIM NC II training omits distributed solar PV installation, smart grid metering, and battery safety protocols required by the rapidly expanding green energy sector.',
        targetLearners: 'Peri-urban electrical apprentices and rural technicians requiring low-bandwidth distance theory paired with intensive hands-on bootcamps.',
        industryDriver: 'National clean energy transition targets and surging residential/commercial rooftop solar adoption.',
        proposedIntervention: 'Introduce an offline-first mobile learning kit with AR circuit diagnostics and a 2-week intensive solar commissioning bootcamp.',
        expectedOutcomes: 'Certify 200 green-ready technicians annually with 90% competency pass rates on hybrid PV safety standards.'
      },
      updatedAt: '2026-12-07T11:00:00Z'
    }
  ],
  gaps: [
    {
      id: 'gap-01',
      programId: 'prog-01',
      category: 'Industry 4.0 & Digital',
      title: 'Absence of IIoT Telemetry & Smart Sensor Diagnostics',
      currentState: 'Trainees only wire standalone analog sensors to legacy PLCs with zero network data logging.',
      desiredState: 'Trainees configure MQTT/OPC-UA industrial gateways, cloud dashboards, and condition-based alerts.',
      learnerImpact: 'Graduates struggle during commissioning of modern smart factory lines.',
      severity: 'Critical',
      qaVerified: true
    },
    {
      id: 'gap-02',
      programId: 'prog-01',
      category: 'Delivery Mode & Access',
      title: 'Rigid Full-Time On-Site Schedule Excludes Working Learners',
      currentState: '320 hours delivered strictly Monday–Friday 8:00 AM–5:00 PM on campus.',
      desiredState: '60% asynchronous modular theory + digital twin simulation; 40% scheduled weekend lab intensives.',
      learnerImpact: 'High dropout rate (28%) among employed technicians seeking upskilling.',
      severity: 'High',
      qaVerified: true
    },
    {
      id: 'gap-03',
      programId: 'prog-01',
      category: 'Green Economy',
      title: 'Missing Energy Efficiency & VFD Power Optimization Competency',
      currentState: 'Motor control exercises test basic start/stop reversal without power factor or energy consumption analysis.',
      desiredState: 'Trainees program Variable Frequency Drives (VFDs) for load optimization and measure carbon/kWh savings.',
      learnerImpact: 'Employers require technicians capable of meeting ISO 50001 energy reduction targets.',
      severity: 'High',
      qaVerified: false
    },
    {
      id: 'gap-04',
      programId: 'prog-01',
      category: 'Competency-Based TVET',
      title: 'Static Time-Based Grading vs. Stackable Micro-Credentials',
      currentState: 'Single terminal assessment at end of semester; partial completion yields no recognized credential.',
      desiredState: 'Competency-based digital badges per module (Pneumatics, PLC, IIoT, Robotics) stackable toward full NC III.',
      learnerImpact: 'Learners cannot signal incremental skills to employers mid-program.',
      severity: 'Medium',
      qaVerified: false
    },
    {
      id: 'gap-05',
      programId: 'prog-02',
      category: 'Green Economy',
      title: 'No Hybrid Inverter & Battery Storage Commissioning Module',
      currentState: 'Curriculum stops at AC main distribution panel wiring.',
      desiredState: 'Full competency in DC string sizing, hybrid inverter configuration, and LiFePO4 safety.',
      learnerImpact: 'Graduates require 3+ months of employer re-training before field deployment.',
      severity: 'Critical',
      qaVerified: false
    }
  ],
  opportunities: [
    {
      id: 'opp-01',
      programId: 'prog-01',
      linkedGapId: 'gap-01',
      title: 'Cloud PLC & IIoT Digital Twin Sandbox Lab',
      description: 'Deploy browser-based PLC/IIoT simulation environments paired with low-cost Raspberry Pi / ESP32 industrial sensor trainer kits.',
      learningMode: 'Blended',
      themePillar: 'Industry 4.0 & Digital Economy',
      impactScore: 5,
      feasibilityScore: 4,
      status: 'Human QA Verified'
    },
    {
      id: 'opp-02',
      programId: 'prog-01',
      linkedGapId: 'gap-02',
      title: 'Modular Weekend Bootcamp & Asynchronous Micro-Learning',
      description: 'Restructure 320-hour qualification into 4 self-paced online theory modules + 6 intensive Saturday hands-on lab sprints.',
      learningMode: 'Modular',
      themePillar: 'Flexible Learning Modes',
      impactScore: 5,
      feasibilityScore: 5,
      status: 'Human QA Verified'
    },
    {
      id: 'opp-03',
      programId: 'prog-01',
      linkedGapId: 'gap-03',
      title: 'Green Automation & Smart Energy Audit Capstone',
      description: 'Integrate VFD energy-efficiency tuning and compressed-air leak diagnostics into the final competency assessment.',
      learningMode: 'Blended',
      themePillar: 'Green Economy',
      impactScore: 4,
      feasibilityScore: 4,
      status: 'Proposed (Pending QA)'
    },
    {
      id: 'opp-04',
      programId: 'prog-01',
      linkedGapId: 'gap-04',
      title: 'Stackable Competency Micro-Credentials Framework',
      description: 'Issue verifiable digital skill badges upon mastery of each competency unit to support recognition of prior learning (RPL).',
      learningMode: 'Online',
      themePillar: 'Competency-Based TVET',
      impactScore: 4,
      feasibilityScore: 3,
      status: 'Proposed (Pending QA)'
    },
    {
      id: 'opp-05',
      programId: 'prog-02',
      linkedGapId: 'gap-05',
      title: 'Offline Mobile Solar Sizing App + Weekend Rooftop Rig Bootcamp',
      description: 'Provide downloadable interactive solar PV calculation modules for low-bandwidth learners plus 4-day practical installation labs.',
      learningMode: 'Distance',
      themePillar: 'Green Economy',
      impactScore: 5,
      feasibilityScore: 4,
      status: 'Proposed (Pending QA)'
    }
  ],
  auditLogs: [
    {
      id: 'log-01',
      timestamp: '2026-12-08T14:20:00Z',
      userId: 'usr-part-03',
      action: 'AI_EVALUATION_RUN',
      details: 'Ran AI Gap & Opportunity Assessment on Mechatronics Servicing NC III (Score: 84/100). Flagged for Human QA.'
    },
    {
      id: 'log-02',
      timestamp: '2026-12-08T14:35:00Z',
      userId: 'usr-qa-02',
      action: 'QA_ITEM_VERIFIED',
      details: 'Verified Gap #1 (IIoT Telemetry) and Opportunity #1 (Digital Twin Sandbox).'
    }
  ]
};

class GapMapStore {
  constructor() {
    this.state = this.load();
  }

  load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        const initial = JSON.parse(JSON.stringify(DEFAULT_SEED_DATA));
        this.save(initial);
        return initial;
      }
      return JSON.parse(raw);
    } catch (err) {
      console.error('Storage read error, resetting to default seed:', err);
      return JSON.parse(JSON.stringify(DEFAULT_SEED_DATA));
    }
  }

  save(nextState = this.state) {
    nextState.meta.lastUpdated = new Date().toISOString();
    this.state = nextState;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(this.state));
  }

  resetToFactory() {
    localStorage.removeItem(STORAGE_KEY);
    this.state = JSON.parse(JSON.stringify(DEFAULT_SEED_DATA));
    this.save(this.state);
    this.logAction('SYSTEM_FACTORY_RESET', 'Database reset to default workshop seed data.');
    return this.state;
  }

  exportJSON() {
    return JSON.stringify(this.state, null, 2);
  }

  importJSON(jsonString) {
    const parsed = JSON.parse(jsonString);
    if (!parsed.programs || !parsed.gaps || !parsed.opportunities || !parsed.users) {
      throw new Error('Invalid Gap Mapping backup file structure.');
    }
    this.save(parsed);
    this.logAction('SYSTEM_DATA_IMPORT', 'Imported workspace state from JSON backup file.');
  }

  generateId(prefix) {
    return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
  }

  logAction(action, details) {
    this.state.auditLogs.unshift({
      id: this.generateId('log'),
      timestamp: new Date().toISOString(),
      userId: this.state.currentUserId,
      action,
      details
    });
    if (this.state.auditLogs.length > 100) {
      this.state.auditLogs = this.state.auditLogs.slice(0, 100);
    }
    this.save();
  }

  // Current User & RBAC
  getCurrentUser() {
    return this.state.users.find(u => u.id === this.state.currentUserId) || this.state.users[0];
  }

  setCurrentUser(userId) {
    if (this.state.users.some(u => u.id === userId)) {
      this.state.currentUserId = userId;
      this.save();
    }
  }

  canApproveQA() {
    const role = this.getCurrentUser()?.role;
    return role === 'System Admin' || role === 'QA Evaluator';
  }

  isAdmin() {
    return this.getCurrentUser()?.role === 'System Admin';
  }

  // Selected Program
  getSelectedProgram() {
    return this.state.programs.find(p => p.id === this.state.selectedProgramId) || this.state.programs[0] || null;
  }

  setSelectedProgram(programId) {
    this.state.selectedProgramId = programId;
    this.save();
  }

  // CRUD: Programs
  createProgram(data) {
    const newProg = {
      id: this.generateId('prog'),
      code: data.code.trim(),
      title: data.title.trim(),
      sector: data.sector.trim(),
      ownerUserId: this.state.currentUserId,
      currentQualificationBaseline: data.currentQualificationBaseline.trim(),
      industrySkillDemands: data.industrySkillDemands.trim(),
      learnerProfile: data.learnerProfile.trim(),
      currentDeliveryMode: data.currentDeliveryMode,
      targetFlexibleModes: data.targetFlexibleModes || ['Blended'],
      qaStatus: 'Draft',
      aiAssessment: null,
      problemStatement: {
        coreProblem: '',
        targetLearners: '',
        industryDriver: '',
        proposedIntervention: '',
        expectedOutcomes: ''
      },
      updatedAt: new Date().toISOString()
    };
    this.state.programs.push(newProg);
    this.state.selectedProgramId = newProg.id;
    this.logAction('PROGRAM_CREATED', `Created qualification "${newProg.code} - ${newProg.title}".`);
    return newProg;
  }

  updateProgram(id, updates) {
    const idx = this.state.programs.findIndex(p => p.id === id);
    if (idx === -1) return null;
    this.state.programs[idx] = {
      ...this.state.programs[idx],
      ...updates,
      updatedAt: new Date().toISOString()
    };
    this.logAction('PROGRAM_UPDATED', `Updated qualification "${this.state.programs[idx].title}".`);
    return this.state.programs[idx];
  }

  deleteProgram(id) {
    const prog = this.state.programs.find(p => p.id === id);
    if (!prog) return;
    this.state.programs = this.state.programs.filter(p => p.id !== id);
    this.state.gaps = this.state.gaps.filter(g => g.programId !== id);
    this.state.opportunities = this.state.opportunities.filter(o => o.programId !== id);
    if (this.state.selectedProgramId === id) {
      this.state.selectedProgramId = this.state.programs[0]?.id || null;
    }
    this.logAction('PROGRAM_DELETED', `Deleted qualification "${prog.title}" and linked gaps/opportunities.`);
  }

  // CRUD: Gaps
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
    this.invalidateHumanSignoff(data.programId, 'New gap item added; re-verification required.');
    this.logAction('GAP_CREATED', `Added gap "${gap.title}" (${gap.category}).`);
    return gap;
  }

  updateGap(id, updates) {
    const idx = this.state.gaps.findIndex(g => g.id === id);
    if (idx === -1) return null;
    this.state.gaps[idx] = { ...this.state.gaps[idx], ...updates };
    if (!('qaVerified' in updates)) {
      this.invalidateHumanSignoff(this.state.gaps[idx].programId, 'Gap item modified; re-verification required.');
    }
    this.logAction('GAP_UPDATED', `Updated gap "${this.state.gaps[idx].title}".`);
    return this.state.gaps[idx];
  }

  deleteGap(id) {
    const gap = this.state.gaps.find(g => g.id === id);
    if (!gap) return;
    this.state.gaps = this.state.gaps.filter(g => g.id !== id);
    this.invalidateHumanSignoff(gap.programId, 'Gap item removed; re-verification required.');
    this.logAction('GAP_DELETED', `Removed gap "${gap.title}".`);
  }

  // CRUD: Innovation Opportunities
  getOpportunitiesByProgram(programId) {
    return this.state.opportunities.filter(o => o.programId === programId);
  }

  createOpportunity(data) {
    const opp = {
      id: this.generateId('opp'),
      programId: data.programId,
      linkedGapId: data.linkedGapId || '',
      title: data.title.trim(),
      description: data.description.trim(),
      learningMode: data.learningMode || 'Blended',
      themePillar: data.themePillar || 'Industry 4.0 & Digital Economy',
      impactScore: Number(data.impactScore) || 4,
      feasibilityScore: Number(data.feasibilityScore) || 4,
      status: 'Proposed (Pending QA)'
    };
    this.state.opportunities.push(opp);
    this.invalidateHumanSignoff(data.programId, 'New innovation opportunity added; QA sign-off reset.');
    this.logAction('OPPORTUNITY_CREATED', `Added innovation opportunity "${opp.title}".`);
    return opp;
  }

  updateOpportunity(id, updates) {
    const idx = this.state.opportunities.findIndex(o => o.id === id);
    if (idx === -1) return null;
    this.state.opportunities[idx] = { ...this.state.opportunities[idx], ...updates };
    if (!('status' in updates)) {
      this.invalidateHumanSignoff(this.state.opportunities[idx].programId, 'Innovation opportunity modified; re-verification required.');
    }
    this.logAction('OPPORTUNITY_UPDATED', `Updated innovation opportunity "${this.state.opportunities[idx].title}".`);
    return this.state.opportunities[idx];
  }

  deleteOpportunity(id) {
    const opp = this.state.opportunities.find(o => o.id === id);
    if (!opp) return;
    this.state.opportunities = this.state.opportunities.filter(o => o.id !== id);
    this.invalidateHumanSignoff(opp.programId, 'Innovation opportunity deleted; re-verification required.');
    this.logAction('OPPORTUNITY_DELETED', `Deleted innovation opportunity "${opp.title}".`);
  }

  // Human-in-the-Loop (HITL) QA Safeguard
  invalidateHumanSignoff(programId, reason) {
    const prog = this.state.programs.find(p => p.id === programId);
    if (prog && prog.qaStatus === 'Finalized & QA Approved') {
      prog.qaStatus = 'Pending Human QA';
      if (prog.aiAssessment) {
        prog.aiAssessment.humanVerified = false;
        prog.aiAssessment.qaNotes = reason;
      }
      this.save();
    }
  }

  finalizeHumanQA(programId, qaNotes) {
    if (!this.canApproveQA()) {
      throw new Error('Access Denied: Only a QA Evaluator or System Admin can finalize Quality Assurance.');
    }
    const prog = this.state.programs.find(p => p.id === programId);
    if (!prog) throw new Error('Program not found.');

    const user = this.getCurrentUser();
    prog.qaStatus = 'Finalized & QA Approved';
    prog.updatedAt = new Date().toISOString();
    if (!prog.aiAssessment) {
      prog.aiAssessment = {
        score: null,
        evaluatedAt: null,
        engine: 'Manual Human QA Review (AI Skipped)',
        strengths: ['Reviewed directly by authorized TVET QA Evaluator.'],
        recommendations: []
      };
    }
    prog.aiAssessment.humanVerified = true;
    prog.aiAssessment.verifiedBy = `${user.name} (${user.role})`;
    prog.aiAssessment.verifiedAt = new Date().toISOString();
    prog.aiAssessment.qaNotes = qaNotes || 'Verified for alignment with TVET competency standards and learner needs.';

    this.state.gaps.filter(g => g.programId === programId).forEach(g => g.qaVerified = true);
    this.state.opportunities.filter(o => o.programId === programId).forEach(o => o.status = 'Human QA Verified');

    this.logAction('HUMAN_QA_FINALIZED', `Human QA finalized & approved "${prog.title}" by ${user.name}.`);
    return prog;
  }

  // CRUD: Users
  createUser(data) {
    const user = {
      id: this.generateId('usr'),
      name: data.name.trim(),
      email: data.email.trim(),
      role: data.role,
      department: data.department.trim(),
      status: data.status || 'Active',
      createdAt: new Date().toISOString()
    };
    this.state.users.push(user);
    this.logAction('USER_CREATED', `Created user "${user.name}" with role ${user.role}.`);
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
    if (this.state.users.length <= 1) {
      throw new Error('Cannot delete the last remaining system user.');
    }
    if (this.state.currentUserId === id) {
      throw new Error('Cannot delete the currently active logged-in user.');
    }
    const user = this.state.users.find(u => u.id === id);
    this.state.users = this.state.users.filter(u => u.id !== id);
    this.logAction('USER_DELETED', `Deleted user "${user?.name || id}".`);
  }
}

window.store = new GapMapStore();
