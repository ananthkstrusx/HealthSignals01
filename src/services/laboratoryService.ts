
import { supabase } from '@/integrations/supabase/client';
import { LaboratoryCategory, LaboratoryGroup, LaboratoryTest, LaboratoryResult } from '@/models/diagnosticTypes';

// Fetch laboratory catalog data (available to all users)
export const fetchLaboratoryCatalog = async () => {
  try {
    console.log('Fetching laboratory catalog with new tests...');
    
    // Fetch categories
    const { data: categoriesData, error: categoriesError } = await supabase
      .from('laboratory_categories')
      .select('*')
      .order('name');
    
    if (categoriesError) {
      console.error('Error fetching categories:', categoriesError);
      throw categoriesError;
    }
    
    // Fetch groups
    const { data: groupsData, error: groupsError } = await supabase
      .from('laboratory_groups')
      .select('*')
      .order('name');
    
    if (groupsError) {
      console.error('Error fetching groups:', groupsError);
      throw groupsError;
    }
    
    // Fetch tests with enhanced logging - force fresh data
    const { data: testsData, error: testsError } = await supabase
      .from('laboratory_tests')
      .select('*')
      .order('name');
    
    if (testsError) {
      console.error('Error fetching tests:', testsError);
      throw testsError;
    }
    
    console.log('Total tests fetched:', testsData?.length || 0);
    
    // Log specific newly added tests
    const homaTest = testsData?.find(t => t.name === 'HOMA-IR');
    const alpTest = testsData?.find(t => t.name === 'Alkaline Phosphatase');
    const hevTest = testsData?.find(t => t.name === 'Hepatitis E Virus IgM');
    
    console.log('New tests status:', {
      'HOMA-IR found': !!homaTest,
      'Alkaline Phosphatase found': !!alpTest,
      'HEV IgM found': !!hevTest
    });
    
    if (homaTest) console.log('HOMA-IR details:', homaTest);
    if (alpTest) console.log('Alkaline Phosphatase details:', alpTest);
    if (hevTest) console.log('HEV IgM details:', hevTest);
    
    // Log groups for newly added tests
    const endocrinologyGroup = groupsData?.find(g => g.name === 'Diabetes Tests');
    const liverGroup = groupsData?.find(g => g.name === 'Liver Function Tests (LFTs)');
    const viralGroup = groupsData?.find(g => g.name === 'Viral Markers');
    
    console.log('Test groups status:', {
      'Diabetes Tests group': !!endocrinologyGroup,
      'Liver Function Tests group': !!liverGroup,
      'Viral Markers group': !!viralGroup
    });
    
    // Log tests by specific groups
    const diabetesTests = testsData?.filter(test => {
      const group = groupsData?.find(g => g.id === test.group_id);
      return group?.name === 'Diabetes Tests';
    }) || [];
    
    const liverTests = testsData?.filter(test => {
      const group = groupsData?.find(g => g.id === test.group_id);
      return group?.name === 'Liver Function Tests (LFTs)';
    }) || [];
    
    const viralTests = testsData?.filter(test => {
      const group = groupsData?.find(g => g.id === test.group_id);
      return group?.name === 'Viral Markers';
    }) || [];
    
    console.log('Laboratory catalog summary:', {
      categories: categoriesData?.length || 0,
      groups: groupsData?.length || 0,
      tests: testsData?.length || 0,
      diabetesTests: diabetesTests.length,
      liverTests: liverTests.length,
      viralTests: viralTests.length
    });
    
    console.log('Diabetes tests:', diabetesTests.map(t => t.name));
    console.log('Liver Function tests:', liverTests.map(t => t.name));
    console.log('Viral Marker tests:', viralTests.map(t => t.name));
    
    return {
      categories: categoriesData || [],
      groups: groupsData || [],
      tests: testsData || [],
    };
    
  } catch (error) {
    console.error('Error fetching laboratory catalog:', error);
    return {
      categories: [],
      groups: [],
      tests: [],
    };
  }
};

// Fetch user's laboratory results
export const fetchLaboratoryResults = async (userId?: string) => {
  if (!userId) {
    console.warn('No userId provided for fetchLaboratoryResults');
    return [];
  }
  
  try {
    console.log('Fetching laboratory results for user:', userId);
    
    const { data, error } = await supabase
      .from('laboratory_results')
      .select(`
        *,
        test:test_id(*)
      `)
      .eq('user_id', userId)
      .order('test_date', { ascending: false });
    
    if (error) {
      console.error('Error fetching laboratory results:', error);
      throw error;
    }
    
    console.log('Laboratory results fetched:', data?.length || 0, 'results');
    return data || [];
    
  } catch (error) {
    console.error('Error fetching laboratory results:', error);
    return [];
  }
};

// Add laboratory result
export const addLaboratoryResult = async (
  userId: string,
  newResult: Omit<LaboratoryResult, 'id' | 'user_id' | 'test'>
) => {
  try {
    console.log('Adding laboratory result:', newResult);
    
    // Map status values to match database constraints
    let mappedStatus = newResult.status;
    if (newResult.status === 'normal') {
      mappedStatus = 'Normal';
    } else if (newResult.status === 'abnormal') {
      mappedStatus = 'Abnormal';
    } else if (newResult.status === 'pending') {
      mappedStatus = 'Pending';
    }
    
    const resultToInsert = {
      ...newResult,
      user_id: userId,
      status: mappedStatus
    };
    
    console.log('Mapped result for database:', resultToInsert);
    
    const { data, error } = await supabase
      .from('laboratory_results')
      .insert(resultToInsert)
      .select(`
        *,
        test:test_id(*)
      `)
      .single();
    
    if (error) {
      console.error('Error adding laboratory result:', error);
      throw error;
    }
    
    console.log('Laboratory result added successfully:', data);
    return data;
  } catch (error) {
    console.error('Error adding laboratory result:', error);
    return null;
  }
};

// Helper function to normalize test names for consistent matching
export const normalizeTestName = (testName: string): string => {
  // Handle specific mappings for common variations
  const nameMapping: Record<string, string> = {
    'total bilirubin': 'Bilirubin Total',
    'bilirubin total': 'Bilirubin Total',
    'bilirubin, total': 'Bilirubin Total',
    'total_bilirubin': 'Bilirubin Total',
    'alkaline phosphatase': 'Alkaline Phosphatase',
    'alkaline_phosphatase': 'Alkaline Phosphatase',
    'alkphos_alkaline_phosphotase': 'Alkaline Phosphatase',
    'homa-ir': 'HOMA-IR',
    'homa_ir': 'HOMA-IR',
    'hepatitis e virus igm': 'Hepatitis E Virus IgM',
    'hev igm': 'Hepatitis E Virus IgM',
    'hepatitis a virus igm': 'Hepatitis A Virus IgM',
    'hav igm': 'Hepatitis A Virus IgM',
    'anti hcv': 'Anti HCV',
    'hepatitis c antibody': 'Anti HCV',
    'hcv antibody': 'Anti HCV'
  };
  
  const normalized = testName.toLowerCase().trim();
  return nameMapping[normalized] || testName;
};

// Helper function to find test by name with fallback matching
export const findTestByName = (tests: LaboratoryTest[], searchName: string): LaboratoryTest | undefined => {
  const normalizedSearchName = normalizeTestName(searchName);
  
  // First try exact match
  let foundTest = tests.find(test => test.name === normalizedSearchName);
  
  // If not found, try case-insensitive match
  if (!foundTest) {
    foundTest = tests.find(test => 
      test.name.toLowerCase() === normalizedSearchName.toLowerCase()
    );
  }
  
  // If still not found, try partial match
  if (!foundTest) {
    foundTest = tests.find(test => 
      test.name.toLowerCase().includes(normalizedSearchName.toLowerCase()) ||
      normalizedSearchName.toLowerCase().includes(test.name.toLowerCase())
    );
  }
  
  return foundTest;
};
