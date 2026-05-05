
import React from "react";
import { BiomarkerEstimationPanel } from "../BiomarkerEstimationPanel";

interface Props {
  input: {
    green: number[];
    red: number[];
    blue: number[];
    yellow: number[];
    fitzType: string;
    fs: number;
  }
}

export const EstimatedBiomarkerPreviewModule: React.FC<Props> = ({ input }) => (
  <BiomarkerEstimationPanel input={input} />
);
