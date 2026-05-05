
import React from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import { AuthProvider, useAuth } from '@/contexts/auth/AuthProvider';
import { supabase } from '@/integrations/supabase/client';

// Mock Supabase client
jest.mock('@/integrations/supabase/client', () => ({
  supabase: {
    auth: {
      getSession: jest.fn(),
      onAuthStateChange: jest.fn().mockReturnValue({ 
        data: { 
          subscription: { 
            unsubscribe: jest.fn() 
          } 
        } 
      }),
    }
  }
}));

// Mock useUserPermissions hook
jest.mock('@/contexts/auth/useUserPermissions', () => ({
  useUserPermissions: () => ({
    userPermissions: [],
    fetchUserPermissions: jest.fn(),
    hasPermission: jest.fn().mockReturnValue(true),
    checkFeatureAccess: jest.fn().mockReturnValue(true),
    setUserPermissions: jest.fn(),
  })
}));

// Mock authService
jest.mock('@/contexts/auth/authService', () => ({
  authService: {
    signIn: jest.fn().mockResolvedValue(true),
    signOut: jest.fn().mockResolvedValue(undefined),
    updateUserProfileImage: jest.fn().mockResolvedValue(true),
  }
}));

// Test component using the auth context
const TestComponent = () => {
  const { isAuthenticated, user } = useAuth();
  return (
    <div>
      <div data-testid="auth-status">{isAuthenticated ? 'Authenticated' : 'Not authenticated'}</div>
      <div data-testid="user-id">{user?.id || 'No user'}</div>
    </div>
  );
};

describe('AuthProvider', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('should set authenticated state when session exists', async () => {
    // Mock session
    const mockSession = {
      user: { id: 'user-123', email: 'test@example.com', user_metadata: { role: 'patient' } }
    };
    
    // Mock getSession to return a session
    (supabase.auth.getSession as jest.Mock).mockResolvedValue({
      data: { session: mockSession }
    });

    render(
      <AuthProvider>
        <TestComponent />
      </AuthProvider>
    );

    // Wait for auth state to update
    await waitFor(() => {
      expect(screen.getByTestId('auth-status')).toHaveTextContent('Authenticated');
      expect(screen.getByTestId('user-id')).toHaveTextContent('user-123');
    });

    // Verify onAuthStateChange subscription
    expect(supabase.auth.onAuthStateChange).toHaveBeenCalled();
  });

  it('should set unauthenticated state when no session exists', async () => {
    // Mock no session
    (supabase.auth.getSession as jest.Mock).mockResolvedValue({
      data: { session: null }
    });

    render(
      <AuthProvider>
        <TestComponent />
      </AuthProvider>
    );

    // Wait for auth state to update
    await waitFor(() => {
      expect(screen.getByTestId('auth-status')).toHaveTextContent('Not authenticated');
      expect(screen.getByTestId('user-id')).toHaveTextContent('No user');
    });
  });
});
