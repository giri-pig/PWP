// 현재 사용자 이름.
// 로그인/회원가입 화면이 완성되기 전까지는 localStorage 의 'meetly_user' 값을 쓰고, 없으면 '민서'로 간다.
// 로그인이 붙으면 이 함수 한 곳만 로그인한 사용자의 이름을 돌려주도록 바꾸면 된다.
const KEY = 'meetly_user'
const DEFAULT_USER = '민서'

export function getCurrentUser(): string {
  try {
    return localStorage.getItem(KEY) || DEFAULT_USER
  } catch {
    return DEFAULT_USER
  }
}
