
import React from "react";

interface ImagePreviewProps {
  previewUrl: string | null;
}

export function ImagePreview({ previewUrl }: ImagePreviewProps) {
  if (!previewUrl) return null;
  
  return (
    <div className="relative w-full max-w-xs mx-auto mt-2">
      <img 
        src={previewUrl} 
        alt="Preview" 
        className="max-h-48 max-w-full mx-auto rounded-md object-contain"
      />
    </div>
  );
}
