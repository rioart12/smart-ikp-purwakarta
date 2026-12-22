import csv

rows = list(csv.DictReader(open('../data_instagram_purwakarta_clean.csv', 'r', encoding='utf-8')))

netral = [r for r in rows if r.get('label')=='Netral' and r.get('type')=='comment']

with open('_netral_samples.txt', 'w', encoding='utf-8') as f:
    f.write(f'Total Netral comments: {len(netral)}\n\n')
    for r in netral[:60]:
        clean = (r.get('clean_text','') or r.get('text',''))[:100]
        f.write(f'{clean}\n')

print(f'Saved {min(60, len(netral))} samples to _netral_samples.txt')
