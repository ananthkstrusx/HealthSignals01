import React from 'react';
import { Fingerprint, Scan, Lock, ScanFace } from 'lucide-react';

interface BiometricIconProps {
  platform: 'windows' | 'mac' | 'ios' | 'android' | 'generic';
  className?: string;
  variant?: 'default' | 'faceid';
}

export const BiometricIcon: React.FC<BiometricIconProps> = ({ 
  platform, 
  className = "h-5 w-5",
  variant = 'default'
}) => {
  // For Face ID style icon (like Chase app)
  if (variant === 'faceid' || platform === 'ios') {
    return (
      <svg 
        viewBox="0 0 24 24" 
        fill="none" 
        stroke="currentColor" 
        strokeWidth="1.5" 
        strokeLinecap="round" 
        strokeLinejoin="round"
        className={className}
      >
        {/* Face ID frame corners */}
        <path d="M7 3H5a2 2 0 0 0-2 2v2" />
        <path d="M17 3h2a2 2 0 0 1 2 2v2" />
        <path d="M7 21H5a2 2 0 0 1-2-2v-2" />
        <path d="M17 21h2a2 2 0 0 0 2-2v-2" />
        {/* Face elements */}
        <circle cx="9" cy="10" r="0.5" fill="currentColor" />
        <circle cx="15" cy="10" r="0.5" fill="currentColor" />
        <path d="M12 8v5" />
        <path d="M9 15c.5 1 1.5 2 3 2s2.5-1 3-2" />
      </svg>
    );
  }

  switch (platform) {
    case 'windows':
      // Windows Hello uses a combination of face/fingerprint/iris
      return (
        <div className={`relative ${className}`}>
          <ScanFace className="w-full h-full" />
        </div>
      );
    case 'mac':
      // Touch ID icon for Mac
      return <Fingerprint className={className} />;
    case 'android':
      // Fingerprint icon for Android
      return <Fingerprint className={className} />;
    default:
      return <Scan className={className} />;
  }
};

// Password/Lock icon for Chase-style dual login
export const PasswordIcon: React.FC<{ className?: string }> = ({ className = "h-5 w-5" }) => {
  return (
    <svg 
      viewBox="0 0 24 24" 
      fill="none" 
      stroke="currentColor" 
      strokeWidth="1.5" 
      strokeLinecap="round" 
      strokeLinejoin="round"
      className={className}
    >
      {/* Lock body */}
      <rect x="5" y="11" width="14" height="10" rx="2" />
      {/* Lock shackle */}
      <path d="M8 11V7a4 4 0 1 1 8 0v4" />
      {/* Keyhole */}
      <circle cx="12" cy="16" r="1.5" fill="currentColor" />
    </svg>
  );
};

export const getBiometricPlatform = (): 'windows' | 'mac' | 'ios' | 'android' | 'generic' => {
  const userAgent = navigator.userAgent.toLowerCase();
  
  if (userAgent.includes('windows')) {
    return 'windows';
  } else if (userAgent.includes('mac') && !userAgent.includes('iphone') && !userAgent.includes('ipad')) {
    return 'mac';
  } else if (userAgent.includes('iphone') || userAgent.includes('ipad')) {
    return 'ios';
  } else if (userAgent.includes('android')) {
    return 'android';
  }
  
  return 'generic';
};
