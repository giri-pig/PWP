const KEY = 'meetly_user'
const PROFILE_KEY = 'meetly_user_profile'

export interface User {
  id: number
  username: string
  nickname: string
  profile_color: string
}

// 로그인 사용자 정보 저장
export function setCurrentUser(user: User) {
  localStorage.setItem(KEY, user.nickname)
  localStorage.setItem(PROFILE_KEY, JSON.stringify(user))
}

// 현재 사용자 닉네임 조회
export function getCurrentUser(): string {
  return localStorage.getItem(KEY) || ''
}

// 현재 사용자 상세 정보 조회
export function getCurrentUserProfile(): User | null {
  try {
    const data = localStorage.getItem(PROFILE_KEY)
    return data ? JSON.parse(data) : null
  } catch {
    return null
  }
}

// 로그아웃 시 사용자 정보 삭제
export function clearCurrentUser() {
  localStorage.removeItem(KEY)
  localStorage.removeItem(PROFILE_KEY)
}