import React from "react";
import logoSrc from "../assets/jobtrack-logo.png";

const Logo = ({
  size = 40,
  className = "",
  alt = "JobTrack logo",
}) => {
  return (
    <img
      src={logoSrc}
      width={size}
      height={size}
      alt={alt}
      className={className}
      draggable="false"
      style={{
        width: `${size}px`,
        height: `${size}px`,
        objectFit: "contain",
        display: "block",
        flexShrink: 0,
      }}
    />
  );
};

export default Logo;
