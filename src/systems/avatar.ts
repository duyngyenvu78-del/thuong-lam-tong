/** Chân dung mực vẽ + màu nước nhạt, dựng bằng SVG (không chứa chuỗi người dùng) */
const WASHES = ['#2D665B', '#9E3B33', '#B58F4E', '#4E6E82', '#6B5B7B', '#5E6B66']
const INK = '#1E2421'

function svg(body: string, wash: string, paper = '#F5EFE4') {
  const s = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96">
<rect width="96" height="96" fill="${paper}"/>
<circle cx="38" cy="36" r="30" fill="${wash}" opacity=".16"/>
<circle cx="60" cy="58" r="32" fill="${wash}" opacity=".12"/>
<g stroke="${INK}" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" fill="none">${body}</g></svg>`
  return `data:image/svg+xml;utf8,${encodeURIComponent(s)}`
}

/** aged: sắc mực cũ cho chân dung Tổ sư trong Từ Đường */
export function discipleAvatar(seed: number, gender: 'm' | 'f', aged = false) {
  const wash = aged ? '#8A6D3B' : WASHES[seed % WASHES.length]
  const female = gender === 'f'
  const hair = female
    ? `<path d="M29 46C26 22 40 17 48 17s22 5 19 29c2 12 3 20 7 25-8 0-12-5-12-12M29 46c-2 12-3 20-7 25 8 0 12-5 12-12" fill="${INK}" fill-opacity=".85"/>
<circle cx="62" cy="19" r="6" fill="${INK}"/><path d="M54 15l18 6" stroke="#9E3B33"/>`
    : `<path d="M31 44C28 24 40 20 48 20s20 4 17 24c-4-9-9-12-13-13-5 6-14 8-21 13z" fill="${INK}" fill-opacity=".85"/>
<ellipse cx="48" cy="15" rx="7" ry="6" fill="${INK}"/><path d="M36 17h24" stroke="#B58F4E"/>`
  return svg(
    `<path d="M14 96c3-20 17-27 34-27s31 7 34 27" fill="${wash}" fill-opacity=".45"/>
<path d="M37 71l11 17 11-17M48 88v8"/>
<path d="M41 62v8q7 6 14 0v-8" fill="#EFDCC3"/>
<path d="M32 42c0-14 7-19 16-19s16 5 16 19c0 13-8 23-16 23s-16-10-16-23z" fill="#F3E3CC"/>
${hair}
<path d="M37 43q4-2 8 0M51 43q4-2 8 0M39 49h4M53 49h4M48 48v7h-2M43 59q5 ${2 + (seed % 3)} 10 0"/>`,
    wash,
    aged ? '#E6D8B8' : '#F5EFE4',
  )
}

export function macLaoAvatar() {
  return svg(
    `<path d="M10 96c4-24 20-30 38-30s34 6 38 30" fill="#2D665B" fill-opacity=".35"/>
<path d="M30 42c0-15 8-21 18-21s18 6 18 21c0 10-6 18-18 18s-18-8-18-18z" fill="#F3E3CC"/>
<path d="M30 40C24 22 38 14 48 14s24 8 18 26c-3-10-9-14-18-14s-15 4-18 14z" fill="#fff"/>
<ellipse cx="48" cy="11" rx="7" ry="5" fill="#fff"/><path d="M37 12h22" stroke="#B58F4E"/>
<path d="M33 52c-4 16 4 30 15 40 11-10 19-24 15-40-5 6-9 5-15 2-6 3-10 4-15-2z" fill="#fff"/>
<path d="M36 38q6-5 10 0M50 38q4-5 10 0M36 38q-6 1-8 9M60 38q6 1 8 9M39 44h5M52 44h5M48 43v7M48 54q-6 6-13 4M48 54q6 6 13 4M42 66q2 12 6 18M55 66q-1 9-4 13"/>`,
    '#2D665B',
  )
}
