const lantern = (x: number, delay: number) => (
  <g transform={`translate(${x} 390)`}>
    <g className="animate-sway" style={{ animationDelay: `${delay}s`, transformOrigin: '0 0' }}>
      <path d="M0 0v18" stroke="#1E2421" strokeWidth="1.5" />
      <ellipse cy="31" rx="10" ry="13" fill="#9E3B33" stroke="#C5A265" strokeWidth="1.5" />
      <path d="M-6 19h12M-6 43h12M0 44v12" stroke="#C5A265" strokeWidth="1.5" />
    </g>
  </g>
)

const crane = (y: number, size: number, delay: number) => (
  <g className="animate-fly" style={{ animationDelay: `${delay}s` }}>
    <g transform={`translate(0 ${y}) scale(${size})`} fill="none" stroke="#1E2421" strokeWidth="1.8" strokeLinecap="round">
      <path d="M0 0q14-16 30-2q16-14 30 2M30-2v9l-9 5M30 7l14 2" />
    </g>
  </g>
)

/** Tranh sơn môn phân lớp: núi xa, mây, hạc, cổng núi, đèn lồng */
export default function Scenery({ dim = false }: { dim?: boolean }) {
  return (
    <svg viewBox="0 0 390 720" preserveAspectRatio="xMidYMid slice" className={`absolute inset-0 size-full ${dim ? 'opacity-35' : ''}`} aria-hidden>
      <defs>
        <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ECE3D2" />
          <stop offset=".55" stopColor="#F5EFE4" />
          <stop offset="1" stopColor="#B9C4B8" />
        </linearGradient>
      </defs>
      <rect width="390" height="720" fill="url(#sky)" />
      <circle cx="292" cy="150" r="34" fill="#C5A265" opacity=".35" />
      <path className="animate-drift" d="M-40 390L40 250l30 50 60-130 55 120 40-60 70 120 50-80 85 130v80H-40z" fill="#5E6B66" opacity=".3" />
      <g className="animate-drift" style={{ animationDuration: '30s', animationDirection: 'alternate-reverse' }} fill="#F5EFE4" opacity=".85">
        <ellipse cx="90" cy="375" rx="150" ry="18" />
        <ellipse cx="320" cy="345" rx="110" ry="12" />
      </g>
      <path className="animate-drift" style={{ animationDuration: '55s' }} d="M-40 490L60 340l40 60 50-70 70 130 80-150 60 100 70-50v200H-40z" fill="#2D665B" opacity=".55" />
      {crane(190, 0.8, 0)}
      {crane(225, 0.5, -5)}
      {crane(170, 0.4, -11)}
      <path d="M-20 590q90-90 190-70t240-60v280H-20z" fill="#1F4A42" />
      <g fill="#162E29" stroke="#C5A265" strokeWidth="1.2">
        <path d="M128 440h134l-18-18q-49-6-49-22q0 16-49 22z" />
        <path d="M144 440h11v82h-11zM235 440h11v82h-11zM150 456h90v10h-90z" />
      </g>
      <g fill="#F5EFE4" opacity=".55">
        <ellipse className="animate-drift" cx="80" cy="540" rx="170" ry="16" />
        <ellipse cx="340" cy="515" rx="90" ry="10" />
      </g>
      <path d="M-20 640q120-60 220-10t210-30v140H-20z" fill="#162E29" />
      <path d="M0 390h80M310 390h80" stroke="#1E2421" strokeWidth="2" />
      {lantern(34, 0)}
      {lantern(356, -1.6)}
    </svg>
  )
}
