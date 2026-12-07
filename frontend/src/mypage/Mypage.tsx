
import { getCurrentUserProfile } from '../session'
import './MyPage.css'

type Props = {
  me: string
  onLogout: () => void
  onOpenHistory: () => void
}

export default function MyPage({
  me,
  onLogout,
  onOpenHistory,
}: Props) {
  const profile = getCurrentUserProfile()

  const handleLogout = () => {
    if (window.confirm('로그아웃 하시겠어요?')) {
      onLogout()
    }
  }

  return (
    <div className="mypage-screen">
      <h1 className="mypage-title">마이페이지</h1>

      {/* 사용자 정보 */}
      <section className="mypage-profile">
        <div
          className="mypage-avatar"
          style={{
            backgroundColor:
              profile?.profile_color || '#D5806C',
          }}
        >
          {(profile?.nickname || me || '?').charAt(0)}
        </div>

        <div className="mypage-profile-info">
          <h2>{profile?.nickname || me}</h2>
          <p>{profile?.username || ''}</p>
        </div>
      </section>

      {/* 약속 관리 */}
      <section className="mypage-menu">
        <h3>약속 관리</h3>

        <button
          className="mypage-menu-button"
          onClick={onOpenHistory}
        >
          <span>지난 약속 기록</span>

          <svg
            width="24"
            height="24"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
          >
            <path d="M9 5L16 12L9 19" />
          </svg>
        </button>
      </section>

      {/* 로그아웃 */}
      <div className="mypage-logout-area">
        <button
          className="mypage-logout"
          onClick={handleLogout}
        >
          로그아웃
        </button>
      </div>
    </div>
  )
}
