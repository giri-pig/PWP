export type Schedule = {
  id: string
  title: string
  startDate: string
  endDate: string
  startTime: string
  endTime: string
  category: string
  color: string
  repeat: string
  memo: string
}

// 사용자별 저장 공간 구분
const getStorageKey = (member: string) =>
  `meetly_schedules_${member}`

// 일정 목록 불러오기
export function getSchedules(member: string): Schedule[] {
  const data = localStorage.getItem(getStorageKey(member))

  return data ? JSON.parse(data) : []
}

// 일정 추가
export function addSchedule(
  member: string,
  schedule: Schedule
) {
  const schedules = getSchedules(member)

  schedules.push(schedule)

  localStorage.setItem(
    getStorageKey(member),
    JSON.stringify(schedules)
  )
}

// 특정 일정 불러오기
export function getSchedule(member: string, id: string) {
  return getSchedules(member).find(
    (schedule) => schedule.id === id
  )
}

// 일정 수정
export function updateSchedule(
  member: string,
  updatedSchedule: Schedule
) {
  const schedules = getSchedules(member).map((schedule) =>
    schedule.id === updatedSchedule.id
      ? updatedSchedule
      : schedule
  )

  localStorage.setItem(
    getStorageKey(member),
    JSON.stringify(schedules)
  )
}

// 일정 삭제
export function deleteSchedule(member: string, id: string) {
  const schedules = getSchedules(member).filter(
    (schedule) => schedule.id !== id
  )

  localStorage.setItem(
    getStorageKey(member),
    JSON.stringify(schedules)
  )
}