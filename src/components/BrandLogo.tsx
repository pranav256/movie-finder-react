export default function BrandLogo() {
  return (
    <span className="brandLockup">
      <svg
        className="brandMark"
        viewBox="0 0 32 32"
        width="26"
        height="26"
        fill="none"
        aria-hidden="true"
      >
        <rect width="32" height="32" rx="7" fill="#0a0a0a" />
        <rect
          x="0.75"
          y="0.75"
          width="30.5"
          height="30.5"
          rx="6.25"
          stroke="#ffffff"
          strokeOpacity="0.18"
          strokeWidth="1.5"
        />
        <path d="M12.5 10.25L22.5 16L12.5 21.75V10.25Z" fill="#ffffff" />
      </svg>
      <span className="brandWordmark">MovieFinder</span>
    </span>
  );
}
