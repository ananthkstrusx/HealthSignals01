
export interface ChartConfig {
  theme: {
    light: string;
    dark: string;
  };
  colors: {
    pulse: {
      label: string;
      color: string;
    };
    respirationRate: {
      label: string;
      color: string;
    };
    spO2: {
      label: string;
      color: string;
    };
    systolicBP: {
      label: string;
      color: string;
    };
    diastolicBP: {
      label: string;
      color: string;
    };
    hrv: {
      label: string;
      color: string;
    };
    stressLevel: {
      label: string;
      color: string;
    };
  };
}

export const getChartConfig = (): ChartConfig => {
  return {
    theme: {
      light: '#ffffff',
      dark: '#1e293b'
    },
    colors: {
      pulse: {
        label: 'Heart Rate',
        color: '#ef4444'
      },
      respirationRate: {
        label: 'Resp. Rate',
        color: '#8b5cf6'
      },
      spO2: {
        label: 'SpO2',
        color: '#3b82f6'
      },
      systolicBP: {
        label: 'Systolic BP',
        color: '#f97316'
      },
      diastolicBP: {
        label: 'Diastolic BP',
        color: '#a855f7'
      },
      hrv: {
        label: 'HRV',
        color: '#10b981'
      },
      stressLevel: {
        label: 'Stress',
        color: '#f43f5e'
      }
    }
  };
};
