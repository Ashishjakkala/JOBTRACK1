function Logo({ size = 36, dark = false }) {
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" fill="none" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="jt-pin-bg" x1="0" y1="0" x2="40" y2="40" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#F5A65B" />
          <stop offset="100%" stopColor="#E8672C" />
        </linearGradient>
      </defs>
      <rect width="40" height="40" rx="11" fill="url(#jt-pin-bg)" />
      <circle cx="20" cy="18" r="8.5" stroke="white" strokeOpacity="0.55" strokeWidth="1.6" fill="none" />
      <path
        d="M20 11c-3.31 0-6 2.69-6 6 0 4.5 6 11 6 11s6-6.5 6-11c0-3.31-2.69-6-6-6Z"
        fill="white"
      />
      <circle cx="20" cy="17" r="2.3" fill={dark ? "#18181B" : "#E8672C"} />
    </svg>
  );
}

export default Logo;