"""
Save Login — Simpan cookies Twitter untuk scraping otomatis
============================================================
Jalankan SEKALI untuk login dan simpan cookies.
Setelah itu scraper bisa jalan tanpa login manual.

Usage: python save_login.py
"""

import os
import json
from playwright.sync_api import sync_playwright

COOKIE_FILE = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'twitter_cookies.json')

def save_login():
    print("=" * 50)
    print("🔐 SmartIKP — Simpan Login Twitter")
    print("=" * 50)
    print("\n1. Browser akan terbuka")
    print("2. Login ke Twitter seperti biasa")
    print("3. Setelah masuk ke Home, kembali ke terminal")
    print("4. Tekan ENTER untuk simpan cookies\n")
    
    with sync_playwright() as p:
        browser = p.chromium.launch(headless=False)
        ctx = browser.new_context(
            viewport={'width': 1280, 'height': 900},
            user_agent='Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/125.0.0.0 Safari/537.36',
            locale='id-ID',
        )
        page = ctx.new_page()
        page.goto('https://x.com/login', wait_until='domcontentloaded')
        
        input("\n⏳ Sudah login? Tekan ENTER untuk simpan cookies... ")
        
        # Save cookies
        cookies = ctx.cookies()
        with open(COOKIE_FILE, 'w') as f:
            json.dump(cookies, f, indent=2)
        
        print(f"\n✅ {len(cookies)} cookies tersimpan ke: {COOKIE_FILE}")
        print("🎉 Sekarang scraper bisa jalan otomatis tanpa login!\n")
        
        browser.close()

if __name__ == '__main__':
    save_login()
