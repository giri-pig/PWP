
import { useEffect, useRef, useState } from 'react'
import {
  ApiError,
  getAppointment,
  getMyAvailability,
  saveAvailability,
  type Appointment,
} from '../api'
import Header from '../components/Header'
import { IconLock } from '../components/icons'
import {
  durationLabel,
  eachDate,
  hh,
  parseISO,
  slashRange,
} from '../format'
import {
  getSchedules,
  type Schedule,
} from '../calendar/scheduleStorage'

interface Props {
  id: number
  me: string
  onBack: () => void
  onSaved: () => void
}

const HOURS = Array.from({ length: 24 }, (_, h) => h)
const WEEK = ['일', '월', '화', '수', '목', '금', '토']

const keyOf = (date: string, hour: number) =>
  `${date}|${hour}`

// 개인 일정과 시간대가 겹치는지 확인
function isScheduleConflict(
  date: string,
  hour: number,
  schedules: Schedule[]
) {
  const slotStart = new Date(`${date}T00:00:00`)
  slotStart.setHours(hour, 0, 0, 0)

  const slotEnd = new Date(slotStart)
  slotEnd.setHours(hour + 1, 0, 0, 0)

  return schedules.some((schedule) => {
    const scheduleStart = new Date(
      `${schedule.startDate}T${schedule.startTime}`
    )

    const scheduleEnd = new Date(
      `${schedule.endDate}T${schedule.endTime}`
    )

    return (
      slotStart < scheduleEnd &&
      slotEnd > scheduleStart
    )
  })
}

export default function AvailabilityInput({
  id,
  me,
  onBack,
  onSaved,
}: Props) {
  const [appt, setAppt] = useState<Appointment | null>(null)
  const [selected, setSelected] = useState<Set<string>>(new Set())
  const [blocked, setBlocked] = useState<Set<string>>(new Set())
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  const mode = useRef<'add' | 'remove' | null>(null)
  const lastKey = useRef<string | null>(null)

  // 약속 정보, 기존 가능 시간, 개인 일정 불러오기
  useEffect(() => {
    let active = true

    setAppt(null)
    setError('')
    setSelected(new Set())
    setBlocked(new Set())

    Promise.all([
      getAppointment(id, me),
      getMyAvailability(id, me),
      getSchedules(me),
    ])
      .then(([a, mine, schedules]) => {
        if (!active) return

        const dates = eachDate(
          a.start_date,
          a.end_date
        )

        const blockedKeys = new Set<string>()

        dates.forEach((date) => {
          HOURS.forEach((hour) => {
            if (
              isScheduleConflict(
                date,
                hour,
                schedules
              )
            ) {
              blockedKeys.add(keyOf(date, hour))
            }
          })
        })

        setBlocked(blockedKeys)

        // 개인 일정과 겹치는 기존 선택 시간 제외
        setSelected(
          new Set(
            mine
              .map((s) =>
                keyOf(s.slot_date, s.slot_hour)
              )
              .filter(
                (key) => !blockedKeys.has(key)
              )
          )
        )

        setAppt(a)
      })
      .catch((e: Error) => {
        if (active) {
          setError(e.message)
        }
      })

    return () => {
      active = false
    }
  }, [id, me])

  // 시간 선택 및 해제
  const apply = (key: string) => {
    if (blocked.has(key)) return
    if (key === lastKey.current) return

    lastKey.current = key

    const currentMode = mode.current

    setSelected((prev) => {
      const next = new Set(prev)

      if (currentMode === 'add') {
        next.add(key)
      } else {
        next.delete(key)
      }

      return next
    })
  }

  const cellKeyAt = (
    x: number,
    y: number
  ): string | null => {
    const el = document.elementFromPoint(x, y)

    return el instanceof HTMLElement
      ? (
          el.closest<HTMLElement>('[data-cell]')
            ?.dataset.cell ?? null
        )
      : null
  }

  const onPointerDown = (
    e: React.PointerEvent<HTMLDivElement>
  ) => {
    if (saving) return

    const key = cellKeyAt(e.clientX, e.clientY)

    // 개인 일정이 있는 칸은 선택 불가
    if (!key || blocked.has(key)) return

    mode.current = selected.has(key)
      ? 'remove'
      : 'add'

    lastKey.current = null

    apply(key)

    e.currentTarget.setPointerCapture(
      e.pointerId
    )
  }

  const onPointerMove = (
    e: React.PointerEvent<HTMLDivElement>
  ) => {
    if (!mode.current || saving) return

    const key = cellKeyAt(e.clientX, e.clientY)

    if (key) apply(key)
  }

  const endDrag = () => {
    mode.current = null
    lastKey.current = null
  }

  // 가능 시간 저장
  const save = async () => {
    setSaving(true)
    setError('')
    endDrag()

    try {
      // 저장 직전 최신 개인 일정 확인
      const schedules = await getSchedules(me)

      const slots = [...selected]
        .filter((key) => {
          const [date, hour] = key.split('|')

          return (
            !blocked.has(key) &&
            !isScheduleConflict(
              date,
              Number(hour),
              schedules
            )
          )
        })
        .map((key) => {
          const [date, hour] = key.split('|')

          return {
            date,
            hour: Number(hour),
          }
        })

      await saveAvailability(id, me, slots)

      onSaved()
    } catch (e) {
      setError(
        e instanceof ApiError || e instanceof Error
          ? e.message
          : '저장에 실패했어요.'
      )

      setSaving(false)
    }
  }

  if (!appt) {
    return (
      <div className="screen screen--fixed">
        <Header
          title="내 가능 시간 입력"
          onBack={onBack}
        />

        {error ? (
          <p className="form-error">{error}</p>
        ) : (
          <p>일정을 불러오는 중이에요.</p>
        )}
      </div>
    )
  }

  const dates = eachDate(
    appt.start_date,
    appt.end_date
  )

  return (
    <div className="screen screen--fixed">
      <Header
        title="내 가능 시간 입력"
        onBack={onBack}
      />

      <div className="avail-intro">
        <h2>{appt.title}</h2>

        <p>
          {slashRange(
            appt.start_date,
            appt.end_date
          )}
          {' · '}
          {durationLabel(appt.duration_hours)}
        </p>
      </div>

      <div className="tip-card">
        <strong>언제 참여할 수 있나요?</strong>

        <p>
          참여 가능한 시간대를 드래그해 주세요.
          <br />
          선택한 시간은 다시 눌러 해제할 수 있어요.
          <br />
          회색 시간대는 개인 일정이 있어 선택할 수 없어요.
        </p>
      </div>

      <h3 className="grid-title">
        내 참석 가능 시간
      </h3>

      <div className="grid-scroll">
        <div
          className="grid"
          style={{
            minWidth: 44 + dates.length * 44,
          }}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={endDrag}
          onPointerCancel={endDrag}
          onLostPointerCapture={endDrag}
        >
          <div
            className="grid__head"
            style={{
              gridTemplateColumns:
                `44px repeat(${dates.length}, minmax(40px, 1fr))`,
            }}
          >
            <div />

            {dates.map((d) => {
              const dt = parseISO(d)

              return (
                <div
                  key={d}
                  className="grid__day"
                >
                  {dt.getDate()}({WEEK[dt.getDay()]})
                </div>
              )
            })}
          </div>

          {HOURS.map((h) => (
            <div
              key={h}
              className="grid__row"
            >
              <span className="grid__hour">
                {hh(h)}
              </span>

              <div
                className="grid__cells"
                style={{
                  gridTemplateColumns:
                    `repeat(${dates.length}, minmax(40px, 1fr))`,
                }}
              >
                {dates.map((d) => {
                  const key = keyOf(d, h)
                  const isBlocked = blocked.has(key)
                  const isSelected =
                    selected.has(key) && !isBlocked

                  return (
                    <div
                      key={key}
                      data-cell={key}
                      className={`cell${
                        isSelected ? ' is-on' : ''
                      }${
                        isBlocked ? ' is-blocked' : ''
                      }`}
                      style={
                        isBlocked
                          ? {
                              backgroundColor: '#d6d3d1',
                              cursor: 'not-allowed',
                            }
                          : undefined
                      }
                      role="checkbox"
                      aria-checked={isSelected}
                      aria-disabled={isBlocked}
                      aria-label={
                        `${d} ${hh(h)}` +
                        (isBlocked ? ' 개인 일정' : '')
                      }
                      title={
                        isBlocked
                          ? '개인 일정이 있는 시간'
                          : undefined
                      }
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

      {error && (
        <p className="form-error">{error}</p>
      )}

      <div className="footer footer--flush">
        <button
          type="button"
          className="btn btn--primary btn--big"
          disabled={saving}
          onClick={save}
        >
          {saving
            ? '저장 중…'
            : '가능 시간 저장하기'}
        </button>
      </div>
    </div>
  )
}
