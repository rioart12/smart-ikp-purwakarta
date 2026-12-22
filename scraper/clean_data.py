"""
Cleaner script — Clean Twitter data + Apply Lexicon Sentiment (UPGRADED)
========================================================================
1. Clean text (remove emojis, URLs, mentions, hashtags, special chars)
2. Filter relevant data about Purwakarta
3. Filter noise/spam tweets
4. Apply lexicon-based sentiment analysis (upgraded)
5. Copy to dashboard public folder
"""

import csv
import os
import re
import sys
from sentiment_lexicon import sentimen

# Fix Windows cp1252 encoding for emoji output
sys.stdout.reconfigure(encoding='utf-8', errors='replace')

INPUT_FILE = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'data_twitter_purwakarta.csv')
OUTPUT_FILE = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'data_twitter_purwakarta_clean.csv')
PUBLIC_FILE = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'public', 'data_twitter.csv')

# Keywords that indicate relevance to Purwakarta
RELEVANT_KEYWORDS = [
    'purwakarta', 'situ buleud', 'jatiluhur', 'sate maranggi',
    'plered', 'cipularang', 'darangdan', 'campaka', 'bojong',
    'pasawahan', 'wanayasa', 'pondoksalam', 'tegalwaru',
    'diskominfo', 'pemkab', 'bupati', 'om zein', 'binzein',
    'dedi mulyadi', 'kdm', 'polres purwakarta', 'polsek',
    'sri baduga', 'waduk', 'maranggi', 'ngosrek',
    'purwakartakab', 'purwakartaistimewa',
]

# Accounts that are definitely Purwakarta-related
RELEVANT_ACCOUNTS = [
    'diskominfopwk', 'ppid_purwakarta', 'polsekpler57968',
    'polsek_kotapwk', 'polsekdarangdan', 'polsekpasawahan',
    'humaspolres_pwk', 'profmpurwakarta', 'purwakartakpu',
    'purwakarta98741', 'kpknlpurwakarta',
]


def clean_text(text):
    """Clean text — hapus emojis, URLs, mentions, hashtags, special chars."""
    if not text:
        return ''

    t = text

    # Remove URLs
    t = re.sub(r'https?://\S+', '', t)
    t = re.sub(r'www\.\S+', '', t)

    # Remove mentions @username
    t = re.sub(r'@[\w.]+', '', t)

    # Remove hashtags but keep the word
    t = re.sub(r'#(\w+)', r'\1', t)

    # Remove emojis and special unicode
    t = re.sub(r'[\U00010000-\U0010ffff]', '', t, flags=re.UNICODE)
    t = re.sub(r'[\u2600-\u27BF\u2B50-\u2BFF\uFE00-\uFE0F\u200d\u20E3]', '', t)
    t = re.sub(r'[\u2702-\u27B0]', '', t)
    t = re.sub(r'[\uFE00-\uFE0F]', '', t)

    # Remove HTML-like tags (<br>, etc.)
    t = re.sub(r'<\s*br\s*/?>', ' ', t, flags=re.IGNORECASE)
    t = re.sub(r'<[^>]+>', '', t)

    # Remove special chars but keep basic punctuation
    t = re.sub(r'[^\w\s.,!?;:\-\'\"\(\)/]', '', t)

    # Normalize whitespace
    t = re.sub(r'\s+', ' ', t).strip()

    return t


def is_noise(row):
    """Detect noise tweets that should be removed."""
    text = row.get('clean_text', '') or row.get('text', '')
    if not text or len(text.strip()) < 3:
        return True

    t = text.strip().lower()

    # Pure spam/promotional with suspicious URLs
    if 'videy.website' in t or 'bit.ly' in t or 'shorturl' in t:
        return True

    # Sexual/spam content patterns
    spam_patterns = [
        r'g333nj000t', r'cw[0-9e] sma', r'dom purwakarta',
        r'cuddle.*area', r'open bo', r'available.*area',
        r'jasa\s+followers?', r'jasa\s+likes?',
    ]
    for pattern in spam_patterns:
        if re.search(pattern, t, re.IGNORECASE):
            return True

    # Too short with no meaningful content
    if len(t) < 10 and not any(kw in t for kw in RELEVANT_KEYWORDS):
        return True

    return False


def is_relevant(row):
    """Check if a tweet is relevant to Purwakarta"""
    text = (row.get('text', '') + ' ' + row.get('clean_text', '')).lower()
    username = row.get('username', '').lower()
    keyword = row.get('keyword', '').lower()
    parent = row.get('parent_tweet', '').lower()

    # Always keep if from a Purwakarta account
    if username in RELEVANT_ACCOUNTS:
        return True

    # Check if text mentions Purwakarta-related content
    for kw in RELEVANT_KEYWORDS:
        if kw in text:
            return True

    # For replies: check if parent tweet is relevant
    for kw in RELEVANT_KEYWORDS:
        if kw in parent:
            return True

    return False


def clean_data():
    if not os.path.exists(INPUT_FILE):
        print(f"⚠️ File tidak ditemukan: {INPUT_FILE}")
        print("   Jalankan twitter_scraper.py terlebih dahulu!")
        return

    print("🧹 Membersihkan data Twitter...\n")

    rows = []
    with open(INPUT_FILE, 'r', encoding='utf-8') as f:
        reader = csv.DictReader(f)
        fieldnames = reader.fieldnames
        for row in reader:
            rows.append(row)

    print(f"📊 Total data awal: {len(rows)}")

    # Step 1: Clean text
    print("\n📝 Step 1: Membersihkan teks...")
    cleaned_count = 0
    for r in rows:
        raw_text = r.get('text', '')
        ct = clean_text(raw_text)
        if ct != r.get('clean_text', ''):
            cleaned_count += 1
        r['clean_text'] = ct
    print(f"   ✅ Teks dibersihkan: {cleaned_count} rows")

    # Step 2: Remove noise/spam
    print("\n🗑️ Step 2: Menghapus noise/spam...")
    noise_removed = 0
    clean_rows = []
    for r in rows:
        if is_noise(r):
            noise_removed += 1
            continue
        clean_rows.append(r)
    print(f"   ❌ Noise dihapus: {noise_removed} tweets")

    # Step 3: Filter relevant tweets
    print("\n🔍 Step 3: Filter data relevan Purwakarta...")
    relevant = [r for r in clean_rows if is_relevant(r)]
    removed = len(clean_rows) - len(relevant)

    print(f"   ✅ Data relevan: {len(relevant)}")
    print(f"   ❌ Tidak relevan: {removed}")

    # Step 4: Re-label sentiment using lexicon
    print("\n🏷️ Step 4: Labeling sentimen (lexicon upgraded)...")
    relabeled = 0
    for r in relevant:
        text = r.get('clean_text', '') or r.get('text', '')
        new_label = sentimen(text)
        if r.get('label', '') != new_label:
            relabeled += 1
        r['label'] = new_label
    print(f"   🔄 Re-labeled sentimen: {relabeled} rows")

    # Stats
    tweets = [r for r in relevant if r.get('type') == 'tweet']
    replies = [r for r in relevant if r.get('type') == 'reply']
    pos = sum(1 for r in relevant if r.get('label') == 'Positif')
    neg = sum(1 for r in relevant if r.get('label') == 'Negatif')
    net = sum(1 for r in relevant if r.get('label') == 'Netral')
    total = pos + neg + net

    print(f"\n📈 Hasil Akhir:")
    print(f"   📝 Tweets:  {len(tweets)}")
    print(f"   💬 Replies: {len(replies)}")
    print(f"   ✅ Positif: {pos} ({round(pos/total*100) if total > 0 else 0}%)")
    print(f"   ❌ Negatif: {neg} ({round(neg/total*100) if total > 0 else 0}%)")
    print(f"   ➡️  Netral:  {net} ({round(net/total*100) if total > 0 else 0}%)")

    # Keywords breakdown
    kw_counts = {}
    for r in relevant:
        kw = r.get('keyword', 'unknown')
        kw_counts[kw] = kw_counts.get(kw, 0) + 1
    print(f"\n📋 Per Keyword:")
    for kw, count in sorted(kw_counts.items(), key=lambda x: -x[1]):
        print(f"   {kw}: {count}")

    # Ensure fieldnames includes clean_text
    if 'clean_text' not in fieldnames:
        fieldnames = list(fieldnames) + ['clean_text']

    # Save cleaned CSV
    for path in [OUTPUT_FILE, PUBLIC_FILE]:
        os.makedirs(os.path.dirname(path), exist_ok=True)
        with open(path, 'w', newline='', encoding='utf-8') as f:
            writer = csv.DictWriter(f, fieldnames=fieldnames, extrasaction='ignore')
            writer.writeheader()
            for row in relevant:
                writer.writerow(row)

    print(f"\n💾 Tersimpan: {OUTPUT_FILE}")
    print(f"💾 Public:    {PUBLIC_FILE}")
    print("🎉 Selesai!")

if __name__ == '__main__':
    clean_data()
