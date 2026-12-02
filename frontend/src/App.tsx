// Meetly 앱 최상위: 화면 전환(라우팅)과 하단 탭바를 담당한다.
// 별도 라우터 라이브러리 없이 "화면 스택"(배열)으로 앞/뒤 이동을 처리한다.
import { useCallback, useState } from 'react'
import './App.css'
import type { Appointment } from './api'
import BottomNav, { type TabKey } from './components/BottomNav'
import { getCurrentUser } from './session'
import AppointmentConfirmed from './screens/AppointmentConfirmed'
import AppointmentCreate from './screens/AppointmentCreate'
import AppointmentDetail from './screens/AppointmentDetail'
import AppointmentJoin from './screens/AppointmentJoin'
import AppointmentList from './screens/AppointmentList'
import AvailabilityInput from './screens/AvailabilityInput'
import TimeVote from './screens/TimeVote'

// 로그인 및 회원가입 추가
import Login from './login/Login'
import Signup from './signup/Signup'

type Route =
  | { name: 'list' }
  | { name: 'create' }
  | { name: 'edit'; id: number }
  | { name: 'join'; code?: string }
  | { name: 'detail'; id: number }
  | { name: 'availability'; id: number }
  | { name: 'vote'; id: number }
  | { name: 'confirmed'; id: number }
  | { name: 'tab'; tab: Exclude<TabKey, 'appointments'> }

const TAB_LABEL: Record<Exclude<TabKey, 'appointments'>, string> = {
  home: '홈',
  calendar: '캘린더',
  mypage: '마이페이지',
}

/** 초대 링크(/?code=MTLY-7K2P)로 들어오면 약속 참여 화면부터 연다 */
function initialStack(): Route[] {
  const code = new URLSearchParams(window.location.search).get('code')
  if (code) {
    window.history.replaceState(null, '', window.location.pathname)
    return [{ name: 'list' }, { name: 'join', code }]
  }
  return [{ name: 'list' }]
}

// 추가: 로그인, 회원가입, 메인 화면 전환
export default function App() {
  const [page, setPage] =
    useState<'login' | 'signup' | 'main'>('login')

  // 로그인 버튼 클릭 후 메인 화면 이동
  if (page === 'main') {
    return <AppointmentApp />
  }

  return (
    <div className="app-container">

      {page === 'login' && (
        <Login
          onSignup={() => setPage('signup')}
          onLogin={() => setPage('main')}
        />
      )}

      {page === 'signup' && (
        <Signup
          onBack={() => setPage('login')}
        />
      )}

    </div>
  )
}

// 기존 팀원의 메인 화면 및 약속 관련 기능
function AppointmentApp() {
  const me = getCurrentUser()
  const [stack, setStack] = useState<Route[]>(initialStack)
  const route = stack[stack.length - 1]

  const push = useCallback((r: Route) => setStack((s) => [...s, r]), [])
  const replace = useCallback((r: Route) => setStack((s) => [...s.slice(0, -1), r]), [])
  const back = useCallback(() => setStack((s) => (s.length > 1 ? s.slice(0, -1) : s)), [])
  const reset = useCallback((r: Route) => setStack([r]), [])
  const goHome = useCallback(() => reset({ name: 'list' }), [reset])

  // 목록에서 약속을 누르면 상태에 맞는 화면으로: 확정 → 확정 화면, 조율 중 → 상세
  const openAppointment = (a: Appointment) =>
    push(a.status === 'CONFIRMED' ? { name: 'confirmed', id: a.id } : { name: 'detail', id: a.id })

  // 하단 탭: 약속 탭이 이 담당 영역. 홈/캘린더/마이페이지는 다른 팀원 화면이 들어올 자리
  const onTab = (tab: TabKey) => reset(tab === 'appointments' ? { name: 'list' } : { name: 'tab', tab })

  let screen
  let showNav = false
  let activeTab: TabKey = 'appointments'

  switch (route.name) {
    case 'list':
      showNav = true
      screen = (
        <AppointmentList
          me={me}
          onCreate={() => push({ name: 'create' })}
          onJoin={() => push({ name: 'join' })}
          onOpen={openAppointment}
        />
      )
      break

    case 'create':
      screen = (
        <AppointmentCreate
          me={me}
          onBack={back}
          // 만든 직후에는 그룹장도 자기 가능 시간부터 입력하게 한다
          onSaved={(id) => replace({ name: 'availability', id })}
        />
      )
      break

    case 'edit':
      screen = (
        <AppointmentCreate
          me={me}
          editId={route.id}
          onBack={back}
          onSaved={() => back()}
        />
      )
      break

    case 'join':
      screen = (
        <AppointmentJoin
          me={me}
          initialCode={route.code}
          onBack={back}
          onJoined={(a) => replace({ name: 'availability', id: a.id })}
        />
      )
      break

    case 'availability':
      screen = (
        <AvailabilityInput
          id={route.id}
          me={me}
          onBack={back}
          onSaved={() => replace({ name: 'detail', id: route.id })}
        />
      )
      break

    case 'detail':
      screen = (
        <AppointmentDetail
          id={route.id}
          me={me}
          onBack={back}
          onHome={goHome}
          onEditAvailability={() => push({ name: 'availability', id: route.id })}
          onAnalyze={() => push({ name: 'vote', id: route.id })}
          onConfirmed={() => replace({ name: 'confirmed', id: route.id })}
        />
      )
      break

    case 'vote':
      screen = (
        <TimeVote
          id={route.id}
          me={me}
          onBack={back}
          onConfirmed={() => replace({ name: 'confirmed', id: route.id })}
        />
      )
      break

    case 'confirmed':
      screen = (
        <AppointmentConfirmed
          id={route.id}
          me={me}
          onBack={goHome}
          onGoCalendar={() => reset({ name: 'tab', tab: 'calendar' })}
          onChangeTime={() => push({ name: 'vote', id: route.id })}
          onCanceled={goHome}
          onNotConfirmed={() => replace({ name: 'detail', id: route.id })}
        />
      )
      break

    case 'tab':
      showNav = true
      activeTab = route.tab
      screen = (
        <div className="screen screen--tab">
          <div className="placeholder">
            <strong>{TAB_LABEL[route.tab]} 화면</strong>
            <p>다른 팀원이 구현하는 화면이 들어올 자리예요.</p>
          </div>
        </div>
      )
      break
  }

  return (
    <div className="app">
      {screen}
      {showNav && <BottomNav active={activeTab} onChange={onTab} />}
    </div>
  )
}