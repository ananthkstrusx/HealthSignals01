
import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { Encounter, ClinicalNote, DataSource } from '@/components/clinical-data/data-models';

export const useClinicalData = () => {
  const { user } = useAuth();
  const [dataSource, setDataSource] = useState<DataSource>('patient');
  const [selectedDate, setSelectedDate] = useState<Date | null>(null);
  
  const [diagnoses, setDiagnoses] = useState([]);
  const [allergies, setAllergies] = useState([]);
  const [procedures, setProcedures] = useState([]);
  const [immunizations, setImmunizations] = useState([]);
  const [encounters, setEncounters] = useState<Encounter[]>([]);
  const [clinicalNotes, setClinicalNotes] = useState<ClinicalNote[]>([]);
  const [clinicalDocuments, setClinicalDocuments] = useState<any[]>([]);
  const [encounterHistory, setEncounterHistory] = useState<any[]>([]);
  
  const [isLoading, setIsLoading] = useState({
    diagnoses: true,
    allergies: true,
    procedures: true,
    immunizations: true,
    encounters: true,
    clinicalNotes: true,
    clinicalDocuments: true
  });
  
  const [error, setError] = useState<Error | null>(null);
  
  // Filter function that can be applied to any data array
  const filterBySource = (data: any[]) => {
    if (!data) return [];
    
    if (!selectedDate) {
      return dataSource === 'patient' 
        ? data 
        : data.filter(item => item.source === dataSource);
    }
    
    const dateOnly = selectedDate.toISOString().split('T')[0];
    
    return data.filter(item => {
      const itemDate = new Date(item.date || item.note_date || item.encounter_date || item.onset_date);
      const itemDateStr = itemDate.toISOString().split('T')[0];
      
      const matchesSource = dataSource === 'patient' || item.source === dataSource;
      const matchesDate = itemDateStr === dateOnly;
      
      return matchesSource && (selectedDate ? matchesDate : true);
    });
  };
  
  // Fetch diagnoses data
  const fetchDiagnoses = useCallback(async () => {
    if (!user) return;
    
    try {
      console.log('Fetching diagnoses for user:', user.id);
      const { data, error } = await supabase
        .from('diagnoses')
        .select('*')
        .eq('user_id', user.id);
        
      if (error) {
        console.error('Error fetching diagnoses:', error);
        throw error;
      }
      
      console.log('Diagnoses data retrieved:', data);
      setDiagnoses(data || []);
      
    } catch (error) {
      console.error('Error fetching diagnoses:', error);
      setError(error as Error);
    } finally {
      setIsLoading(prev => ({ ...prev, diagnoses: false }));
    }
  }, [user]);
  
  // Fetch allergies data
  const fetchAllergies = useCallback(async () => {
    if (!user) return;
    
    try {
      console.log('Fetching allergies for user:', user.id);
      const { data, error } = await supabase
        .from('allergies')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });
        
      if (error) {
        console.error('Error fetching allergies:', error);
        throw error;
      }
      
      console.log('Allergies data retrieved:', data);
      
      // Map the database fields to the expected format with proper fallbacks
      const formattedAllergies = data?.map(allergy => ({
        id: allergy.id,
        name: allergy.name,
        reaction: allergy.reaction || '',
        severity: allergy.severity || 'Moderate',
        onset_date: allergy.onset_date,
        source: (allergy.source || 'patient') as DataSource,
        status: allergy.status || 'Active',
        type: allergy.type || '',
        notes: allergy.notes || ''
      })) || [];
      
      setAllergies(formattedAllergies);
      
    } catch (error) {
      console.error('Error fetching allergies:', error);
      setError(error as Error);
    } finally {
      setIsLoading(prev => ({ ...prev, allergies: false }));
    }
  }, [user]);
  
  // Fetch procedures data
  const fetchProcedures = useCallback(async () => {
    if (!user) return;
    
    try {
      console.log('Fetching procedures for user:', user.id);
      const { data, error } = await supabase
        .from('procedures')
        .select('*')
        .eq('user_id', user.id);
        
      if (error) {
        console.error('Error fetching procedures:', error);
        throw error;
      }
      
      console.log('Procedures data retrieved:', data);
      setProcedures(data || []);
      
    } catch (error) {
      console.error('Error fetching procedures:', error);
      setError(error as Error);
    } finally {
      setIsLoading(prev => ({ ...prev, procedures: false }));
    }
  }, [user]);
  
  // Fetch immunizations data
  const fetchImmunizations = useCallback(async () => {
    if (!user) return;
    
    try {
      console.log('Fetching immunizations for user:', user.id);
      const { data, error } = await supabase
        .from('immunizations')
        .select('*')
        .eq('user_id', user.id)
        .order('date', { ascending: false });
        
      if (error) {
        console.error('Error fetching immunizations:', error);
        throw error;
      }
      
      console.log('Immunizations data retrieved:', data);
      setImmunizations(data || []);
      
    } catch (error) {
      console.error('Error fetching immunizations:', error);
      setError(error as Error);
    } finally {
      setIsLoading(prev => ({ ...prev, immunizations: false }));
    }
  }, [user]);
  
  // Fetch encounters data
  const fetchEncounters = useCallback(async () => {
    if (!user) return;
    
    try {
      console.log('Fetching encounters for user:', user.id);
      const { data, error } = await supabase
        .from('encounters')
        .select('*')
        .eq('user_id', user.id)
        .order('encounter_date', { ascending: false });
        
      if (error) {
        console.error('Error fetching encounters:', error);
        throw error;
      }
      
      console.log('Encounters data retrieved:', data);
      
      // Map the data to match our Encounter type
      const formattedData = data?.map(encounter => ({
        id: encounter.id,
        date: encounter.encounter_date,
        provider: encounter.provider_name,
        type: encounter.encounter_type,
        location: encounter.location,
        reason: encounter.reason,
        summary: encounter.summary,
        source: encounter.source as DataSource
      })) || [];
      
      setEncounters(formattedData);
      
    } catch (error) {
      console.error('Error fetching encounters:', error);
      setError(error as Error);
    } finally {
      setIsLoading(prev => ({ ...prev, encounters: false }));
    }
  }, [user]);
  
  // Fetch clinical notes data
  const fetchClinicalNotes = useCallback(async () => {
    if (!user) return;
    
    try {
      console.log('Fetching clinical notes for user:', user.id);
      const { data, error } = await supabase
        .from('clinical_notes')
        .select('*')
        .eq('user_id', user.id)
        .order('note_date', { ascending: false });
        
      if (error) {
        console.error('Error fetching clinical notes:', error);
        throw error;
      }
      
      console.log('Clinical notes data retrieved:', data);
      
      // Map the data to match our ClinicalNote type
      const formattedData = data?.map(note => ({
        id: note.id,
        title: note.title,
        content: note.content,
        date: note.note_date,
        author: note.author,
        category: note.category,
        encounterDetails: note.encounter_id ? { id: note.encounter_id } : null,
        source: note.source as DataSource
      })) || [];
      
      setClinicalNotes(formattedData);
      
    } catch (error) {
      console.error('Error fetching clinical notes:', error);
      setError(error as Error);
    } finally {
      setIsLoading(prev => ({ ...prev, clinicalNotes: false }));
    }
  }, [user]);
  
  // Fetch clinical documents data
  const fetchClinicalDocuments = useCallback(async () => {
    if (!user) return;
    
    try {
      console.log('Fetching clinical documents for user:', user.id);
      const { data, error } = await supabase
        .from('clinical_documents')
        .select('*')
        .eq('user_id', user.id)
        .order('upload_date', { ascending: false });
        
      if (error) {
        console.error('Error fetching clinical documents:', error);
        throw error;
      }
      
      console.log('Clinical documents data retrieved:', data);
      setClinicalDocuments(data || []);
      
    } catch (error) {
      console.error('Error fetching clinical documents:', error);
      setError(error as Error);
    } finally {
      setIsLoading(prev => ({ ...prev, clinicalDocuments: false }));
    }
  }, [user]);
  
  // Fetch encounter history data
  const fetchEncounterHistory = useCallback(async (encounterId: string) => {
    if (!user) return [];
    
    try {
      console.log('Fetching encounter history for encounter:', encounterId);
      const { data, error } = await supabase
        .from('encounter_history')
        .select('*')
        .eq('encounter_id', encounterId)
        .order('changed_at', { ascending: false });
        
      if (error) {
        console.error('Error fetching encounter history:', error);
        throw error;
      }
      
      console.log('Encounter history data retrieved:', data);
      setEncounterHistory(data || []);
      return data || [];
      
    } catch (error) {
      console.error('Error fetching encounter history:', error);
      setError(error as Error);
      return [];
    }
  }, [user]);
  
  // Fetch all data
  const fetchAllData = useCallback(() => {
    console.log('Fetching all clinical data for user:', user?.id);
    fetchDiagnoses();
    fetchAllergies();
    fetchProcedures();
    fetchImmunizations();
    fetchEncounters();
    fetchClinicalNotes();
    fetchClinicalDocuments();
  }, [fetchDiagnoses, fetchAllergies, fetchProcedures, fetchImmunizations, fetchEncounters, fetchClinicalNotes, fetchClinicalDocuments]);
  
  // Fetch data on initial load and whenever user changes
  useEffect(() => {
    if (user) {
      console.log('User changed, fetching clinical data for:', user.id);
      fetchAllData();
    } else {
      console.log('No user found, clearing clinical data');
      setDiagnoses([]);
      setAllergies([]);
      setProcedures([]);
      setImmunizations([]);
      setEncounters([]);
      setClinicalNotes([]);
      setClinicalDocuments([]);
    }
  }, [user, fetchAllData]);
  
  return {
    diagnoses: filterBySource(diagnoses),
    allergies: filterBySource(allergies),
    procedures: filterBySource(procedures),
    immunizations: filterBySource(immunizations),
    encounters: filterBySource(encounters),
    clinicalNotes: filterBySource(clinicalNotes),
    clinicalDocuments: filterBySource(clinicalDocuments),
    isLoading,
    error,
    dataSource,
    setDataSource,
    selectedDate,
    setSelectedDate,
    filterBySource,
    fetchEncounterHistory,
    refreshData: fetchAllData
  };
};
