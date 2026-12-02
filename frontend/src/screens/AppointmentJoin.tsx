// 약속 참여 화면 (피그마 08): 8자리 초대 코드 입력 → "확인된 약속" 미리보기 → 참여하기
import { useEffect, useRef, useState } from 'react'
import { ApiError, joinAppointment, previewByCode, type Appointment } from '../api'
import Header from '../components/Header'
import { IconAlert } from '../components/icons'
import { durationLabel, slashRange } from '../format'

interface Props {
  me: string
  initialCode?: string
  onBack: () => void
  onJoined: (appt: Appointment) => void
}

const clean = (v: string) => v.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8)

export default function AppointmentJoin({ me, initialCode = '', onBack, onJoined }: Props) {
  const [raw, setRaw] = useState(clean(initialCode))
  const [preview, setPreview] = useState<Appointment | null>(null)
  const [error, setError] = useState('')
  const [joining, setJoining] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)

  // 8자리를 다 채우면 서버에 물어서 "확인된 약속"을 보여주거나 오류 문구를 띄운다
  useEffect(() => {
    if (raw.length < 8) return
    let alive = true
    previewByCode(raw)
      .then((a) => {
        if (!alive) return
        setPreview(a)
        setError('')
      })
      .catch((e: Error) => {
        if (!alive) return
        setPreview(null)
        setError(e.message)
      })
    return () => {
      alive = false
    }
  }, [raw])

  const onType = (value: string) => {
    const next = clean(value)
    setRaw(next)
    if (next.length < 8) {
      setPreview(null)
      setError('')
    }
  }

  const join = async () => {
    if (!preview) return
    setJoining(true)
    try {
      const joined = await joinAppointment(raw, me)
      onJoined(joined)
    } catch (e) {
      setError(e instanceof ApiError ? e.message : '참여에 실패했어요.')
      setJoining(false)
    }
  }

  const active = Math.min(raw.length, 7)
  const box = (i: number) => (
    <span key={i} className={`code-box${i === active ? ' is-active' : ''}`}>
      {raw[i] ?? ''}
    </span>
  )

  return (
    <div className="screen">
      <Header title="약속 참여" onBack={onBack} />

      <h2 className="big-title">
        초대 코드를
        <br />
        입력해 주세요
      </h2>
      <p className="desc">친구에게 받은 8자리 코드를 입력하면 바로 참여할 수 있어요</p>

      <div className="code-input" onClick={() => inputRef.current?.focus()}>
        {[0, 1, 2, 3].map(box)}
        <span className="code-dash">-</span>
        {[4, 5, 6, 7].map(box)}
        {/* 실제 입력은 이 숨은 칸이 받고, 위 칸들은 입력값을 보여주기만 한다 (붙여넣기도 가능) */}
        <input
          ref={inputRef}
          className="code-input__hidden"
          autoFocus
          autoCapitalize="characters"
          autoComplete="off"
          aria-label="초대 코드"
          value={raw}
          onChange={(e) => onType(e.target.value)}
        />
      </div>

      {error && (
        <div className="code-error" role="alert">
          <IconAlert size={30} />
          {error.startsWith('유효하지') ? (
            <p>
              유효하지 않은 초대 코드예요.
              <br />
              초대 코드를 다시 확인해 주세요.
            </p>
          ) : (
            <p>{error}</p>
          )}
        </div>
      )}

      {preview && (
        <>
          <span className="field-label field-label--gap">확인된 약속</span>
          <div className="preview-card">
            <div>
              <strong>{preview.title}</strong>
              <p>
                {slashRange(preview.start_date, preview.end_date)} · {durationLabel(preview.duration_hours)}
              </p>
            </div>
            <span className="chip">조율 중</span>
          </div>
        </>
      )}

      <div className="footer">
        <button type="button" className="btn btn--primary btn--big" disabled={!preview || joining} onClick={join}>
          {joining ? '참여 중…' : '참여하기'}
        </button>
      </div>
    </div>
  )
}
