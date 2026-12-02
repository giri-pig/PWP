from flask import Blueprint, request, jsonify
from db.appointments_db import (
    generate_invite_code,
    normalize_invite_code,
    list_appointments,
    get_appointment,
    get_appointment_by_code,
    create_appointment,
    update_appointment,
    cancel_appointment,
    join_appointment,
    get_availability,
    save_availability,
    get_common_times,
    confirm_appointment,
)
from validators import err, parse_date, validate_appointment_body

appointments_bp = Blueprint("appointments", __name__, url_prefix="/api/appointments")


def _load_appointment(appointment_id, viewer):
    """약속 조회 + 존재/취소 여부 확인. (약속, 에러 응답)"""
    appt = get_appointment(appointment_id, viewer)
    if appt is None or appt["status"] == "CANCELED":
        return None, err("해당 약속을 찾을 수 없습니다.", 404)
    return appt, None

# [R] 내 약속 목록: GET /api/appointments?member=이름
@appointments_bp.route("", methods=["GET"])
def api_list_appointments():
    member = str(request.args.get("member", "")).strip()
    if not member:
        return err("member 값이 필요합니다.")
    return jsonify(list_appointments(member)), 200

# [C] 약속 생성: POST /api/appointments
@appointments_bp.route("", methods=["POST"])
def api_create_appointment():
    data = request.get_json() or {}
    host_name = str(data.get("member_name", "")).strip()
    if not host_name:
        return err("이름이 필요합니다.")

    values, error = validate_appointment_body(data)
    if error:
        return error

    new_id = create_appointment(
        host_name=host_name,
        invite_code=data.get("invite_code"),
        **values,
    )
    return jsonify(get_appointment(new_id, host_name)), 201

# 새 초대 코드 미리 받기(약속 만들기 화면에 코드를 먼저 보여 주기 위함): GET /api/appointments/new-code
@appointments_bp.route("/new-code", methods=["GET"])
def api_new_invite_code():
    return jsonify({"invite_code": generate_invite_code()}), 200

# 초대 코드로 약속 미리보기("확인된 약속"): GET /api/appointments/code/<code>
@appointments_bp.route("/code/<code>", methods=["GET"])
def api_appointment_by_code(code):
    if normalize_invite_code(code) is None:
        return err("유효하지 않은 초대 코드예요.", 404)
    appt = get_appointment_by_code(code)
    if appt is None or appt["status"] == "CANCELED":
        return err("유효하지 않은 초대 코드예요.", 404)
    return jsonify(appt), 200

# 약속 참여: POST /api/appointments/join  {code, member_name}
@appointments_bp.route("/join", methods=["POST"])
def api_join_appointment():
    data = request.get_json() or {}
    member_name = str(data.get("member_name", "")).strip()
    if not member_name:
        return err("이름이 필요합니다.")

    appointment_id, error = join_appointment(data.get("code"), member_name)
    if error == "INVALID_CODE":
        return err("유효하지 않은 초대 코드예요.", 404)
    if error == "CANCELED":
        return err("취소된 약속이에요.", 410)
    return jsonify(get_appointment(appointment_id, member_name)), 200

# [R] 약속 상세: GET /api/appointments/<id>?member=이름
@appointments_bp.route("/<int:appointment_id>", methods=["GET"])
def api_get_appointment(appointment_id):
    member = str(request.args.get("member", "")).strip() or None
    appt, error = _load_appointment(appointment_id, member)
    if error:
        return error
    return jsonify(appt), 200

# [U] 약속 기본 정보 변경(그룹장만): PUT /api/appointments/<id>
@appointments_bp.route("/<int:appointment_id>", methods=["PUT"])
def api_update_appointment(appointment_id):
    data = request.get_json() or {}
    member = str(data.get("member_name", "")).strip()
    appt, error = _load_appointment(appointment_id, member)
    if error:
        return error
    if not appt["is_host"]:
        return err("그룹장만 약속을 변경할 수 있어요.", 403)

    values, error = validate_appointment_body(data)
    if error:
        return error
    update_appointment(appointment_id, **values)
    return jsonify(get_appointment(appointment_id, member)), 200

# [D] 약속 취소(그룹장만): DELETE /api/appointments/<id>?member=이름
@appointments_bp.route("/<int:appointment_id>", methods=["DELETE"])
def api_cancel_appointment(appointment_id):
    member = str(request.args.get("member", "")).strip()
    appt, error = _load_appointment(appointment_id, member)
    if error:
        return error
    if not appt["is_host"]:
        return err("그룹장만 약속을 취소할 수 있어요.", 403)
    cancel_appointment(appointment_id)
    return jsonify({"message": "약속이 취소되었습니다."}), 200

# 내 가능 시간 조회: GET /api/appointments/<id>/availability?member=이름
@appointments_bp.route("/<int:appointment_id>/availability", methods=["GET"])
def api_get_availability(appointment_id):
    member = str(request.args.get("member", "")).strip()
    appt, error = _load_appointment(appointment_id, member)
    if error:
        return error
    if not appt["is_participant"]:
        return err("약속 참여자만 볼 수 있어요.", 403)
    return jsonify(get_availability(appointment_id, member)), 200

# 내 가능 시간 저장(통째로 교체): PUT /api/appointments/<id>/availability
#   body: {member_name, slots: [{date: "2026-12-03", hour: 19}, ...]}
@appointments_bp.route("/<int:appointment_id>/availability", methods=["PUT"])
def api_save_availability(appointment_id):
    data = request.get_json() or {}
    member = str(data.get("member_name", "")).strip()
    appt, error = _load_appointment(appointment_id, member)
    if error:
        return error
    if not appt["is_participant"]:
        return err("약속 참여자만 가능 시간을 등록할 수 있어요.", 403)

    slots = []
    for item in data.get("slots") or []:
        d = parse_date(item.get("date")) if isinstance(item, dict) else None
        try:
            hour = int(item.get("hour")) if isinstance(item, dict) else None
        except (TypeError, ValueError):
            hour = None
        if d is None or hour is None or not 0 <= hour <= 23:
            return err("가능 시간 형식이 올바르지 않아요.")
        if not (appt["start_date"] <= d.isoformat() <= appt["end_date"]):
            return err("후보 날짜 범위를 벗어난 시간이 있어요.")
        slots.append((d.isoformat(), hour))

    save_availability(appointment_id, member, slots)
    return jsonify({"message": "가능 시간이 저장되었습니다.", "count": len(slots)}), 200

# 공통 가능 시간 후보: GET /api/appointments/<id>/common-times?member=이름
@appointments_bp.route("/<int:appointment_id>/common-times", methods=["GET"])
def api_common_times(appointment_id):
    member = str(request.args.get("member", "")).strip()
    appt, error = _load_appointment(appointment_id, member)
    if error:
        return error
    if not appt["is_participant"]:
        return err("약속 참여자만 볼 수 있어요.", 403)
    return jsonify(get_common_times(appointment_id)), 200

# 약속 확정/재확정(그룹장만): POST /api/appointments/<id>/confirm
#   body: {member_name, date, start_hour, end_hour}
@appointments_bp.route("/<int:appointment_id>/confirm", methods=["POST"])
def api_confirm_appointment(appointment_id):
    data = request.get_json() or {}
    member = str(data.get("member_name", "")).strip()
    appt, error = _load_appointment(appointment_id, member)
    if error:
        return error
    if not appt["is_host"]:
        return err("그룹장만 약속을 확정할 수 있어요.", 403)

    d = parse_date(data.get("date"))
    try:
        start_hour = int(data.get("start_hour"))
        end_hour = int(data.get("end_hour"))
    except (TypeError, ValueError):
        return err("시작/종료 시간은 정수로 입력해주세요.")
    if d is None or not (appt["start_date"] <= d.isoformat() <= appt["end_date"]):
        return err("후보 날짜 범위 안의 날짜를 선택해주세요.")
    if not (0 <= start_hour < end_hour <= 24):
        return err("시간 범위가 올바르지 않아요.")

    confirm_appointment(appointment_id, d.isoformat(), start_hour, end_hour)
    return jsonify(get_appointment(appointment_id, member)), 200