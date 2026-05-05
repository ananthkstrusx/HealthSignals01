
import React from 'react';
import { supabase } from '@/integrations/supabase/client';
import { ApplicationPage } from '@/hooks/pageConsents/types';

interface PageRegistrationData {
  pageKey: string;
  pageName: string;
  pageDescription?: string;
  category: string;
  routePath?: string;
  requiresConsent?: boolean;
}

export const registerApplicationPage = async (pageData: PageRegistrationData): Promise<ApplicationPage | null> => {
  try {
    const { data, error } = await supabase
      .from('application_pages' as any)
      .upsert({
        page_key: pageData.pageKey,
        page_name: pageData.pageName,
        page_description: pageData.pageDescription,
        category: pageData.category,
        route_path: pageData.routePath,
        requires_consent: pageData.requiresConsent ?? true,
      })
      .select()
      .single();

    if (error) {
      console.error('Error registering page:', error);
      return null;
    }

    return data as unknown as ApplicationPage;
  } catch (error) {
    console.error('Error in page registration:', error);
    return null;
  }
};

// Auto-register pages when component mounts
export const usePageRegistration = (pageData: PageRegistrationData) => {
  React.useEffect(() => {
    registerApplicationPage(pageData);
  }, []);
};

// Helper function to extract page info from route
export const getPageInfoFromRoute = (pathname: string): Partial<PageRegistrationData> => {
  const routeMap: Record<string, Partial<PageRegistrationData>> = {
    '/dashboard': {
      pageKey: 'dashboard',
      pageName: 'Dashboard',
      category: 'Core',
      pageDescription: 'Main dashboard with health overview'
    },
    '/health-data': {
      pageKey: 'health-data',
      pageName: 'Health Data',
      category: 'Health Data',
      pageDescription: 'Vital signs and health metrics'
    },
    '/health-vault': {
      pageKey: 'health-vault',
      pageName: 'Health Dashboard',
      category: 'Health Data',
      pageDescription: 'Personal health data management'
    },
    '/health-vault/clinical': {
      pageKey: 'clinical-data',
      pageName: 'Clinical Data',
      category: 'Health Data',
      pageDescription: 'Medical records and clinical information'
    },
    '/health-vault/diagnostic': {
      pageKey: 'diagnostic-data',
      pageName: 'Diagnostic Data',
      category: 'Health Data',
      pageDescription: 'Laboratory tests, imaging, and diagnostic results'
    },
    '/health-vault/medication': {
      pageKey: 'medication-treatments',
      pageName: 'Medications & Treatments',
      category: 'Health Data',
      pageDescription: 'Current and past medications, treatment plans'
    },
    '/health-vault/wearables-data': {
      pageKey: 'wearables-data',
      pageName: 'Wearables Data',
      category: 'Health Data',
      pageDescription: 'Fitness tracker and smartwatch data'
    },
    '/health-vault/device-data': {
      pageKey: 'device-data',
      pageName: 'Medical Device Data',
      category: 'Health Data',
      pageDescription: 'Data from medical devices and monitors'
    },
    '/health-vault/family-history': {
      pageKey: 'family-history',
      pageName: 'Family History',
      category: 'Health Data',
      pageDescription: 'Family medical history and genetic information'
    },
    '/ai/biomarkers': {
      pageKey: 'ai-biomarkers',
      pageName: 'AI Biomarkers',
      category: 'AI Services',
      pageDescription: 'AI-powered biomarker analysis'
    },
    '/ai/disease-progression': {
      pageKey: 'disease-progression',
      pageName: 'Disease Progression',
      category: 'AI Services',
      pageDescription: 'Disease risk assessments and progression tracking'
    },
    '/medical-team': {
      pageKey: 'medical-team',
      pageName: 'Medical Team',
      category: 'Team Management',
      pageDescription: 'Medical team management and communication'
    },
    '/documents': {
      pageKey: 'documents',
      pageName: 'Documents',
      category: 'Documents',
      pageDescription: 'Medical documents and files'
    }
  };

  return routeMap[pathname] || {
    pageKey: pathname.replace('/', '').replace(/\//g, '-'),
    pageName: pathname.split('/').pop()?.replace(/-/g, ' ') || 'Unknown Page',
    category: 'Other'
  };
};
