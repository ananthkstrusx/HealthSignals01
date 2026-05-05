
import React from 'react';

interface ResponsiveScanInterfaceProps {
  isScanning: boolean;
  children?: React.ReactNode;
}

const ResponsiveScanInterface: React.FC<ResponsiveScanInterfaceProps> = ({
  isScanning,
  children
}) => {
  // Always render children directly - the FaceDetectionScanner handles its own layout
  return <>{children}</>;
};

export default ResponsiveScanInterface;
