
import React from 'react';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { TeamMemberConsentCardProps } from './types';

export const TeamMemberConsentCard: React.FC<TeamMemberConsentCardProps> = ({
  teamMember,
  pagesByCategory,
  hasConsent,
  getConsentStatus,
  onConsentChange,
}) => {
  return (
    <Card key={teamMember.id}>
      <CardHeader>
        <div className="flex items-center gap-4">
          <Avatar>
            <AvatarImage src={teamMember.image_url} />
            <AvatarFallback>
              {teamMember.name.split(' ').map((n: string) => n[0]).join('')}
            </AvatarFallback>
          </Avatar>
          <div>
            <h3 className="font-semibold">{teamMember.name}</h3>
            <p className="text-sm text-muted-foreground">
              {teamMember.specialty} • {teamMember.role}
            </p>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {Object.entries(pagesByCategory).map(([category, pages]) => (
            <div key={category}>
              <h4 className="font-medium mb-2">{category}</h4>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {pages.map((page) => (
                  <div key={page.page_key} className="flex items-center justify-between p-3 border rounded-lg">
                    <div>
                      <p className="font-medium text-sm">{page.page_name}</p>
                      <p className="text-xs text-muted-foreground">{page.page_description}</p>
                      <Badge 
                        variant={hasConsent(teamMember.id, page.page_key) ? "default" : "secondary"}
                        className="mt-1 text-xs"
                      >
                        {getConsentStatus(teamMember.id, page.page_key)}
                      </Badge>
                    </div>
                    <Switch
                      checked={hasConsent(teamMember.id, page.page_key)}
                      onCheckedChange={(checked) => 
                        onConsentChange(teamMember.id, page.page_key, checked)
                      }
                    />
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
};
