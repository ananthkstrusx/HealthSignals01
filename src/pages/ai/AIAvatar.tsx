import React, { memo,  useState  } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { Brain, Video, MessageSquare } from 'lucide-react';
import { AvatarConfiguration } from '@/components/avatar/AvatarConfiguration';
import { AvatarConversation } from '@/components/avatar/AvatarConversation';

const AIAvatar = () => {
  const [avatarConfigured, setAvatarConfigured] = useState(false);

  return (
    <div className="container mx-auto p-6 space-y-6">
      <div className="flex flex-col gap-4">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-primary/10 rounded-lg">
            <Video className="h-6 w-6 text-primary" />
          </div>
          <div>
            <h1 className="text-3xl font-bold">AI Avatar</h1>
            <p className="text-muted-foreground">
              Conversational AI companion for biomarker guidance
            </p>
          </div>
        </div>
        
        <div className="flex gap-2">
          <Badge variant="outline" className="gap-1">
            <Brain className="h-3 w-3" />
            Powered by Lovable AI
          </Badge>
          <Badge variant="secondary">Research Phase</Badge>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Empathetic AI Guide</CardTitle>
          <CardDescription>
            Configure your AI avatar to help users understand biomarker scans, interpret results, 
            and provide guidance on proper scanning techniques
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Tabs defaultValue="configure" className="w-full">
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="configure" className="gap-2">
                <Video className="h-4 w-4" />
                Configure Avatar
              </TabsTrigger>
              <TabsTrigger 
                value="conversation" 
                className="gap-2"
                disabled={!avatarConfigured}
              >
                <MessageSquare className="h-4 w-4" />
                Conversation
              </TabsTrigger>
            </TabsList>

            <TabsContent value="configure" className="space-y-4 mt-6">
              <AvatarConfiguration onConfigured={() => setAvatarConfigured(true)} />
            </TabsContent>

            <TabsContent value="conversation" className="space-y-4 mt-6">
              <AvatarConversation />
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>
    </div>
  );
};

export default AIAvatar;
