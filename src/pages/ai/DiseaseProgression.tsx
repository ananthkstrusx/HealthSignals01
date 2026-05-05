
import React from 'react';
import { Loader2 } from 'lucide-react';
import { DiseaseProgressionHeader } from '@/components/disease-progression/DiseaseProgressionHeader';
import { DiseaseProgressionContent } from '@/components/disease-progression/DiseaseProgressionContent';
import NoConsentView from '@/components/disease-progression/NoConsentView';
import { useDiseaseProgressionPage } from '@/hooks/useDiseaseProgressionPage';
import { useAuth } from '@/contexts/AuthContext';
import { Navigate } from 'react-router-dom';

const DiseaseProgression: React.FC = () => {
  const { user, hasPermission } = useAuth();
  
  const {
    // State
    activeTab,
    setActiveTab,
    settings,
    loading,
    hasConsent,
    setupCompleted,
    isSuperUser,
    profileLoading,
    
    // Data availability
    cvdMandatoryFields,
    cvdOptionalFields,
    liverMandatoryFields,
    liverOptionalFields,
    prediabetesMandatoryFields,
    prediabetesOptionalFields,
    copdMandatoryFields,
    copdOptionalFields,
    cvdLoading,
    liverLoading,
    prediabetesLoading,
    dataLoading,
    hookDataLoading,
    persistCVDData,
    persistLiverData,
    persistPrediabetesData,
    
    // Actions
    updateSettings,
    updateApiConfig,
    toggleDiseaseEnabled,
    updateConsent,
    testConnection
  } = useDiseaseProgressionPage();

  // SECURITY FIX: Use only server-validated permissions, removed hardcoded email checks
  const hasAccess = hasPermission(['super_user', 'org_admin', 'physician', 'nurse']);

  if (!hasAccess) {
    return <Navigate to="/unauthorized" replace />;
  }

  // Wrap updateSettings to match expected return type
  const handleUpdateSettings = async (newSettings: any) => {
    await updateSettings(newSettings);
  };

  if (loading || profileLoading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!hasConsent) {
    return <NoConsentView onRequestConsent={updateConsent} isSuperUser={isSuperUser} />;
  }

  const isDataLoading = cvdLoading || liverLoading || prediabetesLoading || dataLoading;

  return (
    <div className="container mx-auto px-3 sm:px-6 py-4 sm:py-6 space-y-4 sm:space-y-6">
      <DiseaseProgressionHeader />
      
      <DiseaseProgressionContent
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        settings={settings}
        setupCompleted={setupCompleted}
        hookDataLoading={hookDataLoading}
        isDataLoading={isDataLoading}
        cvdMandatoryFields={cvdMandatoryFields}
        cvdOptionalFields={cvdOptionalFields}
        liverMandatoryFields={liverMandatoryFields}
        liverOptionalFields={liverOptionalFields}
        prediabetesMandatoryFields={prediabetesMandatoryFields}
        prediabetesOptionalFields={prediabetesOptionalFields}
        copdMandatoryFields={copdMandatoryFields}
        copdOptionalFields={copdOptionalFields}
        toggleDiseaseEnabled={toggleDiseaseEnabled}
        testConnection={testConnection}
        updateSettings={handleUpdateSettings}
        updateApiConfig={updateApiConfig}
        persistCVDData={persistCVDData}
        persistLiverData={persistLiverData}
        persistPrediabetesData={persistPrediabetesData}
        isSuperUser={isSuperUser}
      />
    </div>
  );
};

export default DiseaseProgression;
