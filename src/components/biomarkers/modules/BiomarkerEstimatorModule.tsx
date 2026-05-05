
import React from "react";
import BiomarkerEstimationModels from "../BiomarkerEstimationModels";

interface Props {
  odRed: number[];
  odGreen: number[];
  odBlue: number[];
  odYellow: number[];
  pulse?: number;
}

export const BiomarkerEstimatorModule: React.FC<Props> = ({
  odRed,
  odGreen,
  odBlue,
  odYellow,
  pulse = 75
}) => (
  <BiomarkerEstimationModels
    odRed={odRed}
    odGreen={odGreen}
    odBlue={odBlue}
    odYellow={odYellow}
    pulse={pulse}
  />
);
