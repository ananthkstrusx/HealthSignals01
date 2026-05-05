import React from 'react';
import { Loader2 } from 'lucide-react';
import { BiometricIcon, PasswordIcon, getBiometricPlatform } from './BiometricIcon';

interface ChaseStyleLoginOptionsProps {
  canUseBiometric: boolean;
  isSubmitting: boolean;
  biometricTypeName: string;
  onBiometricClick: () => void;
  onPasswordClick: () => void;
  showSetupMode?: boolean;
}

export const ChaseStyleLoginOptions: React.FC<ChaseStyleLoginOptionsProps> = ({
  canUseBiometric,
  isSubmitting,
  biometricTypeName,
  onBiometricClick,
  onPasswordClick,
  showSetupMode = false,
}) => {
  const platform = getBiometricPlatform();
  
  // Determine the label based on platform
  const getBiometricLabel = () => {
    if (platform === 'ios') return 'Face ID';
    if (platform === 'android') return 'Fingerprint';
    if (platform === 'windows') return 'Windows Hello';
    return biometricTypeName || 'Biometric';
  };

  return (
    <div className="flex items-center justify-center gap-8 py-8">
      {/* Biometric Option */}
      <div className="flex flex-col items-center gap-2">
        <button
          type="button"
          onClick={onBiometricClick}
          disabled={isSubmitting}
          className="w-20 h-20 rounded-full bg-white/20 hover:bg-white/30 
                     flex items-center justify-center transition-all duration-200
                     disabled:opacity-50 disabled:cursor-not-allowed
                     shadow-lg hover:shadow-xl border border-white/30
                     group"
          aria-label={canUseBiometric ? `Sign in with ${getBiometricLabel()}` : `Set up ${getBiometricLabel()}`}
        >
          {isSubmitting ? (
            <Loader2 className="h-10 w-10 text-white animate-spin" />
          ) : (
            <BiometricIcon 
              platform={platform} 
              variant="faceid"
              className="h-10 w-10 text-white group-hover:scale-110 transition-transform" 
            />
          )}
        </button>
        <span className="text-white text-sm font-medium">
          {canUseBiometric ? getBiometricLabel() : `Set up ${getBiometricLabel()}`}
        </span>
      </div>

      {/* Password Option */}
      <div className="flex flex-col items-center gap-2">
        <button
          type="button"
          onClick={onPasswordClick}
          disabled={isSubmitting}
          className="w-20 h-20 rounded-full bg-white 
                     flex items-center justify-center transition-all duration-200
                     disabled:opacity-50 disabled:cursor-not-allowed
                     shadow-lg hover:shadow-xl
                     group"
          aria-label="Sign in with Password"
        >
          <PasswordIcon className="h-10 w-10 text-united-blue group-hover:scale-110 transition-transform" />
        </button>
        <span className="text-white text-sm font-medium">Password</span>
      </div>
    </div>
  );
};
