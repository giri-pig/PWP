import re
import sqlite3

from flask import Blueprint, request, jsonify, session
from db.users_db import (
    get_user_by_username,
    get_user_by_id,
    create_user,
    authenticate_user,
)

auth_bp = Blueprint(
    "auth", __name__, url_prefix="/api/auth"
)

PROFILE_COLORS = {
    "#D5806C",
    "#8098E0",
    "#77AE98",
    "#E5B956",
    "#8E7CD5",
    "#D18EAD",
}


# 외부에 전달할 사용자 정보
def public_user(user):
    return {
        "id": user["id"],
        "username": user["username"],
        "nickname": user["nickname"],
        "profile_color": user["profile_color"],
    }


# 아이디 중복 확인
@auth_bp.route("/check-id", methods=["GET"])
def check_id():
    username = request.args.get("username", "").strip()

    if not re.fullmatch(r"[a-zA-Z0-9]{4,12}", username):
        return jsonify({
            "error": "아이디는 영문, 숫자 4~12자로 입력해 주세요."
        }), 400

    user = get_user_by_username(username)

    return jsonify({
        "available": user is None
    }), 200


# 회원가입
@auth_bp.route("/signup", methods=["POST"])
def signup():
    data = request.get_json(silent=True)

    if not isinstance(data, dict):
        return jsonify({"error": "잘못된 요청입니다."}), 400

    username = data.get("username", "")
    password = data.get("password", "")
    nickname = data.get("nickname", "")
    profile_color = data.get("profile_color", "#D5806C")

    if not all(isinstance(v, str) for v in (
        username, password, nickname, profile_color
    )):
        return jsonify({"error": "입력값을 확인해 주세요."}), 400

    username = username.strip()
    nickname = nickname.strip()

    # 입력값 검증
    if not re.fullmatch(r"[a-zA-Z0-9]{4,12}", username):
        return jsonify({
            "error": "아이디는 영문, 숫자 4~12자로 입력해 주세요."
        }), 400

    if len(password) < 8 or len(password) > 128:
        return jsonify({
            "error": "비밀번호는 8~128자로 입력해 주세요."
        }), 400

    if not 2 <= len(nickname) <= 8:
        return jsonify({
            "error": "닉네임은 2~8자로 입력해 주세요."
        }), 400

    if profile_color not in PROFILE_COLORS:
        return jsonify({
            "error": "프로필 색상을 확인해 주세요."
        }), 400

    # 아이디 중복 확인
    if get_user_by_username(username):
        return jsonify({
            "error": "이미 사용 중인 아이디입니다."
        }), 409

    # DB에 회원정보 저장
    try:
        user_id = create_user(
            username,
            password,
            nickname,
            profile_color
        )

    except sqlite3.IntegrityError:
        return jsonify({
            "error": "회원정보가 중복되었습니다."
        }), 409

    return jsonify({
        "id": user_id,
        "message": "회원가입이 완료되었습니다."
    }), 201


# 로그인
@auth_bp.route("/login", methods=["POST"])
def login():
    data = request.get_json(silent=True)

    if not isinstance(data, dict):
        return jsonify({"error": "잘못된 요청입니다."}), 400

    username = data.get("username", "")
    password = data.get("password", "")

    if not isinstance(username, str) or not isinstance(password, str):
        return jsonify({"error": "입력값을 확인해 주세요."}), 400

    username = username.strip()

    if not username or not password or len(password) > 128:
        return jsonify({
            "error": "아이디와 비밀번호를 확인해 주세요."
        }), 400

    user = authenticate_user(username, password)

    if user is None:
        return jsonify({
            "error": "아이디 또는 비밀번호가 일치하지 않습니다."
        }), 401

    # 로그인 사용자 정보 세션에 저장
    session.clear()
    session["user_id"] = user["id"]

    return jsonify({
        "message": "로그인되었습니다.",
        "user": public_user(user)
    }), 200


# 현재 로그인한 사용자 조회
@auth_bp.route("/me", methods=["GET"])
def me():
    user_id = session.get("user_id")

    if user_id is None:
        return jsonify({
            "error": "로그인이 필요합니다."
        }), 401

    user = get_user_by_id(user_id)

    if user is None:
        session.clear()
        return jsonify({
            "error": "사용자를 찾을 수 없습니다."
        }), 401

    return jsonify(public_user(user)), 200


# 로그아웃
@auth_bp.route("/logout", methods=["POST"])
def logout():
    session.clear()

    return jsonify({
        "message": "로그아웃되었습니다."
    }), 200