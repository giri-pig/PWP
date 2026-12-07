
import { useEffect, useState } from 'react'
import { listAppointments, type Appointment } from '../api'
import './AppointmentHistory.css'

type Props = {
  me: string
  onBack: () => void
}

const DAYS = ['일', '월', '화', '수', '목', '금', '토']

// 약속 종료 시간 계산
function getEndTime(appointment: Appointment) {
  if (
    !appointment.confirmed_date ||
    appointment.confirmed_end === null
  ) {
    return null
  }

  const date = new Date(
    `${appointment.confirmed_date}T00:00:00`
  )

  date.setHours(appointment.confirmed_end, 0, 0, 0)

  return date.getTime()
}

// 날짜 표시
function formatDate(value: string) {
  const date = new Date(`${value}T00:00:00`)

  return `${date.getFullYear()}.${String(
    date.getMonth() + 1
  ).padStart(2, '0')}.${String(
    date.getDate()
  ).padStart(2, '0')} (${DAYS[date.getDay()]})`
}

// 시간 표시
function formatHour(hour: number) {
  return `${String(hour).padStart(2, '0')}:00`
}

export default function AppointmentHistory({
  me,
  onBack,
}: Props) {
  const [history, setHistory] = useState<Appointment[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  // 지난 약속 기록 불러오기
  useEffect(() => {
    let active = true

    const loadHistory = async () => {
      setLoading(true)
      setError('')
      setHistory([])

      try {
        const data = await listAppointments(me)
        const now = Date.now()

        const pastAppointments = data
          .filter((appointment) => {
            const endTime = getEndTime(appointment)

            return (
              appointment.status === 'CONFIRMED' &&
              (appointment.is_participant ||
                appointment.is_host) &&
              endTime !== null &&
              endTime <= now
            )
          })
          .sort(
            (a, b) =>
              (getEndTime(b) ?? 0) -
              (getEndTime(a) ?? 0)
          )

        if (active) {
          setHistory(pastAppointments)
        }
      } catch (err) {
        if (active) {
          setError(
            err instanceof Error
              ? err.message
              : '약속 기록을 불러오지 못했어요.'
          )
        }
      } finally {
        if (active) {
          setLoading(false)
        }
      }
    }

    loadHistory()

    return () => {
      active = false
    }
  }, [me])

  return (
    <div className="history-screen">
      {/* 상단 헤더 */}
      <header className="history-header">
        <button
          className="history-back"
          onClick={onBack}
          aria-label="뒤로 가기"
        >
          <svg
            width="24"
            height="24"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
          >
            <path d="M15 5L8 12L15 19" />
          </svg>
        </button>

        <h1>지난 약속 기록</h1>
      </header>

      {/* 전체 약속 개수 */}
      {!loading && !error && (
        <p className="history-count">
          총 {history.length}개의 약속
        </p>
      )}

      {loading ? (
        // 로딩 상태
        <div className="history-empty">
          <p>약속 기록을 불러오는 중이에요.</p>
        </div>
      ) : error ? (
        // 오류 발생
        <div className="history-empty">
          <p>{error}</p>
        </div>
      ) : history.length === 0 ? (
        // 지난 약속이 없는 경우
        <div className="history-empty">
          <svg
            width="48"
            height="48"
            viewBox="0 0 48 48"
            fill="none"
            stroke="#D5806C"
            strokeWidth="1.8"
          >
            <rect
              x="7"
              y="10"
              width="34"
              height="31"
              rx="5"
            />
            <path d="M15 5V15 M33 5V15 M7 20H41" />
            <path d="M17 30L22 35L32 25" />
          </svg>

          <p>지난 약속이 없어요.</p>
          <small>종료된 약속이 여기에 표시돼요.</small>
        </div>
      ) : (
        // 지난 약속 목록
        <div className="history-list">
          {history.map((appointment) => (
            <article
              className="history-card"
              key={appointment.id}
            >
              <div className="history-card-header">
                <h3>{appointment.title}</h3>

                <span className="history-completed">
                  종료
                </span>
              </div>

              {/* 약속 날짜 */}
              <p>
                {appointment.confirmed_date &&
                  formatDate(appointment.confirmed_date)}
              </p>

              {/* 약속 시간 */}
              <p>
                {appointment.confirmed_start !== null &&
                  appointment.confirmed_end !== null &&
                  `${formatHour(
                    appointment.confirmed_start
                  )} ~ ${formatHour(
                    appointment.confirmed_end
                  )}`}
              </p>

              {/* 참여 인원 */}
              <small>
                참여 인원 {appointment.joined_count}명
              </small>
            </article>
          ))}
        </div>
      )}
    </div>
  )
}
