import React, { useEffect, useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Heart, Calendar, TrendingUp, TrendingDown, Minus } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { formatDistanceToNow } from 'date-fns';

interface AssessmentRecord {
  id: string;
  chronological_age: number;
  cardiac_age: number;
  biological_age: number;
  forecura_bio_age_index: number;
  cardiac_age_delta: number;
  biological_age_delta: number;
  risk_category: string;
  created_at: string;
  composite_features?: any;
}

interface CardioBioAgeHistoryProps {
  userId: string;
}

const CardioBioAgeHistory: React.FC<CardioBioAgeHistoryProps> = ({ userId }) => {
  const [assessments, setAssessments] = useState<AssessmentRecord[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchAssessments();
  }, [userId]);

  const fetchAssessments = async () => {
    try {
      const { data, error } = await supabase
        .from('ai_cardio_bio_age_assessments')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: false })
        .limit(20);

      if (error) throw error;
      setAssessments(data || []);
    } catch (error) {
      console.error('Error fetching assessments:', error);
    } finally {
      setLoading(false);
    }
  };

  const getRiskBadgeVariant = (category: string) => {
    switch (category) {
      case 'normal': return 'default';
      case 'mildly_accelerated': return 'secondary';
      case 'moderate': return 'destructive';
      case 'high': return 'destructive';
      default: return 'outline';
    }
  };

  const getDeltaIcon = (delta: number) => {
    if (delta > 3) return <TrendingUp className="h-4 w-4 text-red-500" />;
    if (delta < -3) return <TrendingDown className="h-4 w-4 text-green-500" />;
    return <Minus className="h-4 w-4 text-muted-foreground" />;
  };

  if (loading) {
    return (
      <Card>
        <CardContent className="p-8 text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4" />
          <p>Loading assessment history...</p>
        </CardContent>
      </Card>
    );
  }

  if (assessments.length === 0) {
    return (
      <Card>
        <CardContent className="p-8 text-center text-muted-foreground">
          <Heart className="h-12 w-12 mx-auto mb-4 opacity-50" />
          <p>No assessments yet. Start your first assessment!</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle>Assessment History</CardTitle>
          <CardDescription>
            View your Forecura Age Index (FAI) and component age assessments
          </CardDescription>
        </CardHeader>
      </Card>

      <div className="grid gap-4">
        {assessments.map((assessment) => (
          <Card key={assessment.id}>
            <CardContent className="p-6">
              <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
                <div>
                  <p className="text-sm text-muted-foreground mb-1">Chronological Age</p>
                  <p className="text-2xl font-bold">{assessment.chronological_age} yrs</p>
                </div>
                
                <div className="md:col-span-2">
                  <p className="text-sm text-muted-foreground mb-1">🧬 Forecura Age Index (FAI)</p>
                  <div className="flex items-center gap-2">
                    <p className="text-3xl font-bold text-primary">
                      {assessment.forecura_bio_age_index?.toFixed(1) || 'N/A'} yrs
                    </p>
                    {assessment.forecura_bio_age_index && getDeltaIcon(
                      assessment.forecura_bio_age_index - assessment.chronological_age
                    )}
                  </div>
                  {assessment.forecura_bio_age_index && (
                    <p className="text-xs text-muted-foreground mt-1">
                      Δ {assessment.forecura_bio_age_index - assessment.chronological_age > 0 ? '+' : ''}
                      {(assessment.forecura_bio_age_index - assessment.chronological_age).toFixed(1)} yrs
                    </p>
                  )}
                </div>
                
                <div>
                  <p className="text-sm text-muted-foreground mb-1">Component Ages</p>
                  <div className="space-y-1 text-xs">
                    <div className="flex justify-between">
                      <span>Cardiac:</span>
                      <span className="font-semibold">{assessment.cardiac_age?.toFixed(1)} yrs</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Biological:</span>
                      <span className="font-semibold">{assessment.biological_age?.toFixed(1)} yrs</span>
                    </div>
                    {assessment.composite_features?.metabolic_age && (
                      <div className="flex justify-between">
                        <span>Metabolic:</span>
                        <span className="font-semibold">{assessment.composite_features.metabolic_age.toFixed(1)} yrs</span>
                      </div>
                    )}
                    {assessment.composite_features?.neurovascular_age && (
                      <div className="flex justify-between">
                        <span>Neurovascular:</span>
                        <span className="font-semibold">{assessment.composite_features.neurovascular_age.toFixed(1)} yrs</span>
                      </div>
                    )}
                  </div>
                </div>

                <div className="flex flex-col justify-between">
                  <div>
                    <p className="text-sm text-muted-foreground mb-2">Risk Category</p>
                    <Badge variant={getRiskBadgeVariant(assessment.risk_category)}>
                      {assessment.risk_category?.replace('_', ' ').toUpperCase()}
                    </Badge>
                  </div>
                  <div className="flex items-center gap-1 text-xs text-muted-foreground mt-2">
                    <Calendar className="h-3 w-3" />
                    {formatDistanceToNow(new Date(assessment.created_at), { addSuffix: true })}
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
};

export default CardioBioAgeHistory;