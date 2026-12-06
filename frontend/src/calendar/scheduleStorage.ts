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

const API_URL = '/api/personal-schedules'

// 공통 API 요청 함수
async function request<T>(
  url: string,
  options: RequestInit = {}
): Promise<T> {
  const response = await fetch(url, {
    ...options,
    credentials: 'same-origin',
    headers: {
      'Content-Type': 'application/json',
      ...options.headers,
    },
  })

  const data = await response.json()

  if (!response.ok) {
    throw new Error(
      data.error || '일정 처리에 실패했습니다.'
    )
  }

  return data as T
}

// 일정 목록 불러오기
export async function getSchedules(
  _member: string
): Promise<Schedule[]> {
  return request<Schedule[]>(API_URL)
}

// 일정 추가
export async function addSchedule(
  _member: string,
  schedule: Schedule
): Promise<Schedule> {
  return request<Schedule>(API_URL, {
    method: 'POST',
    body: JSON.stringify(schedule),
  })
}

// 특정 일정 불러오기
export async function getSchedule(
  _member: string,
  id: string
): Promise<Schedule> {
  return request<Schedule>(
    `${API_URL}/${encodeURIComponent(id)}`
  )
}

// 일정 수정
export async function updateSchedule(
  _member: string,
  updatedSchedule: Schedule
): Promise<Schedule> {
  return request<Schedule>(
    `${API_URL}/${encodeURIComponent(updatedSchedule.id)}`,
    {
      method: 'PUT',
      body: JSON.stringify(updatedSchedule),
    }
  )
}

// 일정 삭제
export async function deleteSchedule(
  _member: string,
  id: string
): Promise<void> {
  await request<{ message: string }>(
    `${API_URL}/${encodeURIComponent(id)}`,
    {
      method: 'DELETE',
    }
  )
}