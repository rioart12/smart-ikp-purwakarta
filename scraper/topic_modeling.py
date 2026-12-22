"""
Topic Modeling for SmartIKP
===========================
Deteksi topik otomatis menggunakan LDA (Latent Dirichlet Allocation) dan TF-IDF
dari data media sosial Purwakarta.

Instalasi:
    pip install scikit-learn pandas numpy

Penggunaan:
    python topic_modeling.py --input data_twitter_purwakarta_clean.csv --n-topics 8
    python topic_modeling.py --input data_instagram_purwakarta_clean.csv --n-topics 5

Output:
    - Daftar topik dengan kata kunci masing-masing
    - Distribusi topik per dokumen
    - CSV dengan label topik untuk setiap teks
"""

import os
import sys
import re
import argparse
import logging
import pandas as pd
import numpy as np

logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(levelname)s - %(message)s')
logger = logging.getLogger(__name__)

# Indonesian stopwords (extended)
STOPWORDS_ID = set([
    'yang', 'di', 'dan', 'ini', 'itu', 'dengan', 'untuk', 'tidak', 'ada', 'pada',
    'ke', 'dari', 'adalah', 'juga', 'akan', 'atau', 'saya', 'sudah', 'bisa', 'lah',
    'nya', 'kita', 'aja', 'yg', 'ga', 'gak', 'ya', 'dong', 'sih', 'nih', 'deh',
    'kan', 'tuh', 'mah', 'banget', 'bgt', 'udah', 'udh', 'gue', 'gw', 'lu', 'lo',
    'aku', 'kamu', 'dia', 'mereka', 'kami', 'kalian', 'se', 'ber', 'ter', 'ke',
    'sangat', 'lebih', 'paling', 'lagi', 'masih', 'belum', 'baru', 'kalau', 'kalo',
    'kalau', 'jadi', 'sama', 'karena', 'tapi', 'namun', 'meski', 'walau', 'hanya',
    'saja', 'cuma', 'doang', 'kok', 'gimana', 'gimna', 'kenapa', 'knp', 'apa',
    'siapa', 'mana', 'kapan', 'bagaimana', 'begitu', 'gitu', 'banyak', 'semua',
    'setiap', 'tiap', 'antara', 'dalam', 'luar', 'atas', 'bawah', 'sini', 'sana',
    'situ', 'mau', 'harus', 'perlu', 'boleh', 'biar', 'supaya', 'agar', 'jangan',
    'jgn', 'dulu', 'nanti', 'kemarin', 'besok', 'sekarang', 'http', 'https', 'www',
    'com', 'co', 'id', 'the', 'and', 'of', 'to', 'in', 'is', 'it', 'for', 'this',
])


def clean_text(text):
    """Clean text for topic modeling."""
    text = str(text).lower()
    text = re.sub(r'https?://\S+', '', text)
    text = re.sub(r'@\w+', '', text)
    text = re.sub(r'#(\w+)', r'\1', text)
    text = re.sub(r'[^\w\s]', ' ', text)
    text = re.sub(r'\d+', '', text)
    text = re.sub(r'\s+', ' ', text).strip()

    words = [w for w in text.split() if w not in STOPWORDS_ID and len(w) > 2]
    return ' '.join(words)


def run_lda(texts, n_topics=8, n_top_words=10, max_features=2000):
    """Run LDA topic modeling."""
    from sklearn.feature_extraction.text import TfidfVectorizer, CountVectorizer
    from sklearn.decomposition import LatentDirichletAllocation

    logger.info(f"Running LDA with {n_topics} topics on {len(texts)} documents")

    # TF-IDF for feature selection
    tfidf = TfidfVectorizer(max_features=max_features, min_df=2, max_df=0.95)
    tfidf_matrix = tfidf.fit_transform(texts)

    # Count vectorizer for LDA
    count_vec = CountVectorizer(max_features=max_features, min_df=2, max_df=0.95)
    count_matrix = count_vec.fit_transform(texts)

    # LDA model
    lda = LatentDirichletAllocation(
        n_components=n_topics,
        random_state=42,
        max_iter=20,
        learning_method='online',
        n_jobs=-1,
    )
    lda.fit(count_matrix)

    # Extract topic words
    feature_names = count_vec.get_feature_names_out()
    topics = []

    for topic_idx, topic in enumerate(lda.components_):
        top_word_indices = topic.argsort()[:-n_top_words - 1:-1]
        top_words = [feature_names[i] for i in top_word_indices]
        top_weights = [round(topic[i], 2) for i in top_word_indices]

        topics.append({
            'topic_id': topic_idx,
            'words': top_words,
            'weights': top_weights,
            'label': f"Topik {topic_idx + 1}: {', '.join(top_words[:3])}",
        })

        logger.info(f"  Topic {topic_idx + 1}: {', '.join(top_words[:5])}")

    # Assign documents to topics
    doc_topics = lda.transform(count_matrix)
    dominant_topics = doc_topics.argmax(axis=1)
    topic_confidence = doc_topics.max(axis=1)

    return topics, dominant_topics, topic_confidence, lda, count_vec


def analyze_topics(input_path, n_topics=8, output_path=None):
    """Main topic analysis pipeline."""
    if not os.path.exists(input_path):
        logger.error(f"File not found: {input_path}")
        sys.exit(1)

    df = pd.read_csv(input_path)
    logger.info(f"Loaded {len(df)} rows from {input_path}")

    # Find text column
    text_col = None
    for col in ['clean_text', 'text', 'content', 'comment', 'caption']:
        if col in df.columns:
            text_col = col
            break

    if text_col is None:
        logger.error(f"Tidak ditemukan kolom teks. Kolom tersedia: {list(df.columns)}")
        sys.exit(1)

    # Clean texts
    cleaned = df[text_col].fillna('').apply(clean_text)
    valid_mask = cleaned.str.len() > 0
    valid_texts = cleaned[valid_mask].tolist()

    if len(valid_texts) < n_topics * 2:
        logger.warning(f"Data terlalu sedikit ({len(valid_texts)}). Kurangi jumlah topik.")
        n_topics = max(2, len(valid_texts) // 5)

    topics, dominant_topics, topic_confidence, lda, vec = run_lda(valid_texts, n_topics)

    # Map back to original DataFrame
    topic_labels = []
    topic_confs = []
    valid_idx = 0

    for v in valid_mask:
        if v and valid_idx < len(dominant_topics):
            tid = dominant_topics[valid_idx]
            topic_labels.append(topics[tid]['label'])
            topic_confs.append(round(float(topic_confidence[valid_idx]), 4))
            valid_idx += 1
        else:
            topic_labels.append('Tidak Terklasifikasi')
            topic_confs.append(0.0)

    df['topic'] = topic_labels
    df['topic_confidence'] = topic_confs

    # Print summary
    logger.info("\n" + "=" * 60)
    logger.info("TOPIC MODELING RESULTS")
    logger.info("=" * 60)

    for topic in topics:
        count = (df['topic'] == topic['label']).sum()
        logger.info(f"\n{topic['label']} ({count} dokumen)")
        for w, wt in zip(topic['words'][:5], topic['weights'][:5]):
            logger.info(f"  - {w} ({wt})")

    # Cross with sentiment if available
    if 'sentiment' in df.columns:
        logger.info("\n" + "=" * 60)
        logger.info("SENTIMENT PER TOPIC")
        logger.info("=" * 60)

        for topic in topics:
            mask = df['topic'] == topic['label']
            subset = df[mask]
            if len(subset) == 0:
                continue

            sent_dist = subset['sentiment'].value_counts()
            total = len(subset)
            pos = sent_dist.get('positif', 0)
            neg = sent_dist.get('negatif', 0)
            neu = sent_dist.get('netral', 0)
            logger.info(f"\n{topic['label']}:")
            logger.info(f"  Positif: {pos} ({pos/total*100:.0f}%) | Negatif: {neg} ({neg/total*100:.0f}%) | Netral: {neu} ({neu/total*100:.0f}%)")

    # Save output
    if output_path is None:
        base = os.path.splitext(input_path)[0]
        output_path = f"{base}_with_topics.csv"

    df.to_csv(output_path, index=False, encoding='utf-8')
    logger.info(f"\nResults saved to {output_path}")

    # Save topics summary
    topics_summary_path = output_path.replace('.csv', '_topics_summary.csv')
    topics_df = pd.DataFrame([
        {'topic_id': t['topic_id'], 'label': t['label'],
         'keywords': ', '.join(t['words']),
         'document_count': (df['topic'] == t['label']).sum()}
        for t in topics
    ])
    topics_df.to_csv(topics_summary_path, index=False, encoding='utf-8')
    logger.info(f"Topics summary saved to {topics_summary_path}")

    return df, topics


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description='Topic Modeling for SmartIKP')
    parser.add_argument('--input', '-i', required=True, help='Input CSV file path')
    parser.add_argument('--output', '-o', default=None, help='Output CSV file path')
    parser.add_argument('--n-topics', '-n', type=int, default=8, help='Number of topics (default: 8)')

    args = parser.parse_args()

    analyze_topics(args.input, args.n_topics, args.output)
