import React from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { WoundHealingTrend } from '@/components/wound-management/WoundHealingTrend';

const WoundTrendsPage: React.FC = () => {
  const navigate = useNavigate();
  const { sessionId } = useParams();

  return (
    <div className="min-h-screen bg-background">
      <div className="sticky top-0 z-10 bg-background border-b">
        <div className="container mx-auto px-4 py-3 flex items-center gap-3">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => navigate(`/wound-management/session/${sessionId}`)}
          >
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <div>
            <h1 className="text-xl font-bold">Healing Trends</h1>
            <p className="text-sm text-muted-foreground">Progress tracking and analysis</p>
          </div>
        </div>
      </div>

      <div className="container mx-auto px-4 py-6">
        <WoundHealingTrend
          patientName="John Smith"
          woundLocation="Left Heel"
        />
      </div>
    </div>
  );
};

export default WoundTrendsPage;
