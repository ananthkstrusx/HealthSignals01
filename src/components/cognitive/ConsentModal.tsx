
import React, { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Shield, FileText, Clock, Database } from 'lucide-react';

interface ConsentModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConsent: (consentData: any) => void;
  language: string;
}

export const ConsentModal: React.FC<ConsentModalProps> = ({
  isOpen,
  onClose,
  onConsent,
  language
}) => {
  const [consents, setConsents] = useState({
    dataCollection: false,
    audioRecording: false,
    videoRecording: false,
    gazeTracking: false,
    aiAnalysis: false,
    dataRetention: false,
  });

  const [retentionPreference, setRetentionPreference] = useState('delete_after_analysis');

  const handleConsentChange = (key: string, checked: boolean) => {
    setConsents(prev => ({ ...prev, [key]: checked }));
  };

  const allConsentsGiven = Object.values(consents).every(Boolean);

  const handleSubmit = () => {
    if (allConsentsGiven) {
      onConsent({
        consents,
        retentionPreference,
        timestamp: new Date().toISOString(),
        language,
      });
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl max-h-[80vh]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Shield className="h-5 w-5 text-blue-500" />
            Informed Consent - Cognitive Assessment
          </DialogTitle>
        </DialogHeader>
        
        <ScrollArea className="max-h-[60vh] pr-4">
          <div className="space-y-6">
            <div className="bg-blue-50 p-4 rounded-lg">
              <h3 className="font-semibold mb-2">Study Purpose</h3>
              <p className="text-sm text-gray-700">
                This cognitive assessment uses AI to analyze your responses across multiple modalities 
                (audio, video, eye tracking) to evaluate cognitive function and provide personalized insights.
              </p>
            </div>

            <div className="space-y-4">
              <h3 className="font-semibold flex items-center gap-2">
                <FileText className="h-4 w-4" />
                Data Collection Consent
              </h3>
              
              <div className="space-y-3">
                <div className="flex items-start space-x-3">
                  <Checkbox
                    id="dataCollection"
                    checked={consents.dataCollection}
                    onCheckedChange={(checked) => handleConsentChange('dataCollection', checked as boolean)}
                  />
                  <label htmlFor="dataCollection" className="text-sm">
                    I consent to the collection of my response data for cognitive assessment purposes
                  </label>
                </div>

                <div className="flex items-start space-x-3">
                  <Checkbox
                    id="audioRecording"
                    checked={consents.audioRecording}
                    onCheckedChange={(checked) => handleConsentChange('audioRecording', checked as boolean)}
                  />
                  <label htmlFor="audioRecording" className="text-sm">
                    I consent to audio recordings being captured and analyzed
                  </label>
                </div>

                <div className="flex items-start space-x-3">
                  <Checkbox
                    id="videoRecording"
                    checked={consents.videoRecording}
                    onCheckedChange={(checked) => handleConsentChange('videoRecording', checked as boolean)}
                  />
                  <label htmlFor="videoRecording" className="text-sm">
                    I consent to video recordings being captured and analyzed
                  </label>
                </div>

                <div className="flex items-start space-x-3">
                  <Checkbox
                    id="gazeTracking"
                    checked={consents.gazeTracking}
                    onCheckedChange={(checked) => handleConsentChange('gazeTracking', checked as boolean)}
                  />
                  <label htmlFor="gazeTracking" className="text-sm">
                    I consent to eye gaze tracking data being collected and analyzed
                  </label>
                </div>

                <div className="flex items-start space-x-3">
                  <Checkbox
                    id="aiAnalysis"
                    checked={consents.aiAnalysis}
                    onCheckedChange={(checked) => handleConsentChange('aiAnalysis', checked as boolean)}
                  />
                  <label htmlFor="aiAnalysis" className="text-sm">
                    I consent to AI analysis of my multimodal data for cognitive assessment
                  </label>
                </div>

                <div className="flex items-start space-x-3">
                  <Checkbox
                    id="dataRetention"
                    checked={consents.dataRetention}
                    onCheckedChange={(checked) => handleConsentChange('dataRetention', checked as boolean)}
                  />
                  <label htmlFor="dataRetention" className="text-sm">
                    I understand the data retention policy and agree to the selected retention preference
                  </label>
                </div>
              </div>
            </div>

            <div className="space-y-3">
              <h3 className="font-semibold flex items-center gap-2">
                <Database className="h-4 w-4" />
                Data Retention Preference
              </h3>
              
              <div className="space-y-2">
                <label className="flex items-center space-x-2">
                  <input
                    type="radio"
                    name="retention"
                    value="delete_after_analysis"
                    checked={retentionPreference === 'delete_after_analysis'}
                    onChange={(e) => setRetentionPreference(e.target.value)}
                  />
                  <span className="text-sm">Delete my data after analysis completion</span>
                </label>
                
                <label className="flex items-center space-x-2">
                  <input
                    type="radio"
                    name="retention"
                    value="retain_for_research"
                    checked={retentionPreference === 'retain_for_research'}
                    onChange={(e) => setRetentionPreference(e.target.value)}
                  />
                  <span className="text-sm">Retain anonymized data for research purposes (1 year)</span>
                </label>
                
                <label className="flex items-center space-x-2">
                  <input
                    type="radio"
                    name="retention"
                    value="retain_indefinitely"
                    checked={retentionPreference === 'retain_indefinitely'}
                    onChange={(e) => setRetentionPreference(e.target.value)}
                  />
                  <span className="text-sm">Retain data indefinitely for longitudinal studies</span>
                </label>
              </div>
            </div>

            <div className="bg-amber-50 p-4 rounded-lg">
              <h3 className="font-semibold mb-2 flex items-center gap-2">
                <Clock className="h-4 w-4" />
                Your Rights
              </h3>
              <ul className="text-sm space-y-1">
                <li>• You can withdraw consent at any time</li>
                <li>• You can request data deletion</li>
                <li>• You can access your data</li>
                <li>• You can correct inaccurate data</li>
              </ul>
            </div>
          </div>
        </ScrollArea>

        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button 
            onClick={handleSubmit}
            disabled={!allConsentsGiven}
            className="bg-blue-600 hover:bg-blue-700"
          >
            I Consent & Continue
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
