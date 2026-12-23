# WhatsApp Cloud API Setup Checklist

The app already includes the live **WhatsApp Inbox** UI, Supabase real-time listener on `public.whatsapp_messages`, and calls to two Supabase Edge Functions:
- `POST /functions/v1/whatsapp-send` (deployed — now sends `apikey` and `Authorization` headers in `index.html`)
- `GET/POST /functions/v1/whatsapp-webhook` (deployed — returns HTTP 405 on `OPTIONS` as expected for Meta webhooks)

Complete these steps in **Meta Developer Console** and **Supabase Dashboard** to make live 2-way WhatsApp work end-to-end:

## 1. Meta Business / WhatsApp Cloud API
1. Open [Meta for Developers](https://developers.facebook.com/apps) → your app → **WhatsApp → API Setup**.
2. Copy:
   - **Phone Number ID** (`WHATSAPP_PHONE_NUMBER_ID`)
   - **WhatsApp Business Account ID** (for reference/templates)
3. Create a **System User** in Meta Business Settings → **Users → System Users**:
   - Assign your WhatsApp Business Account with **Full control**.
   - Generate a **Permanent Access Token** with scopes:
     - `whatsapp_business_messaging`
     - `whatsapp_business_management`
   - Save it as `WHATSAPP_TOKEN`.
4. Add and verify your production business phone number (and ensure a payment method is attached in Meta Billing so business-initiated messages don't fail).

## 2. Supabase Edge Function Secrets
In **Supabase Dashboard → Project Settings → Edge Functions → Secrets**, verify/add:
- `WHATSAPP_TOKEN` — Permanent System User access token
- `WHATSAPP_PHONE_NUMBER_ID` — Meta Phone Number ID
- `WHATSAPP_VERIFY_TOKEN` — A random string you choose (must match Meta Webhook setup below)
- `SUPABASE_URL` — `https://dahlorjucuoyysylmpfd.supabase.co`
- `SUPABASE_SERVICE_ROLE_KEY` — Project service role key (server-side only — never put in `index.html`)

## 3. Configure Meta Webhook
1. In Meta App Dashboard → **WhatsApp → Configuration → Webhook → Edit**:
   - **Callback URL:**
     ```text
     https://dahlorjucuoyysylmpfd.supabase.co/functions/v1/whatsapp-webhook
     ```
   - **Verify Token:** Same value as `WHATSAPP_VERIFY_TOKEN` in Supabase.
2. Click **Verify and Save**.
3. Under **Webhook fields**, click **Manage** and subscribe to **`messages`**.

## 4. Verify `whatsapp_messages` Table & Realtime
In Supabase SQL Editor, confirm `public.whatsapp_messages` exists and Realtime is enabled for it:
```sql
SELECT count(*) FROM public.whatsapp_messages;

-- Ensure Realtime broadcasts inserts/updates to the app
ALTER PUBLICATION supabase_realtime ADD TABLE public.whatsapp_messages;
```

## 5. End-to-End Test
1. Send a WhatsApp message from your personal phone to your Business WhatsApp number.
   - It should appear live in the app's **WhatsApp Inbox** (Director or Accounts login).
2. Reply from the app's **WhatsApp Inbox**.
   - Note: Meta allows free-form text replies only within **24 hours** of the customer's last inbound message. Outside the 24-hour window, send an approved **Message Template** or use the **WA App** fallback button.
3. If sending fails, check **Supabase Dashboard → Edge Functions → `whatsapp-send` → Logs** for the exact Meta API error code.
