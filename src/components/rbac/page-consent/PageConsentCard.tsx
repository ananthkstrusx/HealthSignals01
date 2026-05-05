
import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { PageConsentCardProps } from './types';

export const PageConsentCard: React.FC<PageConsentCardProps> = ({
  page,
  teams,
  hasConsent,
  getConsentStatus,
  onConsentChange,
}) => {
  return (
    <div key={page.page_key} className="border rounded-lg p-4">
      <div className="flex items-center justify-between mb-3">
        <div>
          <h4 className="font-medium">{page.page_name}</h4>
          <p className="text-sm text-muted-foreground">{page.page_description}</p>
        </div>
      </div>
      
      <div className="space-y-2">
        {teams.map((teamMember) => (
          <div key={teamMember.id} className="flex items-center justify-between p-2 bg-muted rounded">
            <div className="flex items-center gap-3">
              <Avatar className="h-8 w-8">
                <AvatarImage src={teamMember.image_url} />
                <AvatarFallback className="text-xs">
                  {teamMember.name.split(' ').map((n: string) => n[0]).join('')}
                </AvatarFallback>
              </Avatar>
              <div>
                <p className="text-sm font-medium">{teamMember.name}</p>
                <p className="text-xs text-muted-foreground">{teamMember.role}</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Badge 
                variant={hasConsent(teamMember.id, page.page_key) ? "default" : "secondary"}
                className="text-xs"
              >
                {getConsentStatus(teamMember.id, page.page_key)}
              </Badge>
              <Switch
                checked={hasConsent(teamMember.id, page.page_key)}
                onCheckedChange={(checked) => 
                  onConsentChange(teamMember.id, page.page_key, checked)
                }
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
