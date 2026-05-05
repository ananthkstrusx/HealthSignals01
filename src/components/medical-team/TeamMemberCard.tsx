
import React, { useState } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { 
  Calendar, 
  MessageCircle, 
  Phone, 
  Video, 
  Mail, 
  MapPin, 
  Edit, 
  Trash2,
  Star
} from 'lucide-react';
import { MedicalTeamMember } from '@/hooks/useMedicalTeams';
import { PhysicianRatingDisplay } from './PhysicianRatingDisplay';
import { PhysicianRatingDialog } from './PhysicianRatingDialog';
import { usePhysicianRatings } from '@/hooks/usePhysicianRatings';
import { useAuth } from '@/contexts/AuthContext';

interface TeamMemberCardProps {
  member: MedicalTeamMember;
  onEdit?: (member: MedicalTeamMember) => void;
  onDelete?: (memberId: string) => void;
  showActions?: boolean;
}

export const TeamMemberCard: React.FC<TeamMemberCardProps> = ({
  member,
  onEdit,
  onDelete,
  showActions = true,
}) => {
  const { user } = useAuth();
  const { averageRating, createOrUpdateRating } = usePhysicianRatings(member.id);
  const [showRatingDialog, setShowRatingDialog] = useState(false);

  const getInitials = (name: string) => {
    return name.split(' ').map(n => n[0]).join('').toUpperCase();
  };

  const getLocationString = () => {
    const parts = [member.city, member.state, member.country].filter(Boolean);
    return parts.length > 0 ? parts.join(', ') : member.region || '';
  };

  const handleRatingSubmit = async (rating: number, comment?: string) => {
    await createOrUpdateRating(member.id, rating, comment);
  };

  const isPhysician = member.role.toLowerCase().includes('doctor') || 
                      member.role.toLowerCase().includes('physician');

  return (
    <Card className="border-united-blue-light hover:border-united-gold transition-colors bg-gradient-to-br from-background to-united-blue-muted/10">
      <CardContent className="pt-6">
        <div className="flex items-start gap-4">
          <div className="relative">
            <Avatar className="h-16 w-16 border-2 border-united-blue-light">
              <AvatarImage src={member.image_url} alt={member.name} />
              <AvatarFallback className="bg-united-navy text-white">{getInitials(member.name)}</AvatarFallback>
            </Avatar>
            {member.is_online && (
              <span className="absolute bottom-0 right-0 h-3 w-3 rounded-full bg-united-gold border-2 border-white"></span>
            )}
          </div>
          <div className="flex-1">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-medium text-united-navy">{member.name}</h3>
              <Badge variant="outline" className="ml-2 border-united-blue text-united-blue">{member.role}</Badge>
            </div>
            <p className="text-sm text-muted-foreground">{member.specialty}</p>
            
            {isPhysician && averageRating && (
              <div className="mt-2">
                <PhysicianRatingDisplay
                  averageRating={averageRating.average_rating}
                  totalRatings={averageRating.total_ratings}
                  size="sm"
                />
              </div>
            )}
            
            {member.availability && (
              <div className="flex items-center mt-1 text-xs text-muted-foreground gap-1">
                <Calendar className="h-3 w-3" />
                <span>Available: {member.availability}</span>
              </div>
            )}
            
            {getLocationString() && (
              <div className="flex items-center mt-1 text-xs text-muted-foreground gap-1">
                <MapPin className="h-3 w-3" />
                <span>{getLocationString()}</span>
              </div>
            )}
            
            {member.email && (
              <div className="flex items-center mt-1 text-xs text-muted-foreground gap-1">
                <Mail className="h-3 w-3" />
                <span>{member.email}</span>
              </div>
            )}
            
            {member.phone && (
              <div className="flex items-center mt-1 text-xs text-muted-foreground gap-1">
                <Phone className="h-3 w-3" />
                <span>{member.phone}</span>
              </div>
            )}
          </div>
          
          {showActions && (onEdit || onDelete) && (
            <div className="flex flex-col gap-1">
              {onEdit && (
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => onEdit(member)}
                  className="h-8 w-8 p-0"
                >
                  <Edit className="h-4 w-4" />
                </Button>
              )}
              {onDelete && (
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => onDelete(member.id)}
                  className="h-8 w-8 p-0 text-destructive hover:text-destructive"
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              )}
            </div>
          )}
        </div>

        <div className="grid grid-cols-3 gap-2 mt-6">
          <Button size="sm" variant="outline" className="flex items-center gap-2 border-united-blue-light text-united-navy hover:bg-united-navy hover:text-white">
            <MessageCircle className="h-4 w-4" />
            <span>Message</span>
          </Button>
          <Button size="sm" variant="outline" className="flex items-center gap-2 border-united-blue-light text-united-navy hover:bg-united-navy hover:text-white">
            <Phone className="h-4 w-4" />
            <span>Call</span>
          </Button>
          <Button size="sm" variant="outline" className="flex items-center gap-2 border-united-blue-light text-united-navy hover:bg-united-navy hover:text-white">
            <Video className="h-4 w-4" />
            <span>Video</span>
          </Button>
        </div>

        {isPhysician && user && (
          <div className="mt-4">
            <Button
              size="sm"
              variant="outline"
              onClick={() => setShowRatingDialog(true)}
              className="w-full flex items-center gap-2 border-united-gold text-united-gold hover:bg-united-gold hover:text-white"
            >
              <Star className="h-4 w-4" />
              <span>Rate Physician</span>
            </Button>
          </div>
        )}
      </CardContent>

      {showRatingDialog && (
        <PhysicianRatingDialog
          open={showRatingDialog}
          onClose={() => setShowRatingDialog(false)}
          physicianId={member.id}
          physicianName={member.name}
          onSubmit={handleRatingSubmit}
        />
      )}
    </Card>
  );
};
