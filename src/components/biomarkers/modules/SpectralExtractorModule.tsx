
import React, { useRef } from "react";
import FaceOvalOverlay from "../FaceOvalOverlay";

interface Props {
  videoRef: React.RefObject<HTMLVideoElement>;
  width: number;
  height: number;
}

export const SpectralExtractorModule: React.FC<Props> = ({
  videoRef, width, height
}) => (
  <div className="relative w-full flex items-center justify-center">
    <video
      ref={videoRef}
      width={width}
      height={height}
      className="rounded bg-black"
      muted
      playsInline
      style={{ zIndex: 2 }}
    />
    <FaceOvalOverlay width={width} height={height} />
  </div>
);
