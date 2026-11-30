import { IconBack } from './icons'

interface Props {
  title: string
  onBack: () => void
  /** 'left' 는 약속 확정 상세(12번) 화면처럼 제목을 뒤로가기 옆에 붙일 때 */
  align?: 'center' | 'left'
}

/** 상단 바: 뒤로가기 + 제목 */
export default function Header({ title, onBack, align = 'center' }: Props) {
  return (
    <header className={`header header--${align}`}>
      <button type="button" className="header__back" aria-label="뒤로가기" onClick={onBack}>
        <IconBack size={26} />
      </button>
      <h1 className="header__title">{title}</h1>
      <span className="header__spacer" />
    </header>
  )
}
