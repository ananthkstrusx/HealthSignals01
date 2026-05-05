import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Brain, Play, Settings, Zap, TrendingUp } from 'lucide-react';
import { useGraceLinkPhi4 } from '@/hooks/useGraceLinkPhi4';

export const GraceLinkAIFinetuning: React.FC = () => {
  const { sessions, loading, createFineTuningSession, startTraining } = useGraceLinkPhi4();
  const [sessionName, setSessionName] = useState('');
  const [specialization, setSpecialization] = useState<'anticipatory' | 'cultural' | 'faith_based' | 'kin_engagement' | 'multilingual'>('anticipatory');

  const handleCreateSession = async () => {
    if (!sessionName.trim()) return;

    await createFineTuningSession({
      session_name: sessionName,
      nudging_specialization: specialization,
      model_config: {
        parameters: 14000000000,
        architecture: 'dense_transformer',
        reasoning_mode: 'chain_of_thought',
        safety_level: 'strict',
        edge_deployment: true
      },
      training_config: {
        learning_rate: 0.0001,
        batch_size: 8,
        epochs: 10,
        gradient_accumulation: 4
      },
      dataset_config: {
        data_sources: ['biometric_signals', 'behavioral_patterns'],
        augmentation: true,
        validation_split: 0.2
      }
    });

    setSessionName('');
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'completed': return 'bg-green-500';
      case 'training': return 'bg-blue-500';
      case 'failed': return 'bg-red-500';
      default: return 'bg-gray-500';
    }
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Brain className="h-5 w-5" />
            Phi-4 Fine-tuning Sessions
          </CardTitle>
          <CardDescription>
            Create and manage fine-tuning sessions for anticipatory nudging with cultural sensitivity
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="session-name">Session Name</Label>
              <Input
                id="session-name"
                value={sessionName}
                onChange={(e) => setSessionName(e.target.value)}
                placeholder="Enter session name"
              />
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="specialization">Nudging Specialization</Label>
              <Select value={specialization} onValueChange={(value: any) => setSpecialization(value)}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="anticipatory">Anticipatory Nudging</SelectItem>
                  <SelectItem value="cultural">Cultural Adaptation</SelectItem>
                  <SelectItem value="faith_based">Faith-based Counseling</SelectItem>
                  <SelectItem value="kin_engagement">Kin Engagement</SelectItem>
                  <SelectItem value="multilingual">Multilingual Composition</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <Button 
            onClick={handleCreateSession} 
            disabled={loading || !sessionName.trim()}
            className="w-full"
          >
            <Settings className="h-4 w-4 mr-2" />
            Create Fine-tuning Session
          </Button>
        </CardContent>
      </Card>

      <div className="grid gap-4">
        {sessions.map((session) => (
          <Card key={session.id}>
            <CardHeader>
              <div className="flex justify-between items-start">
                <div>
                  <CardTitle className="text-lg">{session.session_name}</CardTitle>
                  <CardDescription className="capitalize">
                    {session.nudging_specialization.replace('_', ' ')} specialization
                  </CardDescription>
                </div>
                <Badge className={getStatusColor(session.training_status)}>
                  {session.training_status}
                </Badge>
              </div>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                  <div>
                    <span className="font-medium">Epochs:</span>
                    <div>{session.current_epoch}/{session.total_epochs}</div>
                  </div>
                  <div>
                    <span className="font-medium">Progress:</span>
                    <div>{session.training_progress}%</div>
                  </div>
                  <div>
                    <span className="font-medium">Safety Score:</span>
                    <div>{session.safety_score ? `${session.safety_score}%` : 'N/A'}</div>
                  </div>
                  <div>
                    <span className="font-medium">Edge Ready:</span>
                    <div>{session.edge_deployment_ready ? 'Yes' : 'No'}</div>
                  </div>
                </div>

                <Progress value={session.training_progress} className="w-full" />

                <div className="flex gap-2">
                  <Button
                    onClick={() => startTraining(session.id)}
                    disabled={loading || session.training_status === 'training'}
                    variant="outline"
                    size="sm"
                  >
                    <Play className="h-4 w-4 mr-2" />
                    Start Training
                  </Button>
                  
                  {session.training_status === 'completed' && (
                    <Button variant="outline" size="sm">
                      <TrendingUp className="h-4 w-4 mr-2" />
                      View Results
                    </Button>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {sessions.length === 0 && !loading && (
        <Card>
          <CardContent className="text-center py-12">
            <Brain className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
            <p className="text-muted-foreground">No fine-tuning sessions created yet.</p>
            <p className="text-sm text-muted-foreground mt-2">
              Create your first session to start training Phi-4 for anticipatory nudging.
            </p>
          </CardContent>
        </Card>
      )}
    </div>
  );
};

export default GraceLinkAIFinetuning;
