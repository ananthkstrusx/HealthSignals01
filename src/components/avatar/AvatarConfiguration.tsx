import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Upload, User, UserCircle, Save } from 'lucide-react';
import { toast } from 'sonner';

interface AvatarConfigurationProps {
  onConfigured: () => void;
}

export const AvatarConfiguration: React.FC<AvatarConfigurationProps> = ({ onConfigured }) => {
  const [avatarType, setAvatarType] = useState<'patient' | 'physician'>('physician');
  const [avatarGender, setAvatarGender] = useState<'man' | 'woman'>('woman');
  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [voiceTone, setVoiceTone] = useState('warm');
  const [language, setLanguage] = useState('en');

  const handleVideoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.type.startsWith('video/')) {
        setVideoFile(file);
        toast.success('Video uploaded successfully');
      } else {
        toast.error('Please upload a valid video file');
      }
    }
  };

  const handleSaveConfiguration = () => {
    if (!videoFile) {
      toast.error('Please upload an avatar video');
      return;
    }

    // Create blob URL from the video file
    const videoBlobUrl = URL.createObjectURL(videoFile);

    // Store configuration in localStorage
    const config = {
      avatarType,
      avatarGender,
      videoFileName: videoFile.name,
      videoBlobUrl,
      voiceTone,
      language,
      configured: true
    };
    localStorage.setItem('avatarConfig', JSON.stringify(config));
    
    toast.success('Avatar configuration saved');
    onConfigured();
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Avatar Type</CardTitle>
          <CardDescription>Choose who the avatar represents</CardDescription>
        </CardHeader>
        <CardContent>
          <RadioGroup value={avatarType} onValueChange={(val) => setAvatarType(val as 'patient' | 'physician')}>
            <div className="flex items-center space-x-2">
              <RadioGroupItem value="physician" id="physician" />
              <Label htmlFor="physician" className="flex items-center gap-2 cursor-pointer">
                <UserCircle className="h-4 w-4" />
                Physician/Expert Guide
              </Label>
            </div>
            <div className="flex items-center space-x-2">
              <RadioGroupItem value="patient" id="patient" />
              <Label htmlFor="patient" className="flex items-center gap-2 cursor-pointer">
                <User className="h-4 w-4" />
                Patient Self-Avatar
              </Label>
            </div>
            </RadioGroup>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Avatar Gender</CardTitle>
            <CardDescription>Select the gender of your avatar</CardDescription>
          </CardHeader>
          <CardContent>
            <RadioGroup value={avatarGender} onValueChange={(value: 'man' | 'woman') => setAvatarGender(value)}>
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="woman" id="woman" />
                <label htmlFor="woman" className="cursor-pointer">Woman</label>
              </div>
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="man" id="man" />
                <label htmlFor="man" className="cursor-pointer">Man</label>
              </div>
            </RadioGroup>
          </CardContent>
        </Card>

        <Card>
        <CardHeader>
          <CardTitle>Upload Avatar Video</CardTitle>
          <CardDescription>
            Upload a 10-20 second reference video for avatar generation
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="border-2 border-dashed rounded-lg p-8 text-center hover:border-primary/50 transition-colors">
            <Input
              type="file"
              accept="video/*"
              onChange={handleVideoUpload}
              className="hidden"
              id="video-upload"
            />
            <Label htmlFor="video-upload" className="cursor-pointer">
              <Upload className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
              <p className="text-sm font-medium">
                {videoFile ? videoFile.name : 'Click to upload video'}
              </p>
              <p className="text-xs text-muted-foreground mt-1">
                MP4, MOV, AVI (max 50MB)
              </p>
            </Label>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Voice & Language Settings</CardTitle>
          <CardDescription>Customize the avatar's communication style</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="voice-tone">Voice Tone</Label>
            <Select value={voiceTone} onValueChange={setVoiceTone}>
              <SelectTrigger id="voice-tone">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="warm">Warm & Empathetic</SelectItem>
                <SelectItem value="professional">Professional & Clinical</SelectItem>
                <SelectItem value="friendly">Friendly & Casual</SelectItem>
                <SelectItem value="reassuring">Calm & Reassuring</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="language">Language</Label>
            <Select value={language} onValueChange={setLanguage}>
              <SelectTrigger id="language">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="en">English</SelectItem>
                <SelectItem value="es">Spanish</SelectItem>
                <SelectItem value="fr">French</SelectItem>
                <SelectItem value="de">German</SelectItem>
                <SelectItem value="hi">Hindi</SelectItem>
                <SelectItem value="ar">Arabic</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      <Button onClick={handleSaveConfiguration} className="w-full gap-2">
        <Save className="h-4 w-4" />
        Save Configuration
      </Button>
    </div>
  );
};
