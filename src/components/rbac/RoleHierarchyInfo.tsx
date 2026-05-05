import React from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Shield, Info, ChevronUp } from 'lucide-react';
import { ROLE_HIERARCHY_INFO } from '@/utils/roleHierarchy';

/**
 * Component to display role hierarchy information
 * Shows users the privilege levels and what roles they can manage
 */
export const RoleHierarchyInfo: React.FC = () => {
  return (
    <Card className="bg-gradient-to-br from-primary/5 to-secondary/5 border-primary/20">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-lg">
          <Shield className="h-5 w-5 text-primary" />
          Role Hierarchy
        </CardTitle>
        <CardDescription>
          Understanding privilege levels and role assignment permissions
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Hierarchy Explanation */}
        <div className="bg-background/80 rounded-lg p-4 border border-border/50">
          <div className="flex items-start gap-3">
            <Info className="h-5 w-5 text-primary mt-0.5 flex-shrink-0" />
            <div className="space-y-2">
              <p className="text-sm font-medium">How Role Assignment Works:</p>
              <ul className="text-sm text-muted-foreground space-y-1 list-disc list-inside">
                <li>You can only assign roles at or below your privilege level</li>
                <li>Super Users have full control and can assign any role</li>
                <li>Higher-level roles can manage all lower-level roles</li>
                <li>Protected super users cannot have their roles changed</li>
              </ul>
            </div>
          </div>
        </div>

        {/* Hierarchy Levels */}
        <div className="space-y-3">
          <h4 className="text-sm font-semibold flex items-center gap-2">
            <ChevronUp className="h-4 w-4" />
            Privilege Levels (Highest to Lowest)
          </h4>
          <div className="space-y-2">
            {ROLE_HIERARCHY_INFO.slice().reverse().map((level, index) => (
              <div 
                key={level.level}
                className="flex items-center gap-3 p-3 rounded-lg border bg-card hover:bg-accent/50 transition-colors"
              >
                <div className="flex-shrink-0 w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center">
                  <span className="text-sm font-bold text-primary">{level.level}</span>
                </div>
                <div className="flex-1">
                  <div className="flex flex-wrap gap-2 mb-1">
                    {level.roles.map(role => (
                      <Badge 
                        key={role} 
                        variant="outline"
                        className="capitalize"
                      >
                        {role.replace('_', ' ')}
                      </Badge>
                    ))}
                  </div>
                  <p className="text-xs text-muted-foreground">{level.description}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Example Scenarios */}
        <div className="bg-background/80 rounded-lg p-4 border border-border/50 space-y-3">
          <h4 className="text-sm font-semibold text-primary">Example Scenarios:</h4>
          <div className="space-y-2 text-sm text-muted-foreground">
            <div className="flex gap-2">
              <span className="text-primary">•</span>
              <p><strong className="text-foreground">Org Admin</strong> can assign Patient, Senior, Family Member, Nurse, Physician, PA Admin roles, but cannot assign Super User</p>
            </div>
            <div className="flex gap-2">
              <span className="text-primary">•</span>
              <p><strong className="text-foreground">Physician</strong> can assign Patient, Senior, Family Member, and Nurse roles</p>
            </div>
            <div className="flex gap-2">
              <span className="text-primary">•</span>
              <p><strong className="text-foreground">Super User</strong> can assign any role including other Super Users</p>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};
