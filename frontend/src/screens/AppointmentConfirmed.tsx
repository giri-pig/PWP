// 약속 확정 화면 (피그마 11 = 그룹장용, 12 = 참여자용) + 약속 취소 확인 팝업(11-1)
//  - 그룹장: 확정 결과 카드 + 캘린더에서 보기 / 약속 변경 / 약속 취소
//  - 참여자: 확정 결과 + 캘린더에서 확인하기
import { useEffect, useState } from 'react'
import { ApiError, cancelAppointment, getAppointment, type Appointment } from '../api'
import Avatar from '../components/Avatar'
import Header from '../components/Header'
import { IconCalendar, IconCalendarX, IconCheck, IconCheckCircle, IconClock, IconPeople } from '../components/icons'
import { koDate, koFullDate, koTimeRange, slashDate, timeRange, hh } from '../format'

interface Props {
  id: number
  me: string
  onBack: () => void
  onGoCalendar: () => void
  onChangeTime: () => void
  onCanceled: () => void
  onNotConfirmed: () => void
}

export default function AppointmentConfirmed({
  id,
  me,
  onBack,
  onGoCalendar,
  onChangeTime,
  onCanceled,
  onNotConfirmed,
}: Props) {
  const [appt, setAppt] = useState<Appointment | null>(null)
  const [error, setError] = useState('')
  const [askCancel, setAskCancel] = useState(false)
  const [canceling, setCanceling] = useState(false)

  useEffect(() => {
    getAppointment(id, me)
      .then(setAppt)
      .catch((e: Error) => setError(e.message))
  }, [id, me])

  // 확정이 아닌 약속(예: 막 다시 조율 중)이면 상세 화면으로 돌려보낸다
  useEffect(() => {
    if (appt && appt.status !== 'CONFIRMED') onNotConfirmed()
  }, [appt, onNotConfirmed])

  const cancel = async () => {
    setCanceling(true)
    try {
      await cancelAppointment(id, me)
      onCanceled()
    } catch (e) {
      setError(e instanceof ApiError ? e.message : '취소에 실패했어요.')
      setCanceling(false)
      setAskCancel(false)
    }
  }

  if (!appt || appt.status !== 'CONFIRMED' || !appt.confirmed_date || appt.confirmed_start === null || appt.confirmed_end === null) {
    return (
      <div className="screen">
        <Header title="약속 상세" onBack={onBack} />
        {error && <p className="form-error">{error}</p>}
      </div>
    )
  }

  const date = appt.confirmed_date
  const start = appt.confirmed_start
  const end = appt.confirmed_end
  const duration = end - start

  const calendarNote = (
    <div className={appt.is_host ? 'note-box' : 'note-inline'}>
      {appt.is_host ? (
        <>
          <IconCalendar size={26} />
          <div>
            <strong>내 캘린더에 자동으로 등록됐어요</strong>
            <p>
              {slashDate(date)} {hh(start)} 일정에서 확인할 수 있어요
            </p>
          </div>
        </>
      ) : (
        <>
          <IconCheckCircle size={18} />
          <span>내 캘린더에 자동으로 등록되었어요.</span>
        </>
      )}
    </div>
  )

  // ----- 참여자용 (12) -----
  if (!appt.is_host) {
    return (
      <div className="screen">
        <Header title="약속 상세" onBack={onBack} align="left" />
        <div className="confirm-badge confirm-badge--member">
          <IconCheck size={34} />
        </div>
        <h2 className="confirm-title confirm-title--member">약속이 확정되었어요!</h2>
        <p className="confirm-sub">그룹장이 최종 약속 시간을 확정했어요.</p>

        <div className="info-card">
          <h3>{appt.title}</h3>
          <p>
            <IconCalendar size={20} />
            {koFullDate(date)}
          </p>
          <p>
            <IconClock size={20} />
            {timeRange(start, end)}
          </p>
          <p>
            <IconPeople size={20} />
            참여자 {appt.joined_count}명
          </p>
        </div>

        {calendarNote}

        <div className="footer">
          <button type="button" className="btn btn--primary btn--big" onClick={onGoCalendar}>
            캘린더에서 확인하기
          </button>
        </div>
      </div>
    )
  }

  // ----- 그룹장용 (11) -----
  return (
    <div className="screen">
      <Header title="" onBack={onBack} />
      <div className="confirm-badge">
        <IconCheck size={34} />
      </div>
      <h2 className="confirm-title">약속이 확정되었어요</h2>
      <p className="confirm-sub">참석자 모두에게 알림을 보냈어요</p>

      <div className="result-card">
        <div className="result-card__top">
          <h3>{appt.title}</h3>
          <span className="chip chip--green">확정</span>
        </div>
        <p className="result-card__date">{koDate(date)}</p>
        <p className="result-card__time">
          {koTimeRange(start, end)} · {duration}시간
        </p>
        <hr />
        <span className="result-card__label">참석자 {appt.joined_count}명</span>
        <div className="attendees">
          {appt.participants.map((p, i) => (
            <div key={p.member_name} className="attendee">
              <Avatar name={p.member_name} index={i} size={32} />
              <span>{p.member_name}</span>
            </div>
          ))}
        </div>
      </div>

      {calendarNote}
      {error && <p className="form-error">{error}</p>}

      <div className="footer">
        <button type="button" className="btn btn--primary btn--big" onClick={onGoCalendar}>
          캘린더에서 보기
        </button>
        <div className="footer__split">
          <button type="button" className="btn btn--white btn--big" onClick={onChangeTime}>
            약속 변경
          </button>
          <button type="button" className="btn btn--danger btn--big" onClick={() => setAskCancel(true)}>
            약속 취소
          </button>
        </div>
      </div>

      {askCancel && (
        <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="cancel-title">
          <div className="modal">
            <span className="modal__icon">
              <IconCalendarX size={36} />
            </span>
            <h3 id="cancel-title">약속을 취소하시겠어요?</h3>
            <p className="modal__desc">
              약속을 취소하면 모든 참여자의
              <br />
              캘린더에서 해당 약속이 삭제되요.
            </p>
            <div className="modal__box">
              <strong>{appt.title}</strong>
              <span>
                {koDate(date)} {timeRange(start, end)}
              </span>
            </div>
            <div className="modal__actions">
              <button type="button" className="btn btn--outline btn--big" onClick={() => setAskCancel(false)}>
                돌아가기
              </button>
              <button type="button" className="btn btn--primary btn--big" disabled={canceling} onClick={cancel}>
                약속 취소
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
