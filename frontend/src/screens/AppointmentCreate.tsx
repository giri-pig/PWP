// 약속 만들기 화면 (피그마 07): 이름 / 후보 날짜 범위 / 예상 인원 / 소요시간 / 메모 / 초대 코드 → 저장
import { useEffect, useRef, useState } from 'react'
import {
  ApiError,
  createAppointment,
  getAppointment,
  getNewInviteCode,
  updateAppointment,
} from '../api'
import Header from '../components/Header'
import { IconMinus, IconPlus } from '../components/icons'
import { useToast } from '../components/Toast'
import { koDate, todayISO } from '../format'

interface Props {
  me: string
  editId?: number
  onBack: () => void
  onSaved: (id: number) => void
}

const DURATIONS = [
  { value: 1, label: '1시간' },
  { value: 2, label: '2시간' },
  { value: 3, label: '3시간' },
  { value: 4, label: '4시간' },
  { value: 5, label: '이상' },
]

export default function AppointmentCreate({ me, editId, onBack, onSaved }: Props) {
  const isEdit = editId !== undefined
  const [title, setTitle] = useState('')
  const [start, setStart] = useState(todayISO())
  const [end, setEnd] = useState(todayISO())
  const [count, setCount] = useState(2)
  const [duration, setDuration] = useState<number | null>(null)
  const [memo, setMemo] = useState('')
  const [code, setCode] = useState('')
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  const { toast, showToast } = useToast()

  const startRef = useRef<HTMLInputElement>(null)
  const endRef = useRef<HTMLInputElement>(null)

  // 수정 모드면 기존 약속 정보를 불러오고, 생성 모드면 서버에서 안 쓰는 초대 코드를 하나 받아 미리 보여준다
  useEffect(() => {
    if (isEdit) {
      getAppointment(editId, me)
        .then((a) => {
          setTitle(a.title)
          setStart(a.start_date)
          setEnd(a.end_date)
          setCount(a.expected_count)
          setDuration(a.duration_hours)
          setMemo(a.memo)
          setCode(a.invite_code)
        })
        .catch((e: Error) => setError(e.message))
    } else {
      getNewInviteCode()
        .then(setCode)
        .catch((e: Error) => setError(e.message))
    }
  }, [editId, isEdit, me])

  // 시작일을 종료일보다 늦게 고르면 종료일을 같이 끌어올리고, 반대도 마찬가지
  const changeStart = (v: string) => {
    if (!v) return
    setStart(v)
    if (v > end) setEnd(v)
  }
  const changeEnd = (v: string) => {
    if (!v) return
    setEnd(v)
    if (v < start) setStart(v)
  }

  const openPicker = (el: HTMLInputElement | null) => {
    if (!el) return
    if (typeof el.showPicker === 'function') el.showPicker()
    else el.focus()
  }

  const copyCode = async () => {
    if (!code) return
    try {
      await navigator.clipboard.writeText(code)
      showToast('초대 코드를 복사했어요')
    } catch {
      showToast(`초대 코드: ${code}`)
    }
  }

  const save = async () => {
    setError('')
    if (!title.trim()) return setError('약속 이름을 입력해 주세요.')
    if (duration === null) return setError('예상 소요시간을 선택해 주세요.')
    setSaving(true)
    try {
      const body = {
        member_name: me,
        title: title.trim(),
        start_date: start,
        end_date: end,
        expected_count: count,
        duration_hours: duration,
        memo,
        invite_code: code,
      }
      const res = isEdit ? await updateAppointment(editId, body) : await createAppointment(body)
      onSaved(res.id)
    } catch (e) {
      setError(e instanceof ApiError ? e.message : '저장에 실패했어요.')
      setSaving(false)
    }
  }

  return (
    <div className="screen">
      <Header title={isEdit ? '약속 수정하기' : '약속 만들기'} onBack={onBack} />

      <label className="field-label" htmlFor="appt-title">
        약속 이름
      </label>
      <input
        id="appt-title"
        className="input"
        placeholder="이름을 입력해 주세요"
        maxLength={30}
        value={title}
        onChange={(e) => setTitle(e.target.value)}
      />

      <span className="field-label">후보 날짜 범위</span>
      <div className="input input--range">
        <span>
          {koDate(start)} ~ {koDate(end)}
        </span>
        {/* 투명한 날짜 입력칸을 왼쪽/오른쪽 절반에 겹쳐 두어, 누르면 각각 시작일/종료일 달력이 열린다 */}
        <input
          ref={startRef}
          type="date"
          className="range-hit range-hit--left"
          aria-label="시작 날짜"
          value={start}
          onClick={() => openPicker(startRef.current)}
          onChange={(e) => changeStart(e.target.value)}
        />
        <input
          ref={endRef}
          type="date"
          className="range-hit range-hit--right"
          aria-label="종료 날짜"
          value={end}
          min={start}
          onClick={() => openPicker(endRef.current)}
          onChange={(e) => changeEnd(e.target.value)}
        />
      </div>

      <span className="field-label">예상 참여 인원 (본인 포함)</span>
      <div className="stepper">
        <button
          type="button"
          className="stepper__btn"
          aria-label="인원 줄이기"
          disabled={count <= 2}
          onClick={() => setCount((c) => Math.max(2, c - 1))}
        >
          <IconMinus size={22} />
        </button>
        <span className="stepper__value">{count}명</span>
        <button
          type="button"
          className="stepper__btn"
          aria-label="인원 늘리기"
          disabled={count >= 20}
          onClick={() => setCount((c) => Math.min(20, c + 1))}
        >
          <IconPlus size={22} />
        </button>
      </div>

      <span className="field-label">예상 소요시간</span>
      <div className="pill-row">
        {DURATIONS.map((d) => (
          <button
            key={d.value}
            type="button"
            className={`pill${duration === d.value ? ' is-active' : ''}`}
            onClick={() => setDuration(d.value)}
          >
            {d.label}
          </button>
        ))}
      </div>

      <span className="field-label">메모</span>
      <textarea
        className="input input--area"
        placeholder="약속에 대한 설명을 추가해 주세요"
        value={memo}
        onChange={(e) => setMemo(e.target.value)}
      />

      <div className="code-card code-card--row" style={{ marginTop: 16 }}>
        <div>
          <span className="code-card__label">초대 코드</span>
          <strong className="code-card__code">{code || '···-····'}</strong>
        </div>
        <button type="button" className="btn btn--white" onClick={copyCode} disabled={!code}>
          코드 복사
        </button>
      </div>

      {error && <p className="form-error">{error}</p>}

      <div className="footer footer--tight">
        <button type="button" className="btn btn--primary btn--big" disabled={saving} onClick={save}>
          {saving ? '저장 중…' : '저장'}
        </button>
      </div>
      {toast}
    </div>
  )
}