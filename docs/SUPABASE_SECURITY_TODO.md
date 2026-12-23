# Supabase Security & Reliability Checklist

This document tracks the backend hardening items identified during the December 2026 repository audit. **Do not remove fallback PINs/state from `index.html` until Supabase Auth + RLS is live**, otherwise existing users may be locked out.

## 1. Lock Down Public Table Access (P0 — High Priority)
Currently, both `public.vcontrol_state` and `public.whatsapp_messages` return HTTP 200 when queried with only the public `apikey` (`sb_publishable_...`), and `index.html` lives in a **public** GitHub repository.

Recommended migration path:
1. Enable **Supabase Auth** (email/password or phone OTP) for Director, Accounts, Sales, Service, and Dealers.
2. Replace client-side `attemptPinLogin()` plaintext comparison with `supabase.auth.signInWithPassword(...)` or an Edge Function that issues a signed session.
3. Add a `profiles` table mapping `auth.uid()` → `(role, dealer_id, active)`.
4. Enable **Row-Level Security (RLS)** on every table:
   - `public.vcontrol_state`: restrict `SELECT` / `UPDATE` to authenticated roles (or split into normalized tables below).
   - `public.whatsapp_messages`: restrict `SELECT` / `INSERT` / `UPDATE` to `owner` and `accounts` roles only (Edge Function webhook writes using `service_role`).
5. Rotate the hardcoded Director/Accounts/Sales/Dealer PINs once Auth is live.

## 2. Check `whatsapp-send` Authorization
`index.html` now sends `apikey` and `Authorization: Bearer <key>` when calling `/functions/v1/whatsapp-send`.
- Once Supabase Auth is enabled, update `whatsapp-send` to require a verified user JWT and confirm the caller's role is `owner` or `accounts` before sending messages through Meta Cloud API.

## 3. Normalize `vcontrol_state` (P1)
All business records (dealers, orders, payments, inventory, service tickets, tour reports, leaves) are currently stored inside one JSON row (`id=1`). Concurrent edits use last-write-wins.
- Gradually move high-churn collections (`orders`, `service_tickets`, `tour_reports`, `leave_requests`, `dealers`) into their own Postgres tables with `updated_at` and proper indexes.

## 4. Move Receipt Photos Out of `localStorage` (P1)
Receipt uploads currently encode images as base64 data URLs inside `state` (`localStorage` has a ~5 MB browser limit).
- Upload receipt images to a private **Supabase Storage** bucket (e.g., `vcontrol-receipts`) and store only the storage path/signed URL in the database.

## 5. Check `daily-voices` Storage Bucket (P1)
During the Dec 2026 audit, `HEAD` requests to:
```text
/storage/v1/object/public/vcontrol-videos/daily-voices/2026-12-23_suresh_kn.wav
/storage/v1/object/public/vcontrol-videos/daily-voices/2026-12-17_suresh_kn.wav
```
both returned **HTTP 400**.
- Verify in **Supabase Dashboard → Storage** that bucket `vcontrol-videos` exists and is marked **Public** (or serve via signed URLs).
- Verify your scheduled 10:30 AM IST Edge Function / cron job that generates daily Kannada coaching audio is running cleanly without errors.
