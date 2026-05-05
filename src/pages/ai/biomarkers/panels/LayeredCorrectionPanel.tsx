import { Layers, ArrowRight, CheckCircle2 } from 'lucide-react';
import { InfoBanner } from '../components/InfoBanner';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';

const correctionLayers = [
  { 
    name: 'Device Calibration', 
    description: 'Camera sensor normalization and white balance correction',
    impact: '+2.3%',
    status: 'active'
  },
  { 
    name: 'Skin Tone Adjustment', 
    description: 'Fitzpatrick scale-based melanin compensation',
    impact: '+4.1%',
    status: 'active'
  },
  { 
    name: 'Lighting Normalization', 
    description: 'Ambient light intensity and color temperature correction',
    impact: '+3.8%',
    status: 'active'
  },
  { 
    name: 'Motion Artifact Rejection', 
    description: 'Frame-by-frame stability analysis and filtering',
    impact: '+1.9%',
    status: 'active'
  },
  { 
    name: 'Temporal Smoothing', 
    description: 'Kalman filter-based signal stabilization',
    impact: '+2.5%',
    status: 'active'
  },
  { 
    name: 'Personal Baseline', 
    description: 'Individual physiological baseline adjustment',
    impact: '+5.2%',
    status: 'active'
  },
];

export function LayeredCorrectionPanel() {
  return (
    <div className="space-y-6">
      <InfoBanner
        title="Layered Correction Pipeline"
        subtitle="Multi-stage calibration system that progressively refines raw measurements. Each layer contributes to overall accuracy improvement."
        icon={Layers}
        gradient="purple"
      />

      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base flex items-center gap-2">
            Correction Pipeline Flow
            <Badge variant="outline" className="bg-green-500/10 text-green-600">
              All Active
            </Badge>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {correctionLayers.map((layer, index) => (
              <div key={layer.name} className="flex items-center gap-3">
                <div className="flex items-center gap-2 flex-1 p-3 rounded-lg bg-muted/50">
                  <CheckCircle2 className="h-4 w-4 text-green-600 shrink-0" />
                  <div className="flex-1 min-w-0">
                    <div className="font-medium text-sm">{layer.name}</div>
                    <div className="text-xs text-muted-foreground truncate">
                      {layer.description}
                    </div>
                  </div>
                  <Badge variant="outline" className="bg-green-500/10 text-green-600 shrink-0">
                    {layer.impact}
                  </Badge>
                </div>
                {index < correctionLayers.length - 1 && (
                  <ArrowRight className="h-4 w-4 text-muted-foreground shrink-0" />
                )}
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardContent className="p-4">
            <h4 className="font-medium mb-2">Pre-Correction</h4>
            <div className="text-3xl font-bold text-muted-foreground">78.4%</div>
            <p className="text-xs text-muted-foreground">Raw measurement accuracy</p>
          </CardContent>
        </Card>
        <Card className="bg-green-500/5 border-green-500/20">
          <CardContent className="p-4">
            <h4 className="font-medium mb-2">Post-Correction</h4>
            <div className="text-3xl font-bold text-green-600">95.2%</div>
            <p className="text-xs text-muted-foreground">After all calibration layers</p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
