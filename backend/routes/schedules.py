from flask import Blueprint, request, jsonify
from db.schedules_db import (
    get_schedules,
    create_schedule,
    update_schedule,
    delete_schedule,
)

schedules_bp = Blueprint("schedules", __name__, url_prefix="/api/schedules")

VALID_DAYS = {"MON", "TUE", "WED", "THU", "FRI"}


@schedules_bp.route("", methods=["POST"])
def create():
    data = request.get_json() or {}

    member_name = str(data.get("member_name", "")).strip()
    day = str(data.get("day", "")).strip().upper()
    title = str(data.get("title", "")).strip()

    try:
        start_hour = int(data.get("start_hour"))
        end_hour = int(data.get("end_hour"))
    except (TypeError, ValueError):
        return jsonify({"error": "시작/종료 시간은 정수로 입력해주세요."}), 400

    if not member_name or not title:
        return jsonify({"error": "이름과 일정명을 입력해주세요."}), 400
    if day not in VALID_DAYS:
        return jsonify({"error": "요일은 MON~FRI 중 하나여야 합니다."}), 400
    if start_hour >= end_hour:
        return jsonify({"error": "종료 시간은 시작 시간보다 커야 합니다."}), 400

    new_id = create_schedule(member_name, day, start_hour, end_hour, title)
    return jsonify({"id": new_id, "message": "일정이 추가되었습니다."}), 201


@schedules_bp.route("", methods=["GET"])
def list_all():
    member = request.args.get("member")
    schedules = get_schedules(member)
    return jsonify(schedules), 200


@schedules_bp.route("/<int:schedule_id>", methods=["PUT"])
def update(schedule_id):
    data = request.get_json() or {}

    member_name = str(data.get("member_name", "")).strip()
    day = str(data.get("day", "")).strip().upper()
    title = str(data.get("title", "")).strip()

    try:
        start_hour = int(data.get("start_hour"))
        end_hour = int(data.get("end_hour"))
    except (TypeError, ValueError):
        return jsonify({"error": "시작/종료 시간은 정수로 입력해주세요."}), 400

    if not member_name or not title or day not in VALID_DAYS or start_hour >= end_hour:
        return jsonify({"error": "입력값을 다시 확인해주세요."}), 400

    updated = update_schedule(schedule_id, member_name, day, start_hour, end_hour, title)
    if updated == 0:
        return jsonify({"error": "해당 일정을 찾을 수 없습니다."}), 404

    return jsonify({"message": "일정이 수정되었습니다."}), 200


@schedules_bp.route("/<int:schedule_id>", methods=["DELETE"])
def delete(schedule_id):
    deleted = delete_schedule(schedule_id)
    if deleted == 0:
        return jsonify({"error": "해당 일정을 찾을 수 없습니다."}), 404

    return jsonify({"message": "일정이 삭제되었습니다."}), 200