
import React, { memo } from 'react';
import { 
  Card, 
  CardContent, 
  CardHeader, 
  CardTitle} from "@/components/ui/card";
import { LucideIcon } from 'lucide-react';

interface AddNewCardProps {
  title: string;
  icon: LucideIcon;
  onClick?: () => void;
  className?: string;
}

const AddNewCard = ({ title, icon: Icon, onClick, className }: AddNewCardProps) => {
  return (
    <Card 
      className={`border-dashed border-2 border-united-navy/30 hover:border-united-navy/50 hover:bg-accent/30 transition-colors cursor-pointer ${className || ''}`}
      onClick={onClick}
    >
      <CardHeader className="pb-2">
        <CardTitle className="text-lg text-center">Add New {title}</CardTitle>
      </CardHeader>
      <CardContent className="flex items-center justify-center p-6">
        <div className="rounded-full bg-muted p-3">
          <Icon className="h-6 w-6 text-united-navy" />
        </div>
      </CardContent>
    </Card>
  );
};

export default AddNewCard;
