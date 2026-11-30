// frontend/src/screens/AvailabilityInput.tsx
import { useEffect, useRef, useState } from 'react'
import { ApiError, getAppointment, getMyAvailability, saveAvailability, type Appointment } from '../api'
import Header from '../components/Header'
import { IconLock } from '../components/icons'
import { durationLabel, eachDate, hh, parseISO, slashRange } from '../format'

interface Props {
  id: number
  me: string
  onBack: () => void
  onSaved: () => void
}

const HOURS = Array.from({ length: 24 }, (_, h) => h)
const WEEK = ['일', '월', '화', '수', '목', '금', '토']
const keyOf = (date: string, hour: number) => `${date}|${hour}`

export default function AvailabilityInput({ id, me, onBack, onSaved }: Props) {
  const [appt, setAppt] = useState<Appointment | null>(null)
  const [selected, setSelected] = useState<Set<string>>(new Set())
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  const mode = useRef<'add' | 'remove' | null>(null)
  const lastKey = useRef<string | null>(null)

  useEffect(() => {
    Promise.all([getAppointment(id, me), getMyAvailability(id, me)])
      .then(([a, mine]) => {
        setAppt(a)
        setSelected(new Set(mine.map((s) => keyOf(s.slot_date, s.slot_hour))))
      })
      .catch((e: Error) => setError(e.message))
  }, [id, me])

  const apply = (key: string) => {
    if (key === lastKey.current) return
    lastKey.current = key
    setSelected((prev) => {
      const next = new Set(prev)
      if (mode.current === 'add') next.add(key)
      else next.delete(key)
      return next
    })
  }

  const cellKeyAt = (x: number, y: number): string | null => {
    const el = document.elementFromPoint(x, y)
    return el instanceof HTMLElement ? (el.closest<HTMLElement>('[data-cell]')?.dataset.cell ?? null) : null
  }

  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    const key = cellKeyAt(e.clientX, e.clientY)
    if (!key) return
    mode.current = selected.has(key) ? 'remove' : 'add'
    lastKey.current = null
    apply(key)
    e.currentTarget.setPointerCapture(e.pointerId)
  }

  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!mode.current) return
    const key = cellKeyAt(e.clientX, e.clientY)
    if (key) apply(key)
  }

  const endDrag = () => {
    mode.current = null
    lastKey.current = null
  }

  const save = async () => {
    setSaving(true)
    setError('')
    const slots = [...selected].map((k) => {
      const [date, hour] = k.split('|')
      return { date, hour: Number(hour) }
    })
    try {
      await saveAvailability(id, me, slots)
      onSaved()
    } catch (e) {
      setError(e instanceof ApiError ? e.message : '저장에 실패했어요.')
      setSaving(false)
    }
  }

  if (!appt) {
    return (
      <div className="screen screen--fixed">
        <Header title="내 가능 시간 입력" onBack={onBack} />
        {error && <p className="form-error">{error}</p>}
      </div>
    )
  }

  const dates = eachDate(appt.start_date, appt.end_date)

  return (
    <div className="screen screen--fixed">
      <Header title="내 가능 시간 입력" onBack={onBack} />

      <div className="avail-intro">
        <h2>{appt.title}</h2>
        <p>
          {slashRange(appt.start_date, appt.end_date)} · {durationLabel(appt.duration_hours)}
        </p>
      </div>

      <div className="tip-card">
        <strong>언제 참여할 수 있나요?</strong>
        <p>
          참여 가능한 시간대를 드래그해 주세요.
          <br />
          선택한 시간은 다시 눌러 해제할 수 있어요.
        </p>
      </div>

      <h3 className="grid-title">시간대별 참석 가능 인원</h3>

      <div className="grid-scroll">
        {/* 격자 전체에 포인터 이벤트를 걸어야 세로(여러 시간대) 드래그가 동작함 */}
        <div
          className="grid"
          style={{ minWidth: 44 + dates.length * 44 }}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={endDrag}
          onPointerCancel={endDrag}
        >
          <div
            className="grid__head"
            style={{ gridTemplateColumns: `44px repeat(${dates.length}, minmax(40px, 1fr))` }}
          >
            <div />
            {dates.map((d) => {
              const dt = parseISO(d)
              return (
                <div key={d} className="grid__day">
                  {dt.getDate()}({WEEK[dt.getDay()]})
                </div>
              )
            })}
          </div>

          {HOURS.map((h) => (
            <div key={h} className="grid__row">
              <span className="grid__hour">{hh(h)}</span>
              <div
                className="grid__cells"
                style={{ gridTemplateColumns: `repeat(${dates.length}, minmax(40px, 1fr))` }}
              >
                {dates.map((d) => {
                  const key = keyOf(d, h)
                  return (
                    <div
                      key={key}
                      data-cell={key}
                      className={`cell${selected.has(key) ? ' is-on' : ''}`}
                      role="checkbox"
                      aria-checked={selected.has(key)}
                      aria-label={`${d} ${hh(h)}`}
                    />
                  )
                })}
              </div>
            </div>
          ))}
        </div>
      </div>

      <p className="lock-note">
        <IconLock size={18} />
        개인 일정은 공개되지 않아요.
      </p>
      {error && <p className="form-error">{error}</p>}

      <div className="footer footer--flush">
        <button type="button" className="btn btn--primary btn--big" disabled={saving} onClick={save}>
          {saving ? '저장 중…' : '가능 시간 저장하기'}
        </button>
      </div>
    </div>
  )
}