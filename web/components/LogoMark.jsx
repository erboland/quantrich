// The mark: a shield with a Q tail, on the brand blue. The same drawing is the favicon (app/icon.svg) and the touch icon.
export default function LogoMark({ size = 26, className }) {
  return (
    <svg className={className} width={size} height={size} viewBox="0 0 32 32" aria-hidden="true" focusable="false">
      <rect width="32" height="32" rx="7" fill="#1d3fe0" />
      <path d="M16 5 25.2 8.1V15.4C25.2 20.9 21.5 24.8 16 27 10.5 24.8 6.8 20.9 6.8 15.4V8.1Z" fill="none" stroke="#fff" strokeWidth="3.6" strokeLinejoin="round" />
      <path d="M18.6 18.6 26.4 27.2" stroke="#1d3fe0" strokeWidth="7.2" />
      <path d="M19 19 25.6 26.3" stroke="#fff" strokeWidth="3.6" strokeLinecap="round" />
    </svg>
  );
}
