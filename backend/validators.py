# =====================================================================
# 약속(Appointment) API
#   약속 목록 / 생성 / 초대 코드 / 참여 / 상세 / 가능 시간 / 확정 / 변경 / 취소
#   로그인 기능이 붙기 전까지는 기존 일정 API처럼 "member_name"(이름)으로 사용자를 구분한다.
# =====================================================================

from datetime import date
from flask import jsonify

MAX_RANGE_DAYS = 14


def err(message, status=400):
    return jsonify({"error": message}), status


def parse_date(value):
    try:
        return date.fromisoformat(str(value))
    except (ValueError, TypeError):
        return None


def validate_appointment_body(data):
    """생성/수정 공통 입력 검증. (값 dict, 에러 응답) 중 하나만 채워서 반환"""
    title = str(data.get("title", "")).strip()
    memo = str(data.get("memo", "")).strip()
    start = parse_date(data.get("start_date"))
    end = parse_date(data.get("end_date"))
    try:
        expected_count = int(data.get("expected_count", 2))
        duration_hours = int(data.get("duration_hours", 2))
    except (TypeError, ValueError):
        return None, err("인원과 소요시간은 숫자로 입력해주세요.")

    if not title:
        return None, err("약속 이름을 입력해주세요.")
    if len(title) > 30:
        return None, err("약속 이름은 30자 이내로 입력해주세요.")
    if start is None or end is None:
        return None, err("후보 날짜를 올바르게 선택해주세요.")
    if end < start:
        return None, err("종료 날짜는 시작 날짜보다 빠를 수 없습니다.")
    if (end - start).days + 1 > MAX_RANGE_DAYS:
        return None, err(f"후보 날짜는 최대 {MAX_RANGE_DAYS}일까지 선택할 수 있어요.")
    if not 2 <= expected_count <= 20:
        return None, err("예상 참여 인원은 2~20명이어야 합니다.")
    if not 1 <= duration_hours <= 5:
        return None, err("소요시간은 1~5시간(5=이상) 중에서 선택해주세요.")

    return {
        "title": title,
        "memo": memo,
        "start_date": start.isoformat(),
        "end_date": end.isoformat(),
        "expected_count": expected_count,
        "duration_hours": duration_hours,
    }, None