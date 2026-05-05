
import React from 'react';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Brain, Stethoscope } from 'lucide-react';

export interface SymptomAssessmentRow {
  id: string;
  assessment_date: string;
  symptoms: { list: string[] };
  condition_name: string;
  ai_model?: string;
  enhanced_analysis?: boolean;
  urgency_level?: string;
  result?: string;
}

interface SymptomAssessmentsTableProps {
  assessments: SymptomAssessmentRow[];
  onRowClick: (row: SymptomAssessmentRow) => void;
}

function getSeverityBadge(severity = '') {
  const color =
    severity.toLowerCase() === 'severe' || severity.toLowerCase() === 'high'
      ? 'destructive'
      : severity.toLowerCase() === 'moderate' || severity.toLowerCase() === 'medium'
      ? 'default'
      : 'secondary';

  return <Badge variant={color as any}>{severity}</Badge>;
}

function getAIModelBadge(aiModel: string, enhanced: boolean) {
  if (enhanced || aiModel === 'medalpaca-enhanced') {
    return (
      <Badge variant="secondary" className="bg-blue-100 text-blue-700 flex items-center gap-1">
        <Stethoscope className="h-3 w-3" />
        Medalpaca
      </Badge>
    );
  }
  return (
    <Badge variant="outline" className="flex items-center gap-1">
      <Brain className="h-3 w-3" />
      Standard AI
    </Badge>
  );
}

const SymptomAssessmentsTable: React.FC<SymptomAssessmentsTableProps> = ({
  assessments,
  onRowClick,
}) => {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Date</TableHead>
          <TableHead>Symptoms</TableHead>
          <TableHead>Assessment</TableHead>
          <TableHead>AI Model</TableHead>
          <TableHead>Severity</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {assessments.map((assessment) => (
          <TableRow
            key={assessment.id}
            className="cursor-pointer hover:bg-muted/50"
            onClick={() => onRowClick(assessment)}
          >
            <TableCell>
              {assessment.assessment_date
                ? new Date(assessment.assessment_date).toLocaleDateString()
                : 'N/A'}
            </TableCell>
            <TableCell>{assessment.symptoms.list?.join(', ') || 'N/A'}</TableCell>
            <TableCell>{assessment.condition_name || 'Not available'}</TableCell>
            <TableCell>
              {getAIModelBadge(assessment.ai_model || 'standard_ai', assessment.enhanced_analysis || false)}
            </TableCell>
            <TableCell>
              {assessment.urgency_level
                ? getSeverityBadge(assessment.urgency_level)
                : assessment.result
                ? getSeverityBadge(assessment.result)
                : 'N/A'}
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
};

export default SymptomAssessmentsTable;
