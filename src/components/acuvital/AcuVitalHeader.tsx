/**
 * AcuVital Header
 * 
 * Header component for AcuVital One with United Airlines theming
 */

import React from 'react';
import { Activity, Zap, Database } from 'lucide-react';
import { Card, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';

const ACUVITAL_VERSION = {
  core: '1.0.0',
  architecture: 'clean-slate'
};

export function AcuVitalHeader() {
  return (
    <Card className="border-united-gold/30 bg-united-blue-muted/20">
      <CardHeader className="pb-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="flex items-center gap-3">
            <Activity className="h-8 w-8 text-united-gold" />
            <div>
              <CardTitle className="text-xl sm:text-2xl text-united-navy">
                AcuVital One
              </CardTitle>
              <CardDescription className="mt-1 text-sm">
                Clean-slate health intelligence platform with proprietary estimation engines. 
                All values are AI estimates for screening only.
              </CardDescription>
            </div>
          </div>
          <div className="flex gap-2 flex-wrap">
            <Badge variant="outline" className="flex items-center gap-1 border-united-gold text-united-navy">
              <Database className="h-3 w-3" />
              Isolated Data
            </Badge>
            <Badge className="flex items-center gap-1 bg-united-gold text-united-navy hover:bg-united-gold/90">
              <Zap className="h-3 w-3" />
              New
            </Badge>
            <Badge variant="secondary" className="text-xs">
              Core v{ACUVITAL_VERSION.core}
            </Badge>
          </div>
        </div>
      </CardHeader>
    </Card>
  );
}

export default AcuVitalHeader;
