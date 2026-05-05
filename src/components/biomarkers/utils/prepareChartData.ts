
export interface BiomarkerData {
  date: string;
  heart_rate?: number;
  blood_pressure_systolic?: number;
  blood_pressure_diastolic?: number;
  oxygen_saturation?: number;
  respiration_rate?: number;
  hemoglobin?: number;
  hba1c?: number;
  total_cholesterol?: number;
  blood_glucose?: number;
  bilirubin?: number;
  hydration?: number;
  temperature?: number;
  hrv?: number;
  cardiac_risk?: number;
  cardiovascular_risk?: number;
  diabetes_risk?: number;
  metabolic_risk?: number;
  overall_health_risk?: number;
}

export function prepareChartData(
  data: BiomarkerData[], 
  label: string, 
  key: keyof BiomarkerData, 
  color: string
) {
  const validData = data.filter(item => item[key] !== undefined && item[key] !== null);
  
  return {
    labels: validData.map(item => item.date),
    datasets: [{
      label,
      data: validData.map(item => Number(item[key]) || 0),
      borderColor: color,
      backgroundColor: color + '20',
      fill: false,
      tension: 0.1
    }]
  };
}

export function getChartOptions() {
  return {
    responsive: true,
    plugins: {
      legend: {
        position: 'top' as const,
      },
      title: {
        display: false,
      },
    },
    scales: {
      y: {
        beginAtZero: false,
        grid: {
          color: 'rgba(0, 0, 0, 0.1)',
        },
      },
      x: {
        grid: {
          color: 'rgba(0, 0, 0, 0.1)',
        },
      },
    },
  };
}
