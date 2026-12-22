"""
Auto-Update — Jalankan semua scraper + bersihkan + deploy ke dashboard
SmartIKP — Scheduled Daily Update
=================================

Bisa dijalankan:
1. Manual:  python auto_update.py
2. Scheduler: Windows Task Scheduler (pakai auto_update.bat)
3. Loop:    python auto_update.py --loop  (jalan terus tiap 24 jam)
4. Twitter only: python auto_update.py --twitter
5. Instagram only: python auto_update.py --instagram

Flow:
1. Jalankan twitter_scraper.py + instagram_scraper.py
2. Jalankan clean_data.py + clean_data_ig.py
3. Copy hasil ke public/ folder untuk dashboard
4. Log hasil ke auto_update.log
"""

import subprocess
import sys
import os
import shutil
import time
from datetime import datetime

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
PROJECT_DIR = os.path.dirname(BASE_DIR)
LOG_FILE = os.path.join(BASE_DIR, 'auto_update.log')

def log(msg):
    timestamp = datetime.now().strftime('%Y-%m-%d %H:%M:%S')
    line = f"[{timestamp}] {msg}"
    sys.stdout.buffer.write((line + '\n').encode('utf-8', errors='replace'))
    sys.stdout.flush()
    with open(LOG_FILE, 'a', encoding='utf-8') as f:
        f.write(line + '\n')

def run_script(name, script_file, timeout=1800):
    """Jalankan script Python"""
    log(f"▶️  Memulai {name}...")
    path = os.path.join(BASE_DIR, script_file)
    if not os.path.exists(path):
        log(f"   ⚠️ File tidak ditemukan: {script_file}")
        return False
    try:
        env = os.environ.copy()
        env['PYTHONIOENCODING'] = 'utf-8'
        result = subprocess.run(
            [sys.executable, path],
            cwd=BASE_DIR,
            timeout=timeout,
            capture_output=True,
            text=True,
            encoding='utf-8',
            errors='replace',
            env=env,
        )
        if result.returncode == 0:
            log(f"   ✅ {name} selesai!")
            lines = result.stdout.strip().split('\n')
            for line in lines[-5:]:
                log(f"   {line}")
            return True
        else:
            log(f"   ❌ {name} error: {result.stderr[:500]}")
            return False
    except subprocess.TimeoutExpired:
        log(f"   ⏰ {name} timeout ({timeout//60} menit)")
        return False
    except Exception as e:
        log(f"   ❌ Error: {e}")
        return False

def deploy_data():
    """Copy semua data ke public/ folder"""
    log("📁 Deploy data ke dashboard...")

    files = [
        ('data_twitter_purwakarta_clean.csv', 'data_twitter.csv', 'Twitter'),
        ('data_instagram_purwakarta_clean.csv', 'data_instagram.csv', 'Instagram'),
        ('data_purwakarta_with_sentiment.csv', 'data_purwakarta.csv', 'YouTube'),
    ]

    try:
        for src_name, dst_name, label in files:
            src = os.path.join(PROJECT_DIR, src_name)
            dst = os.path.join(PROJECT_DIR, 'public', dst_name)
            if os.path.exists(src):
                shutil.copy2(src, dst)
                size = os.path.getsize(dst)
                log(f"   ✅ {label}: {dst_name} ({size:,} bytes)")

        log("✅ Deploy selesai!")
        return True
    except Exception as e:
        log(f"❌ Deploy error: {e}")
        return False

def run_update(platforms=None):
    """Jalankan full update cycle"""
    log("=" * 50)
    log("🔄 MEMULAI AUTO UPDATE")
    log("=" * 50)

    start = time.time()
    results = {}

    if platforms is None:
        platforms = ['twitter', 'instagram']

    # Scrape
    if 'twitter' in platforms:
        results['twitter_scrape'] = run_script('Twitter Scraper', 'twitter_scraper.py', 1800)
        results['twitter_clean'] = run_script('Twitter Cleaner', 'clean_data.py', 60)

    if 'instagram' in platforms:
        results['ig_scrape'] = run_script('Instagram Scraper', 'instagram_scraper.py', 2400)
        results['ig_clean'] = run_script('Instagram Cleaner', 'clean_data_ig.py', 60)

    # Deploy
    results['deploy'] = deploy_data()

    elapsed = time.time() - start
    log(f"\n⏱️  Total waktu: {elapsed:.0f} detik")

    all_ok = all(results.values())
    if all_ok:
        log("🎉 UPDATE SUKSES!")
    else:
        failed = [k for k, v in results.items() if not v]
        log(f"⚠️  Update selesai dengan error: {', '.join(failed)}")

    log("=" * 50 + "\n")
    return all_ok

def main():
    if '--loop' in sys.argv:
        interval = 24 * 60 * 60
        log("🔁 Mode LOOP aktif — update setiap 24 jam")
        log("   Tekan Ctrl+C untuk berhenti\n")
        while True:
            run_update()
            log(f"⏳ Menunggu {interval // 3600} jam...\n")
            try:
                time.sleep(interval)
            except KeyboardInterrupt:
                log("🛑 Loop dihentikan oleh user")
                break

    elif '--twitter' in sys.argv:
        log("🐦 Mode TWITTER ONLY")
        run_update(['twitter'])

    elif '--instagram' in sys.argv:
        log("📸 Mode INSTAGRAM ONLY")
        run_update(['instagram'])

    elif '--deploy-only' in sys.argv:
        log("📁 Mode DEPLOY ONLY")
        deploy_data()

    elif '--clean-only' in sys.argv:
        log("🧹 Mode CLEAN + DEPLOY")
        run_script('Twitter Cleaner', 'clean_data.py', 60)
        run_script('Instagram Cleaner', 'clean_data_ig.py', 60)
        deploy_data()

    else:
        run_update()

if __name__ == '__main__':
    main()
