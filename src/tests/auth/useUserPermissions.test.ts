
import { renderHook, act } from '@testing-library/react-hooks';
import { useUserPermissions } from '@/contexts/auth/useUserPermissions';
import { supabase } from '@/integrations/supabase/client';
import { UserRole } from '@/types/user';

// Mock Supabase client
jest.mock('@/integrations/supabase/client', () => ({
  supabase: {
    from: jest.fn().mockReturnThis(),
    select: jest.fn().mockReturnThis(),
    eq: jest.fn().mockReturnThis(),
    in: jest.fn().mockReturnThis(),
    single: jest.fn(),
  }
}));

describe('useUserPermissions', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('fetchUserPermissions', () => {
    it('should fetch user permissions for multiple roles', async () => {
      const mockRoles = [{ role: 'super_user' }, { role: 'ml_researcher' }];
      const mockPermData = [{ permission: 'view_patients' }, { permission: 'edit_records' }, { permission: 'ml_access' }];
      
      // First call for user_roles (multi-row)
      (supabase.from as jest.Mock).mockImplementationOnce(() => ({
        select: jest.fn().mockReturnValue({
          eq: jest.fn().mockResolvedValue({ data: mockRoles, error: null })
        })
      }));
      
      // Second call for permissions with .in()
      (supabase.from as jest.Mock).mockImplementationOnce(() => ({
        select: jest.fn().mockReturnValue({
          in: jest.fn().mockResolvedValue({ data: mockPermData, error: null })
        })
      }));

      const { result } = renderHook(() => useUserPermissions());
      
      await act(async () => {
        await result.current.fetchUserPermissions('user-123');
      });
      
      expect(supabase.from).toHaveBeenCalledWith('user_roles');
      expect(supabase.from).toHaveBeenCalledWith('role_permissions');
    });
  });

  describe('hasPermission', () => {
    it('should return false (deprecated, default deny)', () => {
      const { result } = renderHook(() => useUserPermissions());
      const user = { user_metadata: { role: 'super_user' } };
      
      const allowed = result.current.hasPermission(user, ['physician', 'nurse'] as UserRole[]);
      expect(allowed).toBe(false);
    });
    
    it('should return false for null user', () => {
      const { result } = renderHook(() => useUserPermissions());
      const allowed = result.current.hasPermission(null, ['physician'] as UserRole[]);
      expect(allowed).toBe(false);
    });
  });

  describe('checkFeatureAccess', () => {
    it('should check if user has permission for a feature', () => {
      const { result } = renderHook(() => useUserPermissions());
      
      act(() => {
        result.current.setUserPermissions(['feature_a', 'feature_b']);
      });
      
      expect(result.current.checkFeatureAccess('feature_a')).toBe(true);
      expect(result.current.checkFeatureAccess('feature_c')).toBe(false);
    });
  });
});
