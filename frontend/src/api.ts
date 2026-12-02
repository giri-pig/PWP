// 백엔드(Flask) 약속 API 호출 모음. 주소는 모두 /api/... (vite 프록시가 Flask 로 전달)

export type AppointmentStatus = 'PENDING' | 'CONFIRMED' | 'CANCELED'

export interface Participant {
  member_name: string
  role: 'HOST' | 'MEMBER'
  has_availability: boolean
}

export interface Appointment {
  id: number
  title: string
  host_name: string
  start_date: string // YYYY-MM-DD
  end_date: string
  expected_count: number
  duration_hours: number // 5 = "5시간 이상"
  memo: string
  invite_code: string
  status: AppointmentStatus
  confirmed_date: string | null
  confirmed_start: number | null
  confirmed_end: number | null
  participants: Participant[]
  joined_count: number
  registered_count: number
  is_host: boolean
  is_participant: boolean
}

export interface Slot {
  date: string
  hour: number
}

export interface CommonTime {
  date: string
  day: string
  start_hour: number
  end_hour: number
  available: number
  total: number
  best: boolean
}

export interface AppointmentInput {
  member_name: string
  title: string
  start_date: string
  end_date: string
  expected_count: number
  duration_hours: number
  memo: string
  invite_code?: string
}

export class ApiError extends Error {
  status: number
  constructor(message: string, status: number) {
    super(message)
    this.status = status
  }
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  let res: Response
  try {
    res = await fetch('/api' + path, {
      headers: { 'Content-Type': 'application/json' },
      ...options,
    })
  } catch {
    throw new ApiError('서버에 연결할 수 없어요. 백엔드가 켜져 있는지 확인해 주세요.', 0)
  }
  const data = await res.json().catch(() => null)
  if (!res.ok) {
    throw new ApiError(data?.error ?? '요청에 실패했어요.', res.status)
  }
  return data as T
}

const q = encodeURIComponent

// 약속 목록 / 상세
export const listAppointments = (member: string) =>
  request<Appointment[]>(`/appointments?member=${q(member)}`)

export const getAppointment = (id: number, member: string) =>
  request<Appointment>(`/appointments/${id}?member=${q(member)}`)

// 생성 / 수정 / 취소
export const getNewInviteCode = () =>
  request<{ invite_code: string }>('/appointments/new-code').then((r) => r.invite_code)

export const createAppointment = (body: AppointmentInput) =>
  request<Appointment>('/appointments', { method: 'POST', body: JSON.stringify(body) })

export const updateAppointment = (id: number, body: AppointmentInput) =>
  request<Appointment>(`/appointments/${id}`, { method: 'PUT', body: JSON.stringify(body) })

export const cancelAppointment = (id: number, member: string) =>
  request<{ message: string }>(`/appointments/${id}?member=${q(member)}`, { method: 'DELETE' })

// 초대 코드로 미리보기 / 참여
export const previewByCode = (code: string) =>
  request<Appointment>(`/appointments/code/${q(code)}`)

export const joinAppointment = (code: string, member: string) =>
  request<Appointment>('/appointments/join', {
    method: 'POST',
    body: JSON.stringify({ code, member_name: member }),
  })

// 가능 시간
export const getMyAvailability = (id: number, member: string) =>
  request<{ member_name: string; slot_date: string; slot_hour: number }[]>(
    `/appointments/${id}/availability?member=${q(member)}`,
  )

export const saveAvailability = (id: number, member: string, slots: Slot[]) =>
  request<{ message: string; count: number }>(`/appointments/${id}/availability`, {
    method: 'PUT',
    body: JSON.stringify({ member_name: member, slots }),
  })

export const getCommonTimes = (id: number, member: string) =>
  request<CommonTime[]>(`/appointments/${id}/common-times?member=${q(member)}`)

// 확정(재확정 = 약속 변경)
export const confirmAppointment = (
  id: number,
  member: string,
  pick: { date: string; start_hour: number; end_hour: number },
) =>
  request<Appointment>(`/appointments/${id}/confirm`, {
    method: 'POST',
    body: JSON.stringify({ member_name: member, ...pick }),
  })
