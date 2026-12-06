import re
import sqlite3
from datetime import datetime
from functools import wraps

from flask import Blueprint, request, jsonify, session

from db.users_db import get_user_by_id

from db.personal_schedules_db import (
    get_personal_schedules,
    get_personal_schedule,
    create_personal_schedule,
    update_personal_schedule,
    delete_personal_schedule,
)

personal_schedules_bp = Blueprint(
    "personal_schedules",
    __name__,
    url_prefix="/api/personal-schedules"
)


# 로그인 여부 확인
def login_required(func):
    @wraps(func)
    def wrapper(*args, **kwargs):
        user_id = session.get("user_id")

        if user_id is None or get_user_by_id(user_id) is None:
            return jsonify({
                "error": "로그인이 필요합니다."
            }), 401

        return func(user_id, *args, **kwargs)

    return wrapper


# DB 데이터를 프론트엔드 형식으로 변환
def format_schedule(schedule):
    return {
        "id": schedule["id"],
        "title": schedule["title"],
        "startDate": schedule["start_date"],
        "endDate": schedule["end_date"],
        "startTime": schedule["start_time"],
        "endTime": schedule["end_time"],
        "category": schedule["category"],
        "color": schedule["color"],
        "repeat": schedule["repeat"],
        "memo": schedule["memo"],
    }


# 일정 입력값 검증
def validate_schedule(data, require_id=False):
    if not isinstance(data, dict):
        return "잘못된 요청입니다."

    required_fields = [
        "title",
        "startDate",
        "endDate",
        "startTime",
        "endTime",
        "category",
        "color",
        "repeat",
    ]

    if require_id:
        required_fields.append("id")

    for field in required_fields:
        if not isinstance(data.get(field), str):
            return f"{field} 항목을 확인해 주세요."

    if not data["title"].strip():
        return "일정 제목을 입력해 주세요."

    if require_id and not data["id"].strip():
        return "일정 ID가 필요합니다."

    if not isinstance(data.get("memo", ""), str):
        return "메모를 확인해 주세요."

    # 날짜 및 시간 형식 검증
    for field in ["startDate", "endDate"]:
        if not re.fullmatch(r"\d{4}-\d{2}-\d{2}", data[field]):
            return "날짜 형식이 올바르지 않습니다."

    for field in ["startTime", "endTime"]:
        if not re.fullmatch(r"\d{2}:\d{2}", data[field]):
            return "시간 형식이 올바르지 않습니다."

    try:
        start = datetime.strptime(
            f'{data["startDate"]} {data["startTime"]}',
            "%Y-%m-%d %H:%M"
        )

        end = datetime.strptime(
            f'{data["endDate"]} {data["endTime"]}',
            "%Y-%m-%d %H:%M"
        )

        if end <= start:
            return "종료 시간은 시작 시간보다 늦어야 합니다."

    except ValueError:
        return "날짜 또는 시간이 올바르지 않습니다."

    return None


# 개인 일정 전체 조회
@personal_schedules_bp.route("", methods=["GET"])
@login_required
def get_schedules(user_id):
    schedules = get_personal_schedules(user_id)

    return jsonify([
        format_schedule(schedule)
        for schedule in schedules
    ]), 200


# 개인 일정 상세 조회
@personal_schedules_bp.route("/<schedule_id>", methods=["GET"])
@login_required
def get_schedule(user_id, schedule_id):
    schedule = get_personal_schedule(user_id, schedule_id)

    if schedule is None:
        return jsonify({
            "error": "일정을 찾을 수 없습니다."
        }), 404

    return jsonify(format_schedule(schedule)), 200


# 개인 일정 등록
@personal_schedules_bp.route("", methods=["POST"])
@login_required
def create_schedule(user_id):
    data = request.get_json(silent=True)

    error = validate_schedule(data, require_id=True)

    if error:
        return jsonify({"error": error}), 400

    try:
        schedule_id = create_personal_schedule(user_id, data)

    except sqlite3.IntegrityError:
        return jsonify({
            "error": "일정 등록에 실패했습니다. 일정 ID를 확인해 주세요."
        }), 409

    schedule = get_personal_schedule(user_id, schedule_id)

    return jsonify(format_schedule(schedule)), 201


# 개인 일정 수정
@personal_schedules_bp.route("/<schedule_id>", methods=["PUT"])
@login_required
def update_schedule(user_id, schedule_id):
    data = request.get_json(silent=True)

    error = validate_schedule(data)

    if error:
        return jsonify({"error": error}), 400

    updated = update_personal_schedule(
        user_id,
        schedule_id,
        data
    )

    if not updated:
        return jsonify({
            "error": "일정을 찾을 수 없습니다."
        }), 404

    schedule = get_personal_schedule(user_id, schedule_id)

    return jsonify(format_schedule(schedule)), 200


# 개인 일정 삭제
@personal_schedules_bp.route("/<schedule_id>", methods=["DELETE"])
@login_required
def delete_schedule(user_id, schedule_id):
    deleted = delete_personal_schedule(
        user_id,
        schedule_id
    )

    if not deleted:
        return jsonify({
            "error": "일정을 찾을 수 없습니다."
        }), 404

    return jsonify({
        "message": "일정이 삭제되었습니다."
    }), 200