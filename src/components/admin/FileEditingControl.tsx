
import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import { Code, FileEdit, Smartphone, Monitor } from 'lucide-react';
import { useFileEditing } from '@/hooks/useFileEditing';

export const FileEditingControl: React.FC = () => {
  const { canEdit, isEnabled, enableEditing, disableEditing } = useFileEditing();

  if (!canEdit) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <FileEdit className="h-5 w-5" />
            File Editing
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-center py-4">
            <Badge variant="secondary">Access Restricted</Badge>
            <p className="text-sm text-muted-foreground mt-2">
              Super user permissions required
            </p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <FileEdit className="h-5 w-5" />
          Development Controls
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex items-center justify-between">
          <div className="space-y-1">
            <div className="font-medium">File Editing Mode</div>
            <div className="text-sm text-muted-foreground">
              Enable direct file editing capabilities
            </div>
          </div>
          <Switch
            checked={isEnabled}
            onCheckedChange={isEnabled ? disableEditing : enableEditing}
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-6">
          <div className="p-4 border rounded-lg">
            <div className="flex items-center gap-2 mb-2">
              <Monitor className="h-4 w-4" />
              <span className="font-medium">Web App</span>
            </div>
            <Badge variant="default">Active</Badge>
            <p className="text-xs text-muted-foreground mt-1">
              Current web application running
            </p>
          </div>

          <div className="p-4 border rounded-lg">
            <div className="flex items-center gap-2 mb-2">
              <Smartphone className="h-4 w-4" />
              <span className="font-medium">Mobile Apps</span>
            </div>
            <Badge variant="outline">Configured</Badge>
            <p className="text-xs text-muted-foreground mt-1">
              Capacitor setup complete
            </p>
          </div>
        </div>

        <div className="space-y-2 pt-4 border-t">
          <h4 className="font-medium flex items-center gap-2">
            <Code className="h-4 w-4" />
            Next Steps for Mobile Development
          </h4>
          <div className="text-sm space-y-1 text-muted-foreground">
            <p>1. Export to GitHub and pull the project locally</p>
            <p>2. Run: <code className="bg-muted px-1 rounded">npm install</code></p>
            <p>3. Add platforms: <code className="bg-muted px-1 rounded">npx cap add ios</code> / <code className="bg-muted px-1 rounded">npx cap add android</code></p>
            <p>4. Build: <code className="bg-muted px-1 rounded">npm run build</code></p>
            <p>5. Sync: <code className="bg-muted px-1 rounded">npx cap sync</code></p>
            <p>6. Open in IDE: <code className="bg-muted px-1 rounded">npx cap open ios</code> / <code className="bg-muted px-1 rounded">npx cap open android</code></p>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};
