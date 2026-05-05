
import React from "react";

interface FaceAdjustmentHelperProps {
  postureValid?: boolean;
  distanceValid?: boolean;
  tiltDetected?: boolean;
}

const FaceAdjustmentHelper: React.FC<FaceAdjustmentHelperProps> = ({
  postureValid = true,
  distanceValid = true,
  tiltDetected = false
}) => {
  // Only show when there are actual positioning issues
  const hasIssues = !postureValid || !distanceValid || tiltDetected;
  
  if (!hasIssues) {
    return null;
  }

  const getGuidanceMessage = () => {
    if (!postureValid && tiltDetected) return "Keep head straight";
    if (!postureValid) return "Hold device vertical";
    if (!distanceValid) return "Adjust distance";
    return "";
  };

  const getMessageColor = () => {
    if (!postureValid || tiltDetected) {
      return "text-red-100 bg-red-600/90 border-red-400";
    }
    if (!distanceValid) {
      return "text-amber-100 bg-amber-600/90 border-amber-400";
    }
    return "text-white bg-black/60 border-white";
  };

  return (
    <div className="absolute bottom-16 left-4 right-4 z-10 flex justify-center pointer-events-none">
      <span className={`rounded-full px-4 py-2 text-sm font-medium border shadow-lg ${getMessageColor()}`}>
        {getGuidanceMessage()}
      </span>
    </div>
  );
};

export default FaceAdjustmentHelper;
