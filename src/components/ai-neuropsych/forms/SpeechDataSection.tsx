
import React from 'react';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Mic } from 'lucide-react';

interface SpeechDataSectionProps {
  speechNegativeWords: number;
  speechTotalWords: number;
  speechRate: number;
  speechSampleDuration: number;
  speechNotes: string;
  onNumberChange: (field: string, value: string) => void;
  onTextChange: (field: string, value: string) => void;
}

const SpeechDataSection: React.FC<SpeechDataSectionProps> = ({
  speechNegativeWords,
  speechTotalWords,
  speechRate,
  speechSampleDuration,
  speechNotes,
  onNumberChange,
  onTextChange
}) => {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Mic className="h-5 w-5 text-green-600" />
          Speech Analysis Data
          <Badge variant="outline">Audio Recording</Badge>
        </CardTitle>
        <p className="text-sm text-muted-foreground">
          Speech patterns can indicate emotional state and cognitive function. Analyze a 2-5 minute speech sample.
        </p>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
          <div className="space-y-4">
            <div>
              <Label htmlFor="speech_negative_words">Negative Words Count</Label>
              <p className="text-xs text-muted-foreground mb-2">Count of words with negative sentiment (sad, anxious, worried, etc.)</p>
              <Input
                id="speech_negative_words"
                type="number"
                value={speechNegativeWords}
                onChange={(e) => onNumberChange('speech_negative_words', e.target.value)}
                placeholder="0"
              />
            </div>

            <div>
              <Label htmlFor="speech_total_words">Total Words</Label>
              <p className="text-xs text-muted-foreground mb-2">Total word count in the speech sample</p>
              <Input
                id="speech_total_words"
                type="number"
                value={speechTotalWords}
                onChange={(e) => onNumberChange('speech_total_words', e.target.value)}
                placeholder="0"
              />
            </div>
          </div>

          <div className="space-y-4">
            <div>
              <Label htmlFor="speech_rate">Speech Rate (words/min)</Label>
              <p className="text-xs text-muted-foreground mb-2">Average speaking rate - normal range is 125-150 words/min</p>
              <Input
                id="speech_rate"
                type="number"
                step="0.1"
                value={speechRate}
                onChange={(e) => onNumberChange('speech_rate', e.target.value)}
                placeholder="0.0"
              />
            </div>

            <div>
              <Label htmlFor="speech_sample_duration">Sample Duration (seconds)</Label>
              <p className="text-xs text-muted-foreground mb-2">Length of the speech recording analyzed</p>
              <Input
                id="speech_sample_duration"
                type="number"
                step="0.1"
                value={speechSampleDuration}
                onChange={(e) => onNumberChange('speech_sample_duration', e.target.value)}
                placeholder="0.0"
              />
            </div>
          </div>
        </div>

        <div>
          <Label htmlFor="speech_notes">Speech Analysis Notes</Label>
          <Textarea
            id="speech_notes"
            value={speechNotes}
            onChange={(e) => onTextChange('speech_notes', e.target.value)}
            placeholder="Observations about speech patterns, clarity, emotional tone, hesitations..."
            className="mt-1"
          />
        </div>
      </CardContent>
    </Card>
  );
};

export default SpeechDataSection;
