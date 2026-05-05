import React from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, TrendingUp } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { WoundResultsViewer } from '@/components/wound-management/WoundResultsViewer';
import { WoundAIResult } from '@/types/wound-management';

const WoundSessionPage: React.FC = () => {
  const navigate = useNavigate();
  const { sessionId } = useParams();

  // Mock data - replace with actual Supabase query
  const mockResult: WoundAIResult = {
    id: '1',
    session_id: sessionId || '1',
    image_id: '1',
    mask_url: '/placeholder.svg',
    area_cm2: 4.5,
    perimeter_cm: 8.2,
    long_axis_cm: 3.1,
    short_axis_cm: 2.0,
    volume_cm3: 1.8,
    tissue_breakdown: {},
    epithelial_percent: 35,
    granulation_percent: 60,
    slough_percent: 5,
    necrotic_percent: 0,
    erythema_detected: false,
    maceration_detected: false,
    edema_detected: false,
    peri_wound_score: 2,
    push_score: 10,
    time_score: {},
    healing_velocity: 0.65,
    infection_risk_score: 0.35,
    infection_indicators: [],
    healing_prediction: {},
    predicted_healing_days: 18,
    healing_trajectory: 'good',
    model_version: 'v1.2.0',
    confidence_score: 0.92,
    processing_time_ms: 1850,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  };

  const mockImageUrl = '/placeholder.svg';

  return (
    <div className="min-h-screen bg-background">
      <div className="sticky top-0 z-10 bg-background border-b">
        <div className="container mx-auto px-4 py-3 flex items-center gap-3">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => navigate('/ai-wound-management')}
          >
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <div className="flex-1">
            <h1 className="text-xl font-bold">Wound Assessment Results</h1>
            <p className="text-sm text-muted-foreground">Session {sessionId}</p>
          </div>
        </div>
      </div>

      <div className="container mx-auto px-4 py-6">
        <WoundResultsViewer
          result={mockResult}
          imageUrl={mockImageUrl}
          onEdit={() => navigate(`/wound-management/session/${sessionId}/edit`)}
          onViewTrends={() => navigate(`/wound-management/trends/${sessionId}`)}
        />
      </div>
    </div>
  );
};

export default WoundSessionPage;
