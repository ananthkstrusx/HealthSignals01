import { jsPDF } from 'jspdf';
import { ParticipantScan } from '@/types/multiScan';
import { setupForecuraPDF, addMedicalDisclaimerFooter } from './pdfBranding';

interface BiomarkerReading {
  vitals: any;
  biomarkers: any;
  risk_scores: any;
  confidence_score?: number;
  scan_date: string;
}

interface ScanWithReading extends ParticipantScan {
  ai_biomarker_readings?: BiomarkerReading;
}

export const exportScanResultsToPDF = async (
  participantName: string,
  scans: ScanWithReading[]
) => {
  const doc = new jsPDF();
  
  // Add Forecura branding header
  let yPosition = await setupForecuraPDF(doc);
  
  // Report Header
  doc.setFontSize(18);
  doc.setFont('helvetica', 'bold');
  doc.text('Biomarker Scan Results', 20, yPosition);
  doc.setFont('helvetica', 'normal');
  yPosition += 10;
  
  doc.setFontSize(12);
  doc.text(`Participant: ${participantName}`, 20, yPosition);
  yPosition += 7;
  doc.text(`Generated: ${new Date().toLocaleString()}`, 20, yPosition);
  yPosition += 7;
  doc.text(`Total Scans: ${scans.length}`, 20, yPosition);
  yPosition += 15;
  
  // Process each scan
  for (let index = 0; index < scans.length; index++) {
    const scan = scans[index];
    // Check if we need a new page (leave space for footer)
    if (yPosition > 230) {
      doc.addPage();
      yPosition = await setupForecuraPDF(doc);
    }
    
    // Scan header
    doc.setFontSize(14);
    doc.text(`Scan ${index + 1}: ${scan.scan_id}`, 20, yPosition);
    yPosition += 8;
    
    doc.setFontSize(10);
    doc.text(`Date: ${new Date(scan.scan_date).toLocaleString()}`, 20, yPosition);
    yPosition += 6;
    doc.text(`Status: ${scan.status.toUpperCase()}`, 20, yPosition);
    yPosition += 6;
    doc.text(`Duration: ${scan.scan_duration_seconds}s`, 20, yPosition);
    yPosition += 6;
    
    if (scan.signal_quality_score) {
      doc.text(`Signal Quality: ${(scan.signal_quality_score * 100).toFixed(0)}%`, 20, yPosition);
      yPosition += 6;
    }
    
    if (scan.lighting_score && scan.motion_stability_score) {
      doc.text(
        `Lighting: ${(scan.lighting_score * 100).toFixed(0)}% | Stability: ${(scan.motion_stability_score * 100).toFixed(0)}%`,
        20,
        yPosition
      );
      yPosition += 8;
    }
    
    const reading = scan.ai_biomarker_readings;
    if (reading) {
      // Vitals Section
      if (reading.vitals) {
        if (yPosition > 220) {
          doc.addPage();
          yPosition = await setupForecuraPDF(doc);
        }
        
        doc.setFontSize(11);
        doc.setFont(undefined, 'bold');
        doc.text('Vitals', 20, yPosition);
        doc.setFont(undefined, 'normal');
        yPosition += 6;
        
        doc.setFontSize(9);
        const vitals = reading.vitals;
        if (vitals.heart_rate) {
          doc.text(`Heart Rate: ${vitals.heart_rate} bpm`, 25, yPosition);
          yPosition += 5;
        }
        if (vitals.blood_pressure_systolic && vitals.blood_pressure_diastolic) {
          doc.text(
            `Blood Pressure: ${vitals.blood_pressure_systolic}/${vitals.blood_pressure_diastolic} mmHg`,
            25,
            yPosition
          );
          yPosition += 5;
        }
        if (vitals.oxygen_saturation) {
          doc.text(`SpO2: ${vitals.oxygen_saturation}%`, 25, yPosition);
          yPosition += 5;
        }
        if (vitals.respiration_rate) {
          doc.text(`Respiration Rate: ${vitals.respiration_rate} bpm`, 25, yPosition);
          yPosition += 5;
        }
        if (vitals.temperature) {
          doc.text(`Temperature: ${vitals.temperature}°C`, 25, yPosition);
          yPosition += 5;
        }
        if (vitals.heart_rate_variability) {
          doc.text(`HRV: ${vitals.heart_rate_variability} ms`, 25, yPosition);
          yPosition += 5;
        }
        yPosition += 3;
      }
      
      // Biomarkers Section
      if (reading.biomarkers) {
        if (yPosition > 210) {
          doc.addPage();
          yPosition = await setupForecuraPDF(doc);
        }
        
        doc.setFontSize(11);
        doc.setFont(undefined, 'bold');
        doc.text('Biomarkers', 20, yPosition);
        doc.setFont(undefined, 'normal');
        yPosition += 6;
        
        doc.setFontSize(9);
        const biomarkers = reading.biomarkers;
        if (biomarkers.hemoglobin) {
          doc.text(`Hemoglobin: ${biomarkers.hemoglobin} g/dL`, 25, yPosition);
          yPosition += 5;
        }
        if (biomarkers.hba1c) {
          doc.text(`HbA1c: ${biomarkers.hba1c}%`, 25, yPosition);
          yPosition += 5;
        }
        if (biomarkers.blood_glucose) {
          doc.text(`Blood Glucose: ${biomarkers.blood_glucose} mg/dL`, 25, yPosition);
          yPosition += 5;
        }
        if (biomarkers.total_cholesterol) {
          doc.text(`Total Cholesterol: ${biomarkers.total_cholesterol} mg/dL`, 25, yPosition);
          yPosition += 5;
        }
        if (biomarkers.hydration) {
          doc.text(`Hydration: ${biomarkers.hydration}%`, 25, yPosition);
          yPosition += 5;
        }
        yPosition += 3;
      }
      
      // Research Biomarkers Section - Hidden until authorized
      // Bilirubin removed until authorized by assubramanian@forecura.ai
      
      // Risk Scores Section
      if (reading.risk_scores) {
        if (yPosition > 210) {
          doc.addPage();
          yPosition = await setupForecuraPDF(doc);
        }
        
        doc.setFontSize(11);
        doc.setFont(undefined, 'bold');
        doc.text('Risk Assessment', 20, yPosition);
        doc.setFont(undefined, 'normal');
        yPosition += 6;
        
        doc.setFontSize(9);
        const risks = reading.risk_scores;
        if (risks.cardiac_risk !== undefined) {
          doc.text(`Cardiac Risk: ${risks.cardiac_risk}%`, 25, yPosition);
          yPosition += 5;
        }
        if (risks.cardiovascular_risk !== undefined) {
          doc.text(`Cardiovascular Risk: ${risks.cardiovascular_risk}%`, 25, yPosition);
          yPosition += 5;
        }
        if (risks.diabetes_risk !== undefined) {
          doc.text(`Diabetes Risk: ${risks.diabetes_risk}%`, 25, yPosition);
          yPosition += 5;
        }
        if (risks.metabolic_risk !== undefined) {
          doc.text(`Metabolic Risk: ${risks.metabolic_risk}%`, 25, yPosition);
          yPosition += 5;
        }
        if (risks.overall_health_risk !== undefined) {
          doc.text(`Overall Health Risk: ${risks.overall_health_risk}%`, 25, yPosition);
          yPosition += 5;
        }
        yPosition += 3;
      }
      
      // Confidence Score
      if (reading.confidence_score) {
        doc.setFontSize(9);
        doc.text(`Confidence Score: ${(reading.confidence_score * 100).toFixed(0)}%`, 25, yPosition);
        yPosition += 8;
      }
    } else {
      doc.setFontSize(9);
      doc.setTextColor(150, 150, 150);
      doc.text('No biomarker data available for this scan', 25, yPosition);
      doc.setTextColor(0, 0, 0);
      yPosition += 8;
    }
    
    // Separator
    doc.setDrawColor(200, 200, 200);
    doc.line(20, yPosition, 190, yPosition);
    yPosition += 10;
  }
  
  // Add medical disclaimer footer to all pages
  addMedicalDisclaimerFooter(doc);
  
  // Add page numbers above disclaimer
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
  const fileName = `biomarker-results-${participantName.replace(/\s+/g, '-')}-${Date.now()}.pdf`;
  doc.save(fileName);
};
