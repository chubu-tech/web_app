# Sign-in emails

Accounts are email + password, and a new address is proved with a code we email. The app and the
website share these Supabase settings (Dashboard, project `bsalons`).

**Order matters: set up SMTP, the URLs and the templates first, and turn on "Confirm email" last.**
With it on and no working SMTP, nobody can create an account.

1. **Authentication → Emails → SMTP Settings**: custom SMTP on, sending from the domain
   (`noreply@bhutansalons.com`). Supabase's built-in mailer only reaches project members.
2. **Authentication → URL Configuration**: Site URL `https://bhutansalons.com`, and
   `https://bhutansalons.com/reset-password` in Redirect URLs.
3. **Authentication → Emails → Templates**: the three below.
4. **Authentication → Sign In / Providers → Email**: OTP length 6, expiry 3600 s, then
   **Confirm email** on.
5. **Authentication → Rate Limits**: emails per hour at 100 or more.

The code comes first because that is what the page and the app ask for. The link is for app
builds up to 1.9.0, which have no box to type a code in. It opens a page with a button, so a mail
scanner that visits links cannot spend it.

## Confirm sign up

Subject: `Your Tho code is {{ .Token }}`

```html
<h2>Confirm your email</h2>
<p>Your Tho code is:</p>
<p style="font-size:28px;font-weight:700;letter-spacing:4px">{{ .Token }}</p>
<p>Type it into Tho to finish creating your account. It works for one hour.</p>
<p>No box to type it in? <a href="https://bhutansalons.com/auth/confirm?token_hash={{ .TokenHash }}&type=signup">Confirm with this link</a> instead.</p>
<p>If you didn't create a Tho account, ignore this email.</p>
```

## Change email address

Also what a guest gets when they create an account while booking.

Subject: `Your Tho code is {{ .Token }}`

```html
<h2>Confirm your email</h2>
<p>Your Tho code is:</p>
<p style="font-size:28px;font-weight:700;letter-spacing:4px">{{ .Token }}</p>
<p>Type it into Tho to confirm this address. It works for one hour.</p>
<p>No box to type it in? <a href="https://bhutansalons.com/auth/confirm?token_hash={{ .TokenHash }}&type=email_change">Confirm with this link</a> instead.</p>
<p>If you didn't ask for this, ignore this email.</p>
```

## Reset password

Subject: `Reset your Tho password`

```html
<h2>Reset your password</h2>
<p><a href="https://bhutansalons.com/reset-password?token_hash={{ .TokenHash }}&type=recovery">Choose a new password</a></p>
<p>The link works once, for one hour. If you didn't ask for this, ignore this email.</p>
```
