"""
Instagram Scraper v1.0 — Posts + Komentar
SmartIKP — Monitoring IKP Dashboard
=====================================
Mengambil posts DAN komentar dari Instagram
terkait Purwakarta menggunakan Playwright.

Flow:
1. Login via saved cookies (atau manual)
2. Search hashtag/akun → kumpulkan posts
3. Klik setiap post → kumpulkan komentar
4. Analisis sentimen sederhana
5. Simpan ke CSV

Author: SmartIKP Team
"""

import csv
import re
import time
import os
import sys
import json
import random
from datetime import datetime

# Fix Windows cp1252 encoding for emoji output
sys.stdout.reconfigure(encoding='utf-8', errors='replace')
from playwright.sync_api import sync_playwright

# ============ KONFIGURASI ============
CONFIG = {
    # Hashtag search
    "hashtags": [
        "purwakarta",
        "purwakartahits",
        "purwakartaistimewa",
        "wisatapurwakarta",
        "situbuleud",
        "jatiluhur",
        "satemaranggi",
        "umkmpurwakarta",
        "infopurwakarta",
        "explorepurwakarta",
    ],
    # Akun resmi/terkait untuk scrape
    "accounts": [
        "diskominfopwk",
        "purwakartakab",
        "wisatapurwakarta_",
        "infopurwakarta",
    ],
    "max_posts_per_source": 40,      # Post per hashtag/akun
    "max_comments_per_post": 40,     # Komentar per post
    "scroll_pause": 1.5,             # Scroll delay
    "max_scrolls": 25,
    "output_file": "data_instagram_purwakarta.csv",
    "headless": True,
    "login_wait_time": 90,
    "post_delay_min": 2,             # Delay antar post (detik)
    "post_delay_max": 4,
    "page_load_wait": 3,             # Tunggu page load
}

# ============ SENTIMENT ANALYSIS (via lexicon) ============
from sentiment_lexicon import sentimen

def clean(text):
    text = re.sub(r'https?://\S+', '', text)
    text = re.sub(r'@\w+', '', text)
    text = re.sub(r'#\w+', '', text)
    text = re.sub(r'\s+', ' ', text).strip()
    return text

# ============ SCRAPER ============
def scrape_instagram():
    all_data = []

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

            # === STEALTH ===
            page.add_init_script("""
                Object.defineProperty(navigator, 'webdriver', { get: () => false });
                Object.defineProperty(navigator, 'languages', { get: () => ['id-ID', 'id', 'en-US', 'en'] });
                Object.defineProperty(navigator, 'plugins', { get: () => [1, 2, 3, 4, 5] });
                window.chrome = { runtime: {} };
            """)

            # === LOGIN ===
            cookie_file = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'instagram_cookies.json')

            if os.path.exists(cookie_file):
                print("\n🔑 Cookies ditemukan → auto-login...")
                try:
                    with open(cookie_file, 'r') as f:
                        cookies = json.load(f)
                    ctx.add_cookies(cookies)
                    page.goto('https://www.instagram.com/', wait_until='domcontentloaded')
                    time.sleep(4)

                    # Check login
                    if page.query_selector('svg[aria-label="Home"]') or page.query_selector('a[href="/direct/inbox/"]'):
                        print("   ✅ Auto-login berhasil!")
                    else:
                        print("   ⚠️ Cookies expired, perlu login ulang")
                        print("   💡 Jalankan: python save_login_ig.py")
                except Exception as e:
                    print(f"   ❌ Error load cookies: {e}")
            else:
                print("\n🔐 Membuka Instagram untuk login...")
                print(f"   ⚠️  LOGIN MANUAL di browser! ({CONFIG['login_wait_time']}s)")
                print("   💡 Tip: Jalankan 'python save_login_ig.py' untuk auto-login berikutnya")
                page.goto('https://www.instagram.com/accounts/login/', wait_until='domcontentloaded')

                for i in range(CONFIG['login_wait_time']):
                    time.sleep(1)
                    r = CONFIG['login_wait_time'] - i - 1
                    sys.stdout.write(f"\r   ⏳ {r}s tersisa...   ")
                    sys.stdout.flush()
                    try:
                        if page.query_selector('svg[aria-label="Home"]') or page.query_selector('a[href="/direct/inbox/"]'):
                            print("\n   ✅ Login berhasil!")
                            # Auto-save cookies
                            cookies = ctx.cookies()
                            with open(cookie_file, 'w') as f:
                                json.dump(cookies, f, indent=2)
                            print(f"   💾 Cookies tersimpan!")
                            break
                    except: pass
                print()

            # Dismiss any popup ("Turn on Notifications" dialog)
            time.sleep(2)
            try:
                not_now = page.query_selector('button:has-text("Not Now")') or page.query_selector('button:has-text("Lain Kali")')
                if not_now:
                    not_now.click()
                    print("   ✅ Popup notifikasi ditutup")
                    time.sleep(1)
            except: pass

            # === SCRAPE HASHTAGS ===
            for hi, hashtag in enumerate(CONFIG['hashtags']):
                print(f"\n{'='*50}")
                print(f"📌 [{hi+1}/{len(CONFIG['hashtags'])}] Hashtag: #{hashtag}")
                print(f"{'='*50}")

                try:
                    url = f"https://www.instagram.com/explore/tags/{hashtag}/"
                    page.goto(url, wait_until='domcontentloaded')
                    time.sleep(random.uniform(3, 5))

                    # Collect post links
                    post_links = collect_post_links(page, CONFIG['max_posts_per_source'])
                    print(f"   📝 {len(post_links)} post ditemukan")

                    for pi, link in enumerate(post_links):
                        print(f"   📸 [{pi+1}/{len(post_links)}] Membuka post...")
                        post_data = scrape_post(page, link, f"#{hashtag}")
                        if post_data:
                            all_data.extend(post_data)
                        time.sleep(random.uniform(CONFIG['post_delay_min'], CONFIG['post_delay_max']))

                except Exception as e:
                    print(f"   ❌ Error hashtag #{hashtag}: {e}")
                    continue

            # === SCRAPE ACCOUNTS ===
            for ai, account in enumerate(CONFIG['accounts']):
                print(f"\n{'='*50}")
                print(f"👤 [{ai+1}/{len(CONFIG['accounts'])}] Akun: @{account}")
                print(f"{'='*50}")

                try:
                    url = f"https://www.instagram.com/{account}/"
                    page.goto(url, wait_until='domcontentloaded')
                    time.sleep(random.uniform(3, 5))

                    # Collect post links
                    post_links = collect_post_links(page, CONFIG['max_posts_per_source'])
                    print(f"   📝 {len(post_links)} post ditemukan")

                    for pi, link in enumerate(post_links):
                        print(f"   📸 [{pi+1}/{len(post_links)}] Membuka post...")
                        post_data = scrape_post(page, link, f"@{account}")
                        if post_data:
                            all_data.extend(post_data)
                        time.sleep(random.uniform(CONFIG['post_delay_min'], CONFIG['post_delay_max']))

                except Exception as e:
                    print(f"   ❌ Error akun @{account}: {e}")
                    continue

            # === CLEANUP ===
            try:
                ctx.clear_cookies()
                page.evaluate('''() => {
                    localStorage.clear();
                    sessionStorage.clear();
                }''')
                print("\n   ✅ Cookies & storage dibersihkan!")
            except Exception as e:
                print(f"   ⚠️ Gagal bersihkan cookies: {e}")

        finally:
            # ALWAYS close the browser — even on crash
            try:
                browser.close()
                print("   ✅ Browser ditutup.")
            except Exception as e:
                print(f"   ⚠️ Error saat menutup browser: {e}")

    # === SAVE CSV ===
    if all_data:
        save_csv(all_data)
        posts = [d for d in all_data if d['type'] == 'post']
        comments = [d for d in all_data if d['type'] == 'comment']
        print(f"\n{'='*60}")
        print(f"🎉 SCRAPING SELESAI!")
        print(f"   📸 Posts:    {len(posts)}")
        print(f"   💬 Comments: {len(comments)}")
        print(f"   📊 TOTAL:    {len(all_data)}")
        print(f"   ✅ Positif:  {sum(1 for d in all_data if d['label']=='Positif')}")
        print(f"   ❌ Negatif:  {sum(1 for d in all_data if d['label']=='Negatif')}")
        print(f"   ➡️  Netral:   {sum(1 for d in all_data if d['label']=='Netral')}")
        print(f"{'='*60}")
    else:
        print("\n⚠️ Tidak ada data yang berhasil di-scrape.")


def collect_post_links(page, max_posts):
    """Kumpulkan link post dari halaman hashtag/profil"""
    links = set()

    for scroll in range(CONFIG['max_scrolls']):
        # Get all post links (format: /p/XXXX/ or /reel/XXXX/)
        anchors = page.query_selector_all('a[href*="/p/"], a[href*="/reel/"]')
        for a in anchors:
            href = a.get_attribute('href')
            if href and ('/p/' in href or '/reel/' in href):
                full = f"https://www.instagram.com{href}" if href.startswith('/') else href
                links.add(full)

        if len(links) >= max_posts:
            break

        # Scroll down
        page.evaluate('window.scrollBy(0, window.innerHeight)')
        time.sleep(random.uniform(CONFIG['scroll_pause'], CONFIG['scroll_pause'] + 1))

    return list(links)[:max_posts]


def scrape_post(page, post_url, source):
    """Scrape satu post Instagram beserta komentarnya"""
    results = []

    try:
        page.goto(post_url, wait_until='domcontentloaded', timeout=60000)
        time.sleep(random.uniform(CONFIG['page_load_wait'], CONFIG['page_load_wait'] + 3))

        # === GET POST DATA via meta tags (most reliable) ===
        username = ''
        try:
            # og:title format: "@username on Instagram: "caption""
            og_title = page.evaluate('''() => {
                const m = document.querySelector('meta[property="og:title"]');
                return m ? m.content : '';
            }''') or ''
            if og_title:
                # Extract username from "XXX on Instagram" or "XXX di Instagram"
                import_match = re.search(r'^@?(.+?)\s+(?:on|di)\s+Instagram', og_title)
                if import_match:
                    username = import_match.group(1).strip()
        except: pass

        # Fallback: header link
        if not username:
            try:
                username = page.evaluate('''() => {
                    const h = document.querySelector('header');
                    if (!h) return '';
                    const links = h.querySelectorAll('a');
                    for (const a of links) {
                        const href = a.getAttribute('href') || '';
                        // Username links: /username/ (no /p/ /reel/ etc)
                        if (href.match(/^\\/[a-zA-Z0-9_.]+\\/$/) && !href.includes('/p/')) {
                            return href.replace(/\\//g, '');
                        }
                    }
                    return '';
                }''') or ''
            except: pass

        # Caption
        caption = ''
        try:
            caption = page.evaluate('''() => {
                // Method 1: h1 element
                const h1 = document.querySelector('h1');
                if (h1) {
                    const t = h1.textContent.trim();
                    if (t.length > 5) return t;
                }
                // Method 2: og:description
                const meta = document.querySelector('meta[property="og:description"]');
                if (meta) {
                    let desc = meta.content;
                    // Remove leading "X likes, Y comments - " prefix
                    desc = desc.replace(/^[\\d,.]+\\s*(likes?|suka),?\\s*[\\d,.]+\\s*(comments?|komentar)\\s*-\\s*/i, '');
                    // Remove trailing "..." or account info
                    desc = desc.replace(/\\s*on\\s+Instagram:?\\s*$/i, '');
                    if (desc.length > 3) return desc.trim();
                }
                return '';
            }''') or ''
        except: pass

        # Likes
        likes = 0
        try:
            likes_text = page.evaluate('''() => {
                // From og:description "822 likes, 194 comments"
                const meta = document.querySelector('meta[property="og:description"]');
                if (meta) {
                    const m = meta.content.match(/^([\\d,.]+)\\s*(likes?|suka)/i);
                    if (m) return m[1].replace(/,/g, '');
                }
                // From liked_by link
                const link = document.querySelector('a[href$="/liked_by/"]');
                if (link) {
                    const span = link.querySelector('span');
                    if (span) return span.textContent.trim();
                }
                return '0';
            }''')
            likes = parse_num(str(likes_text))
        except: pass

        # Date
        date_str = ''
        try:
            time_el = page.query_selector('time')
            if time_el:
                date_str = time_el.get_attribute('datetime') or time_el.inner_text()
        except: pass

        if caption or username:
            cleaned = clean(caption)
            results.append({
                'type': 'post',
                'username': username,
                'text': caption[:500],
                'clean_text': cleaned[:500],
                'date': date_str,
                'likes': likes,
                'comments_count': 0,
                'label': sentimen(cleaned),
                'source': source,
                'post_url': post_url,
                'parent_post': '',
            })
            print(f"      📸 @{username}: {cleaned[:60]}...")

        # === GET COMMENTS ===
        comment_count = 0

        # Step 1: Click "View all X comments" link
        try:
            clicked = page.evaluate('''() => {
                // Look for links/spans with "View all" or "Lihat semua"
                const candidates = document.querySelectorAll('a, span, div');
                for (const el of candidates) {
                    const t = el.textContent.trim();
                    if (t.match(/^View all \\d+ comment/i) || 
                        t.match(/^Lihat semua \\d+ komentar/i) ||
                        t.match(/^Lihat \\d+ komentar/i)) {
                        el.click();
                        return t;
                    }
                }
                return '';
            }''')
            if clicked:
                time.sleep(random.uniform(3, 5))
                print(f"      📂 {clicked}")
        except: pass

        # Step 2: Scroll PELAN-PELAN untuk load semua komentar
        MAX_SCROLL_ROUNDS = 30
        no_change_count = 0
        prev_link_count = 0
        
        for i in range(MAX_SCROLL_ROUNDS):
            try:
                # Count current profile links to detect new comments
                cur_links = page.evaluate('''() => {
                    return document.querySelectorAll('a[href]').length;
                }''')
                
                if cur_links == prev_link_count:
                    no_change_count += 1
                else:
                    no_change_count = 0
                prev_link_count = cur_links
                
                # Stop if 3 consecutive rounds with no new links
                if no_change_count >= 3:
                    print(f"      ⏹️ Scroll selesai (tidak ada komentar baru, round {i+1})")
                    break
                
                # Scroll PELAN — 200px at a time, not jump to bottom
                page.evaluate('''() => {
                    const allEls = document.querySelectorAll('div, ul, section');
                    for (const el of allEls) {
                        const style = window.getComputedStyle(el);
                        if ((style.overflow === 'auto' || style.overflow === 'scroll' ||
                             style.overflowY === 'auto' || style.overflowY === 'scroll') &&
                            el.scrollHeight > el.clientHeight && el.clientHeight > 100) {
                            el.scrollBy({ top: 300, behavior: 'smooth' });
                        }
                    }
                }''')
                time.sleep(random.uniform(1.5, 2.5))
                
                # Click any load-more buttons (SVG-only or "View more" text buttons)
                page.evaluate('''() => {
                    // SVG-only buttons (expand comments)
                    const btns = document.querySelectorAll('button');
                    for (const b of btns) {
                        if (b.querySelector('svg') && b.textContent.trim() === '') {
                            const rect = b.getBoundingClientRect();
                            if (rect.width > 10 && rect.width < 60 && rect.height > 10 && rect.height < 60) {
                                b.click();
                            }
                        }
                    }
                    // Text-based load more links
                    const spans = document.querySelectorAll('span, a');
                    for (const s of spans) {
                        const t = s.textContent.trim().toLowerCase();
                        if (t.match(/^(view|load|lihat|muat).*?(more|replies|balasan|komentar|lainnya)/)) {
                            s.click();
                        }
                    }
                }''')
                time.sleep(random.uniform(1, 2))
                
                if (i + 1) % 5 == 0:
                    print(f"      🔄 Scroll round {i+1}/{MAX_SCROLL_ROUNDS}...")
                    
            except: pass

        # Step 3: Extract comments — find profile links and their nearby text
        try:
            debug_and_comments = page.evaluate('''(postAuthor) => {
                const result = { debug: {}, comments: [] };
                const NOISE = new Set([
                    'reply', 'balas', 'like', 'suka', 'log in', 'sign up', 'learn more',
                    'explore', 'home', 'search', 'reels', 'messages', 'profile', 'profil',
                    'send', 'share', 'bagikan', 'save', 'simpan', 'more', 'lainnya',
                    'verified', 'terverifikasi', 'sudah diverifikasi',
                    'follow', 'following', 'ikuti', 'mengikuti',
                    'see translation', 'lihat terjemahan',
                    'view replies', 'lihat balasan', 'hide replies', 'sembunyikan balasan',
                    'liked by', 'disukai oleh', 'view all', 'lihat semua',
                    'add a comment', 'tambahkan komentar', 'post', 'kirim',
                    'load more comments', 'muat komentar lainnya'
                ]);

                function isNoise(t) {
                    if (!t || t.length < 3) return true;
                    const lower = t.toLowerCase().trim();
                    if (NOISE.has(lower)) return true;
                    // Timestamps: "2d", "1w", "3h", "12h", "1 hari"
                    if (/^\\d+[smhdw]$/.test(t)) return true;
                    // "2 minggu", "1 hari", "3 jam", but also truncated "2 ming", "1 har"
                    if (/^\\d+\\s*(sec|min|hour|day|week|month|year|detik|menit|jam|hari|minggu|bulan|tahun|ming|har|bul|tah)/i.test(t)) return true;
                    if (/^\\d+$/.test(t)) return true;
                    if (lower === 'verified' || lower === 'profil') return true;
                    // Very short text that's likely UI noise
                    if (t.length <= 4 && /^[a-z\\s]+$/i.test(t)) return true;
                    return false;
                }

                // Debug: count elements
                result.debug.uls = document.querySelectorAll('ul').length;
                result.debug.lis = document.querySelectorAll('li').length;
                result.debug.divs = document.querySelectorAll('div').length;
                result.debug.profileLinks = 0;
                
                // STRATEGY: Find ALL profile links on the page
                const allLinks = document.querySelectorAll('a[href]');
                const seen = new Set();
                let skippedAuthor = false;
                
                for (const link of allLinks) {
                    const href = link.getAttribute('href') || '';
                    
                    // Must be a profile link: /username/ (1-30 chars)
                    if (!href.match(/^\\/[a-zA-Z0-9_.]{1,30}\\/$/)) continue;
                    
                    const user = href.replace(/\\//g, '');
                    
                    // Skip common non-user hrefs
                    if (['explore', 'reels', 'direct', 'accounts', 'about'].includes(user)) continue;
                    
                    result.debug.profileLinks++;
                    
                    // Skip post author's first occurrence (that's the caption)
                    if (!skippedAuthor && user === postAuthor) {
                        skippedAuthor = true;
                        continue;
                    }
                    
                    // Walk UP to find the comment container (max 3 levels to stay tight)
                    let container = link.parentElement;
                    for (let lvl = 0; lvl < 3; lvl++) {
                        if (!container) break;
                        const spans = container.querySelectorAll(':scope > span, :scope > div > span');
                        let hasText = false;
                        for (const sp of spans) {
                            const txt = sp.textContent.trim();
                            if (txt.length > 4 && txt !== user && !isNoise(txt)) {
                                hasText = true;
                                break;
                            }
                        }
                        // Good container: has text AND doesn't contain too many profile links
                        if (hasText && container.querySelectorAll('a[href^="/"]').length <= 2) {
                            break;
                        }
                        container = container.parentElement;
                    }
                    
                    if (!container) continue;
                    
                    // Extract comment text — only from DIRECT/near-child spans
                    // Use :scope to limit depth and avoid picking up adjacent comments
                    const spans = container.querySelectorAll(':scope > span, :scope > div > span, :scope > div > div > span');
                    let commentText = '';
                    
                    for (const sp of spans) {
                        const t = sp.textContent.trim();
                        
                        // Skip if it IS the username
                        if (t === user) continue;
                        
                        // Skip noise
                        if (isNoise(t)) continue;
                        
                        // Skip if it starts with username (parent span)
                        if (t.startsWith(user)) {
                            const after = t.substring(user.length).trim();
                            if (after.length > 4 && !isNoise(after)) {
                                commentText = after;
                                break;
                            }
                            continue;
                        }
                        
                        // Must be actual comment (at least 5 chars)
                        if (t.length >= 5) {
                            commentText = t;
                            break;
                        }
                    }
                    
                    if (!commentText || commentText.length < 5) continue;
                    
                    // Dedup by user+text
                    const key = user + '|' + commentText.substring(0, 50);
                    if (seen.has(key)) continue;
                    seen.add(key);
                    
                    // Get date
                    let dateStr = '';
                    const timeEl = container.querySelector('time');
                    if (timeEl) dateStr = timeEl.getAttribute('datetime') || '';
                    
                    result.comments.push({
                        username: user,
                        text: commentText.substring(0, 500),
                        date: dateStr
                    });
                }
                
                result.debug.commentsFound = result.comments.length;
                return result;
            }''', username)

            if debug_and_comments:
                debug = debug_and_comments.get('debug', {})
                print(f"      🔍 DOM: {debug.get('lis',0)} LIs, {debug.get('divs',0)} divs, {debug.get('profileLinks',0)} profile links")
                
                raw_comments = debug_and_comments.get('comments', [])
                
                for rc in raw_comments[:CONFIG['max_comments_per_post']]:
                    c_text = rc.get('text', '')
                    c_cleaned = clean(c_text)
                    if len(c_cleaned) < 2:
                        continue

                    results.append({
                        'type': 'comment',
                        'username': rc.get('username', ''),
                        'text': c_text[:500],
                        'clean_text': c_cleaned[:500],
                        'date': rc.get('date', ''),
                        'likes': 0,
                        'comments_count': 0,
                        'label': sentimen(c_cleaned),
                        'source': source,
                        'post_url': post_url,
                        'parent_post': f"@{username}: {caption[:80]}",
                    })
                    comment_count += 1
                    print(f"         💬 @{rc.get('username','')}: {c_cleaned[:50]}")

            print(f"      📊 Total: {comment_count} komentar")

        except Exception as e:
            print(f"      ⚠️ Error komentar: {e}")

    except Exception as e:
        print(f"      ❌ Error post: {e}")

    return results


def parse_num(text):
    """Parse angka dari text (1.2K, 500, dll)"""
    if not text: return 0
    text = text.strip().replace(',', '').replace('.', '')
    text = re.sub(r'[^\d\w]', '', text).lower()
    try:
        if 'rb' in text or 'k' in text:
            return int(float(re.sub(r'[^\d.]', '', text.replace('rb', '').replace('k', ''))) * 1000)
        if 'jt' in text or 'm' in text:
            return int(float(re.sub(r'[^\d.]', '', text.replace('jt', '').replace('m', ''))) * 1000000)
        return int(re.sub(r'[^\d]', '', text) or 0)
    except:
        return 0


def save_csv(data):
    output = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', CONFIG['output_file'])
    fields = ['type', 'username', 'text', 'clean_text', 'date',
              'likes', 'comments_count', 'label', 'source',
              'post_url', 'parent_post']

    # === APPEND MODE ===
    existing = []
    if os.path.exists(output):
        try:
            with open(output, 'r', encoding='utf-8') as f:
                reader = csv.DictReader(f)
                existing = list(reader)
            print(f"   📂 Data existing: {len(existing)} rows")
        except: pass

    # Deduplicate by post_url + text
    seen = set()
    merged = []
    for row in existing + data:
        key = (row.get('post_url', '') + '|' + row.get('text', '')[:80])
        if key and key not in seen:
            seen.add(key)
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
        backup_path = os.path.join(backup_dir, f'instagram_{ts}.csv')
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
    public_path = os.path.join(os.path.dirname(output), 'public', 'data_instagram.csv')
    os.makedirs(os.path.dirname(public_path), exist_ok=True)
    import shutil
    shutil.copy2(output, public_path)
    print(f"   📤 Public: {public_path}")


if __name__ == '__main__':
    print("\n📸 SmartIKP — Instagram Scraper v1.0\n")
    if len(sys.argv) > 1:
        CONFIG['hashtags'] = sys.argv[1:]
        print(f"📋 Custom hashtags: {CONFIG['hashtags']}")
    scrape_instagram()
