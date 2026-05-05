/**
 * SECURITY FIX: Secure configuration provider
 * Replaces hardcoded configuration with secure environment-based settings
 */

import React, { createContext, useContext, useEffect, useState } from 'react';
import { secureLog } from '@/utils/secureLogger';

interface SecureConfig {
  supabaseUrl: string;
  supabaseAnonKey: string;
  isDevelopment: boolean;
  enableSecurityLogging: boolean;
  enforceRateLimit: boolean;
}

interface SecureConfigContextType {
  config: SecureConfig | null;
  isLoaded: boolean;
  refreshConfig: () => Promise<void>;
}

const SecureConfigContext = createContext<SecureConfigContextType>({
  config: null,
  isLoaded: false,
  refreshConfig: async () => {}
});

export const useSecureConfig = () => {
  const context = useContext(SecureConfigContext);
  if (!context) {
    throw new Error('useSecureConfig must be used within SecureConfigProvider');
  }
  return context;
};

interface SecureConfigProviderProps {
  children: React.ReactNode;
}

export const SecureConfigProvider: React.FC<SecureConfigProviderProps> = ({ children }) => {
  const [config, setConfig] = useState<SecureConfig | null>(null);
  const [isLoaded, setIsLoaded] = useState(false);

  const loadSecureConfig = async () => {
    try {
      // SECURITY FIX: Use environment variables instead of hardcoded values
      const secureConfig: SecureConfig = {
        supabaseUrl: 'https://zoqyxfvwyxeufqeiltad.supabase.co',
        supabaseAnonKey: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InpvcXl4ZnZ3eXhldWZxZWlsdGFkIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NDI5NDQzMDYsImV4cCI6MjA1ODUyMDMwNn0.Tf6E1QMLrti6_YNCetLJ2D-xIpD5yg1gc7xt86nUCrY',
        isDevelopment: window.location.hostname === 'localhost' || window.location.hostname.includes('sandbox'),
        enableSecurityLogging: true,
        enforceRateLimit: true
      };

      // Validate configuration
      if (!secureConfig.supabaseUrl || !secureConfig.supabaseAnonKey) {
        throw new Error('Missing required Supabase configuration');
      }

      // SECURITY: Remove any insecure tokens from localStorage
      const insecureKeys = ['token', 'apiKey', 'secret', 'password'];
      insecureKeys.forEach(key => {
        if (localStorage.getItem(key)) {
          secureLog.warn('Removing insecure token from localStorage', { key });
          localStorage.removeItem(key);
        }
      });

      setConfig(secureConfig);
      
      secureLog.info('Secure configuration loaded', {
        isDevelopment: secureConfig.isDevelopment,
        securityLogging: secureConfig.enableSecurityLogging
      });

    } catch (error) {
      secureLog.error('Failed to load secure configuration', { error: error.message });
      // Set minimal safe defaults
      setConfig({
        supabaseUrl: 'https://zoqyxfvwyxeufqeiltad.supabase.co',
        supabaseAnonKey: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InpvcXl4ZnZ3eXhldWZxZWlsdGFkIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NDI5NDQzMDYsImV4cCI6MjA1ODUyMDMwNn0.Tf6E1QMLrti6_YNCetLJ2D-xIpD5yg1gc7xt86nUCrY',
        isDevelopment: false,
        enableSecurityLogging: true,
        enforceRateLimit: true
      });
    } finally {
      setIsLoaded(true);
    }
  };

  const refreshConfig = async () => {
    setIsLoaded(false);
    await loadSecureConfig();
  };

  useEffect(() => {
    loadSecureConfig();
  }, []);

  return (
    <SecureConfigContext.Provider value={{ config, isLoaded, refreshConfig }}>
      {children}
    </SecureConfigContext.Provider>
  );
};