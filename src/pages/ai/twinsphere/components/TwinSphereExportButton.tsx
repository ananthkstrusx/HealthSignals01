import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Download, Loader2 } from "lucide-react";
import { jsPDF } from "jspdf";
import html2canvas from "html2canvas";
import { setupForecuraPDF, addMedicalDisclaimerFooter } from "@/utils/pdfBranding";
import { useToast } from "@/hooks/use-toast";

interface TwinSphereExportButtonProps {
  sectionTitle: string;
  contentRef: React.RefObject<HTMLDivElement>;
  fileName?: string;
  variant?: "default" | "outline" | "ghost";
  size?: "default" | "sm" | "lg" | "icon";
  className?: string;
}

export function TwinSphereExportButton({
  sectionTitle,
  contentRef,
  fileName = "twinsphere-export",
  variant = "outline",
  size = "sm",
  className = ""
}: TwinSphereExportButtonProps) {
  const [isExporting, setIsExporting] = useState(false);
  const { toast } = useToast();

  const exportToPDF = async () => {
    if (!contentRef.current) {
      toast({
        title: "Export Failed",
        description: "Content not available for export",
        variant: "destructive"
      });
      return;
    }

    setIsExporting(true);
    
    try {
      const doc = new jsPDF();
      
      // Add Forecura branding header
      let yPosition = await setupForecuraPDF(doc);
      
      // Add section title
      doc.setFontSize(18);
      doc.setFont('helvetica', 'bold');
      doc.text(`TwinSphere™ - ${sectionTitle}`, 20, yPosition);
      yPosition += 10;
      
      // Add generation timestamp
      doc.setFontSize(10);
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(100, 100, 100);
      doc.text(`Generated: ${new Date().toLocaleString()}`, 20, yPosition);
      yPosition += 15;
      doc.setTextColor(0, 0, 0);
      
      // Capture content as image
      const canvas = await html2canvas(contentRef.current, {
        scale: 2,
        useCORS: true,
        logging: false,
        backgroundColor: '#ffffff'
      });
      
      const imgData = canvas.toDataURL('image/png');
      const pageWidth = doc.internal.pageSize.getWidth();
      const pageHeight = doc.internal.pageSize.getHeight();
      const margin = 20;
      const maxWidth = pageWidth - (margin * 2);
      const maxHeight = pageHeight - yPosition - 80; // Leave room for footer
      
      // Calculate image dimensions
      let imgWidth = maxWidth;
      let imgHeight = (canvas.height * maxWidth) / canvas.width;
      
      // If image is too tall, scale it down
      if (imgHeight > maxHeight) {
        imgHeight = maxHeight;
        imgWidth = (canvas.width * maxHeight) / canvas.height;
      }
      
      // Add image to PDF
      doc.addImage(imgData, 'PNG', margin, yPosition, imgWidth, imgHeight);
      
      // Add medical disclaimer footer
      addMedicalDisclaimerFooter(doc);
      
      // Add page numbers
      const pageCount = doc.getNumberOfPages();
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
      
      // Save PDF
      doc.save(`${fileName}-${new Date().toISOString().split('T')[0]}.pdf`);
      
      toast({
        title: "Export Successful",
        description: `${sectionTitle} exported to PDF`
      });
    } catch (error) {
      console.error('PDF export error:', error);
      toast({
        title: "Export Failed",
        description: "Unable to generate PDF. Please try again.",
        variant: "destructive"
      });
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <Button
      variant={variant}
      size={size}
      onClick={exportToPDF}
      disabled={isExporting}
      className={className}
    >
      {isExporting ? (
        <Loader2 className="h-4 w-4 mr-2 animate-spin" />
      ) : (
        <Download className="h-4 w-4 mr-2" />
      )}
      <span className="hidden sm:inline">Export PDF</span>
      <span className="sm:hidden">PDF</span>
    </Button>
  );
}
