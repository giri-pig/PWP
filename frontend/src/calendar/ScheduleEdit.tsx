import { useState } from 'react'
import './ScheduleEdit.css'
import {
  addSchedule,
  updateSchedule,
  deleteSchedule,
  type Schedule,
} from './scheduleStorage'

const CATEGORIES = ['알바', '학교', '운동', '약속', '기타']

const COLORS = [
  '#E9BD64',
  '#E3A05A',
  '#D5806C',
  '#CE87AA',
  '#8495D7',
  '#77AA98',
]

type Props = {
  selectedDate: string
  me: string
  schedule?: Schedule
  onBack: () => void
}

export default function ScheduleEdit({
  selectedDate,
  me,
  schedule,
  onBack,
}: Props) {
  // 일정 추가 모드와 수정 모드 구분
  const isEdit = !!schedule

  // 기존 일정이 있으면 저장된 정보 불러오기
  const [title, setTitle] = useState(schedule?.title ?? '')
  const [startDate, setStartDate] = useState(
    schedule?.startDate ?? selectedDate
  )
  const [endDate, setEndDate] = useState(
    schedule?.endDate ?? selectedDate
  )
  const [startTime, setStartTime] = useState(
    schedule?.startTime ?? '09:00'
  )
  const [endTime, setEndTime] = useState(
    schedule?.endTime ?? '10:00'
  )
  const [category, setCategory] = useState(
    schedule?.category ?? '알바'
  )
  const [color, setColor] = useState(
    schedule?.color ?? COLORS[0]
  )
  const [repeat, setRepeat] = useState(
    schedule?.repeat ?? 'none'
  )
  const [memo, setMemo] = useState(schedule?.memo ?? '')

  // 저장 및 삭제 진행 상태
  const [saving, setSaving] = useState(false)

  // 일정 추가 및 수정
  const handleSave = async () => {
    if (saving) return

    if (!title.trim()) {
      alert('일정 제목을 입력해 주세요.')
      return
    }

    if (!startDate || !endDate || !startTime || !endTime) {
      alert('날짜와 시간을 입력해 주세요.')
      return
    }

    if (endDate < startDate) {
      alert('종료일은 시작일보다 빠를 수 없습니다.')
      return
    }

    if (startDate === endDate && startTime >= endTime) {
      alert('종료 시간은 시작 시간보다 늦어야 합니다.')
      return
    }

    setSaving(true)

    try {
      const data: Schedule = {
        id: schedule?.id ?? crypto.randomUUID(),
        title: title.trim(),
        startDate,
        endDate,
        startTime,
        endTime,
        category,
        color,
        repeat,
        memo: memo.trim(),
      }

      if (isEdit) {
        // 기존 일정 수정
        await updateSchedule(me, data)
      } else {
        // 새로운 일정 추가
        await addSchedule(me, data)
      }

      // DB 저장 완료 후 이전 화면으로 이동
      onBack()
    } catch (error) {
      console.error('일정 저장 실패:', error)

      alert(
        error instanceof Error
          ? error.message
          : '일정을 저장하지 못했습니다.'
      )
    } finally {
      setSaving(false)
    }
  }

  // 일정 삭제
  const handleDelete = async () => {
    if (!schedule || saving) return

    const confirmed = window.confirm(
      '이 일정을 삭제하시겠습니까?'
    )

    if (!confirmed) return

    setSaving(true)

    try {
      await deleteSchedule(me, schedule.id)

      // DB 삭제 완료 후 이전 화면으로 이동
      onBack()
    } catch (error) {
      console.error('일정 삭제 실패:', error)

      alert(
        error instanceof Error
          ? error.message
          : '일정을 삭제하지 못했습니다.'
      )
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="schedule-edit-screen">
      <header className="schedule-edit-header">
        <button
          onClick={onBack}
          aria-label="뒤로 가기"
          disabled={saving}
        >
          ‹
        </button>

        <h1>{isEdit ? '일정 수정' : '일정 추가'}</h1>
      </header>

      <div className="schedule-edit-form">
        <div className="schedule-field">
          <label htmlFor="schedule-title">일정 제목</label>
          <input
            id="schedule-title"
            type="text"
            placeholder="일정 제목을 입력해 주세요"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
        </div>

        <div className="schedule-field-row">
          <div className="schedule-field">
            <label>시작일</label>
            <input
              type="date"
              value={startDate}
              onChange={(e) => {
                setStartDate(e.target.value)

                if (endDate < e.target.value) {
                  setEndDate(e.target.value)
                }
              }}
            />
          </div>

          <div className="schedule-field">
            <label>종료일</label>
            <input
              type="date"
              min={startDate}
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
            />
          </div>
        </div>

        <div className="schedule-field-row">
          <div className="schedule-field">
            <label>시작 시간</label>
            <input
              type="time"
              value={startTime}
              onChange={(e) => setStartTime(e.target.value)}
            />
          </div>

          <div className="schedule-field">
            <label>종료 시간</label>
            <input
              type="time"
              value={endTime}
              onChange={(e) => setEndTime(e.target.value)}
            />
          </div>
        </div>

        <div className="schedule-field">
          <label>카테고리</label>

          <div className="schedule-categories">
            {CATEGORIES.map((item) => (
              <button
                key={item}
                className={category === item ? 'active' : ''}
                onClick={() => setCategory(item)}
              >
                {item}
              </button>
            ))}
          </div>
        </div>

        <div className="schedule-field">
          <label>색상</label>

          <div className="schedule-colors">
            {COLORS.map((item) => (
              <button
                key={item}
                aria-label={`색상 ${item}`}
                aria-pressed={color === item}
                style={{ backgroundColor: item }}
                className={color === item ? 'active' : ''}
                onClick={() => setColor(item)}
              >
                {color === item && '✓'}
              </button>
            ))}
          </div>
        </div>

        <div className="schedule-field">
          <label>반복 설정</label>

          <select
            value={repeat}
            onChange={(e) => setRepeat(e.target.value)}
          >
            <option value="none">반복 안 함</option>
            <option value="daily">매일</option>
            <option value="weekly">매주</option>
            <option value="monthly">매월</option>
            <option value="yearly">매년</option>
          </select>
        </div>

        <div className="schedule-field">
          <label>메모</label>

          <textarea
            placeholder="메모를 입력해 주세요"
            value={memo}
            onChange={(e) => setMemo(e.target.value)}
          />
        </div>
      </div>

      <div className="schedule-edit-footer">
        {isEdit ? (
          <button
            className="schedule-delete"
            onClick={handleDelete}
            disabled={saving}
          >
            삭제
          </button>
        ) : (
          <button
            className="schedule-cancel"
            onClick={onBack}
            disabled={saving}
          >
            취소
          </button>
        )}

        <button
          className="schedule-save"
          onClick={handleSave}
          disabled={saving}
        >
          {saving ? '처리 중...' : '저장'}
        </button>
      </div>
    </div>
  )
}