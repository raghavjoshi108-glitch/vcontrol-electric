# V-CONTROL ELECTRIC

Official Progressive Web App (PWA) & Android TWA web shell for **V-CONTROL ELECTRIC** (Nakshatra Marketing, Kalaburagi, Karnataka, India).

- **Live App:** https://app.vcontrol.in
- **Main Website:** https://vcontrol.in
- **Android Package:** `in.vcontrol.electric`
- **Privacy Policy:** https://app.vcontrol.in/privacy.html
- **Digital Asset Links:** https://app.vcontrol.in/.well-known/assetlinks.json

## What's Inside

- [index.html](index.html) — Single-file PWA (Public Service & Videos, Dealer Portal, Sales/Field Visits & TA/DA, Service Desk, Accounts, Director Dashboard, WhatsApp Cloud API Inbox)
- [sw.js](sw.js) — Service worker (network-first for HTML, cache-first for static assets, bypasses Supabase API)
- [manifest.webmanifest](manifest.webmanifest) — PWA manifest (`#F7F3EB` theme, standalone display, shortcuts, 192/512/maskable icons)
- [privacy.html](privacy.html) — Privacy Policy & Data Deletion contact page
- [.well-known/assetlinks.json](.well-known/assetlinks.json) — Android Trusted Web Activity verification
- [CNAME](CNAME) — GitHub Pages custom domain (`app.vcontrol.in`)
- [.nojekyll](.nojekyll) — Ensures `.well-known/` is served by GitHub Pages
- `icons/` — App icons (`icon-192.png`, `icon-512.png`, `icon-maskable-512.png`, `logo-header.png`)

## Local Preview

```bash
python3 -m http.server 8080
# Open http://localhost:8080
```

## Launch & Operations Guides

- [docs/WHATSAPP_SETUP.md](docs/WHATSAPP_SETUP.md) — Complete Meta WhatsApp Cloud API + Supabase Edge Functions checklist
- [docs/PLAY_STORE_SETUP.md](docs/PLAY_STORE_SETUP.md) — Complete Google Play Store TWA (`in.vcontrol.electric`) publishing & Data Safety guide
- [docs/SUPABASE_SECURITY_TODO.md](docs/SUPABASE_SECURITY_TODO.md) — Hardening `vcontrol_state`, `whatsapp_messages`, RLS, Storage, and `daily-voices`
