"""
Sentiment Lexicon Module — Analisis sentimen berbasis kamus (UPGRADED)
=====================================================================
Menggunakan file lexicon positive.tsv & negative.tsv
dengan bobot (weight) untuk analisis sentimen yang lebih akurat.

UPGRADE v2:
- Conflict resolution: kata yang ada di kedua file, ambil bobot yang lebih kuat
- Negation handling: "tidak bagus" → negatif, "gak enak" → negatif
- Expanded slang: 150+ kata informal Indonesia
- Sundanese lexicon: kata-kata Sunda umum di sosmed Purwakarta
- Contextual phrases: frasa pemerintahan/pelayanan publik
- Improved emoji detection

Digunakan oleh:
- twitter_scraper.py
- instagram_scraper.py
- clean_data.py
- clean_data_ig.py

Author: SmartIKP Team
"""

import os
import csv
import re

# Path ke file lexicon (di root project)
BASE_DIR = os.path.dirname(os.path.abspath(__file__))
PROJECT_DIR = os.path.dirname(BASE_DIR)
POSITIVE_FILE = os.path.join(PROJECT_DIR, 'positive.tsv')
NEGATIVE_FILE = os.path.join(PROJECT_DIR, 'negative.tsv')

# Cache lexicon di memory
_positive_lexicon = {}
_negative_lexicon = {}
_merged_lexicon = {}  # resolved lexicon (no conflicts)
_loaded = False


# === NEGATION WORDS ===
NEGATION_WORDS = {
    'tidak', 'tdk', 'tak', 'gak', 'ga', 'gk', 'nggak', 'ngga', 'ngg',
    'bukan', 'belum', 'blm', 'jangan', 'jgn', 'tanpa', 'tiada',
    'kurang', 'krg', 'kagak', 'kaga', 'kgk', 'engga', 'enggak',
    'teu',  # Sundanese negation
}

# === SLANG POSITIF — Expanded 150+ kata ===
SLANG_POSITIF = {
    # Umum
    'bagus': 3, 'keren': 3, 'mantap': 3, 'mantul': 3, 'gokil': 2, 'asik': 2,
    'seru': 2, 'hebat': 3, 'luar biasa': 4, 'amazing': 3, 'wow': 2, 'cakep': 2,
    'cantik': 2, 'indah': 3, 'love': 2, 'suka': 2, 'senang': 2, 'happy': 2,
    'best': 2, 'top': 2, 'joss': 3, 'josss': 3, 'oke': 1, 'ok': 1,
    'nice': 2, 'good': 2, 'great': 3, 'semangat': 3, 'sukses': 3,
    'recommended': 3, 'rekomendasi': 2, 'favorit': 2, 'favorite': 2,
    'enak': 2, 'lezat': 3, 'nyaman': 2, 'ramah': 2, 'bersih': 2,
    'aman': 2, 'sejuk': 2, 'adem': 2, 'damai': 2, 'tentram': 2,
    'maju': 2, 'berkembang': 2, 'bangga': 3, 'terbaik': 4, 'juara': 3,
    'salut': 3, 'apresiasi': 3, 'terima kasih': 3, 'makasih': 2, 'thanks': 2,
    'alhamdulillah': 3, 'masya allah': 3, 'masyaallah': 3, 'subhanallah': 3,
    'kekinian': 1, 'aesthetic': 2, 'estetik': 2, 'viral': 1,
    'worth it': 3, 'worthit': 3, 'affordable': 2,
    'lancar': 2, 'cepat': 1, 'efisien': 2, 'responsif': 2,
    'setuju': 1, 'benar': 1, 'betul': 1, 'sepakat': 1,

    # Elongated/typo versions
    'baguus': 2, 'kereen': 2, 'mantaap': 2, 'woww': 2, 'lucuu': 2,
    'kerenn': 2, 'seruuu': 2, 'besttt': 2, 'gokilll': 2,
    'baguuus': 2, 'kereeen': 2, 'kereeeen': 2, 'mantaaap': 2,

    # Pujian & dukungan
    'kerja nyata': 4, 'kerja bagus': 4, 'lanjutkan': 2, 'teruskan': 2,
    'istimewa': 3, 'luar biasa': 4, 'super': 2, 'fantastis': 3,
    'menginspirasi': 3, 'inspirasi': 3, 'inspiratif': 3, 'motivasi': 2,
    'membanggakan': 4, 'patut dicontoh': 3, 'teladan': 3,
    'professional': 2, 'profesional': 2, 'kompeten': 2, 'cerdas': 2,
    'bravo': 3, 'excellent': 3, 'perfect': 3, 'sempurna': 3,
    'lanjut terus': 2, 'gas terus': 2, 'semoga sukses': 3,

    # Religius positif
    'bismillah': 2, 'insyaallah': 2, 'barakallah': 3, 'jazakallah': 3,
    'mashaallah': 3, 'tabarakallah': 3, 'aamiin': 2, 'amiin': 2, 'amin': 2,
    'sehat selalu': 3, 'sehat slalu': 3, 'sehat terus': 3,
    'semoga sehat': 3, 'panjang umur': 2,

    # Wisata/tempat positif
    'pemandangan': 2, 'scenic': 2, 'view': 1, 'spot': 1,
    'wisata': 1, 'destinasi': 1, 'healing': 2, 'refreshing': 2,
    'piknik': 1, 'liburan': 1, 'jalan jalan': 1,

    # Pemerintahan positif (konteks Purwakarta)
    'gotong royong': 4, 'pembangunan': 2, 'pelayanan': 2,
    'ketahanan pangan': 3, 'sambang warga': 3, 'bakti sosial': 3,
    'pengamanan': 2, 'ketertiban': 2, 'keamanan': 2,
    'transparansi': 3, 'akuntabel': 3, 'inovatif': 3,
    'musyawarah': 2, 'silaturahmi': 2, 'sosialisasi': 1,
    'pelatihan': 2, 'edukasi': 2, 'pendidikan': 2,
    'bupati aing': 2, 'pemimpin hebat': 4, 'pemimpin baik': 3,

    # Gaul sosmed
    'gas': 1, 'gass': 1, 'gasss': 1, 'cuss': 1, 'cusss': 1,
    'sat set': 2, 'auto': 1, 'bisa banget': 2, 'banget': 1,
    'pol': 1, 'parah bagus': 3, 'gila bagus': 3, 'gila keren': 3,
    'anjay keren': 2, 'buset keren': 2,
    'mantappu': 3, 'mantapp': 3, 'jempol': 2,
    'nais': 2, 'naisu': 2, 'kece': 2, 'kece badai': 3,
    'pewe': 2, 'cozy': 2, 'vibes': 1, 'aesthetic': 2,

    # Emosional positif
    'terharu': 2, 'bangga': 3, 'bahagia': 3, 'gembira': 3,
    'bersyukur': 3, 'beruntung': 2, 'puas': 2, 'lega': 2,
    'kagum': 2, 'takjub': 2, 'wow': 2, 'gila sih': 2,
}

# === SLANG NEGATIF — Expanded 150+ kata ===
SLANG_NEGATIF = {
    # Umum
    'jelek': -2, 'buruk': -2, 'parah': -2, 'ancur': -3, 'hancur': -3,
    'rusak': -2, 'kotor': -2, 'jorok': -2, 'bau': -1, 'sampah': -3,
    'bodoh': -2, 'tolol': -3, 'goblok': -3, 'bego': -2, 'idiot': -3,
    'malas': -2, 'males': -2, 'capek': -1, 'cape': -1, 'bosan': -1,
    'bosen': -1, 'kecewa': -3, 'kesal': -2, 'marah': -2, 'emosi': -2,
    'sedih': -2, 'menyedihkan': -3, 'miris': -3, 'prihatin': -2,
    'gagal': -2, 'jatuh': -1, 'turun': -1, 'menurun': -2, 'anjlok': -3,
    'lambat': -1, 'lama': -1, 'macet': -2, 'stuck': -1,
    'mahal': -1, 'overpriced': -2, 'kemahalan': -2,
    'bohong': -3, 'tipu': -3, 'nipu': -3, 'penipuan': -4, 'scam': -3,
    'korupsi': -4, 'koruptor': -4, 'curang': -3,
    'bahaya': -2, 'berbahaya': -3, 'ngeri': -2, 'horor': -2,
    'worst': -3, 'bad': -2, 'terrible': -3, 'awful': -3,
    'hate': -3, 'benci': -3, 'muak': -3, 'jijik': -3,
    'zonk': -2, 'kampret': -2,
    'bullshit': -3, 'nonsense': -2, 'omong kosong': -3,
    'tidak layak': -3, 'gak worth': -2, 'mengecewakan': -4,
    'kumuh': -2, 'berantakan': -2, 'amburadul': -2,
    'banjir': -1, 'longsor': -2, 'kebakaran': -2,

    # Elongated
    'jelekk': -2, 'paraaah': -2, 'rusakk': -2,
    'parahh': -2, 'parahhh': -2, 'ancurr': -3,

    # Kasar/vulgar
    'anjir': -1, 'anjay': -1, 'anjing': -2, 'bangsat': -3,
    'brengsek': -3, 'sialan': -2, 'sial': -1, 'tai': -2,
    'gelo': -2, 'edan': -2, 'gila': -1, 'sinting': -2,
    'bacot': -2, 'bego': -2, 'bloon': -2, 'dungu': -2,
    'cuk': -1, 'jancuk': -3, 'asu': -2, 'kontol': -3,

    # Keluhan pemerintah
    'korup': -3, 'pungli': -3, 'pungutan liar': -4,
    'tidak transparan': -3, 'tidak adil': -3, 'diskriminasi': -3,
    'kolusi': -4, 'nepotisme': -4, 'kkn': -4,
    'pencitraan': -2, 'janji palsu': -3, 'janji manis': -2,
    'rakyat sengsara': -4, 'rakyat susah': -3,
    'pelayanan buruk': -4, 'pelayanan lambat': -3,
    'formalitas doang': -2, 'pormalitas doang': -2,

    # Bencana & masalah
    'musibah': -2, 'bencana': -2, 'kecelakaan': -2,
    'korban': -2, 'tewas': -3, 'meninggal': -2, 'mati': -2,
    'luka': -2, 'cedera': -2, 'sakit': -2,

    # Kriminal
    'pencurian': -3, 'perampokan': -3, 'pembunuhan': -4,
    'tawuran': -3, 'perang sarung': -2, 'pengeroyokan': -3,
    'kekerasan': -3, 'pelecehan': -4, 'diciduk': -1,

    # Sosmed negatif
    'gak guna': -2, 'ga guna': -2, 'useless': -2,
    'cringe': -2, 'norak': -2, 'kampungan': -2,
    'hoax': -3, 'hoaks': -3, 'berita bohong': -3,
    'clickbait': -2, 'spam': -2,

    # Emosional negatif
    'kecewa berat': -4, 'sangat kecewa': -4,
    'menyesal': -2, 'nyesel': -2, 'sia sia': -2,
    'frustrasi': -3, 'putus asa': -3, 'hopeless': -3,
    'duka': -2, 'berduka': -2, 'belasungkawa': -1,
    'turut berduka': -1, 'berduka cita': -2,
    'innalillahi': -1,

    # Sarkas/Sinis
    'hebat ya': -1, 'luar biasa ya': -1,
    'pinter banget': -1, 'keren deh': -1,
}

# === SUNDANESE LEXICON ===
SUNDANESE_POSITIF = {
    'alus': 3, 'hade': 3, 'sae': 3, 'nuhun': 3, 'hatur nuhun': 4,
    'geulis': 2, 'kasep': 2, 'bageur': 3, 'someah': 3,
    'tiasa': 1, 'mangga': 2, 'wilujeng': 3, 'damang': 2,
    'raos': 3, 'rame': 1, 'resep': 3, 'senang': 2,
    'sampurasun': 2, 'meuni alus': 4, 'euy': 1,
    'mantap euy': 3, 'keren euy': 3, 'alus euy': 3,
    'leres': 2, 'bener pisan': 3, 'pisan': 1,
    'rampes': 2, 'sukur': 2, 'kahartos': 1,
    'urang': 1, 'wargi': 2, 'dulur': 2,
    'sugan': 1, 'mangga': 2,
}

SUNDANESE_NEGATIF = {
    'goreng': -2, 'awon': -2, 'teu sae': -3, 'teu hade': -3,
    'hese': -2, 'sesah': -2, 'susah': -2,
    'nyeri': -2, 'udur': -2, 'gering': -2,
    'kesel': -2, 'ambek': -2, 'bete': -2,
    'teu damang': -2, 'kumaha ieu': -1, 'naon ieu': -1,
    'rugi': -2, 'cilaka': -3, 'bahaya': -2,
    'era': -2, 'isin': -2, 'wirang': -2,
    'hariwang': -2, 'salempang': -2, 'sieun': -2,
    'bingung': -1, 'lieur': -2, 'pusing': -2,
}

# === CONTEXTUAL PURWAKARTA POSITIVE PHRASES ===
CONTEXT_POSITIF = {
    'gotong royong bersama warga': 5,
    'sambang ke warga': 3,
    'sambang warga': 3,
    'pelayanan publik': 2,
    'ketahanan pangan': 3,
    'menciptakan keamanan': 3,
    'keamanan dan ketertiban': 3,
    'bakti sosial': 3,
    'pengaturan arus lalu lintas': 2,
    'apel pagi': 1,
    'perkuat keamanan': 3,
    'ramadhan berkah': 3,
    'membuka lowongan': 2,
    'lowongan kerja': 2,
    'purwakarta istimewa': 3,
    'purwakarta hebat': 3,
    'purwakarta maju': 3,
    'membangun purwakarta': 3,
    'wisata purwakarta': 2,
    'explore purwakarta': 2,
    'sate maranggi': 2,
    'situ buleud': 2,
    'jadikan contoh': 3,
    'patut ditiru': 3,
}


def _load_lexicon():
    """Load lexicon dari file TSV ke dictionary dengan conflict resolution"""
    global _positive_lexicon, _negative_lexicon, _merged_lexicon, _loaded
    if _loaded:
        return

    # Load positive words
    if os.path.exists(POSITIVE_FILE):
        with open(POSITIVE_FILE, 'r', encoding='utf-8') as f:
            reader = csv.reader(f, delimiter='\t')
            next(reader, None)  # Skip header
            for row in reader:
                if len(row) >= 2:
                    word = row[0].strip().lower()
                    try:
                        weight = int(row[1].strip())
                    except ValueError:
                        weight = 1
                    if word:
                        _positive_lexicon[word] = weight
        print(f"   📗 Lexicon positif: {len(_positive_lexicon)} kata")
    else:
        print(f"   ⚠️ File tidak ditemukan: {POSITIVE_FILE}")

    # Load negative words
    if os.path.exists(NEGATIVE_FILE):
        with open(NEGATIVE_FILE, 'r', encoding='utf-8') as f:
            reader = csv.reader(f, delimiter='\t')
            next(reader, None)  # Skip header
            for row in reader:
                if len(row) >= 2:
                    word = row[0].strip().lower()
                    try:
                        weight = int(row[1].strip())
                    except ValueError:
                        weight = -1
                    if word:
                        _negative_lexicon[word] = weight
        print(f"   📕 Lexicon negatif: {len(_negative_lexicon)} kata")
    else:
        print(f"   ⚠️ File tidak ditemukan: {NEGATIVE_FILE}")

    # === CONFLICT RESOLUTION ===
    # Merge lexicons: if a word is in BOTH, keep the one with higher absolute weight
    all_words = set(list(_positive_lexicon.keys()) + list(_negative_lexicon.keys()))
    conflicts = 0
    for word in all_words:
        pos_w = _positive_lexicon.get(word, 0)
        neg_w = _negative_lexicon.get(word, 0)

        if pos_w > 0 and neg_w < 0:
            # Conflict! Word in both files
            conflicts += 1
            if abs(pos_w) >= abs(neg_w):
                _merged_lexicon[word] = pos_w  # Positive wins
            else:
                _merged_lexicon[word] = neg_w  # Negative wins
        elif pos_w > 0:
            _merged_lexicon[word] = pos_w
        elif neg_w < 0:
            _merged_lexicon[word] = neg_w
        # else: both zero or only one side, skip

    print(f"   🔄 Konflik diselesaikan: {conflicts} kata (resolved by stronger weight)")
    print(f"   📊 Merged lexicon: {len(_merged_lexicon)} kata unik")

    _loaded = True


def _normalize_text(text):
    """Normalize common abbreviations and slang spelling"""
    if not text:
        return ''
    t = text.lower().strip()

    # Common abbreviations
    replacements = {
        r'\bbgt\b': 'banget',
        r'\bgk\b': 'gak',
        r'\bgpp\b': 'gak apa apa',
        r'\byg\b': 'yang',
        r'\bdg\b': 'dengan',
        r'\bdgn\b': 'dengan',
        r'\btdk\b': 'tidak',
        r'\btdak\b': 'tidak',
        r'\bblm\b': 'belum',
        r'\bjgn\b': 'jangan',
        r'\bjg\b': 'juga',
        r'\bsdh\b': 'sudah',
        r'\budh\b': 'udah',
        r'\bsgt\b': 'sangat',
        r'\bsll\b': 'selalu',
        r'\bsllu\b': 'selalu',
        r'\bsmg\b': 'semoga',
        r'\bsmga\b': 'semoga',
        r'\bmksh\b': 'makasih',
        r'\btrmksh\b': 'terima kasih',
        r'\bkrg\b': 'kurang',
        r'\btlg\b': 'tolong',
        r'\bklo\b': 'kalau',
        r'\bkl\b': 'kalau',
        r'\bbkn\b': 'bukan',
        r'\bhrg\b': 'harga',
        r'\bslmt\b': 'selamat',
    }

    for pattern, replacement in replacements.items():
        t = re.sub(pattern, replacement, t)

    # Normalize repeated chars (e.g., baguuuus → bagus, kereeeen → keren)
    t = re.sub(r'(.)\1{2,}', r'\1\1', t)

    return t


def sentimen(text):
    """
    Analisis sentimen berdasarkan lexicon + fallback kata informal.
    UPGRADED: conflict resolution, negation, Sundanese, context phrases.

    Returns: 'Positif', 'Negatif', atau 'Netral'
    """
    _load_lexicon()

    if not text:
        return 'Netral'

    raw = text  # Keep original for emoji detection
    t = _normalize_text(text)
    total_score = 0
    pos_count = 0
    neg_count = 0
    words = t.split()

    if len(words) == 0:
        return 'Netral'

    # === Step 0: Check contextual Purwakarta phrases (highest priority) ===
    for phrase, score in CONTEXT_POSITIF.items():
        if phrase in t:
            total_score += score
            pos_count += 1

    # === Step 1: Check multi-word phrases (3-word, 2-word) ===
    checked_phrases = set()

    # Check 3-word phrases
    for i in range(len(words) - 2):
        phrase = f"{words[i]} {words[i+1]} {words[i+2]}"
        _check_phrase(phrase, checked_phrases, _merged_lexicon,
                      SLANG_POSITIF, SLANG_NEGATIF,
                      SUNDANESE_POSITIF, SUNDANESE_NEGATIF,
                      lambda s: _update_score(s))

    # Check 2-word phrases
    for i in range(len(words) - 1):
        phrase = f"{words[i]} {words[i+1]}"
        if phrase in checked_phrases:
            continue
        _check_phrase(phrase, checked_phrases, _merged_lexicon,
                      SLANG_POSITIF, SLANG_NEGATIF,
                      SUNDANESE_POSITIF, SUNDANESE_NEGATIF,
                      lambda s: _update_score(s))

    # Collect scores from phrases
    phrase_scores = []
    for phrase in checked_phrases:
        score = 0
        if phrase in _merged_lexicon:
            score = _merged_lexicon[phrase]
        elif phrase in SLANG_POSITIF:
            score = SLANG_POSITIF[phrase]
        elif phrase in SLANG_NEGATIF:
            score = SLANG_NEGATIF[phrase]
        elif phrase in SUNDANESE_POSITIF:
            score = SUNDANESE_POSITIF[phrase]
        elif phrase in SUNDANESE_NEGATIF:
            score = SUNDANESE_NEGATIF[phrase]
        elif phrase in CONTEXT_POSITIF:
            score = CONTEXT_POSITIF[phrase]
        if score > 0:
            pos_count += 1
        elif score < 0:
            neg_count += 1
        total_score += score

    # === Step 2: Check single words with negation handling ===
    for idx, word in enumerate(words):
        # Skip if already part of a matched phrase
        skip = False
        for phrase in checked_phrases:
            if word in phrase.split():
                skip = True
                break
        if skip:
            continue

        # Clean word
        w = word.strip('.,!?;:\'"()[]{}#@')
        if not w or len(w) < 2:
            continue

        # Skip negation words themselves
        if w in NEGATION_WORDS:
            continue

        # Calculate word score
        word_score = 0
        found = False

        # Check merged lexicon first
        if w in _merged_lexicon:
            word_score = _merged_lexicon[w]
            found = True

        # Fallback: check slang
        if not found:
            if w in SLANG_POSITIF:
                word_score = SLANG_POSITIF[w]
                found = True
            elif w in SLANG_NEGATIF:
                word_score = SLANG_NEGATIF[w]
                found = True

        # Fallback: check Sundanese
        if not found:
            if w in SUNDANESE_POSITIF:
                word_score = SUNDANESE_POSITIF[w]
                found = True
            elif w in SUNDANESE_NEGATIF:
                word_score = SUNDANESE_NEGATIF[w]
                found = True

        if not found:
            continue

        # === NEGATION HANDLING ===
        # Check if previous word(s) are negation
        is_negated = False
        if idx >= 1:
            prev = words[idx - 1].strip('.,!?;:\'"()[]{}#@')
            if prev in NEGATION_WORDS:
                is_negated = True
        if idx >= 2 and not is_negated:
            prev2 = words[idx - 2].strip('.,!?;:\'"()[]{}#@')
            mid = words[idx - 1].strip('.,!?;:\'"()[]{}#@')
            # Handle "tidak terlalu" + adj, "gak begitu" + adj
            if prev2 in NEGATION_WORDS and mid in ('terlalu', 'begitu', 'terlalu', 'sebegitu', 'sangat', 'amat'):
                is_negated = True

        if is_negated:
            word_score = -word_score  # Flip the sentiment

        if word_score > 0:
            pos_count += 1
        elif word_score < 0:
            neg_count += 1

        total_score += word_score

    # === Step 3: Emoji-based sentiment detection ===
    pos_emojis = ['❤', '😍', '🥰', '😊', '🔥', '👍', '💪', '👏', '🙏', '✨', '💕',
                  '🤩', '😎', '💯', '✅', '🎉', '🎊', '😁', '😄', '🥳', '💖', '⭐',
                  '🫶', '💐', '🌹', '💝', '💗', '💓', '🤗', '👌', '🏆', '🥇',
                  '😘', '😻', '💙', '💚', '🧡', '💛', '🤍', '🤎', '🖤',
                  '🙌', '🫡', '🫰', '☺', '😇', '🌟', '💫', '🌺', '🍃']
    neg_emojis = ['😢', '😭', '😡', '🤬', '💔', '😤', '👎', '😩', '😠', '🤢', '🤮',
                  '😒', '😞', '😣', '😫', '❌', '⚠️', '😪', '😥', '🥺', '😔',
                  '💀', '☠', '🤡', '🖕', '😰', '😨', '🤕', '😿', '😾',
                  '🙄', '😑', '😐', '🫠', '🫣']

    emoji_score = 0
    for e in pos_emojis:
        count = raw.count(e)
        if count > 0:
            emoji_score += count
            pos_count += count
    for e in neg_emojis:
        count = raw.count(e)
        if count > 0:
            emoji_score -= count
            neg_count += count

    total_score += emoji_score

    # === Step 4: Determine sentiment ===
    if total_score > 0:
        return 'Positif'
    elif total_score < 0:
        return 'Negatif'
    else:
        # If we found some words but they cancelled out, still Netral
        # If text is very short and no words matched, Netral
        return 'Netral'


def _check_phrase(phrase, checked_phrases, merged, slang_pos, slang_neg, sunda_pos, sunda_neg, callback):
    """Check if phrase exists in any lexicon"""
    if phrase in merged or phrase in slang_pos or phrase in slang_neg or \
       phrase in sunda_pos or phrase in sunda_neg or phrase in CONTEXT_POSITIF:
        checked_phrases.add(phrase)


def _update_score(score):
    """Helper for score updates"""
    return score


def sentimen_score(text):
    """
    Return skor sentimen numerik.
    Berguna untuk sorting / ranking.
    """
    _load_lexicon()

    if not text:
        return 0

    t = _normalize_text(text)
    total_score = 0
    words = t.split()

    # Check contextual phrases
    for phrase, score in CONTEXT_POSITIF.items():
        if phrase in t:
            total_score += score

    # Check single words with merged lexicon
    for idx, word in enumerate(words):
        w = word.strip('.,!?;:\'"()[]{}#@')
        if not w or len(w) < 2:
            continue

        if w in NEGATION_WORDS:
            continue

        word_score = 0
        if w in _merged_lexicon:
            word_score = _merged_lexicon[w]
        elif w in SLANG_POSITIF:
            word_score = SLANG_POSITIF[w]
        elif w in SLANG_NEGATIF:
            word_score = SLANG_NEGATIF[w]
        elif w in SUNDANESE_POSITIF:
            word_score = SUNDANESE_POSITIF[w]
        elif w in SUNDANESE_NEGATIF:
            word_score = SUNDANESE_NEGATIF[w]

        # Negation check
        if idx >= 1:
            prev = words[idx - 1].strip('.,!?;:\'"()[]{}#@')
            if prev in NEGATION_WORDS:
                word_score = -word_score

        total_score += word_score

    # Also check 2-word phrases
    for i in range(len(words) - 1):
        phrase = f"{words[i]} {words[i+1]}"
        if phrase in _merged_lexicon:
            total_score += _merged_lexicon[phrase]
        elif phrase in SLANG_POSITIF:
            total_score += SLANG_POSITIF[phrase]
        elif phrase in SLANG_NEGATIF:
            total_score += SLANG_NEGATIF[phrase]

    return total_score


# Preload saat import (opsional, bisa di-comment kalau mau lazy load)
# _load_lexicon()
