// 화면에서 같이 쓰는 모양(Tailwind 클래스). 누르는 곳은 모두 높이 44px 이상.
const base =
  'inline-flex min-h-11 items-center justify-center rounded-lg px-4 text-base font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 disabled:opacity-50'

export const btnPrimary = `${base} bg-indigo-600 text-white hover:bg-indigo-700`
export const btnSecondary = `${base} border border-gray-300 bg-white text-gray-800 hover:bg-gray-50`
export const btnDanger = `${base} bg-red-600 text-white hover:bg-red-700`
export const btnDangerOutline = `${base} border border-red-300 bg-white text-red-700 hover:bg-red-50`
export const btnLink = `${base} px-3 text-indigo-700 underline`

export const inputClass =
  'block min-h-11 w-full min-w-0 rounded-lg border border-gray-300 bg-white px-3 py-2 text-base focus-visible:outline-2 focus-visible:outline-indigo-600'

export const chipBase =
  'inline-flex min-h-11 max-w-full items-center rounded-full border px-4 text-base focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600'
export const chipOff = `${chipBase} border-gray-300 bg-white text-gray-800`
export const chipOn = `${chipBase} border-indigo-600 bg-indigo-600 text-white`

// 홈 목록처럼 촘촘한 칩: 한 줄로 늘어서고 가로로 밀어서 본다
const chipTightBase =
  'inline-flex min-h-11 shrink-0 items-center whitespace-nowrap rounded-full border px-3 text-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600'
export const chipTightOff = `${chipTightBase} border-gray-300 bg-white text-gray-800`
export const chipTightOn = `${chipTightBase} border-indigo-600 bg-indigo-600 text-white`

export const cardClass = 'min-w-0 rounded-xl border border-gray-200 bg-white p-4 shadow-sm'
export const labelClass = 'mb-1 block text-sm font-semibold text-gray-700'
