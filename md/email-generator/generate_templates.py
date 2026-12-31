#!/usr/bin/env python3
import json
import os
from pathlib import Path

HERE = Path(__file__).resolve().parent
IMAGE_BASE_URL = os.environ.get(
    "EMAIL_IMAGE_BASE_URL",
    "https://dmkjqqfgcpsbtnjngjrk.supabase.co/storage/v1/object/public/veloz_auto/email_assets",
).rstrip("/")

LOGO_URI = f"{IMAGE_BASE_URL}/logo-white.png"
IG_URI = f"{IMAGE_BASE_URL}/ig.png"
FB_URI = f"{IMAGE_BASE_URL}/fb.png"
X_URI = f"{IMAGE_BASE_URL}/x.png"
LI_URI = f"{IMAGE_BASE_URL}/li.png"

BRAND = "Veloz Auto"
TAGLINE = "Buy &amp; sell used vehicles with confidence"
SITE_URL = "https://velozauto.in"
SUPPORT_EMAIL = "hello@velozauto.in"
PRIVACY_EMAIL = "privacy@velozauto.in"
CONTACT_PHONE = "+91 99380 92860"

OUTER_BG = "#DCE8F8"
NAVY = "#0A1F44"
BLUE = "#1D4ED8"
CYAN = "#38BDF8"
CTA_TEXT = "#061736"
STEP_BG = "#F5F9FF"
STEP_BORDER = "#DFECFA"
STEP_BADGE_BG = "#DBEAFE"
STEP_BADGE_TEXT = "#1D4ED8"
STEP_TITLE = "#0F2447"
STEP_BODY = "#4A6082"
FOOTER_MUTED = "#8BA6D1"
SOCIAL_BG = "#15346B"
SOCIAL_BORDER = "#264F99"

FONT = "'Helvetica Neue', Helvetica, Arial, sans-serif"

SOCIALS = [
    ("Instagram", IG_URI, "https://instagram.com/velozauto"),
    ("Facebook", FB_URI, "https://facebook.com/velozauto"),
    ("X", X_URI, "https://x.com/velozauto"),
    ("LinkedIn", LI_URI, "https://linkedin.com/company/velozauto"),
]


def v(key):
    return f"{{{{{{{key}}}}}}}"


HEAD = """<!DOCTYPE html>
<html lang="en" xmlns="http://www.w3.org/1999/xhtml" xmlns:v="urn:schemas-microsoft-com:vml" xmlns:o="urn:schemas-microsoft-com:office:office">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta http-equiv="X-UA-Compatible" content="IE=edge">
  <meta name="x-apple-disable-message-reformatting">
  <title>__TITLE__</title>
  <!--[if mso]>
  <noscript>
    <xml>
      <o:OfficeDocumentSettings>
        <o:AllowPNG/>
        <o:PixelsPerInch>96</o:PixelsPerInch>
      </o:OfficeDocumentSettings>
    </xml>
  </noscript>
  <![endif]-->
  <style>
    body, table, td, a { -webkit-text-size-adjust: 100%; -ms-text-size-adjust: 100%; }
    table, td { mso-table-lspace: 0pt; mso-table-rspace: 0pt; }
    img { -ms-interpolation-mode: bicubic; border: 0; height: auto; line-height: 100%; outline: none; text-decoration: none; }
    body { margin: 0 !important; padding: 0 !important; width: 100% !important; background-color: #DCE8F8; }

    @media only screen and (max-width: 620px) {
      .wrapper { width: 100% !important; max-width: 100% !important; }
      .outer-pad { padding: 16px 10px !important; }
      .hero-pad { padding: 28px 22px 32px !important; }
      .content-pad { padding: 28px 22px !important; }
      .hero-title { font-size: 24px !important; line-height: 1.25 !important; }
      .cta-button { display: block !important; width: 100% !important; box-sizing: border-box !important; text-align: center !important; }
      .cta-cell { width: 100% !important; }
    }
  </style>
</head>
<body style="margin:0; padding:0; background-color:#DCE8F8; font-family:'Helvetica Neue', Helvetica, Arial, sans-serif;">

  <!-- Hidden Inbox Preheader -->
  <div style="display:none; font-size:1px; color:#DCE8F8; line-height:1px; max-height:0px; max-width:0px; opacity:0; overflow:hidden;">
    __PREHEADER__
  </div>

  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#DCE8F8; width:100%;">
    <tr>
      <td align="center" class="outer-pad" style="padding:36px 14px;">

        <!-- Top Utility Header Above Card -->
        <table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0" class="wrapper" style="width:100%; max-width:600px;">
          <tr>
            <td align="left" valign="middle" style="padding:0 6px 18px;">
              <table role="presentation" cellpadding="0" cellspacing="0" border="0">
                <tr>
                  <td valign="middle" style="background-color:#0A1F44; border-radius:10px; padding:7px 10px;">
                    <img src="__LOGO_URI__" width="36" height="24" alt="Veloz Auto" style="display:block; width:36px; height:auto;">
                  </td>
                  <td valign="middle" style="padding-left:11px;">
                    <span style="font-family:'Helvetica Neue', Helvetica, Arial, sans-serif; font-size:18px; font-weight:800; color:#0A1F44; letter-spacing:-0.3px;">Veloz Auto</span>
                  </td>
                </tr>
              </table>
            </td>
            <td align="right" valign="middle" style="padding:0 6px 18px;">
              <a href="__SITE_URL__" target="_blank" style="font-family:'Helvetica Neue', Helvetica, Arial, sans-serif; font-size:12.5px; font-weight:700; color:#1D4ED8; text-decoration:none;">Visit Marketplace &rarr;</a>
            </td>
          </tr>
        </table>

        <!-- Main Email Card -->
        <table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0" class="wrapper" style="width:100%; max-width:600px; background-color:#FFFFFF; border-radius:20px; overflow:hidden; box-shadow:0 12px 32px rgba(10, 31, 68, 0.10);">
"""


def step_row(index, title, body_html, margin=True):
    mb = " margin-bottom:14px;" if margin else ""
    return f"""
              <!-- Step {index:02d} -->
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="{mb} background-color:{STEP_BG}; border:1px solid {STEP_BORDER}; border-radius:12px;">
                <tr>
                  <td width="54" valign="top" style="padding:16px 0 16px 16px;">
                    <table role="presentation" width="36" height="36" cellpadding="0" cellspacing="0" border="0" style="background-color:{STEP_BADGE_BG}; border-radius:9px;">
                      <tr>
                        <td align="center" valign="middle" style="font-family:{FONT}; font-size:14px; font-weight:800; color:{STEP_BADGE_TEXT};">{index:02d}</td>
                      </tr>
                    </table>
                  </td>
                  <td valign="middle" style="padding:16px 18px 16px 6px;">
                    <p style="margin:0 0 3px; font-family:{FONT}; font-size:14.5px; font-weight:800; color:{STEP_TITLE};">{title}</p>
                    <p style="margin:0; font-family:{FONT}; font-size:13px; color:{STEP_BODY}; line-height:1.5;">{body_html}</p>
                  </td>
                </tr>
              </table>"""


def social_icons():
    cells = ""
    for name, uri, href in SOCIALS:
        cells += f"""
                  <td align="center" style="padding:0 5px;">
                    <a href="{href}" target="_blank" style="display:inline-block; width:34px; height:34px; background-color:{SOCIAL_BG}; border:1px solid {SOCIAL_BORDER}; border-radius:8px; text-align:center; line-height:34px;">
                      <img src="{uri}" width="16" height="16" alt="{name}" style="display:inline-block; vertical-align:middle; border:0;">
                    </a>
                  </td>"""
    return cells


def render(*, title, preheader, badge, headline, intro_html, steps,
           cta=None, show_link_fallback=False, support=True):
    cta_html = ""
    if cta:
        cta_html = f"""
              <!-- High-Contrast Electric Cyan CTA -->
              <table role="presentation" cellpadding="0" cellspacing="0" border="0" class="cta-cell">
                <tr>
                  <td align="center" style="background-color:{CYAN}; border-radius:10px;">
                    <a href="{cta[1]}" target="_blank" class="cta-button" style="display:inline-block; padding:15px 32px; font-family:{FONT}; font-size:15px; font-weight:800; color:{CTA_TEXT}; text-decoration:none; border-radius:10px;">{cta[0]} &rarr;</a>
                  </td>
                </tr>
              </table>"""

    fallback_html = ""
    if show_link_fallback and cta:
        fallback_html = f"""
              <p style="margin:16px 0 0; font-family:{FONT}; font-size:12px; color:#5B7191; line-height:1.5;">
                Button not working? Paste this link into your browser:<br>
                <a href="{cta[1]}" style="color:{BLUE}; font-weight:700; word-break:break-all;">{cta[1]}</a>
              </p>"""

    rows = "".join(
        step_row(i, s[0], s[1], margin=(i < len(steps)))
        for i, s in enumerate(steps, 1)
    )

    support_html = ""
    if support:
        support_html = f"""
              <!-- Support Line -->
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin-top:28px; border-top:1px solid #E4EEF9;">
                <tr>
                  <td style="padding-top:20px;">
                    <p style="margin:0; font-family:{FONT}; font-size:13px; color:#5B7191; line-height:1.6;">
                      Have a question or need assistance? Reply directly to this email or write to us at
                      <a href="mailto:{SUPPORT_EMAIL}" style="color:{BLUE}; font-weight:700; text-decoration:none;">{SUPPORT_EMAIL}</a>
                      or call {CONTACT_PHONE}.
                    </p>
                  </td>
                </tr>
              </table>"""

    body = f"""
          <!-- Full-Bleed Blue Gradient Hero -->
          <tr>
            <td class="hero-pad" style="background-color:#0F2C67; background:linear-gradient(135deg, #091D47 0%, #16449C 65%, #1E5FD4 100%); padding:38px 40px 42px;">

              <!-- Status Pill -->
              <table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin-bottom:20px;">
                <tr>
                  <td style="background-color:{BLUE}; border:1px solid #60A5FA; border-radius:999px; padding:5px 14px;">
                    <span style="font-family:{FONT}; font-size:11px; font-weight:700; color:#E0F2FE; letter-spacing:1.2px; text-transform:uppercase;">&#9679;&nbsp; {badge}</span>
                  </td>
                </tr>
              </table>

              <h1 class="hero-title" style="margin:0 0 14px; font-family:{FONT}; font-size:28px; font-weight:800; color:#FFFFFF; line-height:1.22; letter-spacing:-0.5px;">
                {headline}
              </h1>

              <p style="margin:0 0 28px; font-family:{FONT}; font-size:15px; color:#CBE0FF; line-height:1.6;">
                {intro_html}
              </p>
              {cta_html}

            </td>
          </tr>

          <!-- Cyan Accent Bar -->
          <tr>
            <td height="4" style="background-color:{CYAN}; line-height:4px; font-size:4px;">&nbsp;</td>
          </tr>

          <!-- Stacked Feature Rows -->
          <tr>
            <td class="content-pad" style="padding:36px 40px 32px;">
              <p style="margin:0 0 20px; font-family:{FONT}; font-size:12px; font-weight:800; color:{BLUE}; letter-spacing:1.6px; text-transform:uppercase;">
                What You Can Do Next
              </p>
              {rows}
              {fallback_html}
              {support_html}

            </td>
          </tr>

          <!-- Anchored Midnight-Navy Footer -->
          <tr>
            <td style="background-color:{NAVY}; padding:26px 32px; text-align:center;">

              <!-- Social Icons -->
              <table role="presentation" align="center" cellpadding="0" cellspacing="0" border="0" style="margin:0 auto 16px;">
                <tr>{social_icons()}
                </tr>
              </table>

              <p style="margin:0 0 6px; font-family:{FONT}; font-size:12.5px; font-weight:700; color:#E2EEFF;">
                {BRAND} &middot; {TAGLINE}
              </p>
              <p style="margin:0; font-family:{FONT}; font-size:11.5px; color:{FOOTER_MUTED}; line-height:1.5;">
                &copy; 2026 {BRAND}. All rights reserved. &middot;
                <a href="mailto:{PRIVACY_EMAIL}" style="color:{FOOTER_MUTED}; text-decoration:underline;">Privacy</a> &middot;
                <a href="{SITE_URL}" target="_blank" style="color:{FOOTER_MUTED}; text-decoration:underline;">velozauto.in</a>
              </p>

            </td>
          </tr>

        </table>

      </td>
    </tr>
  </table>
</body>
</html>"""

    return (
        HEAD.replace("__TITLE__", title)
        .replace("__PREHEADER__", preheader)
        .replace("__LOGO_URI__", LOGO_URI)
        .replace("__SITE_URL__", SITE_URL)
        + body
    )


def var(key, var_type="string", fallback="", required=True):
    entry = {"key": key, "type": var_type, "fallbackValue": fallback}
    if required:
        entry["required"] = True
    return entry


templates = []

templates.append({
    "name": "EMAIL_VERIFICATION",
    "subject": f"Verify your email - {BRAND}",
    "htmlBody": render(
        title=f"Verify your email - {BRAND}",
        preheader=f"Confirm your {BRAND} email address to activate your account.",
        badge="Email Verification",
        headline=f"Confirm this is your email, {v('USERNAME')}.",
        intro_html=f"Hi {v('USERNAME')}, thanks for joining {BRAND}. One quick step left &mdash; confirm your email address so we can keep you posted on enquiries, offers, and listing updates.",
        steps=[
            ("Confirm your email", f"Use the button above to verify this address. The link expires in {v('EXPIRY_HOURS')} hour(s)."),
            ("Explore verified inventory", "Browse inspected pre-owned cars with transparent details and clear pricing."),
            ("Didn't request this?", "You can safely ignore this email, or write to us at hello@velozauto.in."),
        ],
        cta=("Verify email address", v("VERIFICATION_LINK")),
        show_link_fallback=True,
    ),
    "variables": [
        var("USERNAME", fallback="User"),
        var("VERIFICATION_LINK", fallback=f"{SITE_URL}/verify-email"),
        var("EXPIRY_HOURS", "number", 24, False),
    ],
    "patchInEmailService": True,
})

templates.append({
    "name": "WELCOME",
    "subject": f"Welcome to {BRAND}, {v('USERNAME')}!",
    "htmlBody": render(
        title=f"Welcome to {BRAND}, {v('USERNAME')}!",
        preheader=f"Welcome to {BRAND}, {v('USERNAME')}! Your verified pre-owned vehicle marketplace account is ready.",
        badge="Account Activated",
        headline=f"You're in the driver's seat, {v('USERNAME')}.",
        intro_html=f"Welcome to {BRAND}. Your profile is verified and ready &mdash; explore inspected pre-owned cars, send instant buy enquiries, or list your vehicle with full support from our team.",
        steps=[
            ("Browse Pre-Owned Inventory", "Filter verified used vehicles with transparent details and clear pricing."),
            ("Submit a Buy Enquiry", "Shortlist a car you like and connect directly with our team for next steps."),
            ("List Your Vehicle", "Post your car in minutes and let Veloz Auto handle buyer coordination."),
        ],
        cta=("Browse Verified Vehicles", SITE_URL),
    ),
    "variables": [var("USERNAME", fallback="User")],
    "patchInEmailService": True,
})

templates.append({
    "name": "PASSWORD_RESET",
    "subject": f"Reset your password - {BRAND}",
    "htmlBody": render(
        title=f"Reset your password - {BRAND}",
        preheader=f"Choose a new password for your {BRAND} account.",
        badge="Security",
        headline=f"Choose a new password, {v('USERNAME')}.",
        intro_html=f"Hi {v('USERNAME')}, we got a request to reset your {BRAND} password. Use the button below to choose a new one. This link is valid for {v('EXPIRY_HOURS')} hour(s).",
        steps=[
            ("Use the secure link", f"Click the button above within {v('EXPIRY_HOURS')} hour(s) to set a new password."),
            ("Pick a strong password", "Use a unique combination of letters, numbers, and symbols to keep your account safe."),
            ("Didn't request this?", "Your password is still safe &mdash; just ignore this email and contact us if you have concerns."),
        ],
        cta=("Reset password", v("RESET_LINK")),
        show_link_fallback=True,
    ),
    "variables": [
        var("USERNAME", fallback="User"),
        var("RESET_LINK", fallback=f"{SITE_URL}/reset-password"),
        var("EXPIRY_HOURS", "number", 1, False),
    ],
    "patchInEmailService": True,
})

templates.append({
    "name": "BUY_REQUEST_RECEIVED",
    "subject": f"Enquiry received - {BRAND}",
    "htmlBody": render(
        title=f"Enquiry received - {BRAND}",
        preheader=f"We've received your enquiry for {v('VEHICLE_NAME')}.",
        badge="Enquiry Received",
        headline=f"We've got your enquiry, {v('USERNAME')}.",
        intro_html=f"You enquired about <strong style=\"color:#0F2447;\">{v('VEHICLE_NAME')}</strong> on {BRAND}. Our team will reach out shortly to confirm availability and next steps.",
        steps=[
            ("Vehicle", v("VEHICLE_NAME")),
            ("Your phone number", v("PHONE")),
            ("Reference ID", v("REQUEST_ID")),
        ],
        cta=("Visit Marketplace", SITE_URL),
    ),
    "variables": [
        var("USERNAME", fallback="User"),
        var("VEHICLE_NAME", fallback="Vehicle"),
        var("PHONE", fallback=CONTACT_PHONE),
        var("REQUEST_ID", "string", "N/A", False),
    ],
    "patchInEmailService": True,
})

templates.append({
    "name": "BUY_REQUEST_ADMIN",
    "subject": f"New buy enquiry - {BRAND}",
    "htmlBody": render(
        title=f"New buy enquiry - {BRAND}",
        preheader=f"A new buy request came in for {v('VEHICLE_NAME')}.",
        badge="Internal Alert",
        headline="A new buy request came in",
        intro_html=f"Hi {v('NAME')}, a buyer has submitted an enquiry on {BRAND}. Reach out to them promptly.",
        steps=[
            ("Vehicle", v("VEHICLE_NAME")),
            ("Buyer phone", v("PHONE")),
            ("Reference ID", v("REQUEST_ID")),
        ],
        cta=("Open Admin Dashboard", f"{SITE_URL}/admin"),
    ),
    "variables": [
        var("NAME", fallback="Team"),
        var("VEHICLE_NAME", fallback="Vehicle"),
        var("PHONE", fallback=CONTACT_PHONE),
        var("REQUEST_ID", "string", "N/A", False),
    ],
    "patchInEmailService": True,
})

templates.append({
    "name": "SELL_REQUEST_RECEIVED",
    "subject": f"Sell request received - {BRAND}",
    "htmlBody": render(
        title=f"Sell request received - {BRAND}",
        preheader=f"We've got your details for {v('VEHICLE_NAME')}.",
        badge="Sell Request",
        headline=f"We've got your details, {v('USERNAME')}.",
        intro_html=f"Thanks for choosing {BRAND} to sell your <strong style=\"color:#0F2447;\">{v('VEHICLE_NAME')}</strong>. Our evaluation team will contact you to schedule an inspection.",
        steps=[
            ("Vehicle", v("VEHICLE_NAME")),
            ("Reference ID", v("REQUEST_ID")),
            ("What happens next", "Our evaluation team will call you to schedule an inspection at a convenient time."),
        ],
        cta=("Visit Marketplace", SITE_URL),
    ),
    "variables": [
        var("USERNAME", fallback="User"),
        var("VEHICLE_NAME", fallback="Vehicle"),
        var("REQUEST_ID", "string", "N/A", False),
    ],
    "patchInEmailService": True,
})

templates.append({
    "name": "SELL_OFFER_MADE",
    "subject": f"You have an offer on your vehicle - {BRAND}",
    "htmlBody": render(
        title=f"You have an offer on your vehicle - {BRAND}",
        preheader=f"We have an offer for your {v('VEHICLE_NAME')} on {BRAND}.",
        badge="Offer Received",
        headline=f"Good news, {v('USERNAME')}!",
        intro_html=f"We have an offer for your <strong style=\"color:#0F2447;\">{v('VEHICLE_NAME')}</strong> on {BRAND}.",
        steps=[
            ("Offer amount", f"&#8377;{v('OFFER_PRICE')}"),
            ("Vehicle", v("VEHICLE_NAME")),
            ("Reference ID", v("REQUEST_ID")),
        ],
        cta=("Review your offer", f"{SITE_URL}/sell-requests"),
    ),
    "variables": [
        var("USERNAME", fallback="User"),
        var("VEHICLE_NAME", fallback="Vehicle"),
        var("OFFER_PRICE", "number", 0),
        var("REQUEST_ID", "string", "N/A", False),
    ],
    "patchInEmailService": True,
})

templates.append({
    "name": "SELL_LISTED",
    "subject": f"Your vehicle is live - {BRAND}",
    "htmlBody": render(
        title=f"Your vehicle is live - {BRAND}",
        preheader=f"{v('VEHICLE_NAME')} is now published on {BRAND}.",
        badge="Listing Live",
        headline=f"Your vehicle is live, {v('USERNAME')}.",
        intro_html=f"<strong style=\"color:#0F2447;\">{v('VEHICLE_NAME')}</strong> is now published on {BRAND} and visible to buyers.",
        steps=[
            ("Vehicle", v("VEHICLE_NAME")),
            ("Reference ID", v("REQUEST_ID")),
            ("Need to make a change?", f"Reply to this email or call {CONTACT_PHONE} and we'll update your listing."),
        ],
        cta=("View your listing", f"{SITE_URL}/vehicles"),
    ),
    "variables": [
        var("USERNAME", fallback="User"),
        var("VEHICLE_NAME", fallback="Vehicle"),
        var("REQUEST_ID", "string", "N/A", False),
    ],
    "patchInEmailService": True,
})

templates.append({
    "name": "CONTACT_ACK",
    "subject": f"We received your message - {BRAND}",
    "htmlBody": render(
        title=f"We received your message - {BRAND}",
        preheader=f"Our team has received your message about {v('SUBJECT')}.",
        badge="Support",
        headline=f"Thanks for reaching out, {v('NAME')}!",
        intro_html=f"Our team has received your message about <strong style=\"color:#0F2447;\">{v('SUBJECT')}</strong> and will get back to you shortly.",
        steps=[
            ("Your subject", v("SUBJECT")),
            ("Support email", SUPPORT_EMAIL),
            ("Phone / WhatsApp", CONTACT_PHONE),
        ],
        cta=("Visit Marketplace", SITE_URL),
    ),
    "variables": [
        var("NAME", fallback="there"),
        var("SUBJECT", fallback="Your enquiry"),
    ],
    "patchInEmailService": True,
})

with open(HERE / "email_templates_redesigned.json", "w", encoding="utf-8") as f:
    json.dump(templates, f, indent=2, ensure_ascii=False)

print(f"Wrote {len(templates)} templates")
