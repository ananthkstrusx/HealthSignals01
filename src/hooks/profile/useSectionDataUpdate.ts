
import { supabase } from '@/integrations/supabase/client';
import { secureLog } from '@/utils/secureLogger';

type UpdateData = Record<string, any>;

export function useSectionDataUpdate() {
  // Function to structure personal profile data
  const preparePersonalData = (profileData: any, newData: any, avatarUrl?: string | null) => {
    const updateData: UpdateData = { 
      updated_at: new Date().toISOString(),
      first_name: newData.first_name,
      last_name: newData.last_name,
      date_of_birth: newData.date_of_birth,
      gender: newData.gender,
      nationality: newData.nationality === 'other' ? newData.custom_nationality : newData.nationality,
      blood_type: newData.blood_type,
      middle_name: newData.middle_name,
      faith: newData.faith
    };

    // Handle avatar URL with priority: new upload > existing data > preserve current
    if (avatarUrl) {
      updateData.avatar_url = avatarUrl;
      secureLog.log("Using new avatar_url from upload");
    } else if (newData.avatar_url) {
      updateData.avatar_url = newData.avatar_url;
      secureLog.log("Using avatar_url from form data");
    } else if (profileData?.avatar_url) {
      updateData.avatar_url = profileData.avatar_url;
      secureLog.log("Preserving existing avatar_url");
    }
    
    // Store marital_status in preferences object
    const preferences = profileData?.preferences || {};
    const personal = preferences.personal || {};
    
    updateData.preferences = {
      ...preferences,
      personal: {
        ...personal,
        marital_status: newData.marital_status
      }
    };
    
    return updateData;
  };

  // Function to structure clinical data
  const prepareClinicalData = (profileData: any, newData: any) => {
    const primaryCareProvider = newData.primary_care_provider || {};
    
    return {
      updated_at: new Date().toISOString(),
      clinical: {
        ...(profileData?.clinical || {}),
        ...newData,
        primaryCareProvider: {
          ...(profileData?.clinical?.primaryCareProvider || {}),
          name: primaryCareProvider.name,
          facility: primaryCareProvider.facility,
          contact: primaryCareProvider.contact
        }
      }
    };
  };

  // Function to structure contact data
  const prepareContactData = (newData: any) => {
    return { 
      updated_at: new Date().toISOString(),
      contact_email: newData.contact_email,
      contact_phone: newData.contact_phone,
      address: newData.address,
      permanent_address: newData.permanent_address,
      city: newData.city,
      state: newData.state,
      country: newData.country,
      timezone: newData.timezone,
      emergency_contact_name: newData.emergency_contact_name,
      emergency_contact_phone: newData.emergency_contact_phone,
      emergency_contact_relationship: newData.emergency_contact_relationship
    };
  };

  // Function to structure insurance data
  const prepareInsuranceData = (profileData: any, newData: any) => {
    return {
      updated_at: new Date().toISOString(),
      insurance: {
        ...(profileData?.insurance || {}),
        ...newData,
        provider: newData.provider,
        policyNumber: newData.policy_number,
        groupNumber: newData.group_number,
        policyHolder: newData.policy_holder,
        effectiveDate: newData.effective_date,
        expirationDate: newData.expiration_date,
        coverageType: newData.coverage_type,
        copay: newData.copay,
        deductible: newData.deductible
      }
    };
  };

  // Function to structure preferences data
  const preparePreferencesData = (profileData: any, newData: any) => {
    const directivesData = {
      ...(profileData?.preferences?.directives || {}),
      hasLivingWill: newData.has_living_will,
      hasPowerOfAttorney: newData.has_power_of_attorney,
      hasDNR: newData.has_dnr,
      notes: newData.directives_notes,
      documents: newData.directives_documents || []
    };
    
    const communicationPrefs = {
      ...(profileData?.preferences?.communication || {}),
      preferredMethod: newData.preferred_contact_method,
      allowEmails: newData.allow_emails,
      allowSMS: newData.allow_sms,
      allowPush: newData.allow_push,
      receiveNewsletter: newData.receive_newsletter,
      receiveAppointmentReminders: newData.receive_appointment_reminders
    };
    
    return {
      updated_at: new Date().toISOString(),
      preferences: {
        ...(profileData?.preferences || {}),
        directives: directivesData,
        communication: communicationPrefs,
        ...newData
      }
    };
  };

  // Function to structure access/consent data
  const prepareAccessData = (profileData: any, newData: any) => {
    return {
      updated_at: new Date().toISOString(),
      consent: {
        ...(profileData?.consent || {}),
        data_sharing: newData.access?.data_sharing_consent || newData.data_sharing_consent,
        research: newData.access?.research_consent || newData.research_consent,
        analytics: newData.access?.analytics_consent || newData.analytics_consent,
        marketing: newData.access?.marketing_consent || newData.marketing_consent,
        valid_until: newData.access?.consent_valid_until || newData.consent_valid_until
      }
    };
  };

  // Function to structure integrations data
  const prepareIntegrationsData = (profileData: any, newData: any) => {
    return {
      updated_at: new Date().toISOString(),
      integrations: {
        ...(profileData?.integrations || {}),
        ...newData
      }
    };
  };

  // Function to submit the update to Supabase
  const submitProfileUpdate = async (userId: string, updateData: any) => {
    secureLog.log(`Sending profile update to Supabase (${Object.keys(updateData).length} fields)`);
    
    const { error } = await supabase
      .from('profiles')
      .update(updateData)
      .eq('id', userId);
      
    if (error) {
      console.error("Supabase update error:", error);
      throw error;
    }
    
    // Verify the update was successful by fetching the updated profile
    const { data: updatedProfile, error: fetchError } = await supabase
      .from('profiles')
      .select('avatar_url, first_name, last_name')
      .eq('id', userId)
      .single();
      
    if (fetchError) {
      secureLog.error("Error verifying profile update:", fetchError.message);
    } else {
      secureLog.log("Profile update verified successfully");
    }
    
    return true;
  };

  return {
    preparePersonalData,
    prepareClinicalData,
    prepareContactData,
    prepareInsuranceData,
    preparePreferencesData,
    prepareAccessData,
    prepareIntegrationsData,
    submitProfileUpdate
  };
}
