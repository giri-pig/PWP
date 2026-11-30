import type { ReactNode } from 'react'
import { IconCalendar, IconHome, IconPeople, IconPerson } from './icons'

export type TabKey = 'home' | 'calendar' | 'appointments' | 'mypage'

const TABS: { key: TabKey; label: string; icon: ReactNode }[] = [
  { key: 'home', label: '홈', icon: <IconHome size={26} /> },
  { key: 'calendar', label: '캘린더', icon: <IconCalendar size={26} /> },
  { key: 'appointments', label: '약속', icon: <IconPeople size={26} /> },
  { key: 'mypage', label: '마이페이지', icon: <IconPerson size={26} /> },
]

interface Props {
  active: TabKey
  onChange: (tab: TabKey) => void
}

/** 하단 탭바 (홈 / 캘린더 / 약속 / 마이페이지) */
export default function BottomNav({ active, onChange }: Props) {
  return (
    <nav className="bottom-nav" aria-label="하단 메뉴">
      {TABS.map((t) => (
        <button
          key={t.key}
          type="button"
          className={`bottom-nav__item${t.key === active ? ' is-active' : ''}`}
          onClick={() => onChange(t.key)}
        >
          {t.icon}
          <span>{t.label}</span>
        </button>
      ))}
    </nav>
  )
}
