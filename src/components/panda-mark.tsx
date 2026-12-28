/** Our panda. It blinks now and then, and looks up when the pointer is over it (see .panda-* in globals.css). */
export function PandaMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden>
      <circle cx="13" cy="14" r="9" fill="#1b2a17" stroke="#8a9a86" strokeWidth="1.2" />
      <circle cx="51" cy="14" r="9" fill="#1b2a17" stroke="#8a9a86" strokeWidth="1.2" />
      <path d="M32 7c16 0 27 11 27 25.5S47.5 58 32 58 5 47 5 32.5 16 7 32 7z" fill="#fff" stroke="#1b2a17" strokeWidth="2.5" />
      <ellipse cx="21" cy="32" rx="7.5" ry="9" transform="rotate(24 21 32)" fill="#1b2a17" />
      <ellipse cx="43" cy="32" rx="7.5" ry="9" transform="rotate(-24 43 32)" fill="#1b2a17" />
      <g className="panda-eyes" fill="#fff">
        <circle cx="22.5" cy="31.5" r="2.8" />
        <circle cx="41.5" cy="31.5" r="2.8" />
      </g>
      <ellipse cx="32" cy="42" rx="3.6" ry="2.5" fill="#1b2a17" />
      <path d="M27.5 46.5q2.3 2.6 4.5 0q2.2 2.6 4.5 0" fill="none" stroke="#1b2a17" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}
