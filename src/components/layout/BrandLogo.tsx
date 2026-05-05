
import React from "react";

// Use the new uploaded logo
const logoUrl = "/lovable-uploads/2dc10424-b387-4480-8bf8-ea4e2b2c95fa.png";

export const BrandLogo: React.FC<{ className?: string; alt?: string }> = ({
  className,
  alt = "Forecura Logo"
}) => {
  return (
    <img
      src={logoUrl}
      alt={alt}
      className={className || "h-10 w-auto"}
      draggable={false}
      style={{ objectFit: "contain", maxHeight: 48 }}
      onError={(e) => {
        console.error("Logo failed to load:", logoUrl);
        // Set a visible placeholder if logo fails
        e.currentTarget.style.display = 'none';
      }}
      onLoad={() => {
        console.log("Logo loaded successfully:", logoUrl);
      }}
    />
  );
};
