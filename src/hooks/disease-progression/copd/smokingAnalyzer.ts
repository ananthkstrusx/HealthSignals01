
export const analyzeSmoking = (socialHistoryData: any[]) => {
  // Check for smoking status in social history
  const smokingData = socialHistoryData?.find(entry => 
    entry.subcategory === 'tobacco_smoking' || 
    entry.category === 'substance_use' ||
    (entry.details && typeof entry.details === 'string' && 
     (entry.details.toLowerCase().includes('smok') || 
      entry.details.toLowerCase().includes('cigarette') ||
      entry.details.toLowerCase().includes('tobacco')))
  );
  
  const smokingStatus = smokingData?.status || smokingData?.details || 
    (smokingData ? 'Present in records' : null);

  console.log('Smoking data found:', smokingData, 'Status:', smokingStatus);

  // Check for tobacco use (chewing) in social history
  const tobaccoChewingData = socialHistoryData?.find(entry => 
    entry.subcategory === 'tobacco_chewing' || 
    (entry.category === 'substance_use' && entry.details && 
     typeof entry.details === 'string' && 
     (entry.details.toLowerCase().includes('chew') ||
      entry.details.toLowerCase().includes('tobacco')))
  );

  return {
    smokingStatus,
    tobaccoChewingData
  };
};
