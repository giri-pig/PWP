import './Home.css'
import { getSchedules, type Schedule } from '../calendar/scheduleStorage'
import { useEffect, useState } from 'react'
import { listAppointments, type Appointment } from '../api'
import { slashDate, timeRange } from '../format'

type Props = {
  me: string
  onCalendar: () => void
  onAppointments: () => void
  onAddSchedule: (date: string) => void
  onEditSchedule: (schedule: Schedule) => void
  onOpenAppointment: (appointment: Appointment) => void
}

export default function Home({
  me,
  onCalendar,
  onAppointments,
  onAddSchedule,
  onEditSchedule,
  onOpenAppointment,
}: Props) {
  const today = new Date()

  const todayString = `${today.getFullYear()}-${String(
    today.getMonth() + 1
  ).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`

  // 개인 일정 상태 관리
  const [schedules, setSchedules] = useState<Schedule[]>([])
  const [scheduleLoading, setScheduleLoading] = useState(true)
  const [scheduleError, setScheduleError] = useState('')

  // DB에서 개인 일정 불러오기
  useEffect(() => {
    let alive = true

    const loadSchedules = async () => {
      setScheduleLoading(true)
      setScheduleError('')
      setSchedules([])

      try {
        const data = await getSchedules(me)

        if (alive) {
          setSchedules(data)
        }
      } catch (error) {
        if (alive) {
          setScheduleError(
            error instanceof Error
              ? error.message
              : '일정을 불러오지 못했습니다.'
          )
        }
      } finally {
        if (alive) {
          setScheduleLoading(false)
        }
      }
    }

    loadSchedules()

    return () => {
      alive = false
    }
  }, [me])

  // 오늘의 개인 일정
  const todaySchedules = schedules
    .filter(
      (schedule) =>
        schedule.startDate <= todayString &&
        schedule.endDate >= todayString
    )
    .sort((a, b) => a.startTime.localeCompare(b.startTime))

  // 그룹 약속 상태 관리
  const [appointments, setAppointments] = useState<Appointment[]>([])
  const [appointmentLoading, setAppointmentLoading] = useState(true)
  const [appointmentError, setAppointmentError] = useState('')

  // 그룹 약속 불러오기
  useEffect(() => {
    let alive = true

    setAppointmentLoading(true)
    setAppointmentError('')

    listAppointments(me)
      .then((data) => {
        if (alive) setAppointments(data)
      })
      .catch((error: Error) => {
        if (alive) setAppointmentError(error.message)
      })
      .finally(() => {
        if (alive) setAppointmentLoading(false)
      })

    return () => {
      alive = false
    }
  }, [me])

  // 오늘 이후 확정된 약속
  const confirmedAppointments = appointments
    .filter(
      (a) =>
        a.status === 'CONFIRMED' &&
        a.confirmed_date !== null &&
        a.confirmed_date >= todayString
    )
    .sort(
      (a, b) =>
        (a.confirmed_date ?? '').localeCompare(b.confirmed_date ?? '') ||
        (a.confirmed_start ?? 0) - (b.confirmed_start ?? 0)
    )

  // 조율 중인 약속
  const pendingAppointments = appointments
    .filter(
      (a) =>
        a.status === 'PENDING' &&
        a.end_date >= todayString
    )
    .sort((a, b) => a.start_date.localeCompare(b.start_date))

  // 홈에서는 최대 3개만 표시
  const upcomingAppointments = [
    ...confirmedAppointments,
    ...pendingAppointments,
  ].slice(0, 3)

  return (
    <div className="home-screen">
      {/* 상단 로고 및 알림 */}
      <header className="home-header">
        <h1 className="home-logo">meetly.</h1>

        <button
          className="home-notification"
          aria-label="알림"
          onClick={() => alert('알림 기능은 준비 중입니다.')}
        >
          <svg
            width="26"
            height="26"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9" />
            <path d="M10 21h4 M12 2V1" />
          </svg>
        </button>
      </header>

      {/* 사용자 인사말 */}
      <section className="home-welcome">
        <div className="home-welcome-text">
          <h2>반가워요, {me}님! 👋</h2>

          <p>
            {!scheduleLoading &&
            !scheduleError &&
            todaySchedules.length === 0 ? (
              <>
                지금, 첫 일정을 등록하고
                <br />
                Meetly에서 약속을 시작해 보세요.
              </>
            ) : (
              <>
                오늘도 Meetly와 함께
                <br />
                소중한 시간을 만들어 보세요.
              </>
            )}
          </p>
        </div>

        {/* 달력 캐릭터 */}
        <svg
          className="home-calendar-character"
          viewBox="0 0 140 140"
          aria-hidden="true"
        >
          <ellipse
            cx="75"
            cy="123"
            rx="57"
            ry="12"
            fill="#F3E5DA"
          />

          <g transform="rotate(12 70 70)">
            <rect
              x="24"
              y="30"
              width="96"
              height="94"
              rx="16"
              fill="#E5B39A"
            />

            <rect
              x="16"
              y="26"
              width="96"
              height="94"
              rx="16"
              fill="#FFFCF8"
            />

            <path
              d="M16 42Q16 26 32 26H96Q112 26 112 42V51H16Z"
              fill="#E9BDA5"
            />

            <path
              d="M39 20V36 M89 20V36"
              stroke="#CB947A"
              strokeWidth="9"
              strokeLinecap="round"
            />

            <circle cx="49" cy="77" r="4" fill="#AE785E" />
            <circle cx="80" cy="77" r="4" fill="#AE785E" />

            <path
              d="M53 89Q65 102 77 89"
              fill="none"
              stroke="#AE785E"
              strokeWidth="4"
              strokeLinecap="round"
            />

            <ellipse
              cx="39"
              cy="87"
              rx="7"
              ry="4"
              fill="#F4D7C8"
            />

            <ellipse
              cx="90"
              cy="87"
              rx="7"
              ry="4"
              fill="#F4D7C8"
            />
          </g>

          <path
            d="M116 13L118 4 M125 22L134 15 M129 32L139 31"
            stroke="#DCA48B"
            strokeWidth="4"
            strokeLinecap="round"
          />
        </svg>
      </section>

      {/* 오늘의 일정 */}
      <section className="home-card">
        <button
          className="home-card-header"
          onClick={onCalendar}
        >
          <div className="home-card-title">
            <svg
              width="23"
              height="23"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
            >
              <rect x="3" y="5" width="18" height="16" rx="3" />
              <path d="M7 2V8 M17 2V8 M3 11H21" />
            </svg>

            <h2>오늘의 일정</h2>
          </div>

          <span className="home-arrow">›</span>
        </button>

        {scheduleLoading ? (
          <div className="home-empty">
            <p>일정을 불러오는 중이에요.</p>
          </div>
        ) : scheduleError ? (
          <div className="home-empty">
            <p>{scheduleError}</p>
          </div>
        ) : todaySchedules.length === 0 ? (
          <div className="home-empty">
            <svg
              className="home-empty-calendar"
              width="45"
              height="45"
              viewBox="0 0 48 48"
              fill="none"
              stroke="#CEB9AC"
              strokeWidth="1.7"
              strokeLinecap="round"
            >
              <rect x="7" y="10" width="34" height="32" rx="5" />
              <path d="M16 4V16 M32 4V16 M7 21H41" />
            </svg>

            <p>등록된 일정이 없어요.</p>
          </div>
        ) : (
          <div className="home-schedule-list">
            {todaySchedules.map((schedule) => (
              <button
                key={schedule.id}
                className="home-schedule-item"
                onClick={() => onEditSchedule(schedule)}
              >
                <span
                  className="home-schedule-color"
                  style={{ backgroundColor: schedule.color }}
                />

                <div className="home-schedule-info">
                  <h3>{schedule.title}</h3>

                  <p>
                    {schedule.startTime} - {schedule.endTime}
                  </p>
                </div>

                <span
                  className="home-schedule-category"
                  style={{ color: schedule.color }}
                >
                  {schedule.category}
                </span>
              </button>
            ))}
          </div>
        )}

        <button
          className="home-add-button"
          onClick={() => onAddSchedule(todayString)}
          disabled={scheduleLoading || !!scheduleError}
        >
          ＋ 일정 추가하기
        </button>
      </section>

      {/* 그룹 약속 */}
      <section className="home-card">
        <button
          className="home-card-header"
          onClick={onAppointments}
        >
          <div className="home-card-title">
            <svg
              width="24"
              height="24"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.6"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <circle cx="12" cy="7" r="4" />
              <path d="M5 22V18a7 7 0 0 1 14 0v4Z" />
              <path d="M5 4a3 3 0 0 0 0 6 M19 4a3 3 0 0 1 0 6" />
              <path d="M4 13a5 5 0 0 0-3 5v4h4 M20 13a5 5 0 0 1 3 5v4h-4" />
            </svg>

            <h2>약속</h2>
          </div>

          <span className="home-arrow">›</span>
        </button>

        {appointmentLoading ? (
          <div className="home-empty">
            <p>약속을 불러오는 중이에요.</p>
          </div>
        ) : appointmentError ? (
          <div className="home-empty">
            <p>{appointmentError}</p>
          </div>
        ) : upcomingAppointments.length === 0 ? (
          <div className="home-empty home-appointment-empty">
            <svg
              width="70"
              height="48"
              viewBox="0 0 80 55"
              fill="none"
              aria-hidden="true"
            >
              <circle cx="17" cy="18" r="9" fill="#EBCDBB" />
              <circle cx="63" cy="18" r="9" fill="#EBCDBB" />

              <path
                d="M2 51V44a15 15 0 0 1 30 0v7Z"
                fill="#EBCDBB"
              />

              <path
                d="M48 51V44a15 15 0 0 1 30 0v7Z"
                fill="#EBCDBB"
              />

              <circle
                cx="40"
                cy="13"
                r="11"
                fill="#F8E5D9"
                stroke="#E6BDA6"
                strokeWidth="2"
              />

              <path
                d="M20 53V44a20 20 0 0 1 40 0v9Z"
                fill="#F8E5D9"
                stroke="#E6BDA6"
                strokeWidth="2"
              />
            </svg>

            <p>예정된 약속이 없어요.</p>
          </div>
        ) : (
          <div className="home-appointment-list">
            {upcomingAppointments.map((a) => (
              <button
                key={a.id}
                type="button"
                className="home-appointment-item"
                onClick={() => onOpenAppointment(a)}
              >
                <div className="home-appointment-date">
                  {a.status === 'CONFIRMED' && a.confirmed_date ? (
                    <>
                      <span>
                        {Number(a.confirmed_date.slice(5, 7))}월
                      </span>
                      <strong>
                        {a.confirmed_date.slice(8, 10)}
                      </strong>
                    </>
                  ) : (
                    <span>미정</span>
                  )}
                </div>

                <div className="home-appointment-info">
                  <strong>{a.title}</strong>

                  {a.status === 'CONFIRMED' &&
                  a.confirmed_date &&
                  a.confirmed_start !== null &&
                  a.confirmed_end !== null ? (
                    <span>
                      {slashDate(a.confirmed_date)}{' '}
                      {timeRange(a.confirmed_start, a.confirmed_end)}
                    </span>
                  ) : (
                    <span>아직 시간이 확정되지 않았어요.</span>
                  )}

                  <span
                    className={`home-appointment-status ${
                      a.status === 'CONFIRMED'
                        ? 'confirmed'
                        : 'pending'
                    }`}
                  >
                    {a.status === 'CONFIRMED'
                      ? '약속 확정'
                      : '일정 조율 중'}
                  </span>
                </div>

                <span className="home-appointment-arrow">›</span>
              </button>
            ))}
          </div>
        )}
      </section>
    </div>
  )
}