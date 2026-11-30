// 약속 상세 화면 (피그마 09): 진행률 / 초대 코드·링크 복사 / 참여자 목록 / 공통 시간 분석·내 시간 수정
import { useCallback, useEffect, useState } from 'react'
import { getAppointment, type Appointment } from '../api'
import Avatar from '../components/Avatar'
import Header from '../components/Header'
import { IconClock, IconPerson } from '../components/icons'
import { useToast } from '../components/Toast'
import { durationLabel, slashRange } from '../format'

interface Props {
  id: number
  me: string
  onBack: () => void
  onHome: () => void
  onEditAvailability: () => void
  onAnalyze: () => void
  onConfirmed: () => void
}

export default function AppointmentDetail({
  id,
  me,
  onBack,
  onHome,
  onEditAvailability,
  onAnalyze,
  onConfirmed,
}: Props) {
  const [appt, setAppt] = useState<Appointment | null>(null)
  const [error, setError] = useState('')
  const { toast, showToast } = useToast()

  const load = useCallback(() => {
    getAppointment(id, me)
      .then(setAppt)
      .catch((e: Error) => setError(e.message))
  }, [id, me])

  useEffect(load, [load])

  // 이미 확정된 약속이면 확정 화면으로 보낸다
  useEffect(() => {
    if (appt?.status === 'CONFIRMED') onConfirmed()
  }, [appt, onConfirmed])

  if (error) {
    return (
      <div className="screen">
        <Header title="약속 상세" onBack={onBack} />
        <p className="form-error">{error}</p>
      </div>
    )
  }
  if (!appt) {
    return (
      <div className="screen">
        <Header title="약속 상세" onBack={onBack} />
      </div>
    )
  }

  // 예상 인원보다 실제 참여자가 많으면 실제 인원 기준으로 계산
  const total = Math.max(appt.expected_count, appt.joined_count)
  const percent = Math.round((appt.registered_count / total) * 100)
  const waiting = Math.max(0, total - appt.joined_count)

  const copyLink = async () => {
    const link = `${window.location.origin}/?code=${appt.invite_code}`
    try {
      await navigator.clipboard.writeText(link)
      showToast('초대 링크를 복사했어요')
    } catch {
      showToast(`복사에 실패했어요. 코드: ${appt.invite_code}`)
    }
  }

  return (
    <div className="screen">
      <Header title="약속 상세" onBack={onBack} />

      <div className="detail-top">
        <h2 className="detail-title">{appt.title}</h2>
        <span className="chip">조율 중</span>
      </div>
      {/* 메모가 있으면 날짜/소요시간 아래 여백을 줄이고 메모 박스를 표시한다 */}
      <p className="detail-sub" style={{ marginBottom: appt.memo ? 8 : 22 }}>
        {slashRange(appt.start_date, appt.end_date)} · {durationLabel(appt.duration_hours)}
      </p>
      {appt.memo && <p className="detail-memo">{appt.memo}</p>}

      <div className="progress-head">
        <strong>
          일정 등록 {appt.registered_count}/{total}명
        </strong>
        <span>{percent}%</span>
      </div>
      <div className="progress">
        <div className="progress__bar" style={{ width: `${percent}%` }} />
      </div>

      {appt.is_host ? (
        <div className="code-card code-card--row">
          <div>
            <span className="code-card__label">초대 코드</span>
            <strong className="code-card__code code-card__code--sm">{appt.invite_code}</strong>
          </div>
          <button type="button" className="btn btn--white" onClick={copyLink}>
            링크 복사
          </button>
        </div>
      ) : (
        <div className="wait-bar">
          <IconClock size={26} />
          <span>약속 확정 대기 중</span>
        </div>
      )}

      <h3 className="section-title">참여자 {total}명</h3>
      <ul className="people">
        {appt.participants.map((p, i) => {
          const isMe = p.member_name === me
          return (
            <li key={p.member_name} className="person">
              <Avatar name={p.member_name} index={i} />
              <div className="person__body">
                <span className="person__name">
                  {p.member_name}
                  {isMe && ' (나)'}
                  {p.role === 'HOST' && <span className="chip chip--small">그룹장</span>}
                </span>
                <span className={`person__sub${p.has_availability ? ' is-done' : ''}`}>
                  {p.has_availability ? '일정 등록 완료' : '아직 일정을 등록하지 않았어요'}
                </span>
              </div>
              {p.has_availability && <span className="dot" aria-label="등록 완료" />}
              {!p.has_availability && appt.is_host && !isMe && (
                <button
                  type="button"
                  className="btn btn--outline btn--small"
                  onClick={() => showToast(`${p.member_name}님에게 재촉 알림을 보냈어요`)}
                >
                  재촉
                </button>
              )}
              {!p.has_availability && isMe && (
                <button type="button" className="btn btn--outline btn--small" onClick={onEditAvailability}>
                  등록
                </button>
              )}
            </li>
          )
        })}
        {Array.from({ length: waiting }).map((_, i) => (
          <li key={`wait-${i}`} className="person person--wait">
            <span className="avatar avatar--empty">
              <IconPerson size={22} />
            </span>
            <span className="person__name person__name--wait">참여 대기 중</span>
          </li>
        ))}
      </ul>

      <div className="footer">
        {appt.is_host ? (
          <button type="button" className="btn btn--primary btn--big" onClick={onAnalyze}>
            공통 가능 시간 분석하기
          </button>
        ) : (
          <button type="button" className="btn btn--primary btn--big" onClick={onEditAvailability}>
            내 가능 시간 수정하기
          </button>
        )}
        <button type="button" className="btn btn--outline btn--big" onClick={onHome}>
          홈으로 돌아가기
        </button>
      </div>
      {toast}
    </div>
  )
}