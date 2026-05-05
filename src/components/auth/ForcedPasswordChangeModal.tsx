import React, { useState } from 'react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { Lock, Eye, EyeOff, CheckCircle, XCircle, AlertTriangle } from 'lucide-react';
import { Progress } from '@/components/ui/progress';
import { secureLog } from '@/utils/secureLogger';

interface ForcedPasswordChangeModalProps {
  isOpen: boolean;
  userEmail: string;
  canDismiss?: boolean;
  onDismiss?: () => void;
}

interface PasswordStrength {
  score: number;
  label: string;
  color: string;
}

const ForcedPasswordChangeModal: React.FC<ForcedPasswordChangeModalProps> = ({ 
  isOpen, 
  userEmail,
  canDismiss = false,
  onDismiss
}) => {
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Calculate password strength
  const calculatePasswordStrength = (password: string): PasswordStrength => {
    if (!password) return { score: 0, label: 'No password', color: 'bg-muted' };
    
    let score = 0;
    
    if (password.length >= 8) score += 25;
    if (password.length >= 12) score += 10;
    if (/[a-z]/.test(password)) score += 20;
    if (/[A-Z]/.test(password)) score += 20;
    if (/\d/.test(password)) score += 15;
    if (/[!@#$%^&*(),.?":{}|<>]/.test(password)) score += 10;
    
    let label = 'Weak';
    let color = 'bg-destructive';
    
    if (score >= 80) {
      label = 'Strong';
      color = 'bg-green-500';
    } else if (score >= 60) {
      label = 'Good';
      color = 'bg-yellow-500';
    } else if (score >= 40) {
      label = 'Fair';
      color = 'bg-orange-500';
    }
    
    return { score, label, color };
  };

  const passwordStrength = calculatePasswordStrength(newPassword);

  // Validate password requirements
  const validatePassword = (password: string) => {
    const requirements = [
      { test: password.length >= 8, message: 'At least 8 characters' },
      { test: /[a-z]/.test(password), message: 'One lowercase letter' },
      { test: /[A-Z]/.test(password), message: 'One uppercase letter' },
      { test: /\d/.test(password), message: 'One number' },
      { test: /[!@#$%^&*(),.?":{}|<>]/.test(password), message: 'One special character' }
    ];
    
    return requirements;
  };

  const passwordRequirements = validatePassword(newPassword);
  const isPasswordValid = passwordRequirements.every(req => req.test);

  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    
    if (!newPassword || !confirmPassword) {
      setError('All fields are required');
      return;
    }
    
    if (!isPasswordValid) {
      setError('Password does not meet security requirements');
      return;
    }
    
    if (newPassword !== confirmPassword) {
      setError('Passwords do not match');
      return;
    }
    
    setLoading(true);
    
    try {
      // Update password
      const { error: updateError } = await supabase.auth.updateUser({
        password: newPassword,
      });
      
      if (updateError) throw updateError;
      
      // Clear the requirePasswordChange flag
      await supabase.auth.updateUser({
        data: { requirePasswordChange: false }
      });
      
      toast.success('Password updated successfully. You can now use the application.');
      
      // Reload the page to refresh the auth state
      window.location.reload();
      
    } catch (err: any) {
      secureLog.error('Password change error', err);
      setError(err.message || 'Failed to update password');
      toast.error(err.message || 'Failed to update password');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => {
      if (!open && canDismiss && onDismiss) {
        onDismiss();
      }
    }}>
      <DialogContent 
        className="sm:max-w-[500px]" 
        onInteractOutside={(e) => {
          if (!canDismiss) {
            e.preventDefault();
          }
        }}
      >
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <AlertTriangle className="h-5 w-5 text-yellow-500" />
            Password Change Required
          </DialogTitle>
          <DialogDescription>
            Your administrator requires you to change your password before you can continue.
            {canDismiss && (
              <span className="block mt-2 text-xs text-muted-foreground">
                As a super user, you can dismiss this on organization pages, but we recommend changing your password soon.
              </span>
            )}
          </DialogDescription>
        </DialogHeader>
        
        <form onSubmit={handlePasswordChange} className="space-y-4">
          {error && (
            <Alert variant="destructive">
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}
          
          <Alert>
            <Lock className="h-4 w-4" />
            <AlertDescription>
              Please create a strong password to secure your account.
            </AlertDescription>
          </Alert>
          
          {/* New Password */}
          <div className="space-y-2">
            <Label htmlFor="new-password-forced">New Password</Label>
            <div className="relative">
              <Input
                id="new-password-forced"
                type={showNewPassword ? 'text' : 'password'}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Enter new password"
                disabled={loading}
                autoFocus
              />
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="absolute right-0 top-0 h-full px-3 hover:bg-transparent"
                onClick={() => setShowNewPassword(!showNewPassword)}
              >
                {showNewPassword ? (
                  <EyeOff className="h-4 w-4" />
                ) : (
                  <Eye className="h-4 w-4" />
                )}
              </Button>
            </div>
            
            {/* Password Strength Indicator */}
            {newPassword && (
              <div className="space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Password Strength:</span>
                  <span className={passwordStrength.score >= 80 ? 'text-green-500' : 
                                  passwordStrength.score >= 60 ? 'text-yellow-500' : 
                                  'text-destructive'}>
                    {passwordStrength.label}
                  </span>
                </div>
                <Progress value={passwordStrength.score} className="h-2" />
              </div>
            )}
            
            {/* Password Requirements */}
            <div className="space-y-1 text-sm">
              {passwordRequirements.map((req, index) => (
                <div key={index} className="flex items-center gap-2">
                  {req.test ? (
                    <CheckCircle className="h-3 w-3 text-green-500" />
                  ) : (
                    <XCircle className="h-3 w-3 text-muted-foreground" />
                  )}
                  <span className={req.test ? 'text-green-500' : 'text-muted-foreground'}>
                    {req.message}
                  </span>
                </div>
              ))}
            </div>
          </div>
          
          {/* Confirm Password */}
          <div className="space-y-2">
            <Label htmlFor="confirm-password-forced">Confirm New Password</Label>
            <div className="relative">
              <Input
                id="confirm-password-forced"
                type={showConfirmPassword ? 'text' : 'password'}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Confirm new password"
                disabled={loading}
              />
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="absolute right-0 top-0 h-full px-3 hover:bg-transparent"
                onClick={() => setShowConfirmPassword(!showConfirmPassword)}
              >
                {showConfirmPassword ? (
                  <EyeOff className="h-4 w-4" />
                ) : (
                  <Eye className="h-4 w-4" />
                )}
              </Button>
            </div>
            {confirmPassword && newPassword !== confirmPassword && (
              <p className="text-sm text-destructive">Passwords do not match</p>
            )}
          </div>
          
          <Button 
            type="submit" 
            disabled={loading || !isPasswordValid || newPassword !== confirmPassword}
            className="w-full"
          >
            {loading ? 'Updating Password...' : 'Update Password and Continue'}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
};

export default ForcedPasswordChangeModal;
