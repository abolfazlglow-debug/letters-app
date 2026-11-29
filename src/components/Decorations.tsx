// تزئینات سبک SVG: قلب، گل و پروانه
export function Heart({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden fill="currentColor">
      <path d="M12 21s-7.5-4.6-10-9.3C.3 8.3 2.2 4 6.2 4c2.2 0 3.6 1.2 4.4 2.4h2.8C14.2 5.2 15.6 4 17.8 4c4 0 5.9 4.3 4.2 7.7C19.5 16.4 12 21 12 21z" />
    </svg>
  );
}
export function Flower({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 40" className={className} aria-hidden>
      {[0, 72, 144, 216, 288].map((r) => (
        <ellipse key={r} cx="20" cy="10" rx="6" ry="9" fill="currentColor" opacity="0.7" transform={`rotate(${r} 20 20)`} />
      ))}
      <circle cx="20" cy="20" r="5" className="fill-gold" />
    </svg>
  );
}
export function Butterfly({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 30" className={className} aria-hidden fill="currentColor">
      <path d="M20 15C15 2 2 0 3 10c1 6 8 6 17 5zM20 15C25 2 38 0 37 10c-1 6-8 6-17 5z" opacity="0.75" />
      <path d="M20 15c-4 4-11 12-6 13 3 1 5-6 6-13zM20 15c4 4 11 12 6 13-3 1-5-6-6-13z" opacity="0.5" />
      <rect x="19.3" y="8" width="1.4" height="16" rx="0.7" className="fill-gold" />
    </svg>
  );
}
