/** Ấn triện Thương Lam Tông */
export default function Seal({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 120 120" className={className} role="img" aria-label="蒼嵐宗">
      <circle cx="60" cy="60" r="57" fill="none" stroke="#C5A265" strokeWidth="1.5" />
      <circle cx="60" cy="60" r="52" fill="none" stroke="#C5A265" strokeWidth=".6" strokeDasharray="3 4" />
      <rect x="24" y="24" width="72" height="72" rx="7" fill="#9E3B33" stroke="#C5A265" strokeWidth="2.5" />
      <rect x="30" y="30" width="60" height="60" rx="3" fill="none" stroke="#F5EFE4" strokeWidth="1.2" />
      <g fill="#F5EFE4" fontFamily="var(--font-serif)" fontWeight="700" textAnchor="middle">
        <text x="74" y="58" fontSize="26">蒼</text>
        <text x="74" y="85" fontSize="26">嵐</text>
        <text x="46" y="73" fontSize="28">宗</text>
      </g>
    </svg>
  )
}
