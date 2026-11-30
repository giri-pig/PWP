// 공통 가능 시간 선택 화면 (피그마 10b): 모두의 가능 시간을 겹친 후보 중 하나를 골라 그룹장이 확정
import { useEffect, useState } from 'react'
import { ApiError, confirmAppointment, getAppointment, getCommonTimes, type Appointment, type CommonTime } from '../api'
import Header from '../components/Header'
import { slashDateSpaced, timeRange } from '../format'

interface Props {
  id: number
  me: string
  onBack: () => void
  onConfirmed: () => void
}

export default function TimeVote({ id, me, onBack, onConfirmed }: Props) {
  const [appt, setAppt] = useState<Appointment | null>(null)
  const [times, setTimes] = useState<CommonTime[] | null>(null)
  const [picked, setPicked] = useState(0)
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    Promise.all([getAppointment(id, me), getCommonTimes(id, me)])
      .then(([a, t]) => {
        setAppt(a)
        setTimes(t)
      })
      .catch((e: Error) => setError(e.message))
  }, [id, me])

  const confirm = async () => {
    const choice = times?.[picked]
    if (!choice) return
    setSaving(true)
    setError('')
    try {
      await confirmAppointment(id, me, {
        date: choice.date,
        start_hour: choice.start_hour,
        end_hour: choice.end_hour,
      })
      onConfirmed()
    } catch (e) {
      setError(e instanceof ApiError ? e.message : '확정에 실패했어요.')
      setSaving(false)
    }
  }

  const isHost = appt?.is_host ?? false

  return (
    <div className="screen">
      <Header title="공통 가능 시간" onBack={onBack} />
      <h2 className="big-title big-title--vote">어떤 시간이 좋을까요?</h2>

      {times && times.length === 0 && (
        <p className="empty-text">
          아직 겹치는 시간이 없어요.
          <br />
          참여자들이 가능 시간을 더 등록하면 여기에 나타나요.
        </p>
      )}

      <div className="vote-list" role="radiogroup" aria-label="공통 가능 시간">
        {(times ?? []).map((t, i) => (
          <button
            key={`${t.date}-${t.start_hour}`}
            type="button"
            role="radio"
            aria-checked={picked === i}
            className={`vote-card${picked === i ? ' is-active' : ''}`}
            onClick={() => setPicked(i)}
          >
            <span className="radio" />
            <span className="vote-card__body">
              <strong>
                {slashDateSpaced(t.date)} {timeRange(t.start_hour, t.end_hour)}
              </strong>
              <span>
                {t.available}/{t.total}명 가능
              </span>
            </span>
            {t.best && <span className="chip">최적</span>}
          </button>
        ))}
      </div>

      {error && <p className="form-error">{error}</p>}

      <div className="footer footer--note">
        <button
          type="button"
          className="btn btn--primary btn--big"
          disabled={saving || !isHost || !times || times.length === 0}
          onClick={confirm}
        >
          {saving ? '확정 중…' : '선택한 시간으로 약속 확정'}
        </button>
        <p className="footer__note">팀장만 약속 시간을 최종 확정할 수 있습니다.</p>
      </div>
    </div>
  )
}
