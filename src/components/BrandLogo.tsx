export default function BrandLogo() {
  return (
    <span className="brandLockup">
      <svg
        className="brandMark"
        viewBox="0 0 32 32"
        width="30"
        height="30"
        fill="none"
        aria-hidden="true"
      >
        <rect width="32" height="32" fill="#1836c1" />
        <rect
          x="4"
          y="5"
          width="24"
          height="22"
          stroke="#d9ff76"
          strokeWidth="2"
        />
        <path d="M13 11.5L22 16L13 20.5V11.5Z" fill="#d9ff76" />
        <line
          x1="4"
          y1="9"
          x2="28"
          y2="9"
          stroke="#f2a7d8"
          strokeWidth="1.5"
        />
        <line
          x1="4"
          y1="23"
          x2="28"
          y2="23"
          stroke="#f2a7d8"
          strokeWidth="1.5"
        />
      </svg>
      <span className="brandWordmark">
        MOVIE<span>FINDER</span>
      </span>
    </span>
  );
}
