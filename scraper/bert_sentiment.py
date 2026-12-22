"""
BERT-based Sentiment Analysis for SmartIKP
==========================================
Menggunakan IndoBERT (indobenchmark/indobert-base-p1) untuk analisis sentimen
teks bahasa Indonesia dari media sosial Purwakarta.

Instalasi:
    pip install transformers torch pandas

Penggunaan:
    python bert_sentiment.py --input data_twitter_purwakarta_clean.csv --output data_twitter_bert.csv
    python bert_sentiment.py --input data_instagram_purwakarta_clean.csv --output data_instagram_bert.csv

Catatan:
    - Membutuhkan GPU untuk performa optimal (CPU juga bisa tapi lambat)
    - Model akan di-download otomatis (~400MB) saat pertama kali dijalankan
    - Untuk fine-tuning, siapkan dataset berlabel minimal 500 sampel
"""

import os
import sys
import argparse
import logging
import pandas as pd

logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(levelname)s - %(message)s')
logger = logging.getLogger(__name__)

# Model configuration
MODEL_NAME = "mdhugol/indonesia-bert-sentiment-classification"
FALLBACK_MODEL = "indobenchmark/indobert-base-p1"
MAX_LENGTH = 128
BATCH_SIZE = 16
LABEL_MAP = {0: 'positif', 1: 'netral', 2: 'negatif'}


def load_model(model_name=MODEL_NAME):
    """Load pre-trained IndoBERT sentiment model."""
    try:
        from transformers import AutoTokenizer, AutoModelForSequenceClassification
        import torch
    except ImportError:
        logger.error("transformers dan torch belum terinstall. Jalankan: pip install transformers torch")
        sys.exit(1)

    logger.info(f"Loading model: {model_name}")
    tokenizer = AutoTokenizer.from_pretrained(model_name)
    model = AutoModelForSequenceClassification.from_pretrained(model_name)

    device = torch.device('cuda' if torch.cuda.is_available() else 'cpu')
    model.to(device)
    model.eval()

    logger.info(f"Model loaded on {device}")
    return tokenizer, model, device


def predict_batch(texts, tokenizer, model, device):
    """Predict sentiment for a batch of texts."""
    import torch

    inputs = tokenizer(
        texts, padding=True, truncation=True, max_length=MAX_LENGTH,
        return_tensors='pt'
    ).to(device)

    with torch.no_grad():
        outputs = model(**inputs)
        probs = torch.nn.functional.softmax(outputs.logits, dim=-1)
        predictions = torch.argmax(probs, dim=-1)
        confidence = torch.max(probs, dim=-1).values

    return predictions.cpu().numpy(), confidence.cpu().numpy(), probs.cpu().numpy()


def analyze_sentiment(input_path, output_path, model_name=MODEL_NAME, batch_size=BATCH_SIZE):
    """Run BERT sentiment analysis on CSV data."""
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

    logger.info(f"Using text column: {text_col}")

    # Clean & filter
    texts = df[text_col].fillna('').astype(str).tolist()
    valid_mask = [len(t.strip()) > 0 for t in texts]

    tokenizer, model, device = load_model(model_name)

    results = []
    valid_texts = [t for t, v in zip(texts, valid_mask) if v]

    logger.info(f"Processing {len(valid_texts)} texts in batches of {batch_size}")

    for i in range(0, len(valid_texts), batch_size):
        batch = valid_texts[i:i + batch_size]
        preds, confs, probs = predict_batch(batch, tokenizer, model, device)

        for j, (pred, conf, prob) in enumerate(zip(preds, confs, probs)):
            results.append({
                'bert_label': LABEL_MAP.get(int(pred), 'netral'),
                'bert_confidence': round(float(conf), 4),
                'bert_prob_positif': round(float(prob[0]), 4),
                'bert_prob_netral': round(float(prob[1]), 4),
                'bert_prob_negatif': round(float(prob[2]), 4),
            })

        if (i // batch_size) % 10 == 0:
            logger.info(f"Progress: {min(i + batch_size, len(valid_texts))}/{len(valid_texts)}")

    # Map results back to original DataFrame
    result_idx = 0
    bert_labels = []
    bert_confs = []

    for v in valid_mask:
        if v and result_idx < len(results):
            bert_labels.append(results[result_idx]['bert_label'])
            bert_confs.append(results[result_idx]['bert_confidence'])
            result_idx += 1
        else:
            bert_labels.append('netral')
            bert_confs.append(0.0)

    df['bert_sentiment'] = bert_labels
    df['bert_confidence'] = bert_confs

    # Compare with lexicon if available
    if 'sentiment' in df.columns:
        match = (df['sentiment'] == df['bert_sentiment']).sum()
        total = len(df)
        logger.info(f"Agreement with lexicon: {match}/{total} ({match/total*100:.1f}%)")

    df.to_csv(output_path, index=False, encoding='utf-8')
    logger.info(f"Results saved to {output_path}")

    # Print summary
    dist = df['bert_sentiment'].value_counts()
    logger.info(f"Distribution: {dict(dist)}")

    return df


def compare_methods(df):
    """Compare lexicon vs BERT sentiment if both exist."""
    if 'sentiment' not in df.columns or 'bert_sentiment' not in df.columns:
        return

    from collections import Counter
    agree = (df['sentiment'] == df['bert_sentiment']).sum()
    total = len(df)

    logger.info("=" * 50)
    logger.info("LEXICON vs BERT COMPARISON")
    logger.info("=" * 50)
    logger.info(f"Total data: {total}")
    logger.info(f"Agreement: {agree} ({agree/total*100:.1f}%)")
    logger.info(f"Disagreement: {total - agree} ({(total-agree)/total*100:.1f}%)")

    # Per-class breakdown
    for label in ['positif', 'negatif', 'netral']:
        lex_count = (df['sentiment'] == label).sum()
        bert_count = (df['bert_sentiment'] == label).sum()
        logger.info(f"  {label}: Lexicon={lex_count}, BERT={bert_count}")


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description='BERT Sentiment Analysis for SmartIKP')
    parser.add_argument('--input', '-i', required=True, help='Input CSV file path')
    parser.add_argument('--output', '-o', required=True, help='Output CSV file path')
    parser.add_argument('--model', '-m', default=MODEL_NAME, help=f'Model name (default: {MODEL_NAME})')
    parser.add_argument('--batch-size', '-b', type=int, default=BATCH_SIZE, help=f'Batch size (default: {BATCH_SIZE})')

    args = parser.parse_args()

    df = analyze_sentiment(args.input, args.output, args.model, args.batch_size)
    compare_methods(df)
