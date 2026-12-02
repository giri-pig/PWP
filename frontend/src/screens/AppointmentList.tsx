// 약속 목록 화면 (피그마 03 · 약속 탭): 오늘 약속 요약 + 확정된 약속 / 조율 중 약속 + "새로운 약속 만들기"
import { useEffect, useState } from 'react'
import { listAppointments, type Appointment } from '../api'
import { IconCalendar, IconPeople, IconPlus, LogoMark } from '../components/icons'
import { koDateLong, slashDate, timeRange, todayISO } from '../format'

interface Props {
  me: string
  onCreate: () => void
  onJoin: () => void
  onOpen: (appt: Appointment) => void
}

const PREVIEW_COUNT = 3 // "전체보기" 누르기 전까지 한 섹션에 보여줄 개수

export default function AppointmentList({ me, onCreate, onJoin, onOpen }: Props) {
  const [items, setItems] = useState<Appointment[] | null>(null)
  const [error, setError] = useState('')
  const [showAll, setShowAll] = useState(false)

  useEffect(() => {
    let alive = true
    listAppointments(me)
      .then((data) => alive && setItems(data))
      .catch((e: Error) => alive && setError(e.message))
    return () => {
      alive = false
    }
  }, [me])

  const confirmed = (items ?? []).filter((a) => a.status === 'CONFIRMED')
  const pending = (items ?? []).filter((a) => a.status === 'PENDING')
  const todayCount = confirmed.filter((a) => a.confirmed_date === todayISO()).length

  const headline =
    todayCount > 0 ? `${me}님, 오늘은 약속이 ${todayCount}개 있어요` : `${me}님, 오늘은 약속이 없어요`

  const limit = (list: Appointment[]) => (showAll ? list : list.slice(0, PREVIEW_COUNT))
  const hasAny = confirmed.length + pending.length > 0

  return (
    <div className="screen screen--tab">
      <div className="brand">
        <LogoMark />
        <span className="brand__name">Meetly</span>
      </div>

      <p className="list-date">{koDateLong()}</p>
      <h1 className="list-headline">{headline}</h1>

      {error && <p className="form-error">{error}</p>}

      {items && !hasAny && (
        <section className="list-section">
          <div className="list-section__head">
            <h2>약속</h2>
            <button type="button" className="link-btn" onClick={() => setShowAll((v) => !v)}>
              전체보기
            </button>
          </div>
          <div className="empty">
            <span className="empty__icon">
              <IconPeople size={36} />
            </span>
            <p>예정된 약속이 없어요.</p>
          </div>
        </section>
      )}

      {confirmed.length > 0 && (
        <section className="list-section">
          <div className="list-section__head">
            <h2>확정된 약속</h2>
            <button type="button" className="link-btn" onClick={() => setShowAll((v) => !v)}>
              {showAll ? '접기' : '전체보기'}
            </button>
          </div>
          {limit(confirmed).map((a) => (
            <button key={a.id} type="button" className="appt-row" onClick={() => onOpen(a)}>
              <span className="appt-row__icon">
                <IconCalendar size={24} />
              </span>
              <span className="appt-row__body">
                <span className="appt-row__title">{a.title}</span>
                {a.confirmed_date && a.confirmed_start !== null && a.confirmed_end !== null && (
                  <span className="appt-row__sub">
                    {slashDate(a.confirmed_date)} {timeRange(a.confirmed_start, a.confirmed_end)}
                  </span>
                )}
              </span>
              <span className="chip chip--green">확정</span>
            </button>
          ))}
        </section>
      )}

      {pending.length > 0 && (
        <section className="list-section">
          <div className="list-section__head">
            <h2>조율 중인 약속</h2>
            <button type="button" className="link-btn" onClick={() => setShowAll((v) => !v)}>
              {showAll ? '접기' : '전체보기'}
            </button>
          </div>
          {limit(pending).map((a) => (
            <button key={a.id} type="button" className="appt-row" onClick={() => onOpen(a)}>
              <span className="appt-row__icon">
                <IconCalendar size={24} />
              </span>
              <span className="appt-row__body">
                <span className="appt-row__title">{a.title}</span>
              </span>
              <span className="chip">조율 중</span>
            </button>
          ))}
        </section>
      )}

      <div className="bottom-actions">
        <button type="button" className="text-btn" onClick={onJoin}>
          초대 코드로 참여하기
        </button>
        <button type="button" className="btn btn--primary btn--big" onClick={onCreate}>
          <IconPlus size={26} />
          새로운 약속 만들기
        </button>
      </div>
    </div>
  )
}
