
import { authService } from '@/contexts/auth/authService';
import { supabase } from '@/integrations/supabase/client';

// Mock Supabase client
jest.mock('@/integrations/supabase/client', () => ({
  supabase: {
    auth: {
      signInWithPassword: jest.fn(),
      signOut: jest.fn(),
      updateUser: jest.fn(),
    }
  }
}));

describe('authService', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('signIn', () => {
    it('should return true when login is successful', async () => {
      // Mock successful login
      (supabase.auth.signInWithPassword as jest.Mock).mockResolvedValue({
        data: { session: { user: { id: '123' } } },
        error: null
      });

      const result = await authService.signIn('test@example.com', 'password');
      
      expect(result).toBe(true);
      expect(supabase.auth.signInWithPassword).toHaveBeenCalledWith({
        email: 'test@example.com',
        password: 'password'
      });
    });

    it('should return false when login fails', async () => {
      // Mock failed login
      (supabase.auth.signInWithPassword as jest.Mock).mockResolvedValue({
        data: { session: null },
        error: { message: 'Invalid login credentials' }
      });

      const result = await authService.signIn('test@example.com', 'wrong-password');
      
      expect(result).toBe(false);
    });
  });

  describe('signOut', () => {
    it('should call supabase signOut method', async () => {
      await authService.signOut();
      expect(supabase.auth.signOut).toHaveBeenCalled();
    });
  });

  describe('updateUserProfileImage', () => {
    it('should return true when update is successful', async () => {
      // Mock successful update
      (supabase.auth.updateUser as jest.Mock).mockResolvedValue({
        data: { user: { id: '123' } },
        error: null
      });

      const mockUser = { id: '123' };
      const result = await authService.updateUserProfileImage(mockUser, 'https://example.com/image.jpg');
      
      expect(result).toBe(true);
      expect(supabase.auth.updateUser).toHaveBeenCalledWith({
        data: { avatar_url: 'https://example.com/image.jpg' }
      });
    });

    it('should return false when user is not provided', async () => {
      const result = await authService.updateUserProfileImage(null, 'https://example.com/image.jpg');
      expect(result).toBe(false);
      expect(supabase.auth.updateUser).not.toHaveBeenCalled();
    });

    it('should return false when update fails', async () => {
      // Mock failed update
      (supabase.auth.updateUser as jest.Mock).mockResolvedValue({
        data: null,
        error: { message: 'Update failed' }
      });

      const mockUser = { id: '123' };
      const result = await authService.updateUserProfileImage(mockUser, 'https://example.com/image.jpg');
      
      expect(result).toBe(false);
    });
  });
});
