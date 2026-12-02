// 날짜/시간 표시용 도우미 함수 모음 (화면에 보이는 한글 문구 형식은 피그마와 동일하게 맞춤)
const WEEK = ['일', '월', '화', '수', '목', '금', '토']

/** 'YYYY-MM-DD' -> 로컬 Date (타임존 밀림 방지를 위해 직접 분해) */
export function parseISO(iso: string): Date {
  const [y, m, d] = iso.split('-').map(Number)
  return new Date(y, m - 1, d)
}

export function toISO(d: Date): string {
  const mm = String(d.getMonth() + 1).padStart(2, '0')
  const dd = String(d.getDate()).padStart(2, '0')
  return `${d.getFullYear()}-${mm}-${dd}`
}

export const todayISO = () => toISO(new Date())

export function weekdayOf(iso: string): string {
  return WEEK[parseISO(iso).getDay()]
}

/** 11월 27일 (금) */
export function koDate(iso: string): string {
  const d = parseISO(iso)
  return `${d.getMonth() + 1}월 ${d.getDate()}일 (${WEEK[d.getDay()]})`
}

/** 11월 27일 금요일 (홈/목록 상단 날짜) */
export function koDateLong(d: Date = new Date()): string {
  return `${d.getMonth() + 1}월 ${d.getDate()}일 ${WEEK[d.getDay()]}요일`
}

/** 2026년 12월 3일 목요일 */
export function koFullDate(iso: string): string {
  const d = parseISO(iso)
  return `${d.getFullYear()}년 ${d.getMonth() + 1}월 ${d.getDate()}일 ${WEEK[d.getDay()]}요일`
}

/** 12/3(목) */
export function slashDate(iso: string): string {
  const d = parseISO(iso)
  return `${d.getMonth() + 1}/${d.getDate()}(${WEEK[d.getDay()]})`
}

/** 12/3 (목) - 시간 투표 카드용 */
export function slashDateSpaced(iso: string): string {
  const d = parseISO(iso)
  return `${d.getMonth() + 1}/${d.getDate()} (${WEEK[d.getDay()]})`
}

/** 11/30(월) ~ 12/6(일) */
export function slashRange(a: string, b: string): string {
  return `${slashDate(a)} ~ ${slashDate(b)}`
}

/** 12월 3일 (목) 에서 연도 없는 "12월 3일 (목)" */
export const koMonthDay = koDate

export function durationLabel(hours: number): string {
  return hours >= 5 ? '5시간 이상' : `${hours}시간`
}

export const hh = (h: number) => `${String(h).padStart(2, '0')}:00`

/** 19:00 ~ 21:00 */
export const timeRange = (s: number, e: number) => `${hh(s)} ~ ${hh(e)}`

/** 오후 7:00 - 9:00  (끝 시각의 오전/오후가 같으면 생략) */
export function koTimeRange(s: number, e: number): string {
  const part = (h: number) => (h % 24 < 12 ? '오전' : '오후')
  const clock = (h: number) => `${h % 12 === 0 ? 12 : h % 12}:00`
  const end = part(s) === part(e) ? clock(e) : `${part(e)} ${clock(e)}`
  return `${part(s)} ${clock(s)} - ${end}`
}

/** 시작일~종료일 사이 모든 날짜(YYYY-MM-DD) */
export function eachDate(start: string, end: string): string[] {
  const out: string[] = []
  const cur = parseISO(start)
  const last = parseISO(end)
  while (cur <= last && out.length < 31) {
    out.push(toISO(cur))
    cur.setDate(cur.getDate() + 1)
  }
  return out
}
