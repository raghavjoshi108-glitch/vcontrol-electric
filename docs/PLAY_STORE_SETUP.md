# Google Play Store Publishing Guide (Android TWA)

**App Name:** V-CONTROL ELECTRIC  
**Package ID:** `in.vcontrol.electric`  
**Start URL:** `https://app.vcontrol.in/?source=pwa`  
**Privacy Policy URL:** `https://app.vcontrol.in/privacy.html`  
**Data Deletion URL:** `https://app.vcontrol.in/privacy.html#data-deletion`

---

## 1. Confirm Digital Asset Links (`assetlinks.json`)
`https://app.vcontrol.in/.well-known/assetlinks.json` currently includes **both** fingerprints seen in repo history so neither key breaks verification during rollout:
- `7F:90:4A:4D:CA:93:49:71:FA:BF:F4:C1:E3:8F:69:E8:A7:52:99:1E:ED:06:42:56:4E:AD:0C:F4:AE:7E:76:52`
- `B2:FB:B1:38:22:A9:3D:B8:CF:C4:C6:BB:0F:32:43:EC:12:86:E4:B1:04:A8:CD:EE:55:AF:67:9B:51:E9:C1:B9`

In **Google Play Console → Your App → Test and release → App integrity → App signing**:
1. Copy the **App signing key certificate → SHA-256 certificate fingerprint** (this is the one end users get from Play Store!).
2. Confirm it is listed in `.well-known/assetlinks.json`. (You can safely remove the old/unused fingerprint after confirming Play App Signing works.)
3. Verify using Google's Digital Asset Links tester:
   ```text
   https://digitalassetlinks.googleapis.com/v1/statements:list?source.web.site=https://app.vcontrol.in&relation=delegate_permission/common.handle_all_urls
   ```

## 2. Build the Signed Android App Bundle (`.aab`)
Use either **PWABuilder** (`https://www.pwabuilder.com`) or **Bubblewrap CLI**:
```bash
npm i -g @bubblewrap/cli
bubblewrap init --manifest=https://app.vcontrol.in/manifest.webmanifest
bubblewrap build
```
- Keep your `.keystore` / `.jks` file and passwords **outside this repository** (`.gitignore` already blocks `*.jks`, `*.keystore`, `*.aab`, `*.apk`).
- Confirm `packageId` is `in.vcontrol.electric`.
- Increment `appVersionCode` for every upload to Play Console.

## 3. Store Listing Assets Needed in Play Console
- **App icon:** `512×512` PNG (use `icons/icon-512.png`)
- **Feature graphic:** `1024×500` PNG (landscape banner)
- **Phone screenshots:** At least 2–4 clean screenshots (recommended: Public Service & Videos, Dealer Catalog, Director Dashboard, Order Tracking)
- **Short description (≤ 80 chars):**
  `Dealer ordering, dispatch tracking, install videos & OTP service desk.`
- **Category:** Business (or Productivity)
- **Support email:** `support@vcontrol.in`
- **Website:** `https://vcontrol.in`

## 4. Play Console Policy Declarations
- **Privacy Policy URL:** `https://app.vcontrol.in/privacy.html`
- **App Access:** If parts of the app require login, provide Google reviewers with **demo credentials** (one temporary reviewer PIN/mobile with sample data — never your real Director password).
- **Content Rating:** Complete IARC questionnaire (Business / utility app, no user-generated public social feed).
- **Target Audience:** 18+ (B2B dealers, electricians, staff).
- **Account / Data Deletion:** Point to `https://app.vcontrol.in/privacy.html#data-deletion`.

## 5. Data Safety Form Answers (Suggested)
Review carefully against your active backend before submitting:
- **Location (Approximate / Precise):** Optional — collected *only* when field sales staff tap GPS location for tour reports. Not used for ads or background tracking.
- **Personal info (Name, Phone number, Address):** Collected for dealer accounts, order fulfillment, and service tickets.
- **Photos and videos:** Optional — user-uploaded receipts or installation videos.
- **Messages (WhatsApp / support messages):** Stored for business communication and support.
- **Data encrypted in transit:** **Yes** (HTTPS/TLS).
- **Data deletion requested by users:** **Yes** (via `support@vcontrol.in`).
- **Sold or shared with third-party advertisers:** **No**.

## 6. Release Rollout
1. Upload `.aab` to **Internal testing** first.
2. Install from Play Store on an Android phone and confirm:
   - Opens **full-screen with NO Chrome address bar** (proves `assetlinks.json` is verified!)
   - Login, Dealer ordering, GPS button, receipt upload, PDF/print, and WhatsApp links all work.
3. Move through **Closed testing** (if required for your developer account — 12 testers for 14 days for new personal accounts) → **Production**.
