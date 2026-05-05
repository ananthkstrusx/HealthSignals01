import { useState } from 'react';
import { Phone, AlertTriangle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';

const EMERGENCY_NUMBERS: Record<string, { number: string; country: string }> = {
  'en-US': { number: '911', country: 'United States' },
  'en-GB': { number: '999', country: 'United Kingdom' },
  'en-MY': { number: '999', country: 'Malaysia' },
  'ms-MY': { number: '999', country: 'Malaysia' },
  'en-AU': { number: '000', country: 'Australia' },
  'en-IN': { number: '108', country: 'India' },
  'hi-IN': { number: '108', country: 'India' },
  'de-DE': { number: '112', country: 'Germany' },
  'fr-FR': { number: '112', country: 'France' },
  'es-ES': { number: '112', country: 'Spain' },
  'it-IT': { number: '112', country: 'Italy' },
  'ja-JP': { number: '119', country: 'Japan' },
  'zh-CN': { number: '120', country: 'China' },
  'ko-KR': { number: '119', country: 'South Korea' },
};

function getEmergencyInfo() {
  const locale = navigator.language || 'en-US';
  const exact = EMERGENCY_NUMBERS[locale];
  if (exact) return exact;
  
  // Try language-only match
  const lang = locale.split('-')[0];
  const partial = Object.entries(EMERGENCY_NUMBERS).find(([key]) => key.startsWith(lang));
  if (partial) return partial[1];
  
  // Default to 112 (international)
  return { number: '112', country: 'International' };
}

export function SeniorEmergencyButton() {
  const [open, setOpen] = useState(false);
  const emergency = getEmergencyInfo();

  const handleCall = () => {
    window.location.href = `tel:${emergency.number}`;
    setOpen(false);
  };

  return (
    <>
      <Button
        onClick={() => setOpen(true)}
        className="w-full h-16 text-xl font-bold bg-red-600 hover:bg-red-700 text-white rounded-xl shadow-lg"
      >
        <Phone className="h-6 w-6 mr-3" />
        🆘 Emergency SOS
      </Button>

      <AlertDialog open={open} onOpenChange={setOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2 text-red-600 text-xl">
              <AlertTriangle className="h-6 w-6" />
              Call Emergency Services?
            </AlertDialogTitle>
            <AlertDialogDescription className="text-lg">
              This will dial <strong>{emergency.number}</strong> ({emergency.country}).
              Only call in a real emergency.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="text-lg h-12">Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleCall}
              className="bg-red-600 hover:bg-red-700 text-white text-lg h-12"
            >
              <Phone className="h-5 w-5 mr-2" />
              Call {emergency.number}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
