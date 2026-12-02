#일정 확정 시 스케쥴 테이블에 일정 추가/삭제  >> get_connection()

import random
from datetime import date, timedelta
from db.base import DAY_CODES, get_connection, now_str

INVITE_PREFIX = "MTLY"
INVITE_CHARS = "ABCDEFGHJKMNPQRSTUVWXYZ23456789"


def init_appointment_db():
    """약속 관련 테이블 4개를 만든다. (앱 시작 시 app.py에서 호출)"""
    conn = get_connection()
    cursor = conn.cursor()
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS appointments (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            title TEXT NOT NULL,
            host_name TEXT NOT NULL,
            start_date TEXT NOT NULL,
            end_date TEXT NOT NULL,
            expected_count INTEGER NOT NULL DEFAULT 2,
            duration_hours INTEGER NOT NULL DEFAULT 2,
            memo TEXT NOT NULL DEFAULT '',
            invite_code TEXT NOT NULL UNIQUE,
            status TEXT NOT NULL DEFAULT 'PENDING',
            confirmed_date TEXT,
            confirmed_start INTEGER,
            confirmed_end INTEGER,
            created_at TEXT NOT NULL
        )
    """)
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS appointment_participants (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            appointment_id INTEGER NOT NULL,
            member_name TEXT NOT NULL,
            role TEXT NOT NULL DEFAULT 'MEMBER',
            joined_at TEXT NOT NULL,
            UNIQUE (appointment_id, member_name)
        )
    """)
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS appointment_availability (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            appointment_id INTEGER NOT NULL,
            member_name TEXT NOT NULL,
            slot_date TEXT NOT NULL,
            slot_hour INTEGER NOT NULL,
            UNIQUE (appointment_id, member_name, slot_date, slot_hour)
        )
    """)
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS appointment_schedule_links (
            appointment_id INTEGER NOT NULL,
            schedule_id INTEGER NOT NULL
        )
    """)
    conn.commit()
    conn.close()


def generate_invite_code():
    """아직 사용 중이 아닌 초대 코드(MTLY-XXXX)를 만들어 반환"""
    conn = get_connection()
    cursor = conn.cursor()
    while True:
        code = INVITE_PREFIX + "-" + "".join(random.choices(INVITE_CHARS, k=4))
        cursor.execute("SELECT 1 FROM appointments WHERE invite_code = ?", (code,))
        if cursor.fetchone() is None:
            conn.close()
            return code


def normalize_invite_code(raw):
    """'mtly7k2p', 'MTLY-7K2P' 등을 'MTLY-7K2P' 형태로 통일. 8자리가 아니면 None"""
    cleaned = "".join(ch for ch in str(raw or "").upper() if ch.isalnum())
    if len(cleaned) != 8:
        return None
    return cleaned[:4] + "-" + cleaned[4:]


def _build_appointment(cursor, row, viewer=None):
    appt = dict(row)
    cursor.execute(
        "SELECT member_name, role FROM appointment_participants "
        "WHERE appointment_id = ? ORDER BY id",
        (appt["id"],),
    )
    participants = [dict(r) for r in cursor.fetchall()]

    cursor.execute(
        "SELECT DISTINCT member_name FROM appointment_availability WHERE appointment_id = ?",
        (appt["id"],),
    )
    registered = {r["member_name"] for r in cursor.fetchall()}
    for p in participants:
        p["has_availability"] = p["member_name"] in registered

    appt["participants"] = participants
    appt["joined_count"] = len(participants)
    appt["registered_count"] = sum(1 for p in participants if p["has_availability"])
    appt["is_host"] = viewer is not None and viewer == appt["host_name"]
    appt["is_participant"] = viewer is not None and any(
        p["member_name"] == viewer for p in participants
    )
    return appt


def get_appointment(appointment_id, viewer=None):
    conn = get_connection()
    cursor = conn.cursor()
    cursor.execute("SELECT * FROM appointments WHERE id = ?", (appointment_id,))
    row = cursor.fetchone()
    result = _build_appointment(cursor, row, viewer) if row else None
    conn.close()
    return result


def get_appointment_by_code(code, viewer=None):
    normalized = normalize_invite_code(code)
    if normalized is None:
        return None
    conn = get_connection()
    cursor = conn.cursor()
    cursor.execute("SELECT * FROM appointments WHERE invite_code = ?", (normalized,))
    row = cursor.fetchone()
    result = _build_appointment(cursor, row, viewer) if row else None
    conn.close()
    return result


def list_appointments(member_name):
    conn = get_connection()
    cursor = conn.cursor()
    cursor.execute("""
        SELECT a.* FROM appointments a
        JOIN appointment_participants p ON p.appointment_id = a.id
        WHERE p.member_name = ? AND a.status != 'CANCELED'
        ORDER BY CASE a.status WHEN 'CONFIRMED' THEN 0 ELSE 1 END, a.id DESC
    """, (member_name,))
    rows = cursor.fetchall()
    result = [_build_appointment(cursor, r, member_name) for r in rows]
    conn.close()
    return result


def create_appointment(host_name, title, start_date, end_date,
                       expected_count, duration_hours, memo, invite_code=None):
    code = normalize_invite_code(invite_code) if invite_code else None
    conn = get_connection()
    cursor = conn.cursor()
    if code:
        cursor.execute("SELECT 1 FROM appointments WHERE invite_code = ?", (code,))
        if cursor.fetchone() is not None:
            code = None
    conn.close()
    if not code:
        code = generate_invite_code()

    conn = get_connection()
    cursor = conn.cursor()
    now = now_str()
    cursor.execute("""
        INSERT INTO appointments
            (title, host_name, start_date, end_date, expected_count,
             duration_hours, memo, invite_code, status, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'PENDING', ?)
    """, (title, host_name, start_date, end_date, expected_count,
          duration_hours, memo, code, now))
    new_id = cursor.lastrowid
    cursor.execute("""
        INSERT INTO appointment_participants (appointment_id, member_name, role, joined_at)
        VALUES (?, ?, 'HOST', ?)
    """, (new_id, host_name, now))
    conn.commit()
    conn.close()
    return new_id


def update_appointment(appointment_id, title, start_date, end_date,
                       expected_count, duration_hours, memo):
    conn = get_connection()
    cursor = conn.cursor()
    cursor.execute("""
        UPDATE appointments
        SET title = ?, start_date = ?, end_date = ?, expected_count = ?,
            duration_hours = ?, memo = ?
        WHERE id = ?
    """, (title, start_date, end_date, expected_count, duration_hours, memo, appointment_id))
    updated = cursor.rowcount
    cursor.execute("""
        DELETE FROM appointment_availability
        WHERE appointment_id = ? AND (slot_date < ? OR slot_date > ?)
    """, (appointment_id, start_date, end_date))
    conn.commit()
    conn.close()
    return updated


def _remove_linked_schedules(cursor, appointment_id):
    cursor.execute(
        "SELECT schedule_id FROM appointment_schedule_links WHERE appointment_id = ?",
        (appointment_id,),
    )
    for r in cursor.fetchall():
        cursor.execute("DELETE FROM schedules WHERE id = ?", (r["schedule_id"],))
    cursor.execute(
        "DELETE FROM appointment_schedule_links WHERE appointment_id = ?", (appointment_id,)
    )


def cancel_appointment(appointment_id):
    conn = get_connection()
    cursor = conn.cursor()
    _remove_linked_schedules(cursor, appointment_id)
    cursor.execute(
        "UPDATE appointments SET status = 'CANCELED' WHERE id = ?", (appointment_id,)
    )
    canceled = cursor.rowcount
    conn.commit()
    conn.close()
    return canceled


def join_appointment(code, member_name):
    appt = get_appointment_by_code(code)
    if appt is None:
        return None, "INVALID_CODE"
    if appt["status"] == "CANCELED":
        return None, "CANCELED"

    conn = get_connection()
    cursor = conn.cursor()
    cursor.execute("""
        INSERT OR IGNORE INTO appointment_participants
            (appointment_id, member_name, role, joined_at)
        VALUES (?, ?, 'MEMBER', ?)
    """, (appt["id"], member_name, now_str()))
    conn.commit()
    conn.close()
    return appt["id"], None


def get_availability(appointment_id, member_name=None):
    conn = get_connection()
    cursor = conn.cursor()
    if member_name:
        cursor.execute("""
            SELECT member_name, slot_date, slot_hour FROM appointment_availability
            WHERE appointment_id = ? AND member_name = ? ORDER BY slot_date, slot_hour
        """, (appointment_id, member_name))
    else:
        cursor.execute("""
            SELECT member_name, slot_date, slot_hour FROM appointment_availability
            WHERE appointment_id = ? ORDER BY slot_date, slot_hour
        """, (appointment_id,))
    rows = [dict(r) for r in cursor.fetchall()]
    conn.close()
    return rows


def save_availability(appointment_id, member_name, slots):
    conn = get_connection()
    cursor = conn.cursor()
    cursor.execute(
        "DELETE FROM appointment_availability WHERE appointment_id = ? AND member_name = ?",
        (appointment_id, member_name),
    )
    cursor.executemany("""
        INSERT OR IGNORE INTO appointment_availability
            (appointment_id, member_name, slot_date, slot_hour)
        VALUES (?, ?, ?, ?)
    """, [(appointment_id, member_name, d, h) for d, h in slots])
    conn.commit()
    conn.close()


def get_common_times(appointment_id, limit=3):
    appt = get_appointment(appointment_id)
    if appt is None:
        return None
    total = appt["joined_count"]
    duration = max(1, min(int(appt["duration_hours"]), 6))

    slots = get_availability(appointment_id)
    by_member = {}
    for s in slots:
        by_member.setdefault(s["member_name"], set()).add((s["slot_date"], s["slot_hour"]))

    start = date.fromisoformat(appt["start_date"])
    end = date.fromisoformat(appt["end_date"])
    candidates = []
    day = start
    while day <= end:
        ds = day.isoformat()
        for h in range(0, 24 - duration + 1):
            hours = [(ds, h + i) for i in range(duration)]
            count = sum(1 for cells in by_member.values() if all(c in cells for c in hours))
            if count >= 1:
                candidates.append({
                    "date": ds,
                    "day": DAY_CODES[day.weekday()],
                    "start_hour": h,
                    "end_hour": h + duration,
                    "available": count,
                    "total": total,
                })
        day += timedelta(days=1)

    candidates.sort(key=lambda c: (-c["available"], c["date"], c["start_hour"]))
    picked = []
    for c in candidates:
        overlap = any(
            p["date"] == c["date"]
            and c["start_hour"] < p["end_hour"] and p["start_hour"] < c["end_hour"]
            for p in picked
        )
        if not overlap:
            picked.append(c)
        if len(picked) >= limit:
            break
    for i, c in enumerate(picked):
        c["best"] = (i == 0)
    return picked


def confirm_appointment(appointment_id, confirm_date, start_hour, end_hour):
    appt = get_appointment(appointment_id)
    if appt is None:
        return 0
    conn = get_connection()
    cursor = conn.cursor()
    _remove_linked_schedules(cursor, appointment_id)
    cursor.execute("""
        UPDATE appointments
        SET status = 'CONFIRMED', confirmed_date = ?, confirmed_start = ?, confirmed_end = ?
        WHERE id = ?
    """, (confirm_date, start_hour, end_hour, appointment_id))

    day_code = DAY_CODES[date.fromisoformat(confirm_date).weekday()]
    for p in appt["participants"]:
        cursor.execute("""
            INSERT INTO schedules (member_name, day, start_hour, end_hour, title)
            VALUES (?, ?, ?, ?, ?)
        """, (p["member_name"], day_code, start_hour, end_hour, appt["title"]))
        cursor.execute(
            "INSERT INTO appointment_schedule_links (appointment_id, schedule_id) VALUES (?, ?)",
            (appointment_id, cursor.lastrowid),
        )
    conn.commit()
    conn.close()
    return 1