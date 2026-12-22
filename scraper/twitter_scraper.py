"""
Twitter/X Scraper v2.0 — Tweets + Replies
SmartIKP — Monitoring IKP Dashboard
=====================================
Mengambil tweets DAN komentar/replies dari Twitter/X

Flow:
1. Login manual ke Twitter
2. Search keyword → kumpulkan tweets
3. Klik setiap tweet → kumpulkan replies/komentar
4. Simpan ke CSV

Author: SmartIKP Team
"""

import csv
import re
import time
import os
import sys
import random
from datetime import datetime

# Fix Windows cp1252 encoding for emoji output
sys.stdout.reconfigure(encoding='utf-8', errors='replace')

from playwright.sync_api import sync_playwright

# ============ KONFIGURASI ============
CONFIG = {
    "keywords": [
        "Purwakarta",
        "Bupati Purwakarta",
        "Pemkab Purwakarta",
        "Wisata Purwakarta",
        "Situ Buleud",
        "Jatiluhur",
        "Sate Maranggi Purwakarta",
        "#PurwakartaIstimewa",
        "Om Zein Purwakarta",
        "UMKM Purwakarta",
        "Banjir Purwakarta",
        "Infrastruktur Purwakarta",
    ],
    "max_tweets_per_keyword": 60,        # Tweet utama per keyword
    "max_replies_per_tweet": 50,         # Replies per tweet
    "scroll_pause": 1.5,
    "max_scrolls_search": 20,            # Scroll di halaman search
    "max_scrolls_replies": 20,            # Scroll di halaman replies
    "output_file": "data_twitter_purwakarta.csv",
    "headless": False,
    "login_wait_time": 90,
}

# ============ SENTIMEN (via lexicon) ============
from sentiment_lexicon import sentimen

def clean(text):
    if not text: return ''
    text = re.sub(r'https?://\S+', '', text)
    text = re.sub(r'@\w+', '', text)
    text = re.sub(r'#', '', text)
    text = re.sub(r'\s+', ' ', text)
    return text.strip()

def parse_num(text):
    if not text: return 0
    t = text.strip().upper().replace(',','.')
    try:
        if 'K' in t or 'RB' in t:
            return int(float(re.sub(r'[KRB]','',t)) * 1000)
        if 'M' in t or 'JT' in t:
            return int(float(re.sub(r'[MJT]','',t)) * 1000000)
        return int(re.sub(r'[^\d]','',t) or 0)
    except: return 0


def grab_tweet(article):
    """Extract data dari satu tweet element"""
    d = {}
    # Username
    try:
        for link in article.query_selector_all('a[role="link"]'):
            href = link.get_attribute('href') or ''
            if href.startswith('/') and href.count('/') == 1 and len(href) > 1:
                d['username'] = href[1:]
                break
    except: pass
    d.setdefault('username','')

    # Display name
    try:
        el = article.query_selector('[data-testid="User-Name"]')
        if el:
            for s in el.query_selector_all('span'):
                txt = s.inner_text().strip()
                if txt and not txt.startswith('@') and txt != '·' and len(txt) > 1:
                    d['display_name'] = txt
                    break
    except: pass
    d.setdefault('display_name', d['username'])

    # Text
    try:
        el = article.query_selector('[data-testid="tweetText"]')
        d['text'] = el.inner_text().strip() if el else ''
    except: d['text'] = ''
    if not d['text']: return None

    # Date
    try:
        el = article.query_selector('time')
        d['date'] = el.get_attribute('datetime') if el else ''
    except: d['date'] = ''

    # Metrics
    for key, tid in [('replies','reply'),('retweets','retweet'),('likes','like')]:
        try:
            el = article.query_selector(f'[data-testid="{tid}"]')
            d[key] = parse_num(el.inner_text()) if el else 0
        except: d[key] = 0

    try:
        el = article.query_selector('a[href*="/analytics"]')
        d['views'] = parse_num(el.inner_text()) if el else 0
    except: d['views'] = 0

    # Tweet link (for clicking into replies)
    try:
        time_el = article.query_selector('time')
        if time_el:
            parent_a = time_el.evaluate('el => el.closest("a")?.getAttribute("href")')
            d['tweet_url'] = parent_a if parent_a else ''
    except: d['tweet_url'] = ''

    return d


def scrape_twitter():
    all_data = []
    seen = set()

    print("=" * 60)
    print("🐦 SmartIKP — Twitter/X Scraper v2.0")
    print("   Tweets + Replies/Komentar")
    print("=" * 60)
    print(f"📋 Keywords: {len(CONFIG['keywords'])} topik")
    print(f"📊 Max {CONFIG['max_tweets_per_keyword']} tweets + {CONFIG['max_replies_per_tweet']} replies masing-masing")
    print("=" * 60)

    with sync_playwright() as p:
        browser = p.chromium.launch(
            headless=CONFIG['headless'],
            args=[
                '--disable-blink-features=AutomationControlled',
                '--disable-features=IsolateOrigins,site-per-process',
                '--no-sandbox',
            ]
        )
        try:
            ctx = browser.new_context(
                viewport={'width': 1280, 'height': 900},
                user_agent='Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/125.0.0.0 Safari/537.36',
                locale='id-ID',
            )
            page = ctx.new_page()

            # === STEALTH: Sembunyikan tanda-tanda automation ===
            page.add_init_script("""
                Object.defineProperty(navigator, 'webdriver', { get: () => false });
                Object.defineProperty(navigator, 'languages', { get: () => ['id-ID', 'id', 'en-US', 'en'] });
                Object.defineProperty(navigator, 'plugins', { get: () => [1, 2, 3, 4, 5] });
                window.chrome = { runtime: {} };
            """)

            # === LOGIN (dengan saved cookies atau manual) ===
            import json
            cookie_file = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'twitter_cookies.json')
            
            if os.path.exists(cookie_file):
                # AUTO LOGIN — pakai saved cookies
                print("\n🔑 Cookies ditemukan → auto-login...")
                try:
                    with open(cookie_file, 'r') as f:
                        cookies = json.load(f)
                    ctx.add_cookies(cookies)
                    page.goto('https://x.com/home', wait_until='domcontentloaded')
                    time.sleep(3)
                    
                    if '/home' in page.url or page.query_selector('[data-testid="tweetTextarea_0"]'):
                        print("   ✅ Auto-login berhasil!")
                    else:
                        print("   ⚠️ Cookies expired, perlu login ulang")
                        print("   💡 Jalankan: python save_login.py")
                except Exception as e:
                    print(f"   ❌ Error load cookies: {e}")
            else:
                # MANUAL LOGIN
                print("\n🔐 Membuka Twitter/X untuk login...")
                print(f"   ⚠️  LOGIN MANUAL di browser! ({CONFIG['login_wait_time']}s)")
                print("   💡 Tip: Jalankan 'python save_login.py' untuk auto-login berikutnya")
                page.goto('https://x.com/login', wait_until='domcontentloaded')

                for i in range(CONFIG['login_wait_time']):
                    time.sleep(1)
                    r = CONFIG['login_wait_time'] - i - 1
                    sys.stdout.write(f"\r   ⏳ {r}s tersisa...   ")
                    sys.stdout.flush()
                    try:
                        if '/home' in page.url or page.query_selector('[data-testid="tweetTextarea_0"]'):
                            print("\n   ✅ Login berhasil!")
                            # Auto-save cookies untuk next time
                            cookies = ctx.cookies()
                            with open(cookie_file, 'w') as f:
                                json.dump(cookies, f, indent=2)
                            print(f"   💾 Cookies tersimpan otomatis!")
                            break
                    except: pass
                print()

            # === SCRAPE PER KEYWORD ===
            for ki, kw in enumerate(CONFIG['keywords']):
                print(f"\n{'─'*50}")
                print(f"🔍 [{ki+1}/{len(CONFIG['keywords'])}] \"{kw}\"")
                print(f"{'─'*50}")

                # Search tweets
                url = f'https://x.com/search?q={kw.replace(" ","%20")}&src=typed_query&f=live'
                try:
                    page.goto(url, wait_until='domcontentloaded', timeout=15000)
                    time.sleep(3)
                except Exception as e:
                    print(f"   ❌ Error: {e}")
                    continue

                # Collect tweet URLs from search
                tweet_urls = []
                tweet_data_map = {}
                scrolls = 0

                while scrolls < CONFIG['max_scrolls_search'] and len(tweet_urls) < CONFIG['max_tweets_per_keyword']:
                    try:
                        articles = page.query_selector_all('article[data-testid="tweet"]')
                    except: articles = []

                    for art in articles:
                        tw = grab_tweet(art)
                        if tw and tw['text'] not in seen:
                            seen.add(tw['text'])
                            tw['type'] = 'tweet'
                            tw['keyword'] = kw
                            tw['clean_text'] = clean(tw['text'])
                            tw['label'] = sentimen(tw['text'])
                            tw['parent_tweet'] = ''
                            all_data.append(tw)

                            if tw.get('tweet_url') and tw['tweet_url'] not in tweet_data_map:
                                tweet_urls.append(tw['tweet_url'])
                                tweet_data_map[tw['tweet_url']] = tw['text'][:80]

                            if len(tweet_urls) >= CONFIG['max_tweets_per_keyword']:
                                break

                    page.evaluate('window.scrollBy(0, 800)')
                    time.sleep(CONFIG['scroll_pause'] + random.uniform(0.3, 1.2))
                    scrolls += 1

                tweet_count = len([d for d in all_data if d['keyword'] == kw and d['type'] == 'tweet'])
                print(f"   📝 {tweet_count} tweets ditemukan")

                # === CLICK INTO EACH TWEET → SCRAPE REPLIES ===
                reply_total = 0
                for ti, turl in enumerate(tweet_urls[:15]):  # Max 15 tweets for replies
                    try:
                        full_url = f'https://x.com{turl}' if turl.startswith('/') else turl
                        page.goto(full_url, wait_until='domcontentloaded', timeout=10000)
                        time.sleep(random.uniform(1.5, 3.0))

                        # Scroll and grab replies
                        reply_count = 0
                        for _ in range(CONFIG['max_scrolls_replies']):
                            try:
                                articles = page.query_selector_all('article[data-testid="tweet"]')
                            except: articles = []

                            for art in articles[1:]:  # Skip first one (original tweet)
                                rep = grab_tweet(art)
                                if rep and rep['text'] not in seen:
                                    seen.add(rep['text'])
                                    rep['type'] = 'reply'
                                    rep['keyword'] = kw
                                    rep['clean_text'] = clean(rep['text'])
                                    rep['label'] = sentimen(rep['text'])
                                    rep['parent_tweet'] = tweet_data_map.get(turl, '')
                                    all_data.append(rep)
                                    reply_count += 1
                                    if reply_count >= CONFIG['max_replies_per_tweet']:
                                        break

                            if reply_count >= CONFIG['max_replies_per_tweet']:
                                break
                            page.evaluate('window.scrollBy(0, 600)')
                            time.sleep(random.uniform(0.8, 1.8))

                        reply_total += reply_count
                        if (ti + 1) % 5 == 0:
                            print(f"   💬 {ti+1}/{len(tweet_urls[:15])} tweets — {reply_total} replies")

                    except Exception as e:
                        continue

                print(f"   ✅ Total: {tweet_count} tweets + {reply_total} replies")

                # Random delay antar keyword biar gak kena rate limit
                if ki < len(CONFIG['keywords']) - 1:
                    delay = random.uniform(2, 5)
                    print(f"   ⏳ Tunggu {delay:.1f}s sebelum keyword berikutnya...")
                    time.sleep(delay)

            # === BERSIHKAN COOKIES & STORAGE ===
            print("\n🧹 Membersihkan cookies & storage...")
            try:
                ctx.clear_cookies()
                page.evaluate('window.localStorage.clear()')
                page.evaluate('window.sessionStorage.clear()')
                # Hapus IndexedDB
                page.evaluate('''
                    if (window.indexedDB) {
                        window.indexedDB.databases().then(dbs => {
                            dbs.forEach(db => window.indexedDB.deleteDatabase(db.name));
                        });
                    }
                ''')
                print("   ✅ Cookies & storage dibersihkan!")
            except Exception as e:
                print(f"   ⚠️ Gagal bersihkan cookies: {e}")

        finally:
            # ALWAYS close the browser — even on crash
            try:
                time.sleep(1)
                browser.close()
                print("   ✅ Browser ditutup.")
            except Exception as e:
                print(f"   ⚠️ Error saat menutup browser: {e}")

    # === SAVE CSV ===
    if all_data:
        save_csv(all_data)
        tweets = [d for d in all_data if d['type'] == 'tweet']
        replies = [d for d in all_data if d['type'] == 'reply']
        print(f"\n{'='*60}")
        print(f"🎉 SCRAPING SELESAI!")
        print(f"   📝 Tweets:  {len(tweets)}")
        print(f"   💬 Replies: {len(replies)}")
        print(f"   📊 TOTAL:   {len(all_data)}")
        print(f"   ✅ Positif: {sum(1 for d in all_data if d['label']=='Positif')}")
        print(f"   ❌ Negatif: {sum(1 for d in all_data if d['label']=='Negatif')}")
        print(f"   ➡️  Netral:  {sum(1 for d in all_data if d['label']=='Netral')}")
        print(f"   📁 File: {CONFIG['output_file']}")
        print(f"{'='*60}")
    else:
        print("\n⚠️  Tidak ada data. Pastikan login berhasil dan coba lagi.")


def save_csv(data):
    output = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', CONFIG['output_file'])
    fields = ['type','username','display_name','text','clean_text','date',
              'replies','retweets','likes','views','label','keyword',
              'parent_tweet','tweet_url']
    
    # === APPEND MODE: Load existing data, merge, deduplicate ===
    existing = []
    if os.path.exists(output):
        try:
            with open(output, 'r', encoding='utf-8') as f:
                reader = csv.DictReader(f)
                existing = list(reader)
            print(f"   📂 Data existing: {len(existing)} rows")
        except: pass
    
    # Deduplicate by tweet_url (or text if no url)
    seen_urls = set()
    merged = []
    
    for row in existing + data:
        key = row.get('tweet_url', '') or row.get('text', '')[:100]
        if key and key not in seen_urls:
            seen_urls.add(key)
            merged.append(row)
    
    new_count = len(merged) - len(existing)
    print(f"   ✨ Data baru: {new_count} rows")
    print(f"   📊 Total: {len(merged)} rows")
    
    # === BACKUP sebelum overwrite ===
    if os.path.exists(output) and len(existing) > 0:
        from datetime import datetime
        backup_dir = os.path.join(os.path.dirname(output), 'backup')
        os.makedirs(backup_dir, exist_ok=True)
        ts = datetime.now().strftime('%Y%m%d_%H%M%S')
        backup_path = os.path.join(backup_dir, f'twitter_{ts}.csv')
        import shutil
        shutil.copy2(output, backup_path)
        print(f"   🔒 Backup: {backup_path}")
    
    # === WRITE CSV ===
    with open(output, 'w', newline='', encoding='utf-8') as f:
        w = csv.DictWriter(f, fieldnames=fields, extrasaction='ignore')
        w.writeheader()
        for row in merged:
            w.writerow(row)
    print(f"   💾 Tersimpan: {output}")
    
    # === COPY ke public/ untuk dashboard ===
    public_path = os.path.join(os.path.dirname(output), 'public', 'data_twitter.csv')
    os.makedirs(os.path.dirname(public_path), exist_ok=True)
    import shutil
    shutil.copy2(output, public_path)
    print(f"   📤 Public: {public_path}")


if __name__ == '__main__':
    print("\n🐦 SmartIKP — Twitter Scraper v2.0\n")
    if len(sys.argv) > 1:
        CONFIG['keywords'] = sys.argv[1:]
        print(f"📋 Custom: {CONFIG['keywords']}")
    scrape_twitter()
