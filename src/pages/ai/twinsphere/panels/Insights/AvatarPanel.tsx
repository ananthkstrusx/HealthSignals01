import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Bot, Send, Mic } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

interface AvatarPanelProps {
  patientId: string;
}

export function AvatarPanel({ patientId }: AvatarPanelProps) {
  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-base">
          <div className="p-1.5 rounded-lg bg-indigo-500/10">
            <Bot className="h-4 w-4 text-indigo-500" />
          </div>
          AI Health Companion
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          <div className="h-48 rounded-lg bg-gradient-to-br from-indigo-500/10 to-purple-500/10 flex items-center justify-center">
            <div className="text-center">
              <div className="w-16 h-16 mx-auto mb-3 rounded-full bg-gradient-to-br from-indigo-500 to-purple-500 flex items-center justify-center">
                <Bot className="h-8 w-8 text-white" />
              </div>
              <p className="text-sm text-muted-foreground">
                Hi! I'm your health companion.<br />
                How can I help you today?
              </p>
            </div>
          </div>
          
          <div className="space-y-2">
            <div className="flex gap-2 flex-wrap">
              <Button variant="outline" size="sm" className="text-xs">
                How's my BP trend?
              </Button>
              <Button variant="outline" size="sm" className="text-xs">
                Explain my meds
              </Button>
              <Button variant="outline" size="sm" className="text-xs">
                What should I eat?
              </Button>
            </div>
          </div>
          
          <div className="flex gap-2">
            <Input placeholder="Ask me anything about your health..." className="flex-1" />
            <Button size="icon" variant="ghost">
              <Mic className="h-4 w-4" />
            </Button>
            <Button size="icon">
              <Send className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
