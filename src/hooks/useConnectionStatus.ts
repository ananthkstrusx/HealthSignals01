
import { useState, useEffect } from 'react';

export interface ConnectionStatus {
  isOnline: boolean;
  isSlowConnection: boolean;
  connectionType: string;
  lastOnline: Date | null;
}

export const useConnectionStatus = () => {
  const [connectionStatus, setConnectionStatus] = useState<ConnectionStatus>({
    isOnline: navigator.onLine,
    isSlowConnection: false,
    connectionType: 'unknown',
    lastOnline: navigator.onLine ? new Date() : null,
  });

  useEffect(() => {
    const handleOnline = () => {
      console.log('Connection restored');
      setConnectionStatus(prev => ({
        ...prev,
        isOnline: true,
        lastOnline: new Date(),
      }));
    };

    const handleOffline = () => {
      console.log('Connection lost');
      setConnectionStatus(prev => ({
        ...prev,
        isOnline: false,
      }));
    };

    const checkConnectionQuality = async () => {
      if (!navigator.onLine) return;

      try {
        const startTime = Date.now();
        const response = await fetch('/favicon.ico', { 
          method: 'HEAD',
          cache: 'no-cache',
        });
        const endTime = Date.now();
        const responseTime = endTime - startTime;
        
        setConnectionStatus(prev => ({
          ...prev,
          isSlowConnection: responseTime > 2000, // Slow if > 2 seconds
        }));
      } catch (error) {
        console.log('Connection quality check failed:', error);
        setConnectionStatus(prev => ({
          ...prev,
          isSlowConnection: true,
        }));
      }
    };

    // Detect connection type if available
    const updateConnectionType = () => {
      const connection = (navigator as any).connection || 
                       (navigator as any).mozConnection || 
                       (navigator as any).webkitConnection;
      
      if (connection) {
        setConnectionStatus(prev => ({
          ...prev,
          connectionType: connection.effectiveType || connection.type || 'unknown',
        }));
      }
    };

    // Event listeners
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    // Connection API listeners (if available)
    const connection = (navigator as any).connection;
    if (connection) {
      connection.addEventListener('change', updateConnectionType);
    }

    // Initial checks
    updateConnectionType();
    checkConnectionQuality();

    // Periodic connection quality checks
    const qualityCheckInterval = setInterval(checkConnectionQuality, 30000); // Every 30 seconds

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
      
      if (connection) {
        connection.removeEventListener('change', updateConnectionType);
      }
      
      clearInterval(qualityCheckInterval);
    };
  }, []);

  return connectionStatus;
};
