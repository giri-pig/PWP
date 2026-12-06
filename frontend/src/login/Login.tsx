import { useState } from 'react'
import type { FormEvent } from 'react'
import './Login.css'
import { setCurrentUser } from '../session'

interface LoginProps {
  onSignup: () => void
  onLogin: () => void
}

function Login({ onSignup, onLogin }: LoginProps) {
  const [userId, setUserId] = useState('')
  const [password, setPassword] = useState('')

const handleLogin = async (e: FormEvent<HTMLFormElement>) => {
  e.preventDefault()

  if (!userId.trim() || !password) {
    alert('아이디와 비밀번호를 입력해 주세요.')
    return
  }

  try {
    const response = await fetch('/api/auth/login', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      credentials: 'same-origin',
      body: JSON.stringify({
        username: userId.trim(),
        password: password,
      }),
    })

    const data = await response.json()

    if (!response.ok) {
      alert(data.error || '로그인에 실패했습니다.')
      return
    }

    // 로그인한 사용자 정보 저장
    setCurrentUser(data.user)

    // 메인 화면으로 이동
    onLogin()

  } catch {
    alert('서버에 연결할 수 없습니다.')
  }
}

  return (
    <main className="login-page">

      {/* 배경 원형 장식 */}
      <div className="login-circle-large" />
      <div className="login-circle-small" />

      {/* 로고 및 소개 문구 */}
      <section className="login-brand">
        <div className="login-logo">
          <div className="login-logo-symbol">
            <span className="logo-circle-first" />
            <span className="logo-circle-second" />
          </div>
          <span className="login-logo-text">Meetly</span>
        </div>

        <p className="login-description">
          친구들과의 약속, 한 번에 맞춰요
        </p>
      </section>

      {/* 로그인 입력 영역 */}
      <form className="login-form" onSubmit={handleLogin}>

        <div className="login-field">
          <label htmlFor="login-id">아이디</label>
          <input
            id="login-id"
            type="text"
            placeholder="아이디를 입력해 주세요"
            value={userId}
            autoComplete="username"
            onChange={(e) => setUserId(e.target.value)}
          />
        </div>

        <div className="login-field">
          <label htmlFor="login-password">비밀번호</label>
          <input
            id="login-password"
            type="password"
            placeholder="비밀번호를 입력해 주세요"
            value={password}
            autoComplete="current-password"
            onChange={(e) => setPassword(e.target.value)}
          />
        </div>

        <button type="submit" className="login-submit">
          로그인
        </button>

        <button
          type="button"
          className="login-find"
          onClick={() => alert('추후 구현 예정입니다.')}
        >
          아이디 · 비밀번호 찾기
        </button>

      </form>

      {/* 하단 회원가입 영역 */}
      <section className="login-bottom">
        <div className="login-divider">
          <span />
          <p>처음이신가요?</p>
          <span />
        </div>

        <button
          type="button"
          className="login-signup-button"
          onClick={onSignup}
        >
          회원가입
        </button>
      </section>

    </main>
  )
}

export default Login