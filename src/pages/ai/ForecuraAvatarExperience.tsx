import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Brain, Video, MessageSquare, Microscope, History } from 'lucide-react';
import { ForecuraAvatarEnrollment } from '@/components/avatar/ForecuraAvatarEnrollment';
import { ForecuraAvatarPresentation } from '@/components/avatar/ForecuraAvatarPresentation';
import { AvatarConversation } from '@/components/avatar/AvatarConversation';
import { useBiomarkerReadings } from '@/hooks/useBiomarkerReadings';
import { supabase } from '@/integrations/supabase/client';
import { format } from 'date-fns';

export default function ForecuraAvatarExperience() {
  const [userId, setUserId] = useState<string | undefined>();
  
  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => setUserId(data.user?.id));
  }, []);
  
  const { latestReading } = useBiomarkerReadings(userId);
  const [enrolledAvatarId, setEnrolledAvatarId] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState('enrollment');
  const [savedSessions, setSavedSessions] = useState<any[]>([]);

  useEffect(() => {
    if (enrolledAvatarId) {
      setActiveTab('biomarker-presentation');
      loadSavedSessions();
    }
  }, [enrolledAvatarId]);

  const loadSavedSessions = async () => {
    if (!userId) return;
    
    const { data, error } = await supabase
      .from('avatar_biomarker_sessions')
      .select('*')
      .eq('patient_id', userId)
      .order('created_at', { ascending: false })
      .limit(10);
    
    if (!error && data) {
      setSavedSessions(data);
    }
  };

  return (
    <div className="container mx-auto p-6 max-w-6xl">
      <div className="space-y-6">
        {/* Header */}
        <div>
          <div className="flex items-center gap-3 mb-2">
            <Brain className="h-8 w-8 text-primary" />
            <h1 className="text-3xl font-bold">Forecura Avatar Experience Layer</h1>
          </div>
          <p className="text-muted-foreground">
            Your personalized AI avatar for biomarker presentations and health conversations
          </p>
          <div className="flex gap-2 mt-3">
            <Badge variant="outline">
              <Video className="mr-1 h-3 w-3" />
              One-Time Enrollment
            </Badge>
            <Badge variant="outline">
              <Microscope className="mr-1 h-3 w-3" />
              Biomarker Integration
            </Badge>
            <Badge variant="outline">Research Phase</Badge>
          </div>
        </div>

        <Card>
          <CardContent className="p-6">
            <Tabs value={activeTab} onValueChange={setActiveTab}>
              <TabsList className="grid w-full grid-cols-4">
                <TabsTrigger value="enrollment" className="gap-2">
                  <Video className="h-4 w-4" />
                  Enrollment
                </TabsTrigger>
                <TabsTrigger 
                  value="biomarker-presentation" 
                  disabled={!enrolledAvatarId}
                  className="gap-2"
                >
                  <Microscope className="h-4 w-4" />
                  Biomarker Presentation
                </TabsTrigger>
                <TabsTrigger 
                  value="saved-sessions"
                  disabled={!enrolledAvatarId}
                  className="gap-2"
                >
                  <History className="h-4 w-4" />
                  Saved Sessions
                </TabsTrigger>
                <TabsTrigger 
                  value="conversation" 
                  disabled={!enrolledAvatarId}
                  className="gap-2"
                >
                  <MessageSquare className="h-4 w-4" />
                  Conversation
                </TabsTrigger>
              </TabsList>

              <TabsContent value="enrollment" className="mt-6">
                <ForecuraAvatarEnrollment onEnrolled={setEnrolledAvatarId} />
              </TabsContent>

              <TabsContent value="biomarker-presentation" className="mt-6">
                {enrolledAvatarId && latestReading ? (
                  <ForecuraAvatarPresentation
                    avatarId={enrolledAvatarId}
                    biomarkerReadingId={latestReading.id}
                  />
                ) : (
                  <Card>
                    <CardHeader>
                      <CardTitle>No Biomarker Data</CardTitle>
                      <CardDescription>
                        Complete a biomarker scan to see personalized avatar presentations
                      </CardDescription>
                    </CardHeader>
                  </Card>
                )}
              </TabsContent>

              <TabsContent value="saved-sessions" className="mt-6">
                <Card>
                  <CardHeader>
                    <CardTitle>Saved Biomarker Sessions</CardTitle>
                    <CardDescription>
                      View previously generated biomarker presentations
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    {savedSessions.length === 0 ? (
                      <p className="text-muted-foreground text-center py-8">
                        No saved sessions yet. Generate a biomarker presentation to see it here.
                      </p>
                    ) : (
                      <div className="space-y-4">
                        {savedSessions.map((session) => (
                          <Card key={session.id}>
                            <CardHeader>
                              <div className="flex items-start justify-between">
                                <div>
                                  <CardTitle className="text-lg">{session.display_text}</CardTitle>
                                  <CardDescription>
                                    {format(new Date(session.created_at), 'PPP p')}
                                  </CardDescription>
                                </div>
                                <Badge 
                                  variant={
                                    session.urgency_flag === 'critical' ? 'destructive' :
                                    session.urgency_flag === 'high' ? 'default' :
                                    'secondary'
                                  }
                                >
                                  {session.urgency_flag}
                                </Badge>
                              </div>
                            </CardHeader>
                            <CardContent>
                              <p className="text-sm mb-4">{session.summary_text}</p>
                              {session.action_items && session.action_items.length > 0 && (
                                <div className="space-y-2">
                                  <h4 className="text-sm font-semibold">Action Items:</h4>
                                  <ul className="list-disc list-inside space-y-1">
                                    {session.action_items.map((item: string, idx: number) => (
                                      <li key={idx} className="text-sm text-muted-foreground">{item}</li>
                                    ))}
                                  </ul>
                                </div>
                              )}
                            </CardContent>
                          </Card>
                        ))}
                      </div>
                    )}
                  </CardContent>
                </Card>
              </TabsContent>

              <TabsContent value="conversation" className="mt-6">
                <AvatarConversation />
              </TabsContent>
            </Tabs>
          </CardContent>
        </Card>

        {/* Features Overview */}
        <div className="grid md:grid-cols-3 gap-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Voice Cloning</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground">
                Your avatar uses your actual voice characteristics for authentic, personalized presentations
              </p>
            </CardContent>
          </Card>
          
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Lip-Sync Rendering</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground">
                Advanced facial animation synchronized with speech for natural-looking presentations
              </p>
            </CardContent>
          </Card>
          
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">HIPAA/GDPR Ready</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground">
                All avatar data is encrypted and stored with enterprise-grade security and compliance
              </p>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
