# app.py
from routes.personal_schedules import personal_schedules_bp
from db.personal_schedules_db import init_personal_schedules_db
import os
from routes.auth import auth_bp
from db.users_db import init_users_db
from flask import Flask, request, jsonify, render_template
from routes.appointments import appointments_bp
from routes.schedules import schedules_bp
from db.appointments_db import init_appointment_db
from database import (
    init_db,
    get_schedules,
    create_schedule,
    update_schedule,
    delete_schedule,
)

app = Flask(
    __name__,
    static_folder="../frontend/dist",
    static_url_path="",
)

# 로그인 세션 설정
app.config["SECRET_KEY"] = os.environ["MEETLY_SECRET_KEY"]
app.config["SESSION_COOKIE_HTTPONLY"] = True
app.config["SESSION_COOKIE_SAMESITE"] = "Lax"

# DB 초기화
init_db()
init_appointment_db()
init_users_db()
init_personal_schedules_db()

VALID_DAYS = {"MON", "TUE", "WED", "THU", "FRI"}

# 메인 화면 연결 (templates/index.html)
# @app.route("/")
# def index():
#     return {"status": "ok", "service": "pwp-backend"}

app.register_blueprint(appointments_bp)
app.register_blueprint(schedules_bp)
app.register_blueprint(auth_bp)
app.register_blueprint(personal_schedules_bp)

@app.route("/", defaults={"path": ""})
@app.route("/<path:path>")
def serve_frontend(path):
    full = os.path.join(app.static_folder, path)
    if path and os.path.isfile(full):
        return app.send_static_file(path)
    return app.send_static_file("index.html")

# [C] 일정 추가: POST /api/schedules
@app.route("/api/schedules", methods=["POST"])
def api_create_schedule():
    data = request.get_json() or {}

    member_name = str(data.get("member_name", "")).strip()
    day = str(data.get("day", "")).strip().upper()
    title = str(data.get("title", "")).strip()

    try:
        start_hour = int(data.get("start_hour"))
        end_hour = int(data.get("end_hour"))
    except (TypeError, ValueError):
        return jsonify({"error": "시작/종료 시간은 정수로 입력해주세요."}), 400

    # 기본 입력값 검증
    if not member_name or not title:
        return jsonify({"error": "이름과 일정명을 입력해주세요."}), 400
    if day not in VALID_DAYS:
        return jsonify({"error": "요일은 MON~FRI 중 하나여야 합니다."}), 400
    if start_hour >= end_hour:
        return jsonify({"error": "종료 시간은 시작 시간보다 커야 합니다."}), 400

    new_id = create_schedule(member_name, day, start_hour, end_hour, title)
    return jsonify({"id": new_id, "message": "일정이 추가되었습니다."}), 201

# [R] 일정 목록 조회: GET /api/schedules?member=이름
@app.route("/api/schedules", methods=["GET"])
def api_get_schedules():
    member = request.args.get("member")
    schedules = get_schedules(member)
    return jsonify(schedules), 200

# [U] 일정 수정: PUT /api/schedules/<id>
@app.route("/api/schedules/<int:schedule_id>", methods=["PUT"])
def api_update_schedule(schedule_id):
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

# [D] 일정 삭제: DELETE /api/schedules/<id>
@app.route("/api/schedules/<int:schedule_id>", methods=["DELETE"])
def api_delete_schedule(schedule_id):
    deleted = delete_schedule(schedule_id)
    if deleted == 0:
        return jsonify({"error": "해당 일정을 찾을 수 없습니다."}), 404

    return jsonify({"message": "일정이 삭제되었습니다."}), 200

if __name__ == "__main__":
    app.run(debug=True)