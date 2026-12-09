/**
 * Multi-Format Report Generator (PDF, Word .doc, Excel .xlsx, Print)
 * Uses jsPDF, jsPDF-AutoTable, and SheetJS (XLSX) loaded via CDN in index.html.
 */
class ReportExporter {
  getReportContext() {
    const program = window.store.getSelectedProgram();
    if (!program) throw new Error('No active qualification/program selected.');
    const gaps = window.store.getGapsByProgram(program.id);
    const opportunities = window.store.getOpportunitiesByProgram(program.id);
    const settings = window.store.state.settings;
    const owner = window.store.state.users.find(u => u.id === program.ownerUserId);
    return { program, gaps, opportunities, settings, owner };
  }

  printReport() {
    window.print();
  }

  exportWordDoc() {
    const { program, gaps, opportunities, settings, owner } = this.getReportContext();
    const ps = program.problemStatement || {};
    const qa = program.aiAssessment;

    const htmlContent = `
      <html xmlns:o='urn:schemas-microsoft-com:office:office'
            xmlns:w='urn:schemas-microsoft-com:office:word'
            xmlns='http://www.w3.org/TR/REC-html40'>
      <head><meta charset='utf-8'><title>${program.code} - Gap Mapping Report</title>
      <style>
        body { font-family: Calibri, Arial, sans-serif; font-size: 11pt; color: #1e293b; line-height: 1.45; }
        h1 { font-size: 18pt; color: #0f172a; border-bottom: 2px solid #0284c7; padding-bottom: 6px; }
        h2 { font-size: 13pt; color: #0284c7; margin-top: 16px; border-bottom: 1px solid #cbd5e1; }
        table { width: 100%; border-collapse: collapse; margin-top: 8px; margin-bottom: 14px; }
        th, td { border: 1px solid #94a3b8; padding: 6px 8px; text-align: left; font-size: 10pt; }
        th { background-color: #f1f5f9; font-weight: bold; }
        .badge { padding: 3px 8px; background: #e0f2fe; font-weight: bold; }
      </style>
      </head>
      <body>
        <h1>TVET Innovation Gap Map & One-Page Problem Statement</h1>
        <p><strong>Organization:</strong> ${settings.organizationName}<br/>
        <strong>Theme Framework:</strong> TVET in the Future of Work: Why Innovation and Learning Must Meet<br/>
        <strong>Qualification / Program:</strong> ${program.code} — ${program.title} (${program.sector})<br/>
        <strong>Facilitator / Owner:</strong> ${owner ? owner.name : 'N/A'}<br/>
        <strong>Quality Assurance Status:</strong> <span class="badge">${program.qaStatus}</span>
        ${qa?.verifiedBy ? ` (Verified by ${qa.verifiedBy} on ${new Date(qa.verifiedAt).toLocaleDateString()})` : ''}</p>

        <h2>1. Qualification Baseline, Industry Demands & Learner Profile</h2>
        <table>
          <tr><th width="28%">Current Qualification Baseline</th><td>${program.currentQualificationBaseline}</td></tr>
          <tr><th>Industry 4.0 & Green/Digital Demands</th><td>${program.industrySkillDemands}</td></tr>
          <tr><th>Learner Profile & Needs</th><td>${program.learnerProfile}</td></tr>
          <tr><th>Delivery Mode Transition</th><td>${program.currentDeliveryMode} &rarr; ${(program.targetFlexibleModes || []).join(', ')}</td></tr>
        </table>

        <h2>2. Innovation Gap Map (${gaps.length} Identified Gaps)</h2>
        <table>
          <tr><th>Category</th><th>Gap Title</th><th>Current State</th><th>Desired Future State</th><th>Severity</th><th>QA Verified</th></tr>
          ${gaps.map(g => `
            <tr>
              <td>${g.category}</td>
              <td><strong>${g.title}</strong></td>
              <td>${g.currentState}</td>
              <td>${g.desiredState}</td>
              <td>${g.severity}</td>
              <td>${g.qaVerified ? 'Yes' : 'Pending'}</td>
            </tr>`).join('')}
        </table>

        <h2>3. Prioritized Innovation Opportunities (${opportunities.length} Identified)</h2>
        <table>
          <tr><th>Opportunity</th><th>Theme Pillar</th><th>Flexible Mode</th><th>Impact / Feasibility</th><th>QA Status</th></tr>
          ${opportunities.map(o => `
            <tr>
              <td><strong>${o.title}</strong><br/>${o.description}</td>
              <td>${o.themePillar}</td>
              <td>${o.learningMode}</td>
              <td>Impact: ${o.impactScore}/5 | Feasibility: ${o.feasibilityScore}/5</td>
              <td>${o.status}</td>
            </tr>`).join('')}
        </table>

        <h2>4. One-Page Program Problem Statement</h2>
        <table>
          <tr><th width="28%">Core Problem</th><td>${ps.coreProblem || 'Not yet specified.'}</td></tr>
          <tr><th>Target Learners</th><td>${ps.targetLearners || 'Not yet specified.'}</td></tr>
          <tr><th>Industry & Economic Driver</th><td>${ps.industryDriver || 'Not yet specified.'}</td></tr>
          <tr><th>Proposed TVET Innovation</th><td>${ps.proposedIntervention || 'Not yet specified.'}</td></tr>
          <tr><th>Expected Measurable Outcomes</th><td>${ps.expectedOutcomes || 'Not yet specified.'}</td></tr>
        </table>

        ${qa ? `<h2>5. AI Evaluation & Human Quality Assurance Sign-Off</h2>
        <p><strong>AI Engine:</strong> ${qa.engine} | <strong>Advisory Score:</strong> ${qa.score !== null ? qa.score + '/100' : 'N/A'}<br/>
        <strong>Human QA Sign-Off:</strong> ${qa.humanVerified ? 'APPROVED by ' + qa.verifiedBy : 'PENDING HUMAN INTERVENTION'}<br/>
        <strong>QA Notes:</strong> ${qa.qaNotes || ''}</p>` : ''}
      </body></html>`;

    const blob = new Blob(['\ufeff', htmlContent], { type: 'application/msword' });
    this.triggerDownload(blob, `${program.code}_Gap_Mapping_Report.doc`);
  }

  exportExcel() {
    if (typeof XLSX === 'undefined') {
      throw new Error('SheetJS (XLSX) library not loaded. Check internet connection for CDN.');
    }
    const { program, gaps, opportunities } = this.getReportContext();
    const ps = program.problemStatement || {};
    const wb = XLSX.utils.book_new();

    // Sheet 1: Program & Problem Statement
    const overviewRows = [
      ['Field', 'Value'],
      ['Program Code', program.code],
      ['Program Title', program.title],
      ['Sector', program.sector],
      ['QA Status', program.qaStatus],
      ['Human Verified By', program.aiAssessment?.verifiedBy || 'Pending Human QA'],
      ['Current Qualification Baseline', program.currentQualificationBaseline],
      ['Industry Skill Demands', program.industrySkillDemands],
      ['Learner Profile', program.learnerProfile],
      ['Current Delivery Mode', program.currentDeliveryMode],
      ['Target Flexible Modes', (program.targetFlexibleModes || []).join(', ')],
      ['Problem Statement: Core Problem', ps.coreProblem || ''],
      ['Problem Statement: Target Learners', ps.targetLearners || ''],
      ['Problem Statement: Industry Driver', ps.industryDriver || ''],
      ['Problem Statement: Proposed Intervention', ps.proposedIntervention || ''],
      ['Problem Statement: Expected Outcomes', ps.expectedOutcomes || '']
    ];
    XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(overviewRows), 'Program & Problem');

    // Sheet 2: Innovation Gap Map
    const gapRows = gaps.map(g => ({
      Category: g.category,
      Title: g.title,
      Current_State: g.currentState,
      Desired_State: g.desiredState,
      Learner_Impact: g.learnerImpact,
      Severity: g.severity,
      Human_QA_Verified: g.qaVerified ? 'Yes' : 'Pending'
    }));
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(gapRows), 'Gap Map');

    // Sheet 3: Innovation Opportunities
    const oppRows = opportunities.map(o => ({
      Opportunity_Title: o.title,
      Description: o.description,
      Theme_Pillar: o.themePillar,
      Flexible_Learning_Mode: o.learningMode,
      Impact_Score_1_to_5: o.impactScore,
      Feasibility_Score_1_to_5: o.feasibilityScore,
      Status: o.status
    }));
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(oppRows), 'Innovation Opportunities');

    XLSX.writeFile(wb, `${program.code}_Gap_Mapping_Data.xlsx`);
  }

  exportPDF() {
    if (!window.jspdf || !window.jspdf.jsPDF) {
      throw new Error('jsPDF library not loaded. Check internet connection for CDN.');
    }
    const { jsPDF } = window.jspdf;
    const { program, gaps, opportunities, settings } = this.getReportContext();
    const ps = program.problemStatement || {};
    const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });

    doc.setFillColor(15, 23, 42);
    doc.rect(0, 0, 210, 28, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(15);
    doc.text('TVET Innovation Gap Map & Problem Statement', 14, 13);
    doc.setFontSize(9);
    doc.text(`${settings.organizationName} | Status: ${program.qaStatus}`, 14, 21);

    doc.setTextColor(15, 23, 42);
    doc.setFontSize(11);
    doc.text(`Qualification: ${program.code} - ${program.title}`, 14, 36);
    doc.setFontSize(9);
    doc.text(`Sector: ${program.sector} | Target Modes: ${(program.targetFlexibleModes || []).join(', ')}`, 14, 42);

    doc.autoTable({
      startY: 47,
      head: [['Category', 'Gap Title', 'Current vs. Desired State', 'Severity', 'QA']],
      body: gaps.map(g => [
        g.category,
        g.title,
        `Current: ${g.currentState}\nDesired: ${g.desiredState}`,
        g.severity,
        g.qaVerified ? 'Verified' : 'Pending'
      ]),
      styles: { fontSize: 8, cellPadding: 2.5 },
      headStyles: { fillColor: [2, 132, 199] }
    });

    doc.autoTable({
      startY: doc.lastAutoTable.finalY + 8,
      head: [['Innovation Opportunity', 'Theme Pillar', 'Mode', 'Impact/Feas.', 'QA Status']],
      body: opportunities.map(o => [
        `${o.title}\n${o.description}`,
        o.themePillar,
        o.learningMode,
        `${o.impactScore}/5 | ${o.feasibilityScore}/5`,
        o.status
      ]),
      styles: { fontSize: 8, cellPadding: 2.5 },
      headStyles: { fillColor: [5, 150, 105] }
    });

    doc.autoTable({
      startY: doc.lastAutoTable.finalY + 8,
      head: [['One-Page Problem Statement Section', 'Synthesis']],
      body: [
        ['Core Problem', ps.coreProblem || 'N/A'],
        ['Target Learners', ps.targetLearners || 'N/A'],
        ['Industry Driver', ps.industryDriver || 'N/A'],
        ['Proposed Intervention', ps.proposedIntervention || 'N/A'],
        ['Expected Outcomes', ps.expectedOutcomes || 'N/A']
      ],
      styles: { fontSize: 8, cellPadding: 2.5 },
      headStyles: { fillColor: [79, 70, 229] }
    });

    doc.save(`${program.code}_Gap_Mapping_Report.pdf`);
  }

  triggerDownload(blob, filename) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }
}

window.exporter = new ReportExporter();
