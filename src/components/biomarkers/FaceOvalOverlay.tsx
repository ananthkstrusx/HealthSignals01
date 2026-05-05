
import React from "react";

interface FaceOvalOverlayProps {
  width: number;
  height: number;
  postureValid?: boolean;
  distanceValid?: boolean;
}

const FaceOvalOverlay: React.FC<FaceOvalOverlayProps> = ({ 
  width, 
  height, 
  postureValid = true,
  distanceValid = true 
}) => {
  const overlayColor = postureValid && distanceValid ? "#3B82F6" : "#EF4444"; // Blue for good, red for bad
  
  // Calculate circle radius based on smaller dimension to ensure it's always a perfect circle
  const circleRadius = Math.min(width, height) * 0.35;
  const circleCenterY = height * 0.45; // Slightly above center

  return (
    <svg
      width="100%"
      height="100%"
      className="absolute inset-0 pointer-events-none"
      viewBox={`0 0 ${width} ${height}`}
      preserveAspectRatio="xMidYMid meet"
      style={{ zIndex: 5 }}
    >
      <defs>
        <mask id="faceCircleMask">
          <rect width={width} height={height} fill="white" />
          {/* Face circle cutout - perfect circle with equal radius */}
          <circle
            cx={width / 2}
            cy={circleCenterY}
            r={circleRadius}
            fill="black"
          />
        </mask>
      </defs>
      
      {/* Semi-transparent overlay */}
      <rect
        width={width}
        height={height}
        fill="rgba(0,0,0,0.4)"
        mask="url(#faceCircleMask)"
      />
      
      {/* Face circle border - perfect circle */}
      <circle
        cx={width / 2}
        cy={circleCenterY}
        r={circleRadius}
        fill="none"
        stroke={overlayColor}
        strokeWidth="3"
        strokeDasharray="8 4"
        style={{ 
          filter: "drop-shadow(0 2px 8px rgba(59, 130, 246, 0.6))"
        }}
      />
    </svg>
  );
};

export default FaceOvalOverlay;
