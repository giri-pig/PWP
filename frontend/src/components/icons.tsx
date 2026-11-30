// 화면에서 쓰는 아이콘 모음 (SVG, 색은 부모 color 를 따라감 = currentColor)
import type { ReactNode } from 'react'

interface IconProps {
  size?: number
}

function Svg({ size = 24, children }: IconProps & { children: ReactNode }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {children}
    </svg>
  )
}

export const IconBack = (p: IconProps) => (
  <Svg {...p}>
    <path d="M15 5l-7 7 7 7" strokeWidth="2.2" />
  </Svg>
)

export const IconChevronRight = (p: IconProps) => (
  <Svg {...p}>
    <path d="M9 5l7 7-7 7" strokeWidth="2.2" />
  </Svg>
)

export const IconHome = (p: IconProps) => (
  <Svg {...p}>
    <path d="M3.5 11.2L12 3.5l8.5 7.7V19a1.5 1.5 0 0 1-1.5 1.5h-3.5V14h-7v6.5H5A1.5 1.5 0 0 1 3.5 19z" />
  </Svg>
)

export const IconCalendar = (p: IconProps) => (
  <Svg {...p}>
    <rect x="3.5" y="5" width="17" height="15.5" rx="3" />
    <path d="M3.5 10h17M8 3v4M16 3v4" />
  </Svg>
)

export const IconPeople = (p: IconProps) => (
  <Svg {...p}>
    <circle cx="9" cy="8.5" r="3.4" />
    <path d="M2.8 20c0-3.6 2.8-5.7 6.2-5.7s6.2 2.1 6.2 5.7" />
    <path d="M15.6 5.4a3.2 3.2 0 0 1 0 6.2M17.6 14.6c2.2.6 3.6 2.4 3.6 5.4" />
  </Svg>
)

export const IconPerson = (p: IconProps) => (
  <Svg {...p}>
    <circle cx="12" cy="8" r="4" />
    <path d="M4.5 20.5c0-4 3.4-6.2 7.5-6.2s7.5 2.2 7.5 6.2" />
  </Svg>
)

export const IconPlus = (p: IconProps) => (
  <Svg {...p}>
    <path d="M12 4.5v15M4.5 12h15" strokeWidth="2" />
  </Svg>
)

export const IconMinus = (p: IconProps) => (
  <Svg {...p}>
    <path d="M4.5 12h15" strokeWidth="2" />
  </Svg>
)

export const IconCheck = (p: IconProps) => (
  <Svg {...p}>
    <path d="M5 12.8l4.4 4.4L19 7.6" strokeWidth="2.4" />
  </Svg>
)

export const IconClock = (p: IconProps) => (
  <Svg {...p}>
    <circle cx="12" cy="12" r="9" />
    <path d="M12 7v5.2l3.2 2" />
  </Svg>
)

export const IconLock = (p: IconProps) => (
  <Svg {...p}>
    <rect x="5" y="10.5" width="14" height="10" rx="2.5" />
    <path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5" />
  </Svg>
)

export const IconAlert = (p: IconProps) => (
  <Svg {...p}>
    <circle cx="12" cy="12" r="9.5" strokeWidth="2" />
    <path d="M12 7v6.2M12 16.6v.4" strokeWidth="2.2" />
  </Svg>
)

export const IconCheckCircle = (p: IconProps) => (
  <Svg {...p}>
    <circle cx="12" cy="12" r="9" />
    <path d="M8 12.4l2.7 2.7L16 9.6" />
  </Svg>
)

/** 취소 확인 모달의 채워진 "캘린더 X" 아이콘 */
export const IconCalendarX = ({ size = 36 }: IconProps) => (
  <svg width={size} height={size} viewBox="0 0 36 36" aria-hidden="true">
    <rect x="3" y="6" width="30" height="27" rx="5" fill="currentColor" />
    <rect x="3" y="6" width="30" height="8" rx="4" fill="currentColor" />
    <rect x="9" y="2" width="3.4" height="8" rx="1.7" fill="currentColor" />
    <rect x="23.6" y="2" width="3.4" height="8" rx="1.7" fill="currentColor" />
    <path d="M14 19.5l8 8M22 19.5l-8 8" stroke="#fff" strokeWidth="2.6" strokeLinecap="round" />
  </svg>
)

/** 로고 마크: 겹쳐진 두 원 */
export const LogoMark = () => (
  <svg width="30" height="22" viewBox="0 0 30 22" aria-hidden="true">
    <circle cx="11" cy="11" r="10" fill="#f07867" />
    <circle cx="20.5" cy="12" r="7.5" fill="#fda295" />
  </svg>
)
