/** Cozy sleeping critter mascot used for empty states ("No Mail Yet"). */
export default function SleepingCritter({ className = 'h-32 w-40' }) {
  return (
    <div className={`relative ${className}`} aria-hidden>
      <svg viewBox="0 0 160 120" className="h-full w-full">
        {/* Cushion */}
        <ellipse cx="80" cy="100" rx="66" ry="14" fill="#E3DCCB" />
        <ellipse cx="80" cy="96" rx="58" ry="11" fill="#EAE3D2" />
        {/* Tail */}
        <path d="M118 88c18-2 26-18 18-30-4 10-14 16-26 18z" fill="#D9A46A" />
        <path d="M134 60c-2 6-6 10-11 13 5 0 11-4 13-10z" fill="#FAF6EC" />
        {/* Body */}
        <ellipse cx="82" cy="78" rx="44" ry="24" fill="#E3B27C" />
        <ellipse cx="80" cy="84" rx="30" ry="13" fill="#F3D9B5" />
        {/* Head */}
        <circle cx="52" cy="70" r="22" fill="#E3B27C" />
        {/* Ears */}
        <path d="M36 54l-4-16 14 9z" fill="#D9A46A" />
        <path d="M58 49l8-14 4 16z" fill="#D9A46A" />
        <path d="M37 51l-1.5-8 6 4.5z" fill="#F4C9B8" />
        <path d="M61 48l4-7 1.5 8z" fill="#F4C9B8" />
        {/* Face */}
        <ellipse cx="50" cy="77" rx="12" ry="8" fill="#FAF0DF" />
        <path d="M40 69q4 3 8 0" fill="none" stroke="#3E3126" strokeWidth="2.2" strokeLinecap="round" />
        <path d="M54 69q4 3 8 0" fill="none" stroke="#3E3126" strokeWidth="2.2" strokeLinecap="round" />
        <ellipse cx="51" cy="75" rx="2.4" ry="1.7" fill="#3E3126" />
        <ellipse cx="37" cy="75" rx="3.4" ry="2" fill="#F2A08C" opacity="0.6" />
        <ellipse cx="65" cy="75" rx="3.4" ry="2" fill="#F2A08C" opacity="0.6" />
        {/* Paws */}
        <ellipse cx="60" cy="94" rx="8" ry="4.5" fill="#F3D9B5" />
        <ellipse cx="76" cy="96" rx="8" ry="4.5" fill="#F3D9B5" />
        {/* Nightcap */}
        <path d="M34 56c4-16 26-22 36-10-10-2-26 2-36 10z" fill="#F5C754" />
        <circle cx="72" cy="45" r="4" fill="#FAF6EC" />
      </svg>
      <span className="animate-zzz absolute left-[52%] top-[6%] font-display text-sm font-bold text-taupe">z</span>
      <span
        className="animate-zzz absolute left-[60%] top-0 font-display text-lg font-bold text-taupe"
        style={{ animationDelay: '0.9s' }}
      >
        Z
      </span>
    </div>
  );
}
