"""
Cleaner script — Clean Instagram text data + Apply Lexicon Sentiment (UPGRADED)
===============================================================================
1. Clean text (remove emojis, URLs, mentions, special chars, normalize)
2. Filter noise comments (UI artifacts, single username, too short, foreign)
3. Filter relevant data about Purwakarta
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

INPUT_FILE = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'data_instagram_purwakarta.csv')
OUTPUT_FILE = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'data_instagram_purwakarta_clean.csv')
PUBLIC_FILE = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'public', 'data_instagram.csv')

RELEVANT_KEYWORDS = [
    'purwakarta', 'situ buleud', 'jatiluhur', 'sate maranggi',
    'plered', 'cipularang', 'darangdan', 'campaka', 'bojong',
    'pasawahan', 'wanayasa', 'pondoksalam', 'tegalwaru',
    'diskominfo', 'pemkab', 'bupati', 'waduk', 'maranggi',
    'purwakartahits', 'purwakartaistimewa', 'explorepurwakarta',
    'wisatapurwakarta', 'infopurwakarta', 'umkmpurwakarta',
    'purwakarta_', 'info_purwakarta', 'infopurwakarta',
    'maniis', 'sukatani', 'sukasari', 'bungursari',
    'jalan purwakarta', 'kab purwakarta', 'kota purwakarta',
]

RELEVANT_ACCOUNTS = [
    'diskominfopwk', 'purwakartakab', 'wisatapurwakarta_',
    'infopurwakarta', 'info_maniis_purwakarta', 'nakertranspwk',
    'pemkabpurwakarta', 'bpkadpurwakarta',
]


def clean_text(text):
    """Clean text — hapus emojis, URLs, mentions, hashtags, special chars, normalize."""
    if not text:
        return ''

    t = text

    # Remove Instagram metadata prefix (e.g., "username pada January 31, 2026: "")
    t = re.sub(r'^[\w.]+\s+pada\s+\w+\s+\d+,\s+\d{4}:\s*"*', '', t)

    # Remove URLs
    t = re.sub(r'https?://\S+', '', t)
    t = re.sub(r'www\.\S+', '', t)

    # Remove email addresses
    t = re.sub(r'\S+@\S+\.\S+', '', t)

    # Remove mentions @username
    t = re.sub(r'@[\w.]+', '', t)

    # Remove hashtags but keep the word
    t = re.sub(r'#(\w+)', r'\1', t)

    # Remove emojis and special unicode
    t = re.sub(r'[\U00010000-\U0010ffff]', '', t, flags=re.UNICODE)  # supplementary chars
    t = re.sub(r'[\u2600-\u27BF\u2B50-\u2BFF\uFE00-\uFE0F\u200d\u20E3]', '', t)  # misc symbols
    t = re.sub(r'[\u2702-\u27B0]', '', t)  # dingbats
    t = re.sub(r'[\uFE00-\uFE0F]', '', t)  # variation selectors
    t = re.sub(r'[\u2022\u25CF\u25CB\u25A0\u25A1\u2B24\u2B1C\u2B1B]', '', t)  # bullets/circles

    # Remove HTML-like tags
    t = re.sub(r'<\s*br\s*/?>', ' ', t, flags=re.IGNORECASE)
    t = re.sub(r'<[^>]+>', '', t)

    # Remove special chars but keep basic punctuation
    t = re.sub(r'[^\w\s.,!?;:\-\'\"\(\)/]', '', t)

    # Normalize whitespace
    t = re.sub(r'\s+', ' ', t).strip()

    # Remove dots-only and leading/trailing junk
    t = re.sub(r'^[.\s,;:]+', '', t)
    t = re.sub(r'[.\s,;:]+$', '', t)

    # Remove leading "..." patterns that are just noise
    t = re.sub(r'^\.+\s*', '', t)

    return t.strip()


def is_noise_comment(text, clean_txt=''):
    """Detect noise comments that should be removed (UPGRADED)."""
    if not text:
        return True

    raw = text.strip()
    t = (clean_txt or raw).strip().lower()

    # Too short
    if len(t) < 3:
        return True

    # Timestamp patterns
    if re.match(r'^\d+\s*(ming|har|jam|det|bul|tah|sec|min|hour|day|week|month|year)', t):
        return True
    if re.match(r'^\d+[smhdw]$', t):
        return True

    # Pure numbers
    if re.match(r'^[\d\s.,]+$', t):
        return True

    # "N lainnya" pattern (Instagram UI artifact)
    if re.match(r'^\d+\s*lainnya', t):
        return True

    # Single username or account handle
    if re.match(r'^[\w.]+$', t) and len(t) < 30 and not any(c.isspace() for c in t):
        # Check if it looks like a username (no spaces, has dots/underscores)
        if '.' in t or '_' in t or (t.isalpha() and len(t) > 4 and t.islower()):
            return True

    # UI noise words
    noise_exact = {
        'reply', 'balas', 'like', 'suka', 'profil', 'profile',
        'verified', 'terverifikasi', 'sudah diverifikasi',
        'follow', 'following', 'ikuti', 'mengikuti',
        'see translation', 'lihat terjemahan', 'send', 'kirim',
        'view replies', 'lihat balasan', 'load more',
        'view all', 'lihat semua', 'show more', 'tampilkan lainnya',
        'edited', 'diedit', 'pinned', 'disematkan',
        'lainnya', 'others', 'view more replies',
    }
    if t in noise_exact:
        return True

    # Repetitive single chars or meaningless
    if re.match(r'^(.)\1+$', t):  # e.g., "aaaaaa", "......"
        return True

    # Single emoji-only (already cleaned out)
    if len(t) <= 2 and not t.isalpha():
        return True

    # Just a period, comma, or punctuation
    if re.match(r'^[.,!?;:\-\'"()\[\]{}]+$', t):
        return True

    return False


def is_foreign_language(text):
    """
    Basic detection of non-Indonesian/non-Sundanese text.
    Returns True if text appears to be in a foreign language.
    """
    if not text or len(text) < 20:
        return False  # Too short to determine

    t = text.lower()
    words = t.split()
    if len(words) < 4:
        return False

    # Common Indonesian/Sundanese words that indicate local language
    indo_markers = {
        'yang', 'dan', 'di', 'ke', 'dari', 'ini', 'itu', 'ada', 'untuk',
        'dengan', 'tidak', 'bisa', 'juga', 'sudah', 'akan', 'atau', 'pada',
        'saya', 'kami', 'kita', 'mereka', 'dia', 'nya', 'apa', 'siapa',
        'mau', 'lagi', 'udah', 'gak', 'yg', 'aja', 'dong', 'sih', 'nih',
        'deh', 'loh', 'ya', 'kan', 'tuh', 'nah', 'wah', 'eh', 'oh',
        'banget', 'sama', 'punya', 'buat', 'kalo', 'kalau', 'karna',
        'karena', 'tapi', 'tetapi', 'jadi', 'semoga', 'terima', 'kasih',
        # Sundanese
        'mah', 'teh', 'euy', 'atuh', 'naon', 'kumaha', 'ieu', 'teu',
        'nu', 'ka', 'ti', 'keur', 'pisan', 'wae', 'bae', 'ge',
        'mun', 'lamun', 'ku', 'jeung', 'sareng', 'oge', 'keneh',
        # Common in Purwakarta context
        'purwakarta', 'kab', 'kec', 'desa', 'warga', 'bupati',
    }

    indo_count = sum(1 for w in words if w in indo_markers)
    ratio = indo_count / len(words)

    # If less than 5% of words are Indonesian, likely foreign
    if ratio < 0.05 and len(words) > 6:
        # Double check with common English-only patterns
        eng_markers = {'the', 'is', 'are', 'was', 'were', 'have', 'has', 'had',
                       'this', 'that', 'with', 'for', 'you', 'your', 'from',
                       'they', 'their', 'what', 'when', 'where', 'how', 'who'}
        eng_count = sum(1 for w in words if w in eng_markers)
        if eng_count / len(words) > 0.15:
            return True  # Likely English

        # Check Arabic script
        arabic_pattern = re.compile(r'[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF]')
        if arabic_pattern.search(text):
            arabic_chars = len(arabic_pattern.findall(text))
            if arabic_chars > len(text) * 0.3:
                return True  # Likely Arabic

    return False


def is_relevant(row):
    """Check if a row is relevant to Purwakarta."""
    text = (row.get('text', '') + ' ' + row.get('clean_text', '')).lower()
    username = row.get('username', '').lower()
    source = row.get('source', '').lower()
    parent = row.get('parent_post', '').lower()

    # Relevant account
    if username in RELEVANT_ACCOUNTS:
        return True
    if any(f"@{acc}" in source for acc in RELEVANT_ACCOUNTS):
        return True

    # Relevant keyword in any field
    for kw in RELEVANT_KEYWORDS:
        if kw in text or kw in source or kw in parent:
            return True

    # Comments on relevant posts (parent_post contains relevant source)
    if parent:
        for kw in RELEVANT_KEYWORDS:
            if kw in parent:
                return True

    return False


def clean_data():
    if not os.path.exists(INPUT_FILE):
        print(f"⚠️ File tidak ditemukan: {INPUT_FILE}")
        print("   Jalankan instagram_scraper.py terlebih dahulu!")
        return

    print("🧹 Membersihkan data Instagram... (UPGRADED)\n")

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
    noise_removed = 0
    foreign_removed = 0
    clean_rows = []

    for r in rows:
        raw_text = r.get('text', '')

        # Clean the text
        ct = clean_text(raw_text)
        r['clean_text'] = ct

        if ct != raw_text:
            cleaned_count += 1

        # Remove noise comments
        if r.get('type') == 'comment' and is_noise_comment(raw_text, ct):
            noise_removed += 1
            continue

        # Remove foreign language comments
        if r.get('type') == 'comment' and is_foreign_language(ct):
            foreign_removed += 1
            continue

        clean_rows.append(r)

    print(f"   ✅ Teks dibersihkan: {cleaned_count} rows")
    print(f"   🗑️ Noise dihapus: {noise_removed} komentar")
    print(f"   🌐 Bahasa asing dihapus: {foreign_removed} komentar")

    # Step 2: Filter relevant
    print("\n🔍 Step 2: Filter data relevan Purwakarta...")
    relevant = [r for r in clean_rows if is_relevant(r)]
    removed = len(clean_rows) - len(relevant)

    print(f"   ✅ Data relevan: {len(relevant)}")
    print(f"   ❌ Tidak relevan: {removed}")

    # Step 3: Apply lexicon sentiment
    print("\n🏷️ Step 3: Labeling sentimen (lexicon UPGRADED)...")
    relabeled = 0
    for r in relevant:
        text = r.get('clean_text', '') or r.get('text', '')
        new_label = sentimen(text)
        old_label = r.get('label', '')
        if old_label != new_label:
            relabeled += 1
        r['label'] = new_label
    print(f"   🔄 Re-labeled: {relabeled} rows")

    # Step 4: Stats
    posts = [r for r in relevant if r.get('type') == 'post']
    comments = [r for r in relevant if r.get('type') == 'comment']
    pos = sum(1 for r in relevant if r.get('label') == 'Positif')
    neg = sum(1 for r in relevant if r.get('label') == 'Negatif')
    net = sum(1 for r in relevant if r.get('label') == 'Netral')
    total = pos + neg + net

    print(f"\n📈 Hasil Akhir:")
    print(f"   📸 Posts:    {len(posts)}")
    print(f"   💬 Comments: {len(comments)}")
    print(f"   ✅ Positif:  {pos} ({round(pos/total*100) if total > 0 else 0}%)")
    print(f"   ❌ Negatif:  {neg} ({round(neg/total*100) if total > 0 else 0}%)")
    print(f"   ➡️  Netral:   {net} ({round(net/total*100) if total > 0 else 0}%)")

    # Ensure fieldnames includes clean_text
    if 'clean_text' not in fieldnames:
        fieldnames = list(fieldnames) + ['clean_text']

    # Step 5: Save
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
