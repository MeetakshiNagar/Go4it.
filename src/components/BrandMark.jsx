export default function BrandMark({ size = 28 }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className="shrink-0"
    >
      <rect width="32" height="32" rx="8" fill="#E8F7F3" />
      <path
        d="M8 21.5L14 15.5L18 19L24 11.5"
        stroke="#35B6A4"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M19.5 11.5H24V16"
        stroke="#35B6A4"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="14" cy="15.5" r="2" fill="#A9E5DA" stroke="#1B7A6D" strokeWidth="1.2" />
    </svg>
  );
}
