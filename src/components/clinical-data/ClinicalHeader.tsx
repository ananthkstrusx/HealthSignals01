
import React from 'react';
import { 
  Card, 
  CardContent, 
  CardDescription, 
  CardHeader, 
  CardTitle,
} from "@/components/ui/card";
import FilterBar from "@/components/clinical-data/FilterBar";

interface ClinicalHeaderProps {
  dataSource: string;
  setDataSource: (source: string) => void;
  selectedDate: Date | undefined;
  setSelectedDate: (date: Date | undefined) => void;
}

const ClinicalHeader: React.FC<ClinicalHeaderProps> = ({ 
  dataSource, 
  setDataSource, 
  selectedDate, 
  setSelectedDate 
}) => {
  return (
    <Card className="mb-6">
      <CardHeader>
        <CardTitle>Clinical Data Module</CardTitle>
        <CardDescription>
          Store, manage, and display clinical data relevant to your medical history and ongoing care.
          Data can be entered by you (patient), your medical team, or imported from electronic medical records (EMR).
        </CardDescription>
      </CardHeader>
      <CardContent>
        <FilterBar 
          dataSource={dataSource}
          setDataSource={setDataSource}
          selectedDate={selectedDate}
          setSelectedDate={setSelectedDate}
        />
      </CardContent>
    </Card>
  );
};

export default ClinicalHeader;
