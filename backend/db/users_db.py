from db.base import get_connection, now_str
from werkzeug.security import generate_password_hash, check_password_hash


# 회원 DB 테이블 생성
def init_users_db():
    conn = get_connection()
    cursor = conn.cursor()

    cursor.execute("""
        CREATE TABLE IF NOT EXISTS users (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            username TEXT NOT NULL UNIQUE,
            password_hash TEXT NOT NULL,
            nickname TEXT NOT NULL,
            profile_color TEXT NOT NULL,
            created_at TEXT NOT NULL
        )
    """)

    conn.commit()
    conn.close()


# 아이디 중복 확인 및 회원 조회
def get_user_by_username(username):
    conn = get_connection()
    cursor = conn.cursor()

    cursor.execute(
        "SELECT * FROM users WHERE username = ?",
        (username,)
    )

    row = cursor.fetchone()
    conn.close()

    return dict(row) if row else None


# 사용자 고유 ID로 회원 조회
def get_user_by_id(user_id):
    conn = get_connection()
    cursor = conn.cursor()

    cursor.execute(
        "SELECT * FROM users WHERE id = ?",
        (user_id,)
    )

    row = cursor.fetchone()
    conn.close()

    return dict(row) if row else None


# 회원가입
def create_user(username, password, nickname, profile_color):
    password_hash = generate_password_hash(password)

    conn = get_connection()
    cursor = conn.cursor()

    try:
        cursor.execute("""
            INSERT INTO users (
                username,
                password_hash,
                nickname,
                profile_color,
                created_at
            )
            VALUES (?, ?, ?, ?, ?)
        """, (
            username,
            password_hash,
            nickname,
            profile_color,
            now_str()
        ))

        conn.commit()
        return cursor.lastrowid

    finally:
        conn.close()


# 로그인 정보 확인
def authenticate_user(username, password):
    user = get_user_by_username(username)

    if user is None:
        return None

    if not check_password_hash(user["password_hash"], password):
        return None

    return user