
export const analyzeAQI = (occupationEnvironmentData: any[]) => {
  const latestOccupationEnv = occupationEnvironmentData?.[0];
  let aqiValue = latestOccupationEnv?.air_quality_index;
  let aqiDescription = 'Not available';

  // Check for AQI in structured environmental notes or workplace hazards
  if (latestOccupationEnv) {
    // First check direct AQI value from occupation_environment table
    if (latestOccupationEnv.air_quality_index) {
      aqiValue = latestOccupationEnv.air_quality_index;
      aqiDescription = `AQI: ${aqiValue}`;
    }
    // Check structured_data for AQI (from social_history entries)
    else if (latestOccupationEnv.structured_data?.air_quality_index) {
      aqiValue = latestOccupationEnv.structured_data.air_quality_index;
      aqiDescription = `AQI: ${aqiValue} (from occupation data)`;
    }
    // Check environmental notes for AQI mentions
    else if (latestOccupationEnv.environmental_notes) {
      const envNotes = latestOccupationEnv.environmental_notes.toLowerCase();
      if (envNotes.includes('aqi')) {
        const aqiMatch = envNotes.match(/aqi[:\s>]*(\d+)/i);
        if (aqiMatch) {
          aqiValue = parseInt(aqiMatch[1]);
          aqiDescription = `AQI: ${aqiValue} (from notes)`;
        } else if (envNotes.includes('aqi > 500') || envNotes.includes('aqi>500')) {
          aqiValue = 500;
          aqiDescription = 'AQI > 500 (Poor Air Quality)';
        }
      } else if (envNotes.includes('poor air quality')) {
        aqiValue = 400; // Assume poor air quality means high AQI
        aqiDescription = 'Poor Air Quality (estimated AQI: 400)';
      } else if (envNotes.includes('good air quality')) {
        aqiValue = 50; // Good air quality
        aqiDescription = 'Good Air Quality (estimated AQI: 50)';
      }
    }
    // Check environmental exposures for air quality indicators
    else if (latestOccupationEnv.environmental_exposures) {
      const exposures = Array.isArray(latestOccupationEnv.environmental_exposures) 
        ? latestOccupationEnv.environmental_exposures 
        : [];
      
      const airQualityExposure = exposures.find((exposure: string) => 
        exposure && (
          exposure.toLowerCase().includes('poor air quality') ||
          exposure.toLowerCase().includes('bad air quality') ||
          exposure.toLowerCase().includes('air quality')
        )
      );
      
      if (airQualityExposure) {
        if (airQualityExposure.toLowerCase().includes('poor')) {
          aqiValue = 400; // Assume poor air quality means high AQI
          aqiDescription = 'Poor Air Quality (estimated AQI: 400)';
        } else if (airQualityExposure.toLowerCase().includes('good')) {
          aqiValue = 50; // Good air quality
          aqiDescription = 'Good Air Quality (estimated AQI: 50)';
        } else {
          aqiDescription = airQualityExposure;
        }
      }
    }
  }

  console.log('Enhanced AQI check:', { 
    latestOccupationEnv, 
    aqiValue, 
    aqiDescription,
    structuredDataAQI: latestOccupationEnv?.structured_data?.air_quality_index,
    environmentalExposures: latestOccupationEnv?.environmental_exposures,
    environmentalNotes: latestOccupationEnv?.environmental_notes
  });

  return {
    aqiValue,
    aqiDescription
  };
};
