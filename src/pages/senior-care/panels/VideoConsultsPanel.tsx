import { Video } from 'lucide-react';
import { InfoBanner } from '@/pages/ai/biomarkers/components/InfoBanner';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { ConsultationRecordingsPanel } from '@/components/consultation/teams/ConsultationRecordingsPanel';

export function VideoConsultsPanel() {
  return (
    <div className="space-y-6">
      <InfoBanner
        title="Video Consultations"
        subtitle="Manage Teams video consultations and access recordings. Schedule virtual visits, review past consultations, and coordinate remote care."
        icon={Video}
        gradient="indigo"
      />
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base sm:text-lg">
            <Video className="h-4 w-4 sm:h-5 sm:w-5 text-primary" />
            Video Consultations
          </CardTitle>
          <p className="text-xs sm:text-sm text-muted-foreground">
            Manage Teams video consultations and view recordings
          </p>
        </CardHeader>
        <CardContent className="space-y-6">
          <ConsultationRecordingsPanel />
        </CardContent>
      </Card>
    </div>
  );
}
