/**
 * Multi-Format Report Exporter
 * Generates Print View, PDF (.pdf), Word Document (.doc), and Excel Workbook (.xlsx)
 */

class GapMapExporter {
  triggerDownload(blob, filename) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
  }

  printReport() {
    window.print();
  }

  getReportContext() {
    const prog = window.store.getSelectedProgram();
    if (!prog) throw new Error('No qualification selected for export.');
    return {
      org: window.store.state.settings.organizationName,
      prog,
      gaps: window.store.getGapsByProgram(prog.id),
      opps: window.store.getOpportunitiesByProgram(prog.id),
      ps: prog.problemStatement || {}
    };
  }

  exportPDF() {
    if (!window.jspdf || !window.jspdf.jsPDF) {
      window.app?.toast('PDF library still loading; opening browser Print-to-PDF instead.');
      window.print();
      return;
    }
    const { org, prog, gaps, opps, ps } = this.getReportContext();
    const { jsPDF } = window.jspdf;
    const doc = new jsPDF({ unit: 'pt', format: 'a4' });

    doc.setFontSize(10);
    doc.setTextColor(2, 132, 199);
    doc.text(org.toUpperCase(), 40, 40);

    doc.setFontSize(16);
    doc.setTextColor(15, 23, 42);
    doc.text(`${prog.code} — ${prog.title}`, 40, 60);

    doc.setFontSize(10);
    doc.setTextColor(71, 85, 105);
    doc.text(`Sector: ${prog.sector} | QA Status: ${prog.qaStatus}`, 40, 76);

    let y = 98;
    const addBlock = (heading, text) => {
      doc.setFontSize(11);
      doc.setTextColor(3, 105, 161);
      doc.text(heading, 40, y);
      y += 14;
      doc.setFontSize(9.5);
      doc.setTextColor(30, 41, 59);
      const lines = doc.splitTextToSize(text || 'N/A', 515);
      doc.text(lines, 40, y);
      y += lines.length * 12 + 10;
    };

    addBlock('1. Qualification Baseline & Industry Demands', `Baseline: ${prog.currentQualificationBaseline}\nIndustry Demands: ${prog.industrySkillDemands}\nLearner Profile: ${prog.learnerProfile}`);

    doc.autoTable({
      startY: y,
      head: [['Pillar', 'Capability / Delivery Gap', 'Desired Future State', 'Severity']],
      body: gaps.map(g => [g.category, g.title, g.desiredState, g.severity]),
      styles: { fontSize: 8.5, cellPadding: 5 },
      headStyles: { fillColor: [2, 132, 199] }
    });
    y = doc.lastAutoTable.finalY + 16;

    doc.autoTable({
      startY: y,
      head: [['Innovation Opportunity', 'Theme Pillar', 'Mode', 'Impact/Feasibility']],
      body: opps.map(o => [o.title, o.themePillar, o.learningMode, `${o.impactScore}/5 | ${o.feasibilityScore}/5`]),
      styles: { fontSize: 8.5, cellPadding: 5 },
      headStyles: { fillColor: [15, 23, 42] }
    });
    y = doc.lastAutoTable.finalY + 18;

    if (y > 680) {
      doc.addPage();
      y = 45;
    }
    addBlock('2. One-Page Executive Problem Statement', `Core Problem: ${ps.coreProblem || 'N/A'}\nProposed Intervention: ${ps.proposedIntervention || 'N/A'}\nExpected Outcomes: ${ps.expectedOutcomes || 'N/A'}`);
    addBlock('3. Quality Assurance Sign-Off', `Status: ${prog.qaStatus} | Verified By: ${prog.aiAssessment?.verifiedBy || 'Pending Human QA Sign-Off'}`);

    doc.save(`${prog.code}-Gap-Mapping-Report.pdf`);
    window.app?.toast('PDF report downloaded.');
  }

  exportWordDoc() {
    const { org, prog, gaps, opps, ps } = this.getReportContext();
    const html = `
      <html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" xmlns="http://www.w3.org/TR/REC-html40">
      <head><meta charset="utf-8"><title>${prog.code} Gap Map Report</title>
      <style>
        body { font-family: Calibri, Arial, sans-serif; line-height: 1.45; color: #1e293b; }
        h1 { color: #0369a1; font-size: 18pt; margin-bottom: 4pt; }
        h2 { color: #0284c7; font-size: 13pt; border-bottom: 1px solid #cbd5e1; padding-bottom: 3pt; margin-top: 14pt; }
        table { width: 100%; border-collapse: collapse; margin-top: 6pt; }
        th, td { border: 1px solid #cbd5e1; padding: 6pt; text-align: left; font-size: 10pt; }
        th { background-color: #f1f5f9; }
      </style></head>
      <body>
        <div style="font-size:9pt;color:#64748b;font-weight:bold;">${org}</div>
        <h1>${prog.code} — ${prog.title}</h1>
        <p><strong>Sector:</strong> ${prog.sector} | <strong>QA Governance Status:</strong> ${prog.qaStatus}</p>
        <h2>A. Qualification Baseline & Industry Demands</h2>
        <p><strong>Current Baseline:</strong> ${prog.currentQualificationBaseline}</p>
        <p><strong>Industry Skill Demands:</strong> ${prog.industrySkillDemands}</p>
        <p><strong>Learner Profile:</strong> ${prog.learnerProfile}</p>
        <h2>B. Mapped Capability & Delivery Gaps (${gaps.length})</h2>
        <table>
          <tr><th>Pillar</th><th>Gap Title</th><th>Current State</th><th>Desired State</th><th>Severity</th></tr>
          ${gaps.map(g => `<tr><td>${g.category}</td><td>${g.title}</td><td>${g.currentState}</td><td>${g.desiredState}</td><td>${g.severity}</td></tr>`).join('')}
        </table>
        <h2>C. Prioritized Innovation Opportunities (${opps.length})</h2>
        <table>
          <tr><th>Opportunity</th><th>Theme Pillar</th><th>Mode</th><th>Description</th><th>Scores</th></tr>
          ${opps.map(o => `<tr><td>${o.title}</td><td>${o.themePillar}</td><td>${o.learningMode}</td><td>${o.description}</td><td>I:${o.impactScore}/5, F:${o.feasibilityScore}/5</td></tr>`).join('')}
        </table>
        <h2>D. One-Page Executive Problem Statement</h2>
        <p><strong>Core Problem:</strong> ${ps.coreProblem || 'N/A'}</p>
        <p><strong>Target Learners:</strong> ${ps.targetLearners || 'N/A'}</p>
        <p><strong>Industry Driver:</strong> ${ps.industryDriver || 'N/A'}</p>
        <p><strong>Proposed Intervention:</strong> ${ps.proposedIntervention || 'N/A'}</p>
        <p><strong>Expected Outcomes:</strong> ${ps.expectedOutcomes || 'N/A'}</p>
        <h2>E. Human QA Verification</h2>
        <p><strong>Verified By:</strong> ${prog.aiAssessment?.verifiedBy || 'Pending Human QA Sign-Off'}<br/>
        <strong>QA Notes:</strong> ${prog.aiAssessment?.qaNotes || 'N/A'}</p>
      </body></html>
    `;
    const blob = new Blob(['\ufeff', html], { type: 'application/msword' });
    this.triggerDownload(blob, `${prog.code}-Gap-Mapping-Report.doc`);
    window.app?.toast('Word (.doc) report downloaded.');
  }

  exportExcel() {
    if (!window.XLSX) {
      window.app?.toast('Excel library still loading; please try again in a moment.');
      return;
    }
    const { prog, gaps, opps, ps } = this.getReportContext();
    const wb = window.XLSX.utils.book_new();

    const overviewRows = [
      ['Qualification Code', prog.code],
      ['Qualification Title', prog.title],
      ['Sector', prog.sector],
      ['QA Status', prog.qaStatus],
      ['Verified By', prog.aiAssessment?.verifiedBy || 'Pending Human QA'],
      ['Current Baseline', prog.currentQualificationBaseline],
      ['Industry Demands', prog.industrySkillDemands],
      ['Learner Profile', prog.learnerProfile],
      ['Core Problem', ps.coreProblem || ''],
      ['Proposed Intervention', ps.proposedIntervention || ''],
      ['Expected Outcomes', ps.expectedOutcomes || '']
    ];
    window.XLSX.utils.book_append_sheet(wb, window.XLSX.utils.aoa_to_sheet(overviewRows), 'Overview & Problem');

    const gapRows = gaps.map(g => ({
      Pillar: g.category,
      Title: g.title,
      Current_State: g.currentState,
      Desired_State: g.desiredState,
      Learner_Impact: g.learnerImpact,
      Severity: g.severity,
      QA_Verified: g.qaVerified ? 'Yes' : 'No'
    }));
    window.XLSX.utils.book_append_sheet(wb, window.XLSX.utils.json_to_sheet(gapRows), 'Gap Mapping');

    const oppRows = opps.map(o => ({
      Title: o.title,
      Theme_Pillar: o.themePillar,
      Learning_Mode: o.learningMode,
      Description: o.description,
      Impact_Score: o.impactScore,
      Feasibility_Score: o.feasibilityScore,
      Status: o.status
    }));
    window.XLSX.utils.book_append_sheet(wb, window.XLSX.utils.json_to_sheet(oppRows), 'Innovation Opportunities');

    window.XLSX.writeFile(wb, `${prog.code}-Gap-Mapping-Report.xlsx`);
    window.app?.toast('Excel (.xlsx) workbook downloaded.');
  }
}

window.exporter = new GapMapExporter();
