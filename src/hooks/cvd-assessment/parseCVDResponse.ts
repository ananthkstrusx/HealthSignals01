
interface CVDAssessmentResult {
  risk_score: number;
  confidence_score: number;
  risk_level: 'low' | 'moderate' | 'high' | 'very_high';
  recommendations: string[];
  heart_risk_score: number;
  framingham_score: number;
  heart_risk_level: string;
  framingham_risk_level: string;
}

export function parseCVDResponse(responseData: any): CVDAssessmentResult | null {
  try {
    console.log('CVD Raw Response Data:', responseData);
    
    // Extract the actual API response - handle different response structures
    let apiResponse;
    if (responseData.data?.apiResponse) {
      apiResponse = responseData.data.apiResponse;
    } else if (responseData.apiResponse) {
      apiResponse = responseData.apiResponse;
    } else if (responseData.Data) {
      apiResponse = responseData;
    } else {
      console.error('Invalid API response structure:', responseData);
      return null;
    }
    
    console.log('CVD API Processed Response:', apiResponse);
    
    if (!apiResponse.Data || !Array.isArray(apiResponse.Data) || apiResponse.Data.length === 0) {
      console.error('No prediction data in response:', apiResponse);
      return null;
    }
    
    const dataItem = apiResponse.Data[0];
    console.log('CVD Data Item:', dataItem);
    
    // Check if we have the prediction data
    if (!dataItem.Prediction) {
      console.error('No prediction data in data item:', dataItem);
      return null;
    }
    
    const prediction = dataItem.Prediction;
    console.log('CVD Prediction Data:', prediction);
    
    // Extract heart risk data
    let heartRiskScore = 0;
    let heartRiskLevel = 'Unknown';
    if (prediction.HeartRisk && typeof prediction.HeartRisk === 'object') {
      heartRiskScore = prediction.HeartRisk.Score || 0;
      heartRiskLevel = prediction.HeartRisk.Risk || 'Unknown';
    }
    
    // Extract framingham risk data
    let framinghamScore = 0;
    let framinghamRiskLevel = 'Unknown';
    if (prediction.FraminghamRisk && typeof prediction.FraminghamRisk === 'object') {
      framinghamScore = prediction.FraminghamRisk.Score || 0;
      framinghamRiskLevel = prediction.FraminghamRisk.Risk || 'Unknown';
    }
    
    console.log('Extracted scores - Heart:', heartRiskScore, 'Framingham:', framinghamScore);
    
    // Use the higher of the two scores as primary risk score
    const finalRiskScore = Math.max(heartRiskScore, framinghamScore);
    
    // Determine risk level based on score
    let riskLevel: 'low' | 'moderate' | 'high' | 'very_high' = 'low';
    if (finalRiskScore >= 75) {
      riskLevel = 'very_high';
    } else if (finalRiskScore >= 60) {
      riskLevel = 'high';
    } else if (finalRiskScore >= 40) {
      riskLevel = 'moderate';
    } else {
      riskLevel = 'low';
    }

    // Extract recommendations from medical protocol
    let recommendations: string[] = [];
    if (prediction.MedicalProtocol?.Management?.GeneralAdvice) {
      recommendations.push(prediction.MedicalProtocol.Management.GeneralAdvice);
    }
    if (prediction.MedicalProtocol?.Medication?.GeneralTreatment) {
      recommendations.push(prediction.MedicalProtocol.Medication.GeneralTreatment);
    }
    if (prediction.MedicalProtocol?.Management?.RepeatVisit?.Comments) {
      recommendations.push(prediction.MedicalProtocol.Management.RepeatVisit.Comments);
    }
    
    // Add top risk contributors if available
    if (prediction.HeartRisk?.TopRiskContributors && Array.isArray(prediction.HeartRisk.TopRiskContributors)) {
      const contributors = prediction.HeartRisk.TopRiskContributors.join(', ');
      recommendations.push(`Key risk factors: ${contributors}`);
    }

    const assessmentResult: CVDAssessmentResult = {
      risk_score: finalRiskScore,
      confidence_score: 95, // Default confidence
      risk_level: riskLevel,
      recommendations: recommendations,
      heart_risk_score: heartRiskScore,
      framingham_score: framinghamScore,
      heart_risk_level: heartRiskLevel,
      framingham_risk_level: framinghamRiskLevel
    };

    console.log('Final CVD Assessment Result:', assessmentResult);
    return assessmentResult;
  } catch (error) {
    console.error('Error parsing CVD response:', error);
    return null;
  }
}
