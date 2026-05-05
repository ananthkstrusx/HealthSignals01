
export const analyzeSymptoms = (
  encountersData: any[], 
  clinicalNotesData: any[], 
  diagnosesData: any[], 
  allergiesData: any[]
) => {
  // Check encounters for respiratory symptoms with broader search
  const respiratorySymptoms = encountersData?.some(encounter => 
    (encounter.reason && (
      encounter.reason.toLowerCase().includes('breathless') ||
      encounter.reason.toLowerCase().includes('shortness of breath') ||
      encounter.reason.toLowerCase().includes('dyspnea') ||
      encounter.reason.toLowerCase().includes('sob') ||
      encounter.reason.toLowerCase().includes('respiratory')
    )) ||
    (encounter.summary && (
      encounter.summary.toLowerCase().includes('breathless') ||
      encounter.summary.toLowerCase().includes('shortness of breath') ||
      encounter.summary.toLowerCase().includes('dyspnea') ||
      encounter.summary.toLowerCase().includes('sob') ||
      encounter.summary.toLowerCase().includes('respiratory')
    ))
  );

  // Check clinical notes for sputum/cough symptoms
  const sputumSymptoms = clinicalNotesData?.some(note => 
    (note.content && (
      note.content.toLowerCase().includes('cough') ||
      note.content.toLowerCase().includes('sputum') ||
      note.content.toLowerCase().includes('phlegm') ||
      note.content.toLowerCase().includes('mucus')
    )) ||
    (note.title && (
      note.title.toLowerCase().includes('cough') ||
      note.title.toLowerCase().includes('sputum')
    ))
  );

  const wheezesSymptoms = clinicalNotesData?.some(note => 
    (note.content && (
      note.content.toLowerCase().includes('wheeze') ||
      note.content.toLowerCase().includes('auscultation') ||
      note.content.toLowerCase().includes('chest sounds') ||
      note.content.toLowerCase().includes('lung sounds') ||
      note.content.toLowerCase().includes('rhonchi') ||
      note.content.toLowerCase().includes('rales')
    )) ||
    (note.title && (
      note.title.toLowerCase().includes('chest exam') ||
      note.title.toLowerCase().includes('pulmonary')
    ))
  );

  // Check for lung diseases in diagnoses with broader search
  const lungDiseases = diagnosesData?.filter(diagnosis => 
    diagnosis.name && (
      diagnosis.name.toLowerCase().includes('lung') ||
      diagnosis.name.toLowerCase().includes('copd') ||
      diagnosis.name.toLowerCase().includes('asthma') ||
      diagnosis.name.toLowerCase().includes('respiratory') ||
      diagnosis.name.toLowerCase().includes('emphysema') ||
      diagnosis.name.toLowerCase().includes('bronchitis') ||
      diagnosis.name.toLowerCase().includes('pulmonary')
    )
  );

  console.log('Lung diseases found:', lungDiseases?.length || 0);

  // Check allergies from allergies table
  const hasAllergies = allergiesData && allergiesData.length > 0;

  console.log('Symptoms found:', {
    respiratory: respiratorySymptoms,
    sputum: sputumSymptoms,
    wheezes: wheezesSymptoms,
    allergies: hasAllergies
  });

  return {
    respiratorySymptoms,
    sputumSymptoms,
    wheezesSymptoms,
    lungDiseases,
    hasAllergies
  };
};
