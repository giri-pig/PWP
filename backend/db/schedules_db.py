#CRUD 기능 포함

from db.base import get_connection


def init_db():
    conn = get_connection()
    cursor = conn.cursor()
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS schedules (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            member_name TEXT NOT NULL,
            day TEXT NOT NULL,
            start_hour INTEGER NOT NULL,
            end_hour INTEGER NOT NULL,
            title TEXT NOT NULL
        )
    """)
    conn.commit()
    conn.close()


def get_schedules(member_name=None):
    conn = get_connection()
    cursor = conn.cursor()
    if member_name:
        cursor.execute(
            "SELECT * FROM schedules WHERE member_name = ? ORDER BY day, start_hour",
            (member_name,)
        )
    else:
        cursor.execute("SELECT * FROM schedules ORDER BY member_name, day, start_hour")
    rows = [dict(row) for row in cursor.fetchall()]
    conn.close()
    return rows


def create_schedule(member_name, day, start_hour, end_hour, title):
    conn = get_connection()
    cursor = conn.cursor()
    cursor.execute("""
        INSERT INTO schedules (member_name, day, start_hour, end_hour, title)
        VALUES (?, ?, ?, ?, ?)
    """, (member_name, day, start_hour, end_hour, title))
    conn.commit()
    new_id = cursor.lastrowid
    conn.close()
    return new_id


def update_schedule(schedule_id, member_name, day, start_hour, end_hour, title):
    conn = get_connection()
    cursor = conn.cursor()
    cursor.execute("""
        UPDATE schedules
        SET member_name = ?, day = ?, start_hour = ?, end_hour = ?, title = ?
        WHERE id = ?
    """, (member_name, day, start_hour, end_hour, title, schedule_id))
    conn.commit()
    updated_count = cursor.rowcount
    conn.close()
    return updated_count


def delete_schedule(schedule_id):
    conn = get_connection()
    cursor = conn.cursor()
    cursor.execute("DELETE FROM schedules WHERE id = ?", (schedule_id,))
    conn.commit()
    deleted_count = cursor.rowcount
    conn.close()
    return deleted_count