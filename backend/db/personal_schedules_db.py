from db.base import get_connection, now_str


def init_personal_schedules_db():
    conn = get_connection()
    cursor = conn.cursor()

    cursor.execute("""
        CREATE TABLE IF NOT EXISTS personal_schedules (
            id TEXT PRIMARY KEY,
            user_id INTEGER NOT NULL,
            title TEXT NOT NULL,
            start_date TEXT NOT NULL,
            end_date TEXT NOT NULL,
            start_time TEXT NOT NULL,
            end_time TEXT NOT NULL,
            category TEXT NOT NULL,
            color TEXT NOT NULL,
            repeat TEXT NOT NULL,
            memo TEXT NOT NULL DEFAULT '',
            created_at TEXT NOT NULL,
            FOREIGN KEY (user_id) REFERENCES users(id)
        )
    """)

    conn.commit()
    conn.close()

    # 개인 일정 전체 조회
def get_personal_schedules(user_id):
    conn = get_connection()
    cursor = conn.cursor()

    cursor.execute("""
        SELECT * FROM personal_schedules
        WHERE user_id = ?
        ORDER BY start_date, start_time
    """, (user_id,))

    rows = cursor.fetchall()
    conn.close()

    return [dict(row) for row in rows]


# 개인 일정 상세 조회
def get_personal_schedule(user_id, schedule_id):
    conn = get_connection()
    cursor = conn.cursor()

    cursor.execute("""
        SELECT * FROM personal_schedules
        WHERE user_id = ? AND id = ?
    """, (user_id, schedule_id))

    row = cursor.fetchone()
    conn.close()

    return dict(row) if row else None


# 개인 일정 등록
def create_personal_schedule(user_id, schedule):
    conn = get_connection()
    cursor = conn.cursor()

    try:
        cursor.execute("""
            INSERT INTO personal_schedules (
                id,
                user_id,
                title,
                start_date,
                end_date,
                start_time,
                end_time,
                category,
                color,
                repeat,
                memo,
                created_at
            )
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        """, (
            schedule["id"],
            user_id,
            schedule["title"],
            schedule["startDate"],
            schedule["endDate"],
            schedule["startTime"],
            schedule["endTime"],
            schedule["category"],
            schedule["color"],
            schedule["repeat"],
            schedule.get("memo", ""),
            now_str()
        ))

        conn.commit()
        return schedule["id"]

    finally:
        conn.close()


# 개인 일정 수정
def update_personal_schedule(user_id, schedule_id, schedule):
    conn = get_connection()
    cursor = conn.cursor()

    try:
        cursor.execute("""
            UPDATE personal_schedules
            SET title = ?,
                start_date = ?,
                end_date = ?,
                start_time = ?,
                end_time = ?,
                category = ?,
                color = ?,
                repeat = ?,
                memo = ?
            WHERE user_id = ? AND id = ?
        """, (
            schedule["title"],
            schedule["startDate"],
            schedule["endDate"],
            schedule["startTime"],
            schedule["endTime"],
            schedule["category"],
            schedule["color"],
            schedule["repeat"],
            schedule.get("memo", ""),
            user_id,
            schedule_id
        ))

        conn.commit()
        return cursor.rowcount > 0

    finally:
        conn.close()


# 개인 일정 삭제
def delete_personal_schedule(user_id, schedule_id):
    conn = get_connection()
    cursor = conn.cursor()

    try:
        cursor.execute("""
            DELETE FROM personal_schedules
            WHERE user_id = ? AND id = ?
        """, (user_id, schedule_id))

        conn.commit()
        return cursor.rowcount > 0

    finally:
        conn.close()