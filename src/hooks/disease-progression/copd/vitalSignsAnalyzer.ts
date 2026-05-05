
export const analyzeVitalSigns = (healthPrescreeningData: any[], vitalSignsData: any[]) => {
  const latestPrescreening = healthPrescreeningData?.[0];
  const latestVitalSigns = vitalSignsData?.[0];
  
  // Check O2 Saturation (SpO2) from both tables
  let o2SaturationValue = latestPrescreening?.o2_saturation;
  let o2SaturationSource = 'health_prescreening';
  
  // If not found in prescreening, check vital signs
  if (!o2SaturationValue && latestVitalSigns?.oxygen_saturation) {
    o2SaturationValue = latestVitalSigns.oxygen_saturation;
    o2SaturationSource = 'vital_signs';
  }

  console.log('O2 Saturation value found:', o2SaturationValue, 'from:', o2SaturationSource);

  // Check Heart Rate (Pulse Rate) from both tables
  let heartRateValue = latestPrescreening?.heart_rate;
  let heartRateSource = 'health_prescreening';
  
  // If not found in prescreening, check vital signs
  if (!heartRateValue && latestVitalSigns?.heart_rate) {
    heartRateValue = latestVitalSigns.heart_rate;
    heartRateSource = 'vital_signs';
  }

  console.log('Heart rate value found:', heartRateValue, 'from:', heartRateSource);

  return {
    o2SaturationValue,
    o2SaturationSource,
    heartRateValue,
    heartRateSource
  };
};
