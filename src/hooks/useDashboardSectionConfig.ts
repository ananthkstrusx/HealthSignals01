/**
 * Dashboard Section Configuration Hook
 * Fetches RBAC-configured sections and filters based on user roles
 */

import { useState, useEffect, useMemo, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useSecurePermissions, type UserRole } from './useSecurePermissions';
import { useAuth } from '@/contexts/AuthContext';

export type DashboardType = 'main' | 'twinsphere' | 'senior_care';

export interface DashboardSection {
  id: string;
  sectionId: string;
  name: string;
  order: number;
  isEnabled: boolean;
  isCollapsible: boolean;
  defaultCollapsed: boolean;
  allowedRoles: UserRole[];
}

interface UseDashboardSectionConfigResult {
  sections: DashboardSection[];
  visibleSections: DashboardSection[];
  loading: boolean;
  error: string | null;
  isSectionVisible: (sectionId: string) => boolean;
  getDefaultExpandedSections: () => string[];
  refetch: () => Promise<void>;
}

// Default sections used when database fetch fails
const getDefaultSections = (dashboardType: DashboardType): DashboardSection[] => {
  if (dashboardType === 'twinsphere') {
    return [
      { id: '1', sectionId: 'vitals', name: 'Vitals & Biomarkers', order: 1, isEnabled: true, isCollapsible: true, defaultCollapsed: false, allowedRoles: ['patient', 'physician', 'nurse', 'pa_admin', 'org_admin', 'super_user', 'senior', 'family_member'] },
      { id: '2', sectionId: 'functional', name: 'Functional Health', order: 2, isEnabled: true, isCollapsible: true, defaultCollapsed: false, allowedRoles: ['patient', 'physician', 'nurse', 'pa_admin', 'org_admin', 'super_user', 'senior'] },
      { id: '3', sectionId: 'activity', name: 'Activity & Lifestyle', order: 3, isEnabled: true, isCollapsible: true, defaultCollapsed: true, allowedRoles: ['patient', 'physician', 'nurse', 'pa_admin', 'org_admin', 'super_user', 'senior', 'family_member'] },
      { id: '4', sectionId: 'symptoms', name: 'Symptoms & Conditions', order: 4, isEnabled: true, isCollapsible: true, defaultCollapsed: true, allowedRoles: ['patient', 'physician', 'nurse', 'pa_admin', 'org_admin', 'super_user'] },
      { id: '5', sectionId: 'care', name: 'Care Management', order: 5, isEnabled: true, isCollapsible: true, defaultCollapsed: true, allowedRoles: ['physician', 'nurse', 'pa_admin', 'org_admin', 'super_user'] },
      { id: '6', sectionId: 'emr', name: 'EMR Integration', order: 6, isEnabled: true, isCollapsible: true, defaultCollapsed: true, allowedRoles: ['physician', 'pa_admin', 'org_admin', 'super_user'] },
    ];
  }
  
  if (dashboardType === 'main') {
    return [
      { id: '1', sectionId: 'health_overview', name: 'Health Overview & TwinSphere™', order: 1, isEnabled: true, isCollapsible: true, defaultCollapsed: false, allowedRoles: ['patient', 'physician', 'nurse', 'pa_admin', 'org_admin', 'super_user', 'senior', 'family_member'] },
      { id: '2', sectionId: 'vitals', name: 'Real-Time Vitals', order: 2, isEnabled: true, isCollapsible: true, defaultCollapsed: false, allowedRoles: ['patient', 'physician', 'nurse', 'pa_admin', 'org_admin', 'super_user', 'senior', 'family_member'] },
      { id: '3', sectionId: 'risk_assessment', name: 'AI Risk Assessment', order: 3, isEnabled: true, isCollapsible: true, defaultCollapsed: false, allowedRoles: ['physician', 'nurse', 'pa_admin', 'org_admin', 'super_user'] },
      { id: '4', sectionId: 'biomarkers', name: 'Advanced Biomarkers', order: 4, isEnabled: true, isCollapsible: true, defaultCollapsed: true, allowedRoles: ['physician', 'nurse', 'pa_admin', 'org_admin', 'super_user'] },
      { id: '5', sectionId: 'appointments', name: 'Appointments & Care', order: 5, isEnabled: true, isCollapsible: true, defaultCollapsed: true, allowedRoles: ['patient', 'physician', 'nurse', 'pa_admin', 'org_admin', 'super_user', 'senior'] },
      { id: '6', sectionId: 'emr', name: 'EMR Status', order: 6, isEnabled: true, isCollapsible: true, defaultCollapsed: true, allowedRoles: ['physician', 'pa_admin', 'org_admin', 'super_user'] },
    ];
  }
  
  return [];
};

export const useDashboardSectionConfig = (
  dashboardType: DashboardType
): UseDashboardSectionConfigResult => {
  const { user } = useAuth();
  const { roles, loading: rolesLoading } = useSecurePermissions(user?.id);
  const [sections, setSections] = useState<DashboardSection[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchSections = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      const { data, error: fetchError } = await supabase
        .from('dashboard_section_config')
        .select('*')
        .eq('dashboard_type', dashboardType)
        .eq('is_enabled', true)
        .order('section_order', { ascending: true });

      if (fetchError) {
        console.warn('Error fetching dashboard sections, using defaults:', fetchError);
        setSections(getDefaultSections(dashboardType));
        return;
      }

      if (!data || data.length === 0) {
        setSections(getDefaultSections(dashboardType));
        return;
      }

      const mappedSections: DashboardSection[] = data.map((row: any) => ({
        id: row.id,
        sectionId: row.section_id,
        name: row.section_name,
        order: row.section_order,
        isEnabled: row.is_enabled,
        isCollapsible: row.is_collapsible,
        defaultCollapsed: row.default_collapsed,
        allowedRoles: row.allowed_roles || [],
      }));

      setSections(mappedSections);
    } catch (err) {
      console.error('Error in fetchSections:', err);
      setError('Failed to load dashboard configuration');
      setSections(getDefaultSections(dashboardType));
    } finally {
      setLoading(false);
    }
  }, [dashboardType]);

  useEffect(() => {
    fetchSections();
  }, [fetchSections]);

  // Filter sections based on user's roles
  const visibleSections = useMemo(() => {
    if (rolesLoading || !roles.length) {
      // If still loading roles, show sections accessible to all
      return sections.filter(section => 
        section.allowedRoles.includes('patient' as UserRole)
      );
    }

    // Super users see everything
    if (roles.includes('super_user' as UserRole)) {
      return sections;
    }

    // Filter by role intersection
    return sections.filter(section => 
      section.allowedRoles.some(allowedRole => 
        roles.includes(allowedRole as UserRole)
      )
    );
  }, [sections, roles, rolesLoading]);

  const isSectionVisible = useCallback((sectionId: string): boolean => {
    return visibleSections.some(s => s.sectionId === sectionId);
  }, [visibleSections]);

  const getDefaultExpandedSections = useCallback((): string[] => {
    return visibleSections
      .filter(s => !s.defaultCollapsed)
      .map(s => s.sectionId);
  }, [visibleSections]);

  return {
    sections,
    visibleSections,
    loading: loading || rolesLoading,
    error,
    isSectionVisible,
    getDefaultExpandedSections,
    refetch: fetchSections,
  };
};

export default useDashboardSectionConfig;
