
import { useState } from "react";
import { 
  Card, 
  CardContent, 
  CardDescription, 
  CardHeader, 
  CardTitle 
} from "@/components/ui/card";
import { 
  Table, 
  TableBody, 
  TableCell, 
  TableHead, 
  TableHeader, 
  TableRow 
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Eye, Filter } from "lucide-react";
import { format } from "date-fns";
import { ImagingAnalysis } from "@/services/aiImagingService";

interface AnalysisHistoryProps {
  analyses: ImagingAnalysis[];
  onSelectAnalysis: (analysis: ImagingAnalysis) => void;
}

export function AnalysisHistory({ analyses, onSelectAnalysis }: AnalysisHistoryProps) {
  const [filter, setFilter] = useState<string>("all");
  
  const filteredAnalyses = filter === "all" 
    ? analyses 
    : analyses.filter(a => a.image_type === filter);
  
  const formatDate = (dateString?: string) => {
    if (!dateString) return 'N/A';
    return format(new Date(dateString), 'PP');
  };
  
  const getImageTypeLabel = (type: string) => {
    switch (type) {
      case 'x-ray': return 'X-Ray';
      case 'ct': return 'CT Scan';
      case 'mri': return 'MRI';
      case 'ultrasound': return 'Ultrasound';
      default: return type;
    }
  };
  
  return (
    <Card>
      <CardHeader>
        <div className="flex flex-col md:flex-row justify-between md:items-center gap-2">
          <div>
            <CardTitle>Analysis History</CardTitle>
            <CardDescription>
              Previous medical imaging analyses
            </CardDescription>
          </div>
          
          <div className="flex items-center gap-2">
            <div className="flex items-center">
              <Filter className="h-4 w-4 mr-2" />
              <span className="text-sm font-medium mr-2">Filter:</span>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button 
                variant={filter === "all" ? "default" : "outline"} 
                size="sm"
                onClick={() => setFilter("all")}
              >
                All
              </Button>
              <Button 
                variant={filter === "x-ray" ? "default" : "outline"} 
                size="sm"
                onClick={() => setFilter("x-ray")}
              >
                X-Ray
              </Button>
              <Button 
                variant={filter === "ct" ? "default" : "outline"} 
                size="sm"
                onClick={() => setFilter("ct")}
              >
                CT
              </Button>
              <Button 
                variant={filter === "mri" ? "default" : "outline"} 
                size="sm"
                onClick={() => setFilter("mri")}
              >
                MRI
              </Button>
            </div>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        {analyses.length === 0 ? (
          <div className="text-center py-6 text-muted-foreground">
            No imaging analyses available yet.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Date</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead>Body Part</TableHead>
                  <TableHead>AI Model</TableHead>
                  <TableHead>Confidence</TableHead>
                  <TableHead className="text-right">Action</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredAnalyses.map((analysis) => (
                  <TableRow key={analysis.id}>
                    <TableCell>{formatDate(analysis.created_at)}</TableCell>
                    <TableCell>{getImageTypeLabel(analysis.image_type)}</TableCell>
                    <TableCell>{analysis.body_part}</TableCell>
                    <TableCell>{analysis.ai_model}</TableCell>
                    <TableCell>
                      {analysis.confidence_score ? (
                        <Badge variant={analysis.confidence_score > 85 ? "default" : "secondary"}>
                          {analysis.confidence_score.toFixed(1)}%
                        </Badge>
                      ) : 'N/A'}
                    </TableCell>
                    <TableCell className="text-right">
                      <Button 
                        variant="ghost" 
                        size="sm"
                        onClick={() => onSelectAnalysis(analysis)}
                      >
                        <Eye className="h-4 w-4 mr-1" />
                        View
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
