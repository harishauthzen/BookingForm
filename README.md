# Software Demo Booking & Meeting Scheduler (Pure HTML, CSS, JS & cPanel PHP SMTP)

A clean, **Calendly-style software demo & meeting scheduling form** built with pure **HTML, CSS, and Vanilla JavaScript**, paired with a **zero-dependency PHP Custom SMTP handler** for standard cPanel hosting — **no Node.js, no frameworks, no Composer packages, and no database required**.

---

## Key Features

- **Calendly-Style 3-Step Booking Flow:**
  1. **Select Software / Topic** — Interactive product selector cards with click-again toggle unselect and URL deep-link support (`index.html?product=<id>`).
  2. **Date & Time Picker** — Dynamic monthly calendar with available date indicators, split time-slot confirmation (`Time` + `Next`), auto-detected visitor timezone selector, and optional *"Skip"* for flexible timing.
  3. **Enter Details** — Real-time validation, 1-click email domain typo suggestions, optional meeting prep notes, and spam honeypot protection.
  4. **Confirmation + Calendar Export** — Confirmed event summary card with one-click **`.ics` calendar file download** (Google Calendar, Outlook, Apple Calendar).
- **Direct Custom SMTP (No Database, No Node.js):**
  - Sends formatted **HTML + Plain-Text** booking notifications over SSL (`465`) or STARTTLS (`587`) directly from your server.
  - Supports single or multiple `to_email` recipients plus optional `cc_emails`.
  - Automatically sends a **confirmation & reschedule reply email** back to the requester in the same SMTP session (`send_auto_reply`).
- **Responsive Design:** Adapts cleanly across desktop, standard laptops, tablets, and small `< 480px` mobile screens with fluid viewport scaling.
- **Security Hardening:** Server-side credentials stay outside `public_html/`, blocked by `.htaccess`, `.gitignore`, PHP `403` direct-access guard, same-origin checks, and header-injection sanitization.

---

## Project Structure

| File | Purpose |
|---|---|
| `index.html` | Calendly-style multi-step demo booking interface |
| `styles.css` | Clean light theme, responsive calendar, time slots, and mobile stepper |
| `config.js` | Frontend configuration for brand text, selectable products/options, and delivery mode |
| `app.js` | Interactive stepper, calendar, time slots, validation, `.ics` export, and submit handler |
| `favicon.svg` | Custom geometric vector `AZ` favicon |
| `send-demo.php` | Zero-dependency PHP SMTP client (PHP 7.4–8.4 compatible) with visitor confirmation email |
| `smtp-config.example.php` | Safe template for SMTP settings (copy to `smtp-config.php` on your server) |
| `smtp-config.php` | **Private server-side SMTP credentials** *(excluded from Git via `.gitignore`)* |
| `.htaccess` | Disables directory browsing and blocks direct HTTP access to config/dotfiles on Apache/cPanel |
| `.gitignore` | Prevents accidental Git commits of `smtp-config.php` and `.env*` secrets |

---

## Quick Setup for cPanel Hosting

### 1. Configure Your Products (`config.js`)
Open `config.js` to customize your brand title and selectable products (supports deep links like `index.html?product=general`).

### 2. Create Your Private SMTP Config (`smtp-config.php`)
Copy `smtp-config.example.php` to `smtp-config.php` and fill in your mail server details:

```php
return [
    'host'       => 'mail.yourdomain.com',
    'port'       => 465,                     // 465 for 'ssl', 587 for 'tls'
    'encryption' => 'ssl',                   // 'ssl', 'tls', or 'none'
    'username'   => 'noreply@yourdomain.com',
    'password'   => 'YOUR_SMTP_PASSWORD',

    'from_email' => 'noreply@yourdomain.com',
    'from_name'  => 'Your Company Name',

    'to_email'   => 'you@yourdomain.com',    // Single email or ['a@yourdomain.com', 'b@yourdomain.com']
    'to_name'    => 'Your Team',
    'cc_emails'  => [],

    'allowed_origins' => [
        'https://yourdomain.com',
        'https://www.yourdomain.com',
    ],

    'send_auto_reply'   => true,             // Emails a schedule confirmation back to the requester
    'allow_self_signed' => false,
    'timeout'           => 45,
];
```

### 3. Upload Securely to cPanel
1. **Recommended (Maximum Security):** Place `smtp-config.php` **outside `public_html/`** at:
   ```text
   /home/<your_cpanel_user>/private/smtp-config.php
   ```
   and set file permissions to **`0600`** (owner read/write only). `send-demo.php` automatically checks `/private/smtp-config.php` first before falling back to the same folder.
2. Upload the public files (`index.html`, `styles.css`, `config.js`, `app.js`, `favicon.svg`, `send-demo.php`, and `.htaccess`) into `public_html/demo/` (or `public_html/`).
3. Open `https://yourdomain.com/demo/` and submit a test booking.

---

## Optional: Static Hosting Without PHP (GitHub Pages / Netlify / Vercel)

If hosting on a static-only host without PHP, open `config.js` and switch `email.provider` from `"php_smtp"` to:
- `"emailjs"` — Relay through your own SMTP server via EmailJS public IDs
- `"web3forms"` — Single free access key
- `"formsubmit"` — Zero-signup AJAX form delivery

---

## Security Notes Before Pushing to GitHub

- Never commit `smtp-config.php` (already listed in `.gitignore`).
- Keep only placeholder values inside `smtp-config.example.php` and `config.js`.
- Use a dedicated sender mailbox (`noreply@yourdomain.com`) or App Password rather than your primary inbox password.
