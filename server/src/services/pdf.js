const PDFDocument = require('pdfkit');

const COLORS = {
  header: '#1a1a2e',
  subheader: '#16213e',
  accent: '#e94560',
  text: '#333333',
  muted: '#666666',
  lightBg: '#f0f0f0',
  white: '#ffffff',
};

function drawHorizontalLine(doc, y) {
  doc.strokeColor('#cccccc').lineWidth(0.5).moveTo(50, y).lineTo(545, y).stroke();
}

function riskBadge(risk) {
  if (!risk) return 'N/A';
  return risk.charAt(0).toUpperCase() + risk.slice(1);
}

function generateRiskAssessmentPDF(assessment, hazards, peopleAtRisk) {
  const doc = new PDFDocument({ size: 'A4', margins: { top: 50, bottom: 50, left: 50, right: 50 } });

  // Header
  doc.fillColor(COLORS.header).fontSize(22).font('Helvetica-Bold').text('FIRE RISK ASSESSMENT', { align: 'center' });
  doc.moveDown(0.3);
  doc.fillColor(COLORS.accent).fontSize(10).font('Helvetica').text('Pavilion Ops Fire Safety Management', { align: 'center' });
  doc.moveDown(1);

  drawHorizontalLine(doc, doc.y);
  doc.moveDown(0.5);

  // Venue and assessment info
  doc.fillColor(COLORS.subheader).fontSize(14).font('Helvetica-Bold').text('Assessment Details');
  doc.moveDown(0.5);

  const detailsTop = doc.y;
  doc.fillColor(COLORS.muted).fontSize(9).font('Helvetica');
  const leftCol = [
    ['Venue:', assessment.venue_name || 'N/A'],
    ['Address:', assessment.venue_address || 'N/A'],
    ['Assessor:', assessment.assessor_name || 'N/A'],
    ['Assessment Date:', assessment.assessment_date || 'N/A'],
    ['Review Date:', assessment.review_date || 'N/A'],
  ];

  let yPos = detailsTop;
  leftCol.forEach(([label, value]) => {
    doc.fillColor(COLORS.muted).font('Helvetica-Bold').text(label, 50, yPos, { continued: true, width: 200 });
    doc.fillColor(COLORS.text).font('Helvetica').text('  ' + value);
    yPos = doc.y + 2;
  });

  doc.moveDown(0.5);

  // Overall risk and status
  doc.fillColor(COLORS.muted).font('Helvetica-Bold').text('Overall Risk Level: ', { continued: true });
  const riskColor = assessment.overall_risk === 'high' || assessment.overall_risk === 'unacceptable' ? '#e74c3c'
    : assessment.overall_risk === 'medium' ? '#f39c12' : '#27ae60';
  doc.fillColor(riskColor).font('Helvetica-Bold').text(riskBadge(assessment.overall_risk));

  doc.fillColor(COLORS.muted).font('Helvetica-Bold').text('Status: ', { continued: true });
  doc.fillColor(COLORS.text).font('Helvetica').text(assessment.status || 'N/A');

  doc.moveDown(1);

  // Notes
  if (assessment.notes) {
    doc.fillColor(COLORS.subheader).fontSize(14).font('Helvetica-Bold').text('Notes');
    doc.moveDown(0.3);
    doc.fillColor(COLORS.text).fontSize(9).font('Helvetica').text(assessment.notes, { width: 495 });
    doc.moveDown(1);
  }

  // Hazards section
  drawHorizontalLine(doc, doc.y);
  doc.moveDown(0.5);
  doc.fillColor(COLORS.subheader).fontSize(14).font('Helvetica-Bold').text('Identified Fire Hazards');
  doc.moveDown(0.5);

  if (hazards && hazards.length > 0) {
    hazards.forEach((hazard, idx) => {
      if (doc.y > 700) doc.addPage();

      doc.fillColor(COLORS.header).fontSize(11).font('Helvetica-Bold').text(`Hazard ${idx + 1}: ${hazard.category || 'Uncategorised'}`);
      doc.moveDown(0.3);

      const fields = [
        ['Description', hazard.description],
        ['Location', hazard.location],
        ['Likelihood', riskBadge(hazard.likelihood)],
        ['Impact', riskBadge(hazard.impact)],
        ['Existing Controls', hazard.existing_controls],
        ['Additional Actions', hazard.additional_actions],
        ['Responsible Person', hazard.responsible_person],
        ['Deadline', hazard.deadline],
        ['Status', hazard.status],
      ];

      fields.forEach(([label, value]) => {
        if (value) {
          doc.fillColor(COLORS.muted).fontSize(9).font('Helvetica-Bold').text(`${label}: `, { continued: true });
          doc.fillColor(COLORS.text).font('Helvetica').text(value);
        }
      });

      doc.moveDown(0.7);
    });
  } else {
    doc.fillColor(COLORS.muted).fontSize(9).font('Helvetica').text('No hazards recorded.');
    doc.moveDown(0.5);
  }

  // People at risk section
  if (doc.y > 650) doc.addPage();
  drawHorizontalLine(doc, doc.y);
  doc.moveDown(0.5);
  doc.fillColor(COLORS.subheader).fontSize(14).font('Helvetica-Bold').text('People at Risk');
  doc.moveDown(0.5);

  if (peopleAtRisk && peopleAtRisk.length > 0) {
    peopleAtRisk.forEach((group, idx) => {
      if (doc.y > 700) doc.addPage();

      doc.fillColor(COLORS.header).fontSize(11).font('Helvetica-Bold').text(`${idx + 1}. ${group.category}`);
      doc.moveDown(0.2);

      if (group.count_estimate) {
        doc.fillColor(COLORS.muted).fontSize(9).font('Helvetica-Bold').text('Estimated Count: ', { continued: true });
        doc.fillColor(COLORS.text).font('Helvetica').text(String(group.count_estimate));
      }
      if (group.specific_risks) {
        doc.fillColor(COLORS.muted).fontSize(9).font('Helvetica-Bold').text('Specific Risks: ', { continued: true });
        doc.fillColor(COLORS.text).font('Helvetica').text(group.specific_risks);
      }
      if (group.control_measures) {
        doc.fillColor(COLORS.muted).fontSize(9).font('Helvetica-Bold').text('Control Measures: ', { continued: true });
        doc.fillColor(COLORS.text).font('Helvetica').text(group.control_measures);
      }

      doc.moveDown(0.5);
    });
  } else {
    doc.fillColor(COLORS.muted).fontSize(9).font('Helvetica').text('No people-at-risk entries recorded.');
    doc.moveDown(0.5);
  }

  // Footer
  doc.moveDown(1);
  drawHorizontalLine(doc, doc.y);
  doc.moveDown(0.3);
  doc.fillColor(COLORS.muted).fontSize(7).font('Helvetica').text(
    `Generated by Pavilion Ops on ${new Date().toISOString().split('T')[0]}. This document should be reviewed regularly and updated when circumstances change.`,
    { align: 'center', width: 495 }
  );

  doc.end();
  return doc;
}

function generateEventFirePlanPDF(plan) {
  const doc = new PDFDocument({ size: 'A4', margins: { top: 50, bottom: 50, left: 50, right: 50 } });

  // Header
  doc.fillColor(COLORS.header).fontSize(22).font('Helvetica-Bold').text('EVENT FIRE SAFETY PLAN', { align: 'center' });
  doc.moveDown(0.3);
  doc.fillColor(COLORS.accent).fontSize(10).font('Helvetica').text('Pavilion Ops Fire Safety Management', { align: 'center' });
  doc.moveDown(1);

  drawHorizontalLine(doc, doc.y);
  doc.moveDown(0.5);

  // Event details
  doc.fillColor(COLORS.subheader).fontSize(14).font('Helvetica-Bold').text('Event Details');
  doc.moveDown(0.5);

  const eventFields = [
    ['Event Name', plan.event_name],
    ['Event Date', plan.event_date],
    ['Event Type', plan.event_type],
    ['Venue', plan.venue_name],
    ['Assessor', plan.assessor_name],
    ['Status', plan.status],
  ];

  eventFields.forEach(([label, value]) => {
    if (value) {
      doc.fillColor(COLORS.muted).fontSize(9).font('Helvetica-Bold').text(`${label}: `, { continued: true });
      doc.fillColor(COLORS.text).font('Helvetica').text(value);
    }
  });

  doc.moveDown(1);

  // Capacity and exits
  doc.fillColor(COLORS.subheader).fontSize(14).font('Helvetica-Bold').text('Capacity & Exits');
  doc.moveDown(0.5);

  const capacityFields = [
    ['Expected Attendance', plan.expected_attendance],
    ['Crowd Capacity', plan.crowd_capacity],
    ['Exit Capacity', plan.exit_capacity],
  ];

  capacityFields.forEach(([label, value]) => {
    if (value !== null && value !== undefined) {
      doc.fillColor(COLORS.muted).fontSize(9).font('Helvetica-Bold').text(`${label}: `, { continued: true });
      doc.fillColor(COLORS.text).font('Helvetica').text(String(value));
    }
  });

  doc.moveDown(1);

  // Temporary equipment
  if (plan.temporary_equipment) {
    doc.fillColor(COLORS.subheader).fontSize(14).font('Helvetica-Bold').text('Temporary Equipment');
    doc.moveDown(0.3);
    doc.fillColor(COLORS.text).fontSize(9).font('Helvetica').text(plan.temporary_equipment, { width: 495 });
    doc.moveDown(1);
  }

  // Electrical notes
  if (plan.electrical_notes) {
    doc.fillColor(COLORS.subheader).fontSize(14).font('Helvetica-Bold').text('Electrical Arrangements');
    doc.moveDown(0.3);
    doc.fillColor(COLORS.text).fontSize(9).font('Helvetica').text(plan.electrical_notes, { width: 495 });
    doc.moveDown(1);
  }

  // Catering notes
  if (plan.catering_notes) {
    doc.fillColor(COLORS.subheader).fontSize(14).font('Helvetica-Bold').text('Catering Arrangements');
    doc.moveDown(0.3);
    doc.fillColor(COLORS.text).fontSize(9).font('Helvetica').text(plan.catering_notes, { width: 495 });
    doc.moveDown(1);
  }

  // Pyrotechnics
  if (doc.y > 650) doc.addPage();
  doc.fillColor(COLORS.muted).fontSize(9).font('Helvetica-Bold').text('Pyrotechnics / Special Effects: ', { continued: true });
  doc.fillColor(plan.pyrotechnics ? '#e74c3c' : '#27ae60').font('Helvetica-Bold').text(plan.pyrotechnics ? 'YES' : 'NO');
  doc.moveDown(1);

  // Additional risks
  if (plan.additional_risks) {
    drawHorizontalLine(doc, doc.y);
    doc.moveDown(0.5);
    doc.fillColor(COLORS.subheader).fontSize(14).font('Helvetica-Bold').text('Additional Risks');
    doc.moveDown(0.3);
    doc.fillColor(COLORS.text).fontSize(9).font('Helvetica').text(plan.additional_risks, { width: 495 });
    doc.moveDown(1);
  }

  // Footer
  doc.moveDown(1);
  drawHorizontalLine(doc, doc.y);
  doc.moveDown(0.3);
  doc.fillColor(COLORS.muted).fontSize(7).font('Helvetica').text(
    `Generated by Pavilion Ops on ${new Date().toISOString().split('T')[0]}. This plan must be reviewed before the event and a copy kept on-site during the event.`,
    { align: 'center', width: 495 }
  );

  doc.end();
  return doc;
}

module.exports = {
  generateRiskAssessmentPDF,
  generateEventFirePlanPDF,
};
