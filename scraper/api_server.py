"""
SmartIKP API Server — Scraper Control
======================================
Flask backend to trigger scraper scripts from the dashboard.

Usage:
    python api_server.py

Endpoints:
    POST /api/scrape         - Start scraping (body: {"platform": "twitter"|"instagram"|"all"|"clean"})
    GET  /api/scrape/status  - Get current scraper status
    GET  /api/scrape/logs    - Stream logs via SSE
"""

import subprocess
import sys
import os
import json
import threading
import time
import queue
from datetime import datetime, timedelta
from flask import Flask, request, jsonify, Response
from flask_cors import CORS

# Fix Windows cp1252 encoding for emoji output
sys.stdout.reconfigure(encoding='utf-8', errors='replace')

app = Flask(__name__)
CORS(app)

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
PROJECT_DIR = os.path.dirname(BASE_DIR)

# Global state
scraper_state = {
    "status": "idle",       # idle, running, done, error
    "platform": None,
    "started_at": None,
    "finished_at": None,
    "error": None,
    "process": None,
    "progress": 0,          # 0-100 progress percentage
    "progress_label": "",   # e.g. "Twitter Scraper (3/12 keywords)"
}

# Auto-update scheduler state
scheduler_state = {
    "enabled": False,
    "interval_hours": 6,
    "next_run": None,
    "last_run": None,
    "timer": None,
}

log_queue = queue.Queue(maxsize=500)
log_history = []


def add_log(msg):
    timestamp = datetime.now().strftime('%H:%M:%S')
    entry = f"[{timestamp}] {msg}"
    log_history.append(entry)
    # Keep last 200 lines
    if len(log_history) > 200:
        log_history.pop(0)
    try:
        log_queue.put_nowait(entry)
    except queue.Full:
        pass


def run_scraper(platform):
    """Run scraper in background thread."""
    global scraper_state

    scraper_state["status"] = "running"
    scraper_state["platform"] = platform
    scraper_state["started_at"] = datetime.now().isoformat()
    scraper_state["finished_at"] = None
    scraper_state["error"] = None
    scraper_state["progress"] = 0
    scraper_state["progress_label"] = f"Memulai {platform}..."
    log_history.clear()

    add_log(f"🚀 Memulai scraper: {platform}")

    try:
        if platform == "all":
            script = os.path.join(BASE_DIR, "auto_update.py")
            args = [sys.executable, script]
        elif platform == "twitter":
            script = os.path.join(BASE_DIR, "auto_update.py")
            args = [sys.executable, script, "--twitter"]
        elif platform == "instagram":
            script = os.path.join(BASE_DIR, "auto_update.py")
            args = [sys.executable, script, "--instagram"]
        elif platform == "clean":
            script = os.path.join(BASE_DIR, "auto_update.py")
            args = [sys.executable, script, "--clean-only"]
        elif platform == "deploy":
            script = os.path.join(BASE_DIR, "auto_update.py")
            args = [sys.executable, script, "--deploy-only"]
        else:
            add_log(f"❌ Platform tidak dikenal: {platform}")
            scraper_state["status"] = "error"
            scraper_state["error"] = f"Unknown platform: {platform}"
            return

        add_log(f"📂 Menjalankan: {os.path.basename(script)} {' '.join(args[2:])}")

        # Set up environment with UTF-8 encoding for child processes
        env = os.environ.copy()
        env['PYTHONIOENCODING'] = 'utf-8'

        proc = subprocess.Popen(
            args,
            cwd=BASE_DIR,
            stdout=subprocess.PIPE,
            stderr=subprocess.STDOUT,
            text=True,
            bufsize=1,
            encoding='utf-8',
            errors='replace',
            env=env,
        )

        scraper_state["process"] = proc

        # Stream output line by line + detect progress
        import re as _re
        for line in iter(proc.stdout.readline, ''):
            line = line.rstrip()
            if line:
                add_log(line)
                # Detect progress from scraper output patterns
                _detect_progress(line, platform)

        proc.wait()

        scraper_state["progress"] = 100
        scraper_state["progress_label"] = "Selesai"

        if proc.returncode == 0:
            scraper_state["status"] = "done"
            add_log("✅ Scraper selesai!")
        else:
            scraper_state["status"] = "error"
            scraper_state["error"] = f"Exit code: {proc.returncode}"
            add_log(f"❌ Scraper error (exit code {proc.returncode})")

    except Exception as e:
        scraper_state["status"] = "error"
        scraper_state["error"] = str(e)
        add_log(f"❌ Error: {e}")

    finally:
        scraper_state["finished_at"] = datetime.now().isoformat()
        scraper_state["process"] = None


def _detect_progress(line, platform):
    """Parse scraper output to estimate progress percentage."""
    import re as _re

    # Twitter: "🔍 [3/12] Keyword: ..."
    m = _re.search(r'\[(\d+)/(\d+)\]\s*Keyword', line)
    if m:
        current, total = int(m.group(1)), int(m.group(2))
        if platform == 'all':
            scraper_state["progress"] = int((current / total) * 45)
        else:
            scraper_state["progress"] = int((current / total) * 90)
        scraper_state["progress_label"] = f"Twitter ({current}/{total} keywords)"
        return

    # Instagram: "📸 [2/14] #hashtag" or "📸 [12/14] @account"
    m = _re.search(r'\[(\d+)/(\d+)\]\s*[#@]', line)
    if m:
        current, total = int(m.group(1)), int(m.group(2))
        if platform == 'all':
            scraper_state["progress"] = 45 + int((current / total) * 45)
        else:
            scraper_state["progress"] = int((current / total) * 90)
        scraper_state["progress_label"] = f"Instagram ({current}/{total} sources)"
        return

    # Cleaning phase
    if 'Cleaner selesai' in line or 'clean' in line.lower() and 'selesai' in line.lower():
        scraper_state["progress"] = 92
        scraper_state["progress_label"] = "Membersihkan data..."

    # Deploy phase
    if 'Deploy' in line and ('selesai' in line or 'data' in line.lower()):
        scraper_state["progress"] = 97
        scraper_state["progress_label"] = "Deploy ke dashboard..."

    # Memulai steps
    if 'Memulai Twitter' in line:
        scraper_state["progress"] = 5
        scraper_state["progress_label"] = "Twitter Scraper..."
    elif 'Memulai Instagram' in line:
        pct = 50 if platform == 'all' else 5
        scraper_state["progress"] = pct
        scraper_state["progress_label"] = "Instagram Scraper..."


@app.route('/api/scrape', methods=['POST'])
def start_scrape():
    if scraper_state["status"] == "running":
        return jsonify({"error": "Scraper sedang berjalan", "status": "running"}), 409

    data = request.get_json() or {}
    platform = data.get("platform", "all")

    if platform not in ("twitter", "instagram", "all", "clean", "deploy"):
        return jsonify({"error": f"Platform tidak valid: {platform}"}), 400

    thread = threading.Thread(target=run_scraper, args=(platform,), daemon=True)
    thread.start()

    return jsonify({"message": f"Scraper {platform} dimulai", "status": "running"})


@app.route('/api/scrape/stop', methods=['POST'])
def stop_scrape():
    proc = scraper_state.get("process")
    if proc and scraper_state["status"] == "running":
        add_log("🛑 Scraper dihentikan oleh user")
        try:
            # On Windows, terminate() may not kill child processes
            # Use taskkill to force-kill the process tree
            if sys.platform == 'win32':
                subprocess.run(
                    ['taskkill', '/T', '/F', '/PID', str(proc.pid)],
                    capture_output=True,
                    timeout=10
                )
            else:
                import signal
                os.killpg(os.getpgid(proc.pid), signal.SIGTERM)
        except Exception:
            try:
                proc.kill()
            except Exception:
                pass
        scraper_state["status"] = "error"
        scraper_state["error"] = "Dihentikan oleh user"
        scraper_state["finished_at"] = datetime.now().isoformat()
        scraper_state["process"] = None
        return jsonify({"message": "Scraper dihentikan"})
    return jsonify({"message": "Tidak ada scraper yang berjalan"}), 400


@app.route('/api/scrape/status')
def get_status():
    elapsed = None
    if scraper_state["started_at"] and scraper_state["status"] == "running":
        start = datetime.fromisoformat(scraper_state["started_at"])
        elapsed = int((datetime.now() - start).total_seconds())

    return jsonify({
        "status": scraper_state["status"],
        "platform": scraper_state["platform"],
        "started_at": scraper_state["started_at"],
        "finished_at": scraper_state["finished_at"],
        "error": scraper_state["error"],
        "progress": scraper_state.get("progress", 0),
        "progress_label": scraper_state.get("progress_label", ""),
        "elapsed_seconds": elapsed,
    })


# ============ AUTO-UPDATE SCHEDULER ============

def _scheduler_tick():
    """Called by timer to run auto-update."""
    if scraper_state["status"] == "running":
        add_log("⏰ Auto-update skipped (scraper sedang berjalan)")
    else:
        add_log("⏰ Auto-update dimulai (terjadwal)")
        thread = threading.Thread(target=run_scraper, args=("all",), daemon=True)
        thread.start()

    scheduler_state["last_run"] = datetime.now().isoformat()
    _schedule_next()


def _schedule_next():
    """Schedule the next auto-update run."""
    if not scheduler_state["enabled"]:
        return

    interval = scheduler_state["interval_hours"] * 3600
    scheduler_state["next_run"] = (datetime.now() + timedelta(seconds=interval)).isoformat()

    if scheduler_state["timer"]:
        scheduler_state["timer"].cancel()

    t = threading.Timer(interval, _scheduler_tick)
    t.daemon = True
    t.start()
    scheduler_state["timer"] = t


@app.route('/api/scheduler', methods=['GET'])
def get_scheduler():
    return jsonify({
        "enabled": scheduler_state["enabled"],
        "interval_hours": scheduler_state["interval_hours"],
        "next_run": scheduler_state["next_run"],
        "last_run": scheduler_state["last_run"],
    })


@app.route('/api/scheduler', methods=['POST'])
def set_scheduler():
    data = request.get_json() or {}
    enabled = data.get("enabled")
    interval = data.get("interval_hours")

    if interval is not None:
        interval = max(1, min(72, int(interval)))
        scheduler_state["interval_hours"] = interval

    if enabled is not None:
        scheduler_state["enabled"] = bool(enabled)

        if scheduler_state["enabled"]:
            add_log(f"⏰ Auto-update AKTIF — setiap {scheduler_state['interval_hours']} jam")
            _schedule_next()
        else:
            if scheduler_state["timer"]:
                scheduler_state["timer"].cancel()
                scheduler_state["timer"] = None
            scheduler_state["next_run"] = None
            add_log("⏰ Auto-update NONAKTIF")

    return jsonify({
        "enabled": scheduler_state["enabled"],
        "interval_hours": scheduler_state["interval_hours"],
        "next_run": scheduler_state["next_run"],
        "message": "Scheduler updated",
    })


@app.route('/api/scrape/logs')
def stream_logs():
    """Stream logs via Server-Sent Events."""
    def generate():
        # Send history first
        for line in log_history:
            yield f"data: {json.dumps({'log': line})}\n\n"

        # Then stream new lines
        while True:
            try:
                msg = log_queue.get(timeout=1)
                yield f"data: {json.dumps({'log': msg})}\n\n"
            except queue.Empty:
                # Send keepalive
                yield f"data: {json.dumps({'keepalive': True})}\n\n"

    return Response(
        generate(),
        mimetype='text/event-stream',
        headers={
            'Cache-Control': 'no-cache',
            'Connection': 'keep-alive',
            'X-Accel-Buffering': 'no',
        }
    )


@app.route('/api/data/info')
def data_info():
    """Get info about data files."""
    files = [
        {"name": "YouTube", "file": "data_purwakarta_with_sentiment.csv", "public": "data_purwakarta.csv"},
        {"name": "Twitter", "file": "data_twitter_purwakarta_clean.csv", "public": "data_twitter.csv"},
        {"name": "Instagram", "file": "data_instagram_purwakarta_clean.csv", "public": "data_instagram.csv"},
    ]

    result = []
    for f in files:
        src = os.path.join(PROJECT_DIR, f["file"])
        pub = os.path.join(PROJECT_DIR, "public", f["public"])

        info = {"name": f["name"], "source": f["file"], "public": f["public"]}

        if os.path.exists(src):
            stat = os.stat(src)
            info["source_size"] = stat.st_size
            info["source_modified"] = datetime.fromtimestamp(stat.st_mtime).strftime('%Y-%m-%d %H:%M')
        else:
            info["source_size"] = 0
            info["source_modified"] = None

        if os.path.exists(pub):
            stat = os.stat(pub)
            info["public_size"] = stat.st_size
            info["public_modified"] = datetime.fromtimestamp(stat.st_mtime).strftime('%Y-%m-%d %H:%M')
        else:
            info["public_size"] = 0
            info["public_modified"] = None

        result.append(info)

    return jsonify(result)


if __name__ == '__main__':
    # Suppress noisy polling logs (/api/scrape/status every 2s)
    import logging

    class QuietStatusFilter(logging.Filter):
        """Filter out repetitive /api/scrape/status polling requests from logs."""
        def filter(self, record):
            msg = record.getMessage()
            # Suppress GET /api/scrape/status (polled every 2-10 seconds)
            if 'GET /api/scrape/status' in msg:
                return False
            return True

    # Apply filter to werkzeug logger
    werkzeug_logger = logging.getLogger('werkzeug')
    werkzeug_logger.addFilter(QuietStatusFilter())

    print("\n🚀 SmartIKP API Server")
    print("=" * 40)
    print(f"📂 Scraper dir: {BASE_DIR}")
    print(f"📂 Project dir: {PROJECT_DIR}")
    print(f"🌐 http://localhost:5000")
    print("ℹ️  Status polling logs difilter (tidak ditampilkan)")
    print("=" * 40 + "\n")
    app.run(host='0.0.0.0', port=5000, debug=True, threaded=True)
