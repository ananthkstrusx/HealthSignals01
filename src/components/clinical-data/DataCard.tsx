
import React, { memo } from 'react';
import { 
  Card, 
  CardContent, 
  CardDescription, 
  CardHeader, 
  CardTitle,
  CardFooter 
} from "@/components/ui/card";
import DataSourceBadge from './DataSourceBadge';
import { DataSource } from './DataSourceBadge';

interface DataCardProps {
  id: string;
  title: string;
  description?: string;
  source: DataSource;
  children: React.ReactNode;
  footer?: React.ReactNode;
}

const DataCard = ({ id, title, description, source, children, footer }: DataCardProps) => {
  return (
    <Card key={id}>
      <CardHeader className="pb-2">
        <div className="flex justify-between items-start">
          <CardTitle className="text-lg">{title}</CardTitle>
          <DataSourceBadge source={source} />
        </div>
        {description && <CardDescription>{description}</CardDescription>}
      </CardHeader>
      <CardContent>
        <div className="space-y-1">
          {children}
        </div>
      </CardContent>
      {footer && (
        <CardFooter className="pt-0">
          <div className="text-xs text-muted-foreground">
            {footer}
          </div>
        </CardFooter>
      )}
    </Card>
  );
};

export default DataCard;
