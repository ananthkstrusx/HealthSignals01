
export const analyzeMedications = (medicationsData: any[], immunizationsData: any[]) => {
  // Check for respiratory medications with enhanced search
  const respiratoryMeds = medicationsData?.filter(med => {
    if (!med.name) return false;
    
    const medName = med.name.toLowerCase();
    const isRespiratory = medName.includes('broncho') ||
      medName.includes('inhaler') ||
      medName.includes('respiratory') ||
      medName.includes('albuterol') ||
      medName.includes('steroid') ||
      medName.includes('salbutamol') ||
      medName.includes('budesonide') ||
      medName.includes('ventolin') ||
      medName.includes('symbicort') ||
      medName.includes('advair') ||
      medName.includes('spiriva') ||
      medName.includes('combivent') ||
      medName.includes('flovent') ||
      medName.includes('pulmicort') ||
      medName.includes('xopenex') ||
      medName.includes('proventil') ||
      medName.includes('theo') ||
      medName.includes('theophylline') ||
      medName.includes('montelukast') ||
      medName.includes('singulair');
      
    console.log(`Checking medication: ${med.name}, isRespiratory: ${isRespiratory}`);
    return isRespiratory;
  });

  console.log('All medications:', medicationsData?.map(m => m.name));
  console.log('Respiratory medications found:', respiratoryMeds?.length || 0, respiratoryMeds?.map(m => m.name));

  // Check for COVID-19 vaccines with broader search
  const covidVaccines = immunizationsData?.filter(vaccine => 
    vaccine.name && (
      vaccine.name.toLowerCase().includes('covid') ||
      vaccine.name.toLowerCase().includes('pfizer') ||
      vaccine.name.toLowerCase().includes('moderna') ||
      vaccine.name.toLowerCase().includes('astrazeneca') ||
      vaccine.name.toLowerCase().includes('johnson') ||
      vaccine.name.toLowerCase().includes('biontech') ||
      vaccine.name.toLowerCase().includes('sars-cov-2')
    )
  );

  console.log('COVID vaccines found:', covidVaccines?.length || 0);

  return {
    respiratoryMeds,
    covidVaccines
  };
};
