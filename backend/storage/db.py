import sqlite3
import json
import uuid
from datetime import datetime
from typing import List, Optional, Dict, Any
from backend.config import DB_PATH

def init_db():
    conn = sqlite3.connect(DB_PATH)
    cursor = conn.cursor()
    cursor.execute('''
        CREATE TABLE IF NOT EXISTS reports (
            id TEXT PRIMARY KEY,
            topic TEXT NOT NULL,
            report_type TEXT NOT NULL,
            tone TEXT NOT NULL,
            depth TEXT NOT NULL,
            content TEXT,
            sources TEXT,
            subqueries TEXT,
            stats TEXT,
            status TEXT DEFAULT 'completed',
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
    ''')
    cursor.execute('''
        CREATE TABLE IF NOT EXISTS settings (
            key TEXT PRIMARY KEY,
            value TEXT NOT NULL
        )
    ''')
    conn.commit()
    conn.close()

def save_report(
    topic: str,
    report_type: str,
    tone: str,
    depth: str,
    content: str,
    sources: List[Dict[str, Any]],
    subqueries: List[str],
    stats: Dict[str, Any],
    report_id: Optional[str] = None,
    status: str = "completed"
) -> str:
    init_db()
    conn = sqlite3.connect(DB_PATH)
    cursor = conn.cursor()
    
    if not report_id:
        report_id = str(uuid.uuid4())
        
    now = datetime.utcnow().isoformat()
    cursor.execute('''
        INSERT OR REPLACE INTO reports (id, topic, report_type, tone, depth, content, sources, subqueries, stats, status, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    ''', (
        report_id,
        topic,
        report_type,
        tone,
        depth,
        content,
        json.dumps(sources),
        json.dumps(subqueries),
        json.dumps(stats),
        status,
        now
    ))
    conn.commit()
    conn.close()
    return report_id

def get_report(report_id: str) -> Optional[Dict[str, Any]]:
    init_db()
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    cursor = conn.cursor()
    cursor.execute('SELECT * FROM reports WHERE id = ?', (report_id,))
    row = cursor.fetchone()
    conn.close()
    
    if not row:
        return None
        
    return {
        "id": row["id"],
        "topic": row["topic"],
        "report_type": row["report_type"],
        "tone": row["tone"],
        "depth": row["depth"],
        "content": row["content"],
        "sources": json.loads(row["sources"] or "[]"),
        "subqueries": json.loads(row["subqueries"] or "[]"),
        "stats": json.loads(row["stats"] or "{}"),
        "status": row["status"],
        "created_at": row["created_at"],
        "updated_at": row["updated_at"]
    }

def list_reports(limit: int = 50, search: Optional[str] = None) -> List[Dict[str, Any]]:
    init_db()
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    cursor = conn.cursor()
    
    if search:
        query = 'SELECT id, topic, report_type, depth, tone, status, created_at, stats FROM reports WHERE topic LIKE ? ORDER BY created_at DESC LIMIT ?'
        cursor.execute(query, (f"%{search}%", limit))
    else:
        query = 'SELECT id, topic, report_type, depth, tone, status, created_at, stats FROM reports ORDER BY created_at DESC LIMIT ?'
        cursor.execute(query, (limit,))
        
    rows = cursor.fetchall()
    conn.close()
    
    results = []
    for row in rows:
        stats = json.loads(row["stats"] or "{}")
        results.append({
            "id": row["id"],
            "topic": row["topic"],
            "report_type": row["report_type"],
            "depth": row["depth"],
            "tone": row["tone"],
            "status": row["status"],
            "created_at": row["created_at"],
            "stats": stats
        })
    return results

def delete_report(report_id: str) -> bool:
    init_db()
    conn = sqlite3.connect(DB_PATH)
    cursor = conn.cursor()
    cursor.execute('DELETE FROM reports WHERE id = ?', (report_id,))
    deleted = cursor.rowcount > 0
    conn.commit()
    conn.close()
    return deleted

def get_setting(key: str, default: Optional[str] = None) -> Optional[str]:
    init_db()
    conn = sqlite3.connect(DB_PATH)
    cursor = conn.cursor()
    cursor.execute('SELECT value FROM settings WHERE key = ?', (key,))
    row = cursor.fetchone()
    conn.close()
    return row[0] if row else default

def set_setting(key: str, value: str):
    init_db()
    conn = sqlite3.connect(DB_PATH)
    cursor = conn.cursor()
    cursor.execute('INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)', (key, value))
    conn.commit()
    conn.close()

def get_all_settings() -> Dict[str, str]:
    init_db()
    conn = sqlite3.connect(DB_PATH)
    cursor = conn.cursor()
    cursor.execute('SELECT key, value FROM settings')
    rows = cursor.fetchall()
    conn.close()
    return {row[0]: row[1] for row in rows}
