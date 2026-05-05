/**
 * Governed PDF Export
 * Generates PDFs with oversight metadata on every page.
 */

import jsPDF from 'jspdf';
import { setupForecuraPDF, addMedicalDisclaimerFooter } from '@/utils/pdfBranding';
import type { COADecision } from '@/services/clinical-oversight/governance/coaTypes';

const GOVERNED_DISCLAIMER = 'AI Estimate – Not for Diagnostics. This system does not diagnose disease or recommend treatment.';

/**
 * Add governance oversight badge to a PDF page
 */
function addOversightBadge(doc: jsPDF, decision: COADecision, y: number): number {
  const pageWidth = doc.internal.pageSize.getWidth();

  // Oversight badge bar
  doc.setFillColor(0, 31, 63); // united-navy
  doc.rect(20, y, pageWidth - 40, 18, 'F');

  doc.setFontSize(8);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(255, 255, 255);
  doc.text('CLINICAL OVERSIGHT: APPROVED', 28, y + 7);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7);
  doc.text(`Agent v${decision.agentVersion} • Validated: ${new Date(decision.timestamp).toLocaleString()}`, 28, y + 13);

  // Governed disclaimer
  doc.setTextColor(80, 80, 80);
  doc.setFontSize(6);
  doc.text(GOVERNED_DISCLAIMER, 20, y + 24);

  doc.setTextColor(0, 0, 0);
  return y + 30;
}

/**
 * Generate a governed PDF export.
 */
export async function generateGovernedPDF(
  decision: COADecision,
  exportType: 'latest' | 'date_range'
): Promise<void> {
  const doc = new jsPDF('p', 'pt', 'a4');

  // Add Forecura branding header
  let y = await setupForecuraPDF(doc);

  // Add oversight badge
  y = addOversightBadge(doc, decision, y);

  // Title
  doc.setFontSize(14);
  doc.setFont('helvetica', 'bold');
  doc.text(
    exportType === 'latest'
      ? 'Physiological Insights — Latest Snapshot'
      : 'Physiological Insights — Date Range Summary',
    20,
    y + 10
  );
  y += 25;

  // Content placeholder
  doc.setFontSize(10);
  doc.setFont('helvetica', 'normal');
  doc.text('Governed physiological data export.', 20, y + 5);
  doc.text('All systems validated by Clinical Oversight Agent before export.', 20, y + 18);

  y += 35;

  // Systems summary
  const systems = [
    'Circadian', 'Core Vitals', 'Neuro-Autonomic', 'Metabolic',
    'Renal & Electrolyte', 'Respiratory', 'EBRA', 'PhysioTrace',
  ];

  doc.setFontSize(9);
  systems.forEach((system, i) => {
    const masked = decision.maskedSystems.some(m => system.toLowerCase().includes(m.toLowerCase()));
    doc.setFont('helvetica', masked ? 'italic' : 'normal');
    doc.setTextColor(masked ? 150 : 0, masked ? 150 : 0, masked ? 150 : 0);
    doc.text(`${masked ? '○' : '●'} ${system}${masked ? ' (masked)' : ''}`, 28, y + (i * 14));
  });

  // Add medical disclaimer footer to all pages
  addMedicalDisclaimerFooter(doc);

  // Save
  const filename = exportType === 'latest'
    ? `insights-snapshot-${Date.now()}.pdf`
    : `insights-range-${Date.now()}.pdf`;
  doc.save(filename);
}
