import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Upload, Check, User, Video, Shield, AlertCircle } from 'lucide-react';
import { toast } from 'sonner';
import { useForecuraAvatar } from '@/hooks/useForecuraAvatar';
import { Checkbox } from '@/components/ui/checkbox';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Progress } from '@/components/ui/progress';

interface ForecuraAvatarEnrollmentProps {
  onEnrolled: (avatarId: string) => void;
}

export const ForecuraAvatarEnrollment: React.FC<ForecuraAvatarEnrollmentProps> = ({ onEnrolled }) => {
  const { isLoading, avatarProfile, enrollAvatar, loadAvatarProfile } = useForecuraAvatar();
  const [avatarType, setAvatarType] = useState<'physician' | 'patient'>('physician');
  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [displayName, setDisplayName] = useState('');
  const [consentSigned, setConsentSigned] = useState(false);
  const [videoPreview, setVideoPreview] = useState<string | null>(null);

  useEffect(() => {
    loadAvatarProfile().then((profile) => {
      if (profile) {
        onEnrolled(profile.avatar_id);
      }
    });
  }, [loadAvatarProfile, onEnrolled]);

  const handleVideoUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      const validTypes = ['video/mp4', 'video/webm', 'video/quicktime'];
      if (!validTypes.includes(file.type)) {
        toast.error('Please upload MP4, WebM, or MOV format');
        return;
      }
      
      if (file.size > 50 * 1024 * 1024) {
        toast.error('Video file too large (max 50MB)');
        return;
      }

      setVideoFile(file);
      
      // Create preview
      const url = URL.createObjectURL(file);
      setVideoPreview(url);
      
      toast.success('Video selected for enrollment');
    }
  };

  const handleEnrollAvatar = async () => {
    if (!videoFile) {
      toast.error('Please upload a reference video (15-30 seconds)');
      return;
    }

    if (!displayName.trim()) {
      toast.error('Please enter your display name');
      return;
    }

    if (!consentSigned) {
      toast.error('Please sign the consent agreement');
      return;
    }

    const profile = await enrollAvatar(videoFile, avatarType, displayName, consentSigned);
    if (profile) {
      onEnrolled(profile.avatar_id);
    }
  };

  // If already enrolled, show status
  if (avatarProfile) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Check className="h-5 w-5 text-green-500" />
            Avatar Enrolled
          </CardTitle>
          <CardDescription>
            Your Forecura Avatar is active and ready for biomarker presentations
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center gap-4">
            <div className="relative w-24 h-24 rounded-full overflow-hidden bg-muted">
              <img 
                src={avatarProfile.canonical_portrait_url} 
                alt={avatarProfile.display_name}
                className="w-full h-full object-cover"
              />
            </div>
            <div>
              <h3 className="font-semibold">{avatarProfile.display_name}</h3>
              <p className="text-sm text-muted-foreground capitalize">{avatarProfile.user_type}</p>
              <p className="text-xs text-muted-foreground">
                Enrolled {new Date(avatarProfile.enrollment_date).toLocaleDateString()}
              </p>
            </div>
          </div>
          
          <Alert>
            <Shield className="h-4 w-4" />
            <AlertDescription>
              Your avatar uses voice cloning and facial landmarks from your enrollment video.
              All data is encrypted and complies with HIPAA/GDPR standards.
            </AlertDescription>
          </Alert>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Video className="h-5 w-5" />
          Forecura Avatar Enrollment
        </CardTitle>
        <CardDescription>
          Create your personalized avatar for biomarker presentations (one-time setup)
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        <Alert>
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>
            Upload a 15-30 second video of yourself speaking clearly in a well-lit environment.
            This will be used to create a realistic avatar with your voice and appearance.
          </AlertDescription>
        </Alert>

        <div className="space-y-4">
          <div className="space-y-2">
            <Label>Avatar Type</Label>
            <RadioGroup value={avatarType} onValueChange={(v) => setAvatarType(v as 'physician' | 'patient')}>
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="physician" id="physician" />
                <Label htmlFor="physician" className="font-normal cursor-pointer">
                  Physician / Healthcare Provider
                </Label>
              </div>
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="patient" id="patient" />
                <Label htmlFor="patient" className="font-normal cursor-pointer">
                  Patient
                </Label>
              </div>
            </RadioGroup>
          </div>

          <div className="space-y-2">
            <Label htmlFor="displayName">Display Name</Label>
            <div className="flex gap-2">
              <User className="h-4 w-4 mt-3 text-muted-foreground" />
              <Input
                id="displayName"
                placeholder="e.g., Dr. Smith or John Doe"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="videoUpload">Reference Video (15-30s)</Label>
            <div className="border-2 border-dashed rounded-lg p-6 text-center">
              {videoPreview ? (
                <div className="space-y-2">
                  <video 
                    src={videoPreview} 
                    controls 
                    className="w-full max-h-48 rounded-lg"
                  />
                  <p className="text-sm text-muted-foreground">
                    {videoFile?.name} ({(videoFile!.size / (1024 * 1024)).toFixed(2)} MB)
                  </p>
                </div>
              ) : (
                <div className="space-y-2">
                  <Upload className="h-8 w-8 mx-auto text-muted-foreground" />
                  <p className="text-sm text-muted-foreground">
                    Upload MP4, WebM, or MOV (max 50MB)
                  </p>
                </div>
              )}
              <Input
                id="videoUpload"
                type="file"
                accept="video/mp4,video/webm,video/quicktime"
                onChange={handleVideoUpload}
                className="mt-2"
              />
            </div>
          </div>

          <div className="space-y-3 p-4 border rounded-lg">
            <h4 className="font-medium flex items-center gap-2">
              <Shield className="h-4 w-4" />
              Consent & Privacy
            </h4>
            <div className="flex items-start space-x-2">
              <Checkbox
                id="consent"
                checked={consentSigned}
                onCheckedChange={(checked) => setConsentSigned(checked as boolean)}
              />
              <Label htmlFor="consent" className="text-sm font-normal leading-relaxed cursor-pointer">
                I consent to the creation of a digital avatar using my facial features and voice.
                I understand this will be used solely for presenting my biomarker results and health data.
                My data will be encrypted, stored securely, and I can revoke this consent at any time.
              </Label>
            </div>
          </div>

          {isLoading && (
            <div className="space-y-2">
              <Progress value={66} />
              <p className="text-sm text-center text-muted-foreground">
                Processing video and extracting avatar features...
              </p>
            </div>
          )}

          <Button 
            onClick={handleEnrollAvatar} 
            disabled={!videoFile || !displayName || !consentSigned || isLoading}
            className="w-full"
          >
            <Check className="mr-2 h-4 w-4" />
            {isLoading ? 'Enrolling Avatar...' : 'Complete Enrollment'}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
};
