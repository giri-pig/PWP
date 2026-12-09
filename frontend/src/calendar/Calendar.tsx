
import { useState, useEffect } from 'react'
import './Calendar.css'
import { getSchedules, type Schedule } from './scheduleStorage'
import { listAppointments } from '../api'

const DAYS = ['일', '월', '화', '수', '목', '금', '토']

type Props = {
  me: string
  onAdd: (date: string) => void
  onEdit: (schedule: Schedule) => void
}

export default function Calendar({ me, onAdd, onEdit }: Props) {
  const today = new Date()

  const [year, setYear] = useState(today.getFullYear())
  const [month, setMonth] = useState(today.getMonth())
  const [selectedDate, setSelectedDate] = useState(today)

  // 저장된 일정 관리
const [schedules, setSchedules] = useState<Schedule[]>([])
const [loading, setLoading] = useState(true)
const [error, setError] = useState('')

// DB에서 개인 일정 불러오기
useEffect(() => {
  let active = true

  const loadSchedules = async () => {
    setLoading(true)
    setError('')
    setSchedules([])

    try {
      const [data, appointments] = await Promise.all([
  getSchedules(me),
  listAppointments(me),
])

const confirmedSchedules: Schedule[] = appointments
  .filter(
    (appt) =>
      appt.status === 'CONFIRMED' &&
      appt.confirmed_date !== null &&
      appt.confirmed_start !== null &&
      appt.confirmed_end !== null
  )
  .map((appt) => ({
    id: `appointment-${appt.id}`,
    title: appt.title,
    startDate: appt.confirmed_date!,
    endDate: appt.confirmed_date!,
    startTime: `${String(appt.confirmed_start).padStart(2, '0')}:00`,
    endTime: `${String(appt.confirmed_end).padStart(2, '0')}:00`,
    category: '약속',
    color: '#D5806C',
    repeat: '',
    memo: appt.memo,
  }))

if (active) {
  setSchedules([...data, ...confirmedSchedules])
}
    } catch (err) {
      if (active) {
        setError(
          err instanceof Error
            ? err.message
            : '일정을 불러오지 못했습니다.'
        )
      }
    } finally {
      if (active) {
        setLoading(false)
      }
    }
  }

  loadSchedules()

  return () => {
    active = false
  }
}, [me])

  const firstDay = new Date(year, month, 1).getDay()
  const lastDate = new Date(year, month + 1, 0).getDate()

  const dates = [
    ...Array.from({ length: firstDay }, () => null),
    ...Array.from({ length: lastDate }, (_, i) => i + 1),
  ]

  // 이전 달, 다음 달 이동
  const changeMonth = (amount: number) => {
    const next = new Date(year, month + amount, 1)

    setYear(next.getFullYear())
    setMonth(next.getMonth())
    setSelectedDate(next)
  }

  // 날짜 문자열 변환
  const formatDate = (date: Date) => {
    const y = date.getFullYear()
    const m = String(date.getMonth() + 1).padStart(2, '0')
    const d = String(date.getDate()).padStart(2, '0')

    return `${y}-${m}-${d}`
  }

  // 특정 날짜의 일정 가져오기
  const getDateSchedules = (date: Date) => {
    const dateString = formatDate(date)

    return schedules
      .filter(
        (schedule) =>
          schedule.startDate <= dateString &&
          schedule.endDate >= dateString
      )
      .sort((a, b) =>
        a.startTime.localeCompare(b.startTime)
      )
  }

  // 선택한 날짜의 일정
  const selectedSchedules = getDateSchedules(selectedDate)

  return (
    <div className="calendar-screen">
      <h1 className="calendar-title">캘린더</h1>

      <div className="calendar-header">
        <h2>{year}년 {month + 1}월</h2>

        <div className="calendar-arrows">
          <button onClick={() => changeMonth(-1)}>‹</button>
          <button onClick={() => changeMonth(1)}>›</button>
        </div>
      </div>

      <div className="calendar-grid">
        {DAYS.map((day, i) => (
          <div
            key={day}
            className={`calendar-weekday ${
              i === 0 ? 'sunday' : i === 6 ? 'saturday' : ''
            }`}
          >
            {day}
          </div>
        ))}

        {dates.map((date, i) => {
          const isSelected =
            selectedDate.getFullYear() === year &&
            selectedDate.getMonth() === month &&
            selectedDate.getDate() === date

          // 해당 날짜에 등록된 일정
          const daySchedules =
            date !== null
              ? getDateSchedules(new Date(year, month, date))
              : []

          // 중복 색상 제거
          const dotColors = [
            ...new Set(daySchedules.map((schedule) => schedule.color)),
          ]

          return (
            <div className="calendar-cell" key={i}>
              {date !== null && (
                <>
                  <button
                    className={`calendar-date ${
                      i % 7 === 0
                        ? 'sunday'
                        : i % 7 === 6
                          ? 'saturday'
                          : ''
                    } ${isSelected ? 'selected' : ''}`}
                    onClick={() =>
                      setSelectedDate(new Date(year, month, date))
                    }
                  >
                    {date}
                  </button>

                  <div className="calendar-dots">
                    {dotColors.slice(0, 4).map((color) => (
                      <span
                        key={color}
                        className="calendar-dot"
                        style={{ backgroundColor: color }}
                      />
                    ))}
                  </div>
                </>
              )}
            </div>
          )
        })}
      </div>

      <div className="calendar-legend">
        <span><i style={{ background: '#8495D7' }} />학교</span>
        <span><i style={{ background: '#E9BD64' }} />알바</span>
        <span><i style={{ background: '#77AA98' }} />운동</span>
        <span><i style={{ background: '#D5806C' }} />약속</span>
      </div>

      <div className="calendar-divider" />

      <section className="calendar-empty">
        <h3>
          {selectedDate.getMonth() + 1}월{' '}
          {selectedDate.getDate()}일
          ({DAYS[selectedDate.getDay()]})
        </h3>

       {loading ? (
  <div className="calendar-empty-content">
    <p>일정을 불러오는 중이에요.</p>
  </div>
) : error ? (
  <div className="calendar-empty-content">
    <p>{error}</p>
  </div>
) : selectedSchedules.length === 0 ? (
  // 등록된 일정이 없는 경우
  <div className="calendar-empty-content">
            <svg
              width="48"
              height="48"
              viewBox="0 0 48 48"
              fill="none"
              stroke="#D5806C"
              strokeWidth="1.8"
            >
              <rect x="6" y="10" width="32" height="29" rx="5" />
              <path d="M14 5V15 M30 5V15 M6 20H38" />
              <circle
                cx="37"
                cy="36"
                r="9"
                fill="#D5806C"
                stroke="none"
              />
              <path
                d="M33 36H41 M37 32V40"
                stroke="white"
              />
            </svg>

            <p>등록된 일정이 없어요</p>
            <small>날짜를 선택해 일정을 추가해 보세요.</small>

            <button
              className="calendar-add-button"
              onClick={() => onAdd(formatDate(selectedDate))}
            >
              ＋ 일정 추가하기
            </button>
          </div>
        ) : (
          // 등록된 일정이 있는 경우
          <div className="calendar-schedule-list">
            {selectedSchedules.map((schedule) => (
              <div
  key={schedule.id}
  className="calendar-schedule-card"
  onClick={() => {
    if (!schedule.id.startsWith('appointment-')) {
      onEdit(schedule)
    }
  }}
  role={
    schedule.id.startsWith('appointment-')
      ? undefined
      : 'button'
  }
  tabIndex={
    schedule.id.startsWith('appointment-')
      ? undefined
      : 0
  }
  onKeyDown={(e) => {
    if (schedule.id.startsWith('appointment-')) return

    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault()
      onEdit(schedule)
    }
  }}
>
                <div
                  className="calendar-schedule-color"
                  style={{ backgroundColor: schedule.color }}
                />

                <div className="calendar-schedule-info">
                  <h4>{schedule.title}</h4>

                  <p>
                    {schedule.startDate !== schedule.endDate
                      ? `${schedule.startDate} ~ ${schedule.endDate}`
                      : `${schedule.startTime} - ${schedule.endTime}`}
                  </p>

                  <span
                    className="calendar-schedule-category"
                    style={{ color: schedule.color }}
                  >
                    {schedule.category}
                  </span>

                  {schedule.memo && (
                    <small className="calendar-schedule-memo">
                      {schedule.memo}
                    </small>
                  )}
                </div>
              </div>
            ))}

            <div className="calendar-floating-area">
              <button
                className="calendar-floating-add"
                aria-label="일정 추가"
                onClick={() => onAdd(formatDate(selectedDate))}
              >
                ＋
              </button>
            </div>
          </div>
        )}
      </section>
    </div>
  )
}
