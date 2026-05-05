import { jsPDF } from 'jspdf';
import { NeuropsychAssessment } from '@/hooks/ai-neuropsych/useNeuropsychAssessments';
import { setupForecuraPDF, addMedicalDisclaimerFooter } from './pdfBranding';

export const exportAssessmentToPDF = async (assessment: NeuropsychAssessment) => {
  const doc = new jsPDF();
  
  // Add Forecura branding header
  let yPosition = await setupForecuraPDF(doc);
  
  // Report Header
  doc.setFontSize(18);
  doc.setFont('helvetica', 'bold');
  doc.text('Neuropsychiatric Assessment Report', 20, yPosition);
  yPosition += 15;
  
  doc.setFontSize(11);
  doc.setFont('helvetica', 'normal');
  doc.text(`Assessment ID: ${assessment.id.substring(0, 8)}`, 20, yPosition);
  yPosition += 7;
  doc.text(`Date: ${new Date(assessment.assessment_date).toLocaleDateString()}`, 20, yPosition);
  yPosition += 7;
  doc.text(`Type: ${assessment.assessment_type.toUpperCase()}`, 20, yPosition);
  yPosition += 7;
  doc.text(`Status: ${assessment.status.toUpperCase()}`, 20, yPosition);
  yPosition += 15;
  
  // Scores Section
  doc.setFontSize(16);
  doc.text('Assessment Scores', 20, yPosition);
  yPosition += 10;
  
  doc.setFontSize(12);
  if (assessment.mood_score !== null && assessment.mood_score !== undefined) {
    doc.text(`Mood Score: ${assessment.mood_score.toFixed(1)}`, 20, yPosition);
    yPosition += 7;
  }
  if (assessment.cognitive_load !== null && assessment.cognitive_load !== undefined) {
    doc.text(`Cognitive Load: ${assessment.cognitive_load.toFixed(1)}`, 20, yPosition);
    yPosition += 7;
  }
  if (assessment.focus_index !== null && assessment.focus_index !== undefined) {
    doc.text(`Focus Index: ${assessment.focus_index.toFixed(1)}`, 20, yPosition);
    yPosition += 7;
  }
  if (assessment.anxiety_score !== null && assessment.anxiety_score !== undefined) {
    doc.text(`Anxiety Score: ${assessment.anxiety_score.toFixed(1)}`, 20, yPosition);
    yPosition += 7;
  }
  if (assessment.depression_score !== null && assessment.depression_score !== undefined) {
    doc.text(`Depression Score: ${assessment.depression_score.toFixed(1)}`, 20, yPosition);
    yPosition += 7;
  }
  
  yPosition += 5;
  
  // LLM Analysis
  if (assessment.llm_clinical_summary) {
    doc.setFontSize(16);
    doc.text('Clinical Summary', 20, yPosition);
    yPosition += 10;
    
    doc.setFontSize(10);
    const summaryLines = doc.splitTextToSize(assessment.llm_clinical_summary, 170);
    doc.text(summaryLines, 20, yPosition);
    yPosition += summaryLines.length * 5 + 10;
  }
  
  // Clinician Notes
  if (assessment.clinician_notes) {
    if (yPosition > 250) {
      doc.addPage();
      yPosition = 20;
    }
    
    doc.setFontSize(16);
    doc.text('Clinician Notes', 20, yPosition);
    yPosition += 10;
    
    doc.setFontSize(10);
    const notesLines = doc.splitTextToSize(assessment.clinician_notes, 170);
    doc.text(notesLines, 20, yPosition);
    yPosition += notesLines.length * 5 + 10;
  }
  
  // Approval Status
  if (assessment.clinician_approved) {
    if (yPosition > 260) {
      doc.addPage();
      yPosition = 20;
    }
    
    doc.setFontSize(12);
    doc.text(`Approved by: Clinician`, 20, yPosition);
    yPosition += 7;
    doc.text(`Approved at: ${new Date(assessment.clinician_approved_at!).toLocaleString()}`, 20, yPosition);
  }
  
  // Add medical disclaimer footer to all pages
  addMedicalDisclaimerFooter(doc);
  
  // Add page numbers
  const pageCount = doc.getNumberOfPages();
  const pageHeight = doc.internal.pageSize.getHeight();
  for (let i = 1; i <= pageCount; i++) {
    doc.setPage(i);
    doc.setFontSize(9);
    doc.setTextColor(100, 100, 100);
    doc.text(
      `Page ${i} of ${pageCount}`,
      doc.internal.pageSize.getWidth() / 2,
      pageHeight - 70,
      { align: 'center' }
    );
  }
  
  // Save
  doc.save(`neuropsych-assessment-${assessment.id.substring(0, 8)}.pdf`);
};
