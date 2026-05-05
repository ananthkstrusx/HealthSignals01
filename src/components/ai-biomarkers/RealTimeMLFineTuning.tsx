
import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Progress } from '@/components/ui/progress';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { Play, Pause, Square, Brain, Activity, TrendingUp } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';
import { MLFineTuningService, type MLFineTuningSession, type MLTrainingMetrics } from '@/services/mlFineTuningService';

const RealTimeMLFineTuning: React.FC = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  
  const [sessions, setSessions] = useState<MLFineTuningSession[]>([]);
  const [activeSession, setActiveSession] = useState<MLFineTuningSession | null>(null);
  const [metrics, setMetrics] = useState<MLTrainingMetrics[]>([]);
  const [loading, setLoading] = useState(false);
  
  // New session form
  const [sessionName, setSessionName] = useState('');
  const [modelType, setModelType] = useState<'vitals' | 'biomarkers' | 'risk_scores' | 'combined'>('vitals');
  const [totalEpochs, setTotalEpochs] = useState(100);
  const [learningRate, setLearningRate] = useState(0.001);
  const [batchSize, setBatchSize] = useState(32);

  useEffect(() => {
    if (user?.id) {
      loadSessions();
    }
  }, [user?.id]);

  useEffect(() => {
    if (activeSession) {
      loadMetrics(activeSession.id);
      subscribeToUpdates();
    }
    
    return () => {
      // Cleanup subscriptions
    };
  }, [activeSession]);

  const loadSessions = async () => {
    if (!user?.id) return;
    
    const sessionsData = await MLFineTuningService.getTrainingSessions(user.id);
    setSessions(sessionsData);
    
    if (sessionsData.length > 0 && !activeSession) {
      setActiveSession(sessionsData[0]);
    }
  };

  const loadMetrics = async (sessionId: string) => {
    const metricsData = await MLFineTuningService.getTrainingMetrics(sessionId);
    setMetrics(metricsData);
  };

  const subscribeToUpdates = () => {
    if (!activeSession || !user?.id) return;

    // Subscribe to training metrics updates
    const metricsChannel = MLFineTuningService.subscribeToTrainingUpdates(
      activeSession.id,
      (payload) => {
        console.log('Training metrics update:', payload);
        if (payload.eventType === 'INSERT') {
          setMetrics(prev => [...prev, payload.new]);
        }
      }
    );

    // Subscribe to session updates
    const sessionChannel = MLFineTuningService.subscribeToSessionUpdates(
      user.id,
      (payload) => {
        console.log('Session update:', payload);
        if (payload.eventType === 'UPDATE' && payload.new.id === activeSession.id) {
          setActiveSession(payload.new);
        }
      }
    );

    return () => {
      metricsChannel.unsubscribe();
      sessionChannel.unsubscribe();
    };
  };

  const createNewSession = async () => {
    if (!user?.id || !sessionName.trim()) {
      toast({
        title: "Error",
        description: "Please provide a session name",
        variant: "destructive"
      });
      return;
    }

    setLoading(true);
    
    try {
      const newSession = await MLFineTuningService.createTrainingSession({
        user_id: user.id,
        session_name: sessionName,
        model_type: modelType,
        total_epochs: totalEpochs,
        learning_rate: learningRate,
        batch_size: batchSize,
        training_config: {
          optimizer: 'adam',
          dropout_rate: 0.2,
          regularization: 'l2'
        }
      });

      if (newSession) {
        setSessions(prev => [newSession, ...prev]);
        setActiveSession(newSession);
        setSessionName('');
        toast({
          title: "Success",
          description: "New training session created",
        });
      }
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to create training session",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const startTraining = async () => {
    if (!activeSession) return;
    
    toast({
      title: "Training Started",
      description: "ML model training has begun",
    });
    
    // Start mock training (in real implementation, this would trigger actual ML training)
    MLFineTuningService.startMockTraining(activeSession.id);
  };

  const pauseTraining = async () => {
    if (!activeSession) return;
    
    await MLFineTuningService.updateTrainingSession(activeSession.id, {
      training_status: 'paused'
    });
    
    toast({
      title: "Training Paused",
      description: "ML model training has been paused",
    });
  };

  const stopTraining = async () => {
    if (!activeSession) return;
    
    await MLFineTuningService.updateTrainingSession(activeSession.id, {
      training_status: 'completed',
      completed_at: new Date().toISOString()
    });
    
    toast({
      title: "Training Stopped",
      description: "ML model training has been stopped",
    });
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'training': return 'bg-blue-100 text-blue-800';
      case 'completed': return 'bg-green-100 text-green-800';
      case 'failed': return 'bg-red-100 text-red-800';
      case 'paused': return 'bg-yellow-100 text-yellow-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const chartData = metrics.map(metric => ({
    epoch: metric.epoch,
    training_loss: metric.training_loss,
    validation_loss: metric.validation_loss,
    accuracy: metric.accuracy ? metric.accuracy * 100 : 0
  }));

  const progress = activeSession ? (activeSession.current_epoch / activeSession.total_epochs) * 100 : 0;

  return (
    <div className="space-y-6">
      {/* Header */}
      <Card className="border-purple-200 bg-gradient-to-r from-purple-50 to-blue-50">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Brain className="h-6 w-6 text-purple-600" />
            Real-Time ML Fine-Tuning
            <Badge variant="outline" className="ml-auto">
              Deep Learning
            </Badge>
          </CardTitle>
        </CardHeader>
      </Card>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Session Creation */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Activity className="h-5 w-5" />
              New Training Session
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <Label htmlFor="sessionName">Session Name</Label>
              <Input
                id="sessionName"
                value={sessionName}
                onChange={(e) => setSessionName(e.target.value)}
                placeholder="e.g., Vitals Model v2.1"
              />
            </div>
            
            <div>
              <Label htmlFor="modelType">Model Type</Label>
              <Select value={modelType} onValueChange={(value: any) => setModelType(value)}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="vitals">Vitals</SelectItem>
                  <SelectItem value="biomarkers">Biomarkers</SelectItem>
                  <SelectItem value="risk_scores">Risk Scores</SelectItem>
                  <SelectItem value="combined">Combined</SelectItem>
                </SelectContent>
              </Select>
            </div>
            
            <div className="grid grid-cols-3 gap-4">
              <div>
                <Label htmlFor="epochs">Epochs</Label>
                <Input
                  id="epochs"
                  type="number"
                  value={totalEpochs}
                  onChange={(e) => setTotalEpochs(parseInt(e.target.value))}
                />
              </div>
              
              <div>
                <Label htmlFor="learningRate">Learning Rate</Label>
                <Input
                  id="learningRate"
                  type="number"
                  step="0.0001"
                  value={learningRate}
                  onChange={(e) => setLearningRate(parseFloat(e.target.value))}
                />
              </div>
              
              <div>
                <Label htmlFor="batchSize">Batch Size</Label>
                <Input
                  id="batchSize"
                  type="number"
                  value={batchSize}
                  onChange={(e) => setBatchSize(parseInt(e.target.value))}
                />
              </div>
            </div>
            
            <Button onClick={createNewSession} disabled={loading} className="w-full">
              {loading ? 'Creating...' : 'Create Session'}
            </Button>
          </CardContent>
        </Card>

        {/* Active Session Control */}
        {activeSession && (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <TrendingUp className="h-5 w-5" />
                  {activeSession.session_name}
                </div>
                <Badge className={getStatusColor(activeSession.training_status)}>
                  {activeSession.training_status}
                </Badge>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <span className="text-gray-600">Model Type:</span>
                  <p className="font-medium capitalize">{activeSession.model_type}</p>
                </div>
                <div>
                  <span className="text-gray-600">Learning Rate:</span>
                  <p className="font-medium">{activeSession.learning_rate}</p>
                </div>
                <div>
                  <span className="text-gray-600">Batch Size:</span>
                  <p className="font-medium">{activeSession.batch_size}</p>
                </div>
                <div>
                  <span className="text-gray-600">Progress:</span>
                  <p className="font-medium">{activeSession.current_epoch}/{activeSession.total_epochs}</p>
                </div>
              </div>
              
              <div>
                <div className="flex justify-between text-sm mb-2">
                  <span>Training Progress</span>
                  <span>{progress.toFixed(1)}%</span>
                </div>
                <Progress value={progress} className="w-full" />
              </div>
              
              <div className="flex gap-2">
                <Button
                  onClick={startTraining}
                  disabled={activeSession.training_status === 'training'}
                  size="sm"
                  className="flex-1"
                >
                  <Play className="h-4 w-4 mr-1" />
                  Start
                </Button>
                <Button
                  onClick={pauseTraining}
                  disabled={activeSession.training_status !== 'training'}
                  variant="outline"
                  size="sm"
                  className="flex-1"
                >
                  <Pause className="h-4 w-4 mr-1" />
                  Pause
                </Button>
                <Button
                  onClick={stopTraining}
                  disabled={activeSession.training_status === 'completed'}
                  variant="destructive"
                  size="sm"
                  className="flex-1"
                >
                  <Square className="h-4 w-4 mr-1" />
                  Stop
                </Button>
              </div>
            </CardContent>
          </Card>
        )}
      </div>

      {/* Training Metrics Chart */}
      {metrics.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Training Metrics</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-80">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="epoch" />
                  <YAxis />
                  <Tooltip />
                  <Legend />
                  <Line 
                    type="monotone" 
                    dataKey="training_loss" 
                    stroke="#ef4444" 
                    name="Training Loss"
                  />
                  <Line 
                    type="monotone" 
                    dataKey="validation_loss" 
                    stroke="#f97316" 
                    name="Validation Loss"
                  />
                  <Line 
                    type="monotone" 
                    dataKey="accuracy" 
                    stroke="#22c55e" 
                    name="Accuracy (%)"
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Session History */}
      {sessions.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Training Sessions</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {sessions.map((session) => (
                <div
                  key={session.id}
                  className={`p-3 border rounded-lg cursor-pointer transition-colors ${
                    activeSession?.id === session.id 
                      ? 'border-blue-500 bg-blue-50' 
                      : 'border-gray-200 hover:bg-gray-50'
                  }`}
                  onClick={() => setActiveSession(session)}
                >
                  <div className="flex items-center justify-between">
                    <div>
                      <h4 className="font-medium">{session.session_name}</h4>
                      <p className="text-sm text-gray-600 capitalize">
                        {session.model_type} • {session.current_epoch}/{session.total_epochs} epochs
                      </p>
                    </div>
                    <Badge className={getStatusColor(session.training_status)}>
                      {session.training_status}
                    </Badge>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
};

export default RealTimeMLFineTuning;
