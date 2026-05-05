
import React from "react";
import jsPDF from "jspdf";
import html2canvas from "html2canvas";
import { Button } from "@/components/ui/button";
import { setupForecuraPDF, addMedicalDisclaimerFooter } from "@/utils/pdfBranding";

interface Props {
  exportRef: React.RefObject<HTMLDivElement>;
}

export const ExportPDFButton: React.FC<Props> = ({ exportRef }) => {
  const handleExport = async () => {
    if (!exportRef.current) return;
    const element = exportRef.current;
    const canvas = await html2canvas(element);
    const imgData = canvas.toDataURL("image/png");
    const pdf = new jsPDF("p", "pt", "a4");
    
    // Add Forecura branding header
    const startY = await setupForecuraPDF(pdf);
    
    const width = pdf.internal.pageSize.getWidth();
    const availableHeight = pdf.internal.pageSize.getHeight() - startY - 70; // Leave space for footer
    const scaledHeight = (canvas.height * width) / canvas.width;
    
    // Scale content if needed to fit
    const finalHeight = Math.min(scaledHeight, availableHeight);
    const finalWidth = (canvas.width * finalHeight) / canvas.height;
    
    pdf.addImage(imgData, "PNG", 20, startY, finalWidth, finalHeight);
    
    // Add medical disclaimer footer
    addMedicalDisclaimerFooter(pdf);
    
    pdf.save(`biomarker-report-${Date.now()}.pdf`);
  };

  return (
    <Button onClick={handleExport} variant="outline" className="mb-4">
      Export Biomarker Data as PDF
    </Button>
  );
};
