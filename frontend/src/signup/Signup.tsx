import { useState } from 'react'
import type { FormEvent } from 'react'
import './Signup.css'

interface SignupProps {
  onBack: () => void
}

const profileColors = [
  '#D5806C',
  '#8098E0',
  '#77AE98',
  '#E5B956',
  '#8E7CD5',
  '#D18EAD',
]

const colorNames = [
  '코랄',
  '파란색',
  '초록색',
  '노란색',
  '보라색',
  '분홍색',
]

function Signup({ onBack }: SignupProps) {
  const [userId, setUserId] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [nickname, setNickname] = useState('')
  const [selectedColor, setSelectedColor] = useState(profileColors[0])

// 아이디 중복확인
const handleCheckId = async () => {
  const idRegex = /^[a-zA-Z0-9]{4,12}$/

  if (!idRegex.test(userId)) {
    alert('아이디는 영문, 숫자 4~12자로 입력해 주세요.')
    return
  }

  try {
    const response = await fetch(
      `/api/auth/check-id?username=${encodeURIComponent(userId)}`
    )

    const data = await response.json()

    if (!response.ok) {
      alert(data.error || '중복확인에 실패했습니다.')
      return
    }

    if (data.available) {
      alert('사용 가능한 아이디입니다.')
    } else {
      alert('이미 사용 중인 아이디입니다.')
    }
  } catch {
    alert('서버에 연결할 수 없습니다.')
  }
}

// 회원가입
const handleSignup = async (e: FormEvent<HTMLFormElement>) => {
  e.preventDefault()

  const idRegex = /^[a-zA-Z0-9]{4,12}$/

  if (!idRegex.test(userId)) {
    alert('아이디는 영문, 숫자 4~12자로 입력해 주세요.')
    return
  }

  if (password.length < 8 || password.length > 128) {
    alert('비밀번호는 8~128자로 입력해 주세요.')
    return
  }

  if (password !== confirmPassword) {
    alert('비밀번호가 일치하지 않습니다.')
    return
  }

  if (
    nickname.trim().length < 2 ||
    nickname.trim().length > 8
  ) {
    alert('닉네임은 2~8자로 입력해 주세요.')
    return
  }

  try {
    const response = await fetch('/api/auth/signup', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        username: userId,
        password: password,
        nickname: nickname.trim(),
        profile_color: selectedColor,
      }),
    })

    const data = await response.json()

    if (!response.ok) {
      alert(data.error || '회원가입에 실패했습니다.')
      return
    }

    alert('회원가입이 완료되었습니다.')
    onBack()

  } catch {
    alert('서버에 연결할 수 없습니다.')
  }
}

  return (
    <main className="signup-page">

      {/* 상단 헤더 */}
      <header className="signup-header">
        <button
          type="button"
          className="signup-back"
          onClick={onBack}
          aria-label="뒤로 가기"
        >
          <svg
            width="24"
            height="24"
            viewBox="0 0 24 24"
            fill="none"
          >
            <path
              d="M15 4L7 12L15 20"
              stroke="currentColor"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </button>

        <h1>회원가입</h1>
      </header>

      {/* 안내 문구 */}
      <h2 className="signup-title">
        Meetly에서 사용할
        <br />
        계정을 만들어 주세요
      </h2>

      <form
        className="signup-form"
        onSubmit={handleSignup}
      >

        {/* 아이디 */}
        <div className="signup-field">
          <label htmlFor="signup-id">아이디</label>

          <div className="signup-id-box">
            <input
              id="signup-id"
              type="text"
              placeholder="영문, 숫자 4~12자"
              value={userId}
              maxLength={12}
              autoComplete="username"
              onChange={(e) => setUserId(e.target.value)}
            />

            <button
              type="button"
              className="signup-check-button"
              onClick={handleCheckId}
            >
              중복확인
            </button>
          </div>
        </div>

        {/* 비밀번호 */}
        <div className="signup-field">
          <label htmlFor="signup-password">
            비밀번호
          </label>

          <input
            id="signup-password"
            type="password"
            placeholder="8자 이상 입력"
            value={password}
            autoComplete="new-password"
            onChange={(e) => setPassword(e.target.value)}
          />
        </div>

        {/* 비밀번호 확인 */}
        <div className="signup-field">
          <label htmlFor="signup-confirm">
            비밀번호 확인
          </label>

          <input
            id="signup-confirm"
            type="password"
            placeholder="비밀번호 입력"
            value={confirmPassword}
            autoComplete="new-password"
            onChange={(e) =>
              setConfirmPassword(e.target.value)
            }
          />

          {confirmPassword &&
            password !== confirmPassword && (
              <p className="signup-error">
                비밀번호가 일치하지 않습니다.
              </p>
            )}
        </div>

        {/* 닉네임 */}
        <div className="signup-field">
          <label htmlFor="signup-nickname">
            닉네임
          </label>

          <input
            id="signup-nickname"
            type="text"
            placeholder="친구들에게 보여질 이름"
            value={nickname}
            maxLength={8}
            onChange={(e) => setNickname(e.target.value)}
          />

          <p className="signup-hint">
            2~8자, 약속 그룹에서 이 이름으로 표시돼요
          </p>
        </div>

        {/* 프로필 색상 */}
        <div className="signup-profile">
          <p className="signup-profile-label">
            프로필 색상
          </p>

          <div className="signup-color-list">
            {profileColors.map((color, index) => (
              <button
                key={color}
                type="button"
                className={`signup-color-button ${
                  selectedColor === color ? 'selected' : ''
                }`}
                onClick={() => setSelectedColor(color)}
                aria-label={colorNames[index]}
                aria-pressed={selectedColor === color}
              >
                <span style={{ backgroundColor: color }} />
              </button>
            ))}
          </div>
        </div>

        {/* 회원가입 버튼 */}
        <div className="signup-bottom">
          <button
            type="submit"
            className="signup-submit"
          >
            가입하고 시작하기
          </button>
        </div>

      </form>
    </main>
  )
}

export default Signup