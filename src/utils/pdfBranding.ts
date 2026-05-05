import { jsPDF } from 'jspdf';
import forecuraLogo from '@/assets/forecura-logo-full.png';

export const MEDICAL_DISCLAIMER = `Medical Disclaimer:
Forecura's AI-based scan generates preliminary wellness indicators using non-invasive optical and computational methods.

It is not intended to diagnose, treat, cure, or prevent any disease.

Outputs are decision-support indicators, not clinical measurements.

Users should consult a licensed medical professional and rely on validated laboratory tests for diagnosis or treatment decisions.
Usage implies acceptance that Forecura (and its partners/OEMs) are not liable for medical decisions made solely on AI-generated insights.`;

/**
 * Adds Forecura branding header with logo to a PDF
 * @param doc - jsPDF document instance
 * @param yPosition - Starting Y position (defaults to 10)
 * @returns New Y position after header
 */
export const addForecuraHeader = async (doc: jsPDF, yPosition: number = 10): Promise<number> => {
  try {
    // Add logo
    const logoWidth = 60;
    const logoHeight = 20;
    doc.addImage(forecuraLogo, 'PNG', 20, yPosition, logoWidth, logoHeight);
    
    // Add company name next to logo
    doc.setFontSize(16);
    doc.setFont('helvetica', 'bold');
    doc.text('Forecura Group', 90, yPosition + 14);
    
    // Add separator line
    const lineY = yPosition + logoHeight + 5;
    doc.setLineWidth(0.5);
    doc.setDrawColor(200, 200, 200);
    doc.line(20, lineY, doc.internal.pageSize.getWidth() - 20, lineY);
    
    return lineY + 10; // Return position after header
  } catch (error) {
    console.error('Error adding header:', error);
    return yPosition + 30; // Return fallback position if logo fails
  }
};

/**
 * Adds medical disclaimer footer to all pages of a PDF
 * @param doc - jsPDF document instance
 */
export const addMedicalDisclaimerFooter = (doc: jsPDF): void => {
  const pageCount = doc.getNumberOfPages();
  const pageHeight = doc.internal.pageSize.getHeight();
  const pageWidth = doc.internal.pageSize.getWidth();
  const margin = 20;
  const footerHeight = 60;
  
  for (let i = 1; i <= pageCount; i++) {
    doc.setPage(i);
    
    // Add separator line
    const lineY = pageHeight - footerHeight - 5;
    doc.setLineWidth(0.5);
    doc.setDrawColor(200, 200, 200);
    doc.line(margin, lineY, pageWidth - margin, lineY);
    
    // Add disclaimer text
    doc.setFontSize(7);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(80, 80, 80);
    
    const disclaimerLines = doc.splitTextToSize(MEDICAL_DISCLAIMER, pageWidth - (margin * 2));
    doc.text(disclaimerLines, margin, lineY + 5);
    
    // Reset text color
    doc.setTextColor(0, 0, 0);
  }
};

/**
 * Complete PDF setup with branding header and disclaimer footer
 * @param doc - jsPDF document instance
 * @returns Starting Y position for content
 */
export const setupForecuraPDF = async (doc: jsPDF): Promise<number> => {
  const startY = await addForecuraHeader(doc);
  return startY;
};
