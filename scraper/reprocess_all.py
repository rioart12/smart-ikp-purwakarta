"""
Reprocess All Data — Run complete cleaning pipeline
====================================================
Re-runs all data cleaning scripts to update the public CSV files
with the upgraded lexicon and improved cleaning.
"""

import os
import sys
import time

# Fix Windows cp1252 encoding for emoji output
sys.stdout.reconfigure(encoding='utf-8', errors='replace')

# Add scraper directory to path
SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, SCRIPT_DIR)


def main():
    print("=" * 60)
    print("🔄 SmartIKP — REPROCESS ALL DATA")
    print("=" * 60)
    print()

    start = time.time()

    # Step 1: Clean Twitter data
    print("━" * 60)
    print("📘 [1/2] Processing Twitter Data")
    print("━" * 60)
    try:
        from clean_data import clean_data as clean_twitter
        clean_twitter()
    except FileNotFoundError as e:
        print(f"⚠️ Twitter data not found, skipping: {e}")
    except Exception as e:
        print(f"❌ Error processing Twitter: {e}")
    print()

    # Step 2: Clean Instagram data
    print("━" * 60)
    print("📸 [2/2] Processing Instagram Data")
    print("━" * 60)
    try:
        from clean_data_ig import clean_data as clean_instagram
        clean_instagram()
    except FileNotFoundError as e:
        print(f"⚠️ Instagram data not found, skipping: {e}")
    except Exception as e:
        print(f"❌ Error processing Instagram: {e}")
    print()

    elapsed = time.time() - start
    print("=" * 60)
    print(f"✅ SELESAI! Total waktu: {elapsed:.1f} detik")
    print("=" * 60)
    print()
    print("📁 File output:")
    print("   • public/data_twitter.csv")
    print("   • public/data_instagram.csv")
    print()
    print("🌐 Refresh dashboard untuk melihat data terbaru!")


if __name__ == '__main__':
    main()
