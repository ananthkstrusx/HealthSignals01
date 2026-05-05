/**
 * GovernedExportController
 * PDF export button, visible only when COA = APPROVED.
 * Generates PDFs with oversight metadata on every page.
 */

import React, { useState } from 'react';
import { Download, FileText, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { generateGovernedPDF } from '@/utils/governedPdfExport';
import type { COADecision } from '@/services/clinical-oversight/governance/coaTypes';

interface GovernedExportControllerProps {
  decision: COADecision;
}

export function GovernedExportController({ decision }: GovernedExportControllerProps) {
  const [isExporting, setIsExporting] = useState(false);

  if (decision.status !== 'APPROVED') return null;

  const handleExport = async (type: 'latest' | 'date_range') => {
    setIsExporting(true);
    try {
      await generateGovernedPDF(decision, type);
    } catch (err) {
      console.error('[GovernedExportController] Export failed:', err);
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="outline" size="sm" disabled={isExporting} className="gap-1.5">
          {isExporting ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Download className="h-3.5 w-3.5" />}
          Export
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuItem onClick={() => handleExport('latest')}>
          <FileText className="h-4 w-4 mr-2" />
          Latest Snapshot PDF
        </DropdownMenuItem>
        <DropdownMenuItem onClick={() => handleExport('date_range')}>
          <FileText className="h-4 w-4 mr-2" />
          Date Range Summary PDF
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
