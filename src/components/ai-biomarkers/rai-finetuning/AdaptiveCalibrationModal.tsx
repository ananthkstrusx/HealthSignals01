import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { AlertTriangle, Target, TrendingUp, TrendingDown, Minus } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/contexts/AuthContext';

const AdaptiveCalibrationModal: React.FC = () => {
  const [isOpen, setIsOpen] = useState(false);
  const { toast } = useToast();
  const { user } = useAuth();
  
  const [subjectiveFatigue, setSubjectiveFatigue] = useState<string>('');
  const [isCalibrating, setIsCalibrating] = useState(false);
  
  // Mock current predicted RAI
  const predictedRAI = 75.2;
  const raiFromFatigue = subjectiveFatigue ? (10 - parseFloat(subjectiveFatigue)) * 10 : null;
  const deviation = raiFromFatigue ? Math.abs(predictedRAI - raiFromFatigue) : null;
  
  const getAdjustmentSuggestion = () => {
    if (!raiFromFatigue || !deviation) return null;
    
    if (deviation < 10) return { type: 'good', message: 'Model is well calibrated' };
    if (predictedRAI > raiFromFatigue) return { type: 'overestimate', message: 'Model overestimates readiness' };
    return { type: 'underestimate', message: 'Model underestimates readiness' };
  };

  const handleCalibrate = async () => {
    if (!user?.id || !subjectiveFatigue) return;
    
    const fatigueValue = parseFloat(subjectiveFatigue);
    if (fatigueValue < 0 || fatigueValue > 10) {
      toast({
        title: "Invalid Input",
        description: "Fatigue rating must be between 0 and 10",
        variant: "destructive"
      });
      return;
    }
    
    setIsCalibrating(true);
    try {
      // Simulate API call to calibrate
      await new Promise(resolve => setTimeout(resolve, 2000));
      
      const correctionFactor = raiFromFatigue ? (raiFromFatigue - predictedRAI) / 100 : 0;
      
      // Mock POST to /v1/rai/calibrate
      console.log('Calibrating RAI:', {
        subject_id: user.id,
        predicted_rai: predictedRAI,
        subjective_fatigue: fatigueValue,
        correction_factor: correctionFactor
      });
      
      toast({
        title: "Calibration Applied",
        description: `RAI model updated with correction factor: ${correctionFactor.toFixed(3)}`,
      });
      
      setIsOpen(false);
      setSubjectiveFatigue('');
    } catch (error) {
      toast({
        title: "Calibration Failed",
        description: "Failed to apply calibration. Please try again.",
        variant: "destructive"
      });
    } finally {
      setIsCalibrating(false);
    }
  };

  const suggestion = getAdjustmentSuggestion();

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Target className="h-5 w-5" />
          Adaptive Calibration
        </CardTitle>
        <p className="text-sm text-muted-foreground">
          Calibrate RAI predictions with subjective fatigue reports for improved accuracy
        </p>
      </CardHeader>
      <CardContent className="space-y-4">
      <Dialog open={isOpen} onOpenChange={setIsOpen}>
        <DialogTrigger asChild>
          <Button className="w-full">
            <Target className="h-4 w-4 mr-2" />
            Open Calibration Modal
          </Button>
        </DialogTrigger>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Target className="h-5 w-5" />
              RAI Calibration
            </DialogTitle>
            <DialogDescription>
              Compare predicted RAI with your subjective fatigue rating to improve model accuracy
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-6">
            {/* Current RAI */}
            <Card className="border-primary/20">
              <CardContent className="pt-6">
                <div className="text-center space-y-2">
                  <div className="text-sm text-muted-foreground">Current Predicted RAI</div>
                  <div className="text-3xl font-bold text-primary">{predictedRAI}</div>
                  <Progress value={predictedRAI} className="w-full" />
                </div>
              </CardContent>
            </Card>

            {/* Subjective Input */}
            <div className="space-y-3">
              <Label htmlFor="fatigue-rating">
                Your Current Fatigue Level (0 = Fresh, 10 = Exhausted)
              </Label>
              <Input
                id="fatigue-rating"
                type="number"
                min="0"
                max="10"
                step="0.5"
                value={subjectiveFatigue}
                onChange={(e) => setSubjectiveFatigue(e.target.value)}
                placeholder="Enter rating 0-10"
              />
            </div>

            {/* Comparison */}
            {raiFromFatigue && (
              <Card className="border-muted">
                <CardContent className="pt-6 space-y-4">
                  <div className="grid grid-cols-2 gap-4 text-center">
                    <div>
                      <div className="text-sm text-muted-foreground">Predicted RAI</div>
                      <div className="text-xl font-semibold">{predictedRAI}</div>
                    </div>
                    <div>
                      <div className="text-sm text-muted-foreground">Fatigue-based RAI</div>
                      <div className="text-xl font-semibold">{raiFromFatigue.toFixed(1)}</div>
                    </div>
                  </div>
                  
                  {suggestion && (
                    <div className="flex items-center gap-2 p-3 rounded-lg bg-muted/50">
                      {suggestion.type === 'overestimate' && <TrendingDown className="h-4 w-4 text-orange-500" />}
                      {suggestion.type === 'underestimate' && <TrendingUp className="h-4 w-4 text-blue-500" />}
                      {suggestion.type === 'good' && <Target className="h-4 w-4 text-green-500" />}
                      <span className="text-sm">{suggestion.message}</span>
                      {deviation && (
                        <Badge variant="outline" className="ml-auto">
                          ±{deviation.toFixed(1)} points
                        </Badge>
                      )}
                    </div>
                  )}
                </CardContent>
              </Card>
            )}

            {/* Action Buttons */}
            <div className="flex gap-3">
              <Button 
                onClick={handleCalibrate}
                disabled={!subjectiveFatigue || isCalibrating}
                className="flex-1"
              >
                {isCalibrating ? 'Applying Calibration...' : 'Apply Calibration'}
              </Button>
              <Button 
                variant="outline" 
                onClick={() => setIsOpen(false)}
                disabled={isCalibrating}
              >
                Cancel
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Quick Calibration Summary */}
      <Card className="border-muted mt-4">
        <CardHeader className="pb-3">
          <CardTitle className="text-sm">Calibration Status</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          <div className="flex justify-between text-sm">
            <span>Last Calibration:</span>
            <span>2 days ago</span>
          </div>
          <div className="flex justify-between text-sm">
            <span>Accuracy Improvement:</span>
            <span className="text-green-600">+12.3%</span>
          </div>
          <div className="flex justify-between text-sm">
            <span>Calibration Points:</span>
            <span>47 sessions</span>
          </div>
        </CardContent>
      </Card>
      </CardContent>
    </Card>
  );
};

export default AdaptiveCalibrationModal;