import csv
import importlib
import sentiment_lexicon
importlib.reload(sentiment_lexicon)
from sentiment_lexicon import sentimen

# Re-label Instagram
ig = list(csv.DictReader(open('../data_instagram_purwakarta_clean.csv', 'r', encoding='utf-8')))

counts = {'Positif': 0, 'Negatif': 0, 'Netral': 0}
for r in ig:
    text = r.get('clean_text', '') or r.get('text', '')
    label = sentimen(text)
    counts[label] = counts.get(label, 0) + 1

total = sum(counts.values()) or 1
print(f'Instagram ({len(ig)} rows):')
print(f'  Positif: {counts["Positif"]} ({round(counts["Positif"]/total*100)}%)')
print(f'  Negatif: {counts["Negatif"]} ({round(counts["Negatif"]/total*100)}%)')
print(f'  Netral:  {counts["Netral"]} ({round(counts["Netral"]/total*100)}%)')

# Re-label Twitter
try:
    tw = list(csv.DictReader(open('../data_twitter.csv', 'r', encoding='utf-8')))
    tw_counts = {'Positif': 0, 'Negatif': 0, 'Netral': 0}
    for r in tw:
        text = r.get('clean_text', '') or r.get('text', '')
        label = sentimen(text)
        tw_counts[label] = tw_counts.get(label, 0) + 1
    tw_total = sum(tw_counts.values()) or 1
    print(f'\nTwitter ({len(tw)} rows):')
    print(f'  Positif: {tw_counts["Positif"]} ({round(tw_counts["Positif"]/tw_total*100)}%)')
    print(f'  Negatif: {tw_counts["Negatif"]} ({round(tw_counts["Negatif"]/tw_total*100)}%)')
    print(f'  Netral:  {tw_counts["Netral"]} ({round(tw_counts["Netral"]/tw_total*100)}%)')
except Exception as e:
    print(f'Twitter error: {e}')
