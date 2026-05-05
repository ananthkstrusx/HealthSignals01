
import { useState, useEffect } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/components/ui/use-toast';
import { 
  fetchLaboratoryCatalog, 
  fetchLaboratoryResults, 
  addLaboratoryResult 
} from '@/services/laboratoryService';
import { 
  LaboratoryCategory, 
  LaboratoryGroup, 
  LaboratoryTest, 
  LaboratoryResult 
} from '@/models/diagnosticTypes';

export const useLaboratory = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [laboratoryCategories, setLaboratoryCategories] = useState<LaboratoryCategory[]>([]);
  const [laboratoryGroups, setLaboratoryGroups] = useState<LaboratoryGroup[]>([]);
  const [laboratoryTests, setLaboratoryTests] = useState<LaboratoryTest[]>([]);
  const [laboratoryResults, setLaboratoryResults] = useState<LaboratoryResult[]>([]);

  const loadLaboratoryData = async () => {
    console.log('Loading laboratory data - forcing fresh fetch for new tests...');
    setIsLoading(true);
    
    try {
      // Force fresh data fetch to include newly added tests
      const catalogData = await fetchLaboratoryCatalog();
      setLaboratoryCategories(catalogData.categories);
      setLaboratoryGroups(catalogData.groups);
      setLaboratoryTests(catalogData.tests);
      
      console.log('Fresh catalog data loaded:', {
        categories: catalogData.categories.length,
        groups: catalogData.groups.length,
        tests: catalogData.tests.length
      });
      
      // Verify electrolyte tests are present
      const electrolytesGroup = catalogData.groups.find(g => g.name === 'Electrolytes');
      if (electrolytesGroup) {
        const electrolyteTests = catalogData.tests.filter(t => t.group_id === electrolytesGroup.id);
        console.log('=== Electrolytes Group Verification ===');
        console.log('Electrolytes group ID:', electrolytesGroup.id);
        console.log('Electrolyte tests count:', electrolyteTests.length);
        console.log('Electrolyte test names:', electrolyteTests.map(t => t.name));
        
        // Check for specific electrolytes
        const expectedElectrolytes = ['Sodium', 'Potassium', 'Chloride', 'Calcium', 'Magnesium', 'Phosphorus'];
        expectedElectrolytes.forEach(name => {
          const found = electrolyteTests.find(t => t.name.includes(name));
          console.log(`  ${name}: ${found ? '✓ Found (ID: ' + found.id + ')' : '✗ MISSING'}`);
        });
      } else {
        console.warn('Electrolytes group NOT FOUND in catalog data');
      }
      
      // Load user-specific results
      if (user?.id) {
        console.log('Loading laboratory results for user:', user.id);
        const resultsData = await fetchLaboratoryResults(user.id);
        setLaboratoryResults(resultsData);
        console.log('Laboratory results loaded:', resultsData.length);
      } else {
        console.warn('No user ID available for loading laboratory results');
      }
    } catch (error) {
      console.error('Error loading laboratory data:', error);
      toast({
        title: "Error",
        description: "Failed to load laboratory data",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  // Force reload when component mounts or user changes
  useEffect(() => {
    if (user?.id) {
      console.log('User changed, reloading laboratory data...');
      loadLaboratoryData();
    }
  }, [user?.id]);

  const addResult = async (newResult: Omit<LaboratoryResult, 'id' | 'user_id' | 'test'>) => {
    if (!user?.id) {
      console.error('No user ID available for adding laboratory result');
      toast({
        title: "Error",
        description: "User not authenticated",
        variant: "destructive",
      });
      return null;
    }
    
    try {
      console.log('Adding laboratory result:', newResult);
      const result = await addLaboratoryResult(user.id, newResult);
      
      if (result) {
        toast({
          title: "Success",
          description: "Laboratory result added successfully",
        });
        
        // Refresh the results
        console.log('Refreshing laboratory results...');
        const updatedResults = await fetchLaboratoryResults(user.id);
        setLaboratoryResults(updatedResults);
        console.log('Laboratory results refreshed:', updatedResults.length);
        return result;
      }
      
      return null;
    } catch (error) {
      console.error('Error in addResult:', error);
      toast({
        title: "Error",
        description: "Could not add laboratory result",
        variant: "destructive",
      });
      return null;
    }
  };

  return {
    isLoading,
    laboratoryCategories,
    laboratoryGroups,
    laboratoryTests,
    laboratoryResults,
    addLaboratoryResult: addResult,
    refreshLaboratoryResults: loadLaboratoryData
  };
};
