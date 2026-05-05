import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { 
  BookOpen, 
  CheckCircle2, 
  XCircle, 
  Smartphone, 
  Sun, 
  Volume2,
  Wind,
  Timer,
  AlertTriangle
} from 'lucide-react';

export const RespiratoryHowToGuide: React.FC = () => {
  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-lg flex items-center gap-2">
          <BookOpen className="h-5 w-5" />
          How to Record
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Good vs Bad Examples */}
        <div className="grid md:grid-cols-2 gap-4">
          <div className="p-4 rounded-lg border border-green-500/20 bg-green-500/5">
            <div className="flex items-center gap-2 mb-3">
              <CheckCircle2 className="h-5 w-5 text-green-500" />
              <span className="font-medium text-green-600 dark:text-green-400">Good Recording</span>
            </div>
            <ul className="space-y-2 text-sm">
              <li className="flex items-start gap-2">
                <CheckCircle2 className="h-4 w-4 text-green-500 mt-0.5 shrink-0" />
                <span>Well-lit room with even lighting</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="h-4 w-4 text-green-500 mt-0.5 shrink-0" />
                <span>Quiet environment with minimal background noise</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="h-4 w-4 text-green-500 mt-0.5 shrink-0" />
                <span>Device held steady, 30-50cm from chest</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="h-4 w-4 text-green-500 mt-0.5 shrink-0" />
                <span>Natural, relaxed breathing pattern</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="h-4 w-4 text-green-500 mt-0.5 shrink-0" />
                <span>Seated or lying position, stable posture</span>
              </li>
            </ul>
          </div>

          <div className="p-4 rounded-lg border border-red-500/20 bg-red-500/5">
            <div className="flex items-center gap-2 mb-3">
              <XCircle className="h-5 w-5 text-red-500" />
              <span className="font-medium text-red-600 dark:text-red-400">Poor Recording</span>
            </div>
            <ul className="space-y-2 text-sm">
              <li className="flex items-start gap-2">
                <XCircle className="h-4 w-4 text-red-500 mt-0.5 shrink-0" />
                <span>Dark room or harsh backlighting</span>
              </li>
              <li className="flex items-start gap-2">
                <XCircle className="h-4 w-4 text-red-500 mt-0.5 shrink-0" />
                <span>Loud TV, music, or conversations nearby</span>
              </li>
              <li className="flex items-start gap-2">
                <XCircle className="h-4 w-4 text-red-500 mt-0.5 shrink-0" />
                <span>Shaky hands or device movement</span>
              </li>
              <li className="flex items-start gap-2">
                <XCircle className="h-4 w-4 text-red-500 mt-0.5 shrink-0" />
                <span>Forced or irregular breathing</span>
              </li>
              <li className="flex items-start gap-2">
                <XCircle className="h-4 w-4 text-red-500 mt-0.5 shrink-0" />
                <span>Standing or moving during recording</span>
              </li>
            </ul>
          </div>
        </div>

        {/* Quick Tips */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <TipCard 
            icon={Smartphone} 
            title="Device Distance"
            description="30-50cm from chest"
          />
          <TipCard 
            icon={Sun} 
            title="Lighting"
            description="Even, natural light"
          />
          <TipCard 
            icon={Volume2} 
            title="Noise Level"
            description="Quiet environment"
          />
          <TipCard 
            icon={Timer} 
            title="Duration"
            description="15-30 seconds"
          />
        </div>

        {/* Breathing Instructions */}
        <div className="p-4 rounded-lg bg-muted/50">
          <div className="flex items-center gap-2 mb-3">
            <Wind className="h-5 w-5 text-primary" />
            <span className="font-medium">Breathing Guidance</span>
          </div>
          <ol className="space-y-2 text-sm list-decimal list-inside">
            <li>Find a comfortable seated or lying position</li>
            <li>Relax your shoulders and chest muscles</li>
            <li>Breathe naturally through your nose if possible</li>
            <li>Maintain a steady, even rhythm</li>
            <li>Avoid talking or moving during recording</li>
          </ol>
        </div>

        {/* Warning Note */}
        <div className="flex items-start gap-3 p-3 rounded-lg bg-yellow-500/10 border border-yellow-500/20">
          <AlertTriangle className="h-5 w-5 text-yellow-500 shrink-0 mt-0.5" />
          <div className="text-sm">
            <p className="font-medium text-yellow-600 dark:text-yellow-400">Important Note</p>
            <p className="text-muted-foreground mt-1">
              This tool is for wellness monitoring only and is not intended to diagnose, treat, or replace 
              professional medical advice. Consult a healthcare provider for respiratory concerns.
            </p>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

interface TipCardProps {
  icon: React.ElementType;
  title: string;
  description: string;
}

const TipCard: React.FC<TipCardProps> = ({ icon: Icon, title, description }) => (
  <div className="p-3 rounded-lg bg-muted/50 text-center">
    <Icon className="h-6 w-6 mx-auto mb-2 text-primary" />
    <p className="text-xs font-medium">{title}</p>
    <p className="text-xs text-muted-foreground">{description}</p>
  </div>
);
