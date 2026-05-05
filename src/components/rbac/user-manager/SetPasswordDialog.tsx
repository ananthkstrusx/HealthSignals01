
import React, { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { Eye, EyeOff, Key, Shuffle, RefreshCw, Copy } from 'lucide-react';
import { Checkbox } from '@/components/ui/checkbox';
import { PasswordStrengthIndicator } from './PasswordStrengthIndicator';

interface SetPasswordDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  userId: string;
  userEmail: string;
  isNewUser?: boolean;
  mandatory?: boolean;
  onPasswordSet?: () => void;
}

export const SetPasswordDialog: React.FC<SetPasswordDialogProps> = ({
  open,
  onOpenChange,
  userId,
  userEmail,
  isNewUser = false,
  mandatory = false,
  onPasswordSet
}) => {
  const { toast } = useToast();
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [requirePasswordChange, setRequirePasswordChange] = useState(isNewUser);

  const generateSecurePassword = () => {
    // Enhanced password generation with special characters, numbers, and mixed case
    const lowercase = 'abcdefghijklmnopqrstuvwxyz';
    const uppercase = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
    const numbers = '0123456789';
    const symbols = '!@#$%^&*()_+-=[]{}|;:,.<>?';
    
    let result = '';
    
    // Ensure at least one character from each category
    result += lowercase.charAt(Math.floor(Math.random() * lowercase.length));
    result += uppercase.charAt(Math.floor(Math.random() * uppercase.length));
    result += numbers.charAt(Math.floor(Math.random() * numbers.length));
    result += symbols.charAt(Math.floor(Math.random() * symbols.length));
    
    // Fill the rest randomly from all categories
    const allChars = lowercase + uppercase + numbers + symbols;
    for (let i = 4; i < 16; i++) {
      result += allChars.charAt(Math.floor(Math.random() * allChars.length));
    }
    
    // Shuffle the password to avoid predictable patterns
    const shuffled = result.split('').sort(() => Math.random() - 0.5).join('');
    
    setPassword(shuffled);
    setConfirmPassword(shuffled);
    setShowPassword(true);
    setRequirePasswordChange(true); // Auto-generated passwords should always require change
    
    toast({
      title: 'Secure Password Generated',
      description: 'A secure 16-character password has been generated. The user will be required to change it on first login.',
    });
  };

  const copyPasswordToClipboard = async () => {
    if (password) {
      try {
        await navigator.clipboard.writeText(password);
        toast({
          title: 'Password Copied',
          description: 'Password has been copied to clipboard.',
        });
      } catch (error) {
        toast({
          title: 'Copy Failed',
          description: 'Could not copy password to clipboard.',
          variant: 'destructive'
        });
      }
    }
  };

  const handleSetPassword = async () => {
    if (!password || password.length < 8) {
      toast({
        title: 'Invalid Password',
        description: 'Password must be at least 8 characters long and contain: one lowercase letter, one uppercase letter, one number, and one special character.',
        variant: 'destructive'
      });
      return;
    }

    if (password !== confirmPassword) {
      toast({
        title: 'Password Mismatch',
        description: 'Passwords do not match.',
        variant: 'destructive'
      });
      return;
    }

    setLoading(true);
    
    try {
      // Update user password via edge function
      const { data, error } = await supabase.functions.invoke('update_user_password', {
        body: {
          userId,
          password,
          requirePasswordChange
        }
      });

      // Check for error in response data first (handles 400 responses with error details)
      if (data?.error || data?.success === false) {
        const errorMessage = data.error || 'Failed to set password';
        const errorCode = data.code;
        
        // Show specific error message for password reuse
        if (errorCode === 'password_reused') {
          toast({
            title: 'Password Already Used',
            description: 'This password has been used recently. Please choose a different password for better security.',
            variant: 'destructive'
          });
        } else if (errorCode === 'weak_password') {
          toast({
            title: 'Weak Password',
            description: errorMessage,
            variant: 'destructive'
          });
        } else {
          toast({
            title: 'Password Validation Error',
            description: errorMessage,
            variant: 'destructive'
          });
        }
        setLoading(false);
        return;
      }

      // Check for HTTP-level errors
      if (error) {
        throw error;
      }

      toast({
        title: 'Password Set Successfully',
        description: `Password has been set for ${userEmail}. ${requirePasswordChange ? 'User will be required to change it on first login.' : ''}`,
      });

      // Call onPasswordSet callback if provided
      if (onPasswordSet) {
        onPasswordSet();
      }

      onOpenChange(false);
      setPassword('');
      setConfirmPassword('');
      setShowPassword(false);
    } catch (error: any) {
      console.error('Error setting password:', error);
      toast({
        title: 'Error',
        description: error.message || 'Failed to set password.',
        variant: 'destructive'
      });
    } finally {
      setLoading(false);
    }
  };

  const handleClose = () => {
    // Prevent closing if mandatory and user tries to dismiss
    if (mandatory) {
      toast({
        title: 'Password Required',
        description: 'You must set a password for this new user before continuing.',
        variant: 'destructive'
      });
      return;
    }
    
    onOpenChange(false);
    setPassword('');
    setConfirmPassword('');
    setShowPassword(false);
    setRequirePasswordChange(isNewUser);
  };

  return (
    <Dialog open={open} onOpenChange={(newOpen) => {
      if (!newOpen) {
        handleClose();
      }
    }}>
      <DialogContent 
        className="sm:max-w-md"
        onPointerDownOutside={(e) => mandatory && e.preventDefault()}
        onEscapeKeyDown={(e) => mandatory && e.preventDefault()}
      >
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Key className="h-5 w-5" />
            {isNewUser ? 'Set Initial Password' : 'Manage Password'} for {userEmail}
          </DialogTitle>
          <DialogDescription>
            {isNewUser 
              ? 'Set a secure password for the new user account. You can generate a secure password or create your own.'
              : 'Update the password for this user account. Choose whether to require a password change on next login.'
            }
            <br />
            <span className="text-xs text-muted-foreground mt-2 block">
              Password must contain: lowercase, uppercase, number, and special character.
            </span>
          </DialogDescription>
        </DialogHeader>
        
        {mandatory && (
          <div className="bg-amber-50 border border-amber-200 rounded-md p-3">
            <p className="text-sm text-amber-800 font-medium">
              ⚠️ Password Required: You must set a password for this user to enable their login.
            </p>
          </div>
        )}
        
        <div className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="password">New Password</Label>
            <div className="relative">
              <Input
                id="password"
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter new password"
                className="pr-20"
              />
              <div className="absolute right-0 top-0 h-full flex items-center space-x-1 pr-2">
                {password && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="h-8 w-8 p-0"
                    onClick={copyPasswordToClipboard}
                  >
                    <Copy className="h-4 w-4" />
                  </Button>
                )}
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="h-8 w-8 p-0"
                  onClick={() => setShowPassword(!showPassword)}
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </Button>
              </div>
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="confirmPassword">Confirm Password</Label>
            <Input
              id="confirmPassword"
              type={showPassword ? 'text' : 'password'}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Confirm new password"
            />
          </div>

          {/* Password Strength Indicator */}
          <PasswordStrengthIndicator password={password} />

          <div className="flex items-center space-x-2">
            <Checkbox
              id="requireChange"
              checked={requirePasswordChange}
              onCheckedChange={(checked) => setRequirePasswordChange(checked as boolean)}
            />
            <Label htmlFor="requireChange" className="text-sm">
              Require password change on first login
            </Label>
          </div>

          <div className="flex gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={generateSecurePassword}
              className="flex-1 flex items-center gap-2"
            >
              <Shuffle className="h-4 w-4" />
              Generate Secure Password
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                setPassword('');
                setConfirmPassword('');
                setShowPassword(false);
              }}
              className="flex items-center gap-2"
            >
              <RefreshCw className="h-4 w-4" />
              Clear
            </Button>
          </div>

          {password && (
            <div className="p-3 bg-blue-50 border border-blue-200 rounded-md">
              <p className="text-sm text-blue-800">
                <strong>Important:</strong> Save this password securely. 
                {requirePasswordChange && ' The user will need to change it on their first login.'}
              </p>
            </div>
          )}

          <div className="flex gap-3 pt-4">
            <Button
              onClick={handleSetPassword}
              disabled={loading || !password || !confirmPassword}
              className="flex-1"
            >
              {loading ? 'Setting...' : 'Set Password'}
            </Button>
            {!mandatory && (
              <Button
                variant="outline"
                onClick={handleClose}
                className="flex-1"
              >
                Cancel
              </Button>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};
