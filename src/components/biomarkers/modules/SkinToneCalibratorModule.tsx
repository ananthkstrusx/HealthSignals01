
import React from "react";
import FitzpatrickScaleAdaptationModule from "../FitzpatrickScaleAdaptationModule";

interface Props {
  odRed: number[];
  odBlue: number[];
  fitzType: string;
}

export const SkinToneCalibratorModule: React.FC<Props> = ({
  odRed,
  odBlue,
  fitzType,
}) => (
  <FitzpatrickScaleAdaptationModule
    odRed={odRed}
    odBlue={odBlue}
    fitzType={fitzType as any}
  />
);
