import nodemailer from "nodemailer";

export type OtpEmailPurpose = "verify_email" | "login_otp" | "reset_password";
export type EmailProviderKind = "smtp" | "brevo" | "resend" | "none";

export interface SendEmailResult {
  sent: boolean;
  provider: EmailProviderKind;
  error?: string;
  hint?: string;
}

function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function parseSender(raw?: string): { name: string; email: string } | null {
  if (!raw?.trim()) return null;
  const trimmed = raw.trim();
  const match = trimmed.match(/^(?:"?([^"<]+)"?\s*)?<([^>]+@[^>]+)>$/);
  if (match) {
    return {
      name: (match[1] || "MyPrepMaster").trim(),
      email: match[2].trim(),
    };
  }
  if (trimmed.includes("@")) {
    return { name: "MyPrepMaster", email: trimmed };
  }
  return null;
}

function getSmtpConfig(): {
  host: string;
  port: number;
  secure: boolean;
  user: string;
  pass: string;
  isGmail: boolean;
} | null {
  const gmailUser = process.env.GMAIL_USER?.trim();
  const gmailPass = process.env.GMAIL_APP_PASSWORD?.replace(/\s+/g, "").trim();
  if (gmailUser && gmailPass) {
    return {
      host: "smtp.gmail.com",
      port: 465,
      secure: true,
      user: gmailUser,
      pass: gmailPass,
      isGmail: true,
    };
  }

  const smtpUser = process.env.SMTP_USER?.trim();
  const smtpPass = process.env.SMTP_PASS?.trim();
  const smtpHost =
    process.env.SMTP_HOST?.trim() ||
    (smtpUser && smtpPass && smtpUser.toLowerCase().endsWith("@gmail.com")
      ? "smtp.gmail.com"
      : undefined);
  if (smtpHost && smtpUser && smtpPass) {
    const port = Number(process.env.SMTP_PORT || 465);
    const secure =
      process.env.SMTP_SECURE !== undefined
        ? process.env.SMTP_SECURE === "true"
        : port === 465;
    return {
      host: smtpHost,
      port: Number.isFinite(port) && port > 0 ? port : 465,
      secure,
      user: smtpUser,
      pass: smtpPass,
      isGmail: smtpHost.includes("gmail"),
    };
  }

  return null;
}

export function isEmailProviderConfigured(): boolean {
  return Boolean(
    getSmtpConfig() ||
      process.env.BREVO_API_KEY?.trim() ||
      process.env.RESEND_API_KEY?.trim() ||
      process.env.EMAIL_API_KEY?.trim()
  );
}

export function getEmailProviderSummary(): {
  configured: boolean;
  activeProvider: EmailProviderKind;
  providers: { smtp: boolean; brevo: boolean; resend: boolean };
} {
  const smtp = Boolean(getSmtpConfig());
  const brevo = Boolean(process.env.BREVO_API_KEY?.trim());
  const resend = Boolean(process.env.RESEND_API_KEY?.trim() || process.env.EMAIL_API_KEY?.trim());
  const explicit = process.env.EMAIL_PROVIDER?.trim().toLowerCase();

  let activeProvider: EmailProviderKind = "none";
  if (explicit === "smtp" && smtp) activeProvider = "smtp";
  else if (explicit === "brevo" && brevo) activeProvider = "brevo";
  else if (explicit === "resend" && resend) activeProvider = "resend";
  else if (smtp) activeProvider = "smtp";
  else if (brevo) activeProvider = "brevo";
  else if (resend) activeProvider = "resend";

  return {
    configured: smtp || brevo || resend,
    activeProvider,
    providers: { smtp, brevo, resend },
  };
}

/**
 * Production safety rule: never expose raw OTP codes in HTTP responses in production
 * unless explicitly overridden with `ALLOW_DEV_OTP_PREVIEW=true`.
 */
export function shouldAllowOtpPreview(emailSent: boolean): boolean {
  if (emailSent) return false;
  if (process.env.ALLOW_DEV_OTP_PREVIEW === "true") return true;
  if (process.env.NODE_ENV === "production" || process.env.VERCEL_ENV === "production") {
    return false;
  }
  return !isEmailProviderConfigured();
}

function buildOtpEmailTemplate(params: {
  recipientName?: string;
  otp: string;
  purpose: OtpEmailPurpose;
}): { subject: string; text: string; html: string } {
  const rawName = params.recipientName?.trim() || "Aspirant";
  const safeName = escapeHtml(rawName);
  const safeOtp = escapeHtml(params.otp);

  const purposeTitle =
    params.purpose === "reset_password"
      ? "Reset Your MyPrepMaster Password"
      : params.purpose === "login_otp"
      ? "Your MyPrepMaster Sign-In OTP"
      : "Verify Your MyPrepMaster Account";

  const actionLine =
    params.purpose === "reset_password"
      ? "Use the 6-digit verification code below to reset your password."
      : params.purpose === "login_otp"
      ? "Use the 6-digit one-time passcode below to sign in to your account."
      : "Enter this 6-digit verification code to activate your MyPrepMaster student account.";

  const text = `Hello ${rawName},\n\n${actionLine}\n\nYour 6-digit OTP is: ${params.otp}\n\nThis code expires in 10 minutes. If you did not request this, you can safely ignore this email.\n\n— MyPrepMaster Team`;

  const html = `
  <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background:#faf6f2; padding:24px; color:#1f1216;">
    <div style="max-width:480px; margin:0 auto; background:#ffffff; border:1px solid #eadcdf; border-radius:16px; overflow:hidden;">
      <div style="background:#7a0d27; color:#ffffff; padding:20px 24px;">
        <div style="font-size:12px; font-weight:700; color:#e5b339; letter-spacing:0.06em; text-transform:uppercase;">MyPrepMaster</div>
        <h1 style="margin:6px 0 0; font-size:18px; font-weight:800;">${purposeTitle}</h1>
      </div>
      <div style="padding:24px;">
        <p style="margin:0 0 12px; font-size:14px;">Hello <strong>${safeName}</strong>,</p>
        <p style="margin:0 0 18px; font-size:14px; color:#4b383d; line-height:1.5;">${actionLine}</p>
        <div style="background:#fdf2f4; border:1px solid #e7c5ce; border-radius:12px; padding:16px; text-align:center; margin-bottom:18px;">
          <div style="font-size:11px; text-transform:uppercase; letter-spacing:0.08em; color:#7a0d27; font-weight:700;">Verification Code</div>
          <div style="font-size:32px; font-weight:800; letter-spacing:8px; color:#1f1216; margin-top:6px;">${safeOtp}</div>
        </div>
        <p style="margin:0; font-size:12px; color:#6e5a60; line-height:1.5;">
          This code expires in <strong>10 minutes</strong>. Never share this code with anyone.
        </p>
      </div>
    </div>
  </div>`;

  return { subject: `${purposeTitle}: ${params.otp}`, text, html };
}

async function sendViaSmtp(
  toEmail: string,
  tpl: { subject: string; text: string; html: string }
): Promise<SendEmailResult> {
  const cfg = getSmtpConfig();
  if (!cfg) return { sent: false, provider: "none" };

  try {
    const parsedFrom = parseSender(process.env.EMAIL_FROM);
    const shouldOverrideFrom =
      !parsedFrom || parsedFrom.email.endsWith("@resend.dev") || cfg.isGmail;
    const fromHeader = shouldOverrideFrom
      ? `${parsedFrom?.name || "MyPrepMaster"} <${cfg.user}>`
      : `${parsedFrom.name} <${parsedFrom.email}>`;

    const transporter = nodemailer.createTransport({
      host: cfg.host,
      port: cfg.port,
      secure: cfg.secure,
      auth: {
        user: cfg.user,
        pass: cfg.pass,
      },
      connectionTimeout: 9000,
      greetingTimeout: 8000,
      socketTimeout: 10000,
    });

    await transporter.sendMail({
      from: fromHeader,
      to: toEmail,
      subject: tpl.subject,
      text: tpl.text,
      html: tpl.html,
    });

    return { sent: true, provider: "smtp" };
  } catch (err) {
    return {
      sent: false,
      provider: "smtp",
      error: err instanceof Error ? err.message : "SMTP send failed",
      hint: cfg.isGmail
        ? "Check GMAIL_USER and 16-character GMAIL_APP_PASSWORD (2-Step Verification must be enabled on the Google account)."
        : "Verify SMTP_HOST, SMTP_PORT, SMTP_USER, and SMTP_PASS.",
    };
  }
}

async function sendViaBrevo(
  toEmail: string,
  recipientName: string | undefined,
  tpl: { subject: string; text: string; html: string }
): Promise<SendEmailResult> {
  const brevoKey = process.env.BREVO_API_KEY?.trim();
  if (!brevoKey) return { sent: false, provider: "none" };

  try {
    const parsedFrom = parseSender(process.env.EMAIL_FROM);
    const senderEmail =
      parsedFrom && !parsedFrom.email.endsWith("@resend.dev")
        ? parsedFrom.email
        : process.env.GMAIL_USER?.trim() || "noreply@myprepmaster.in";
    const senderName = parsedFrom?.name || "MyPrepMaster";

    const res = await fetch("https://api.brevo.com/v3/smtp/email", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "api-key": brevoKey,
      },
      body: JSON.stringify({
        sender: { name: senderName, email: senderEmail },
        to: [{ email: toEmail, name: recipientName?.trim() || "Aspirant" }],
        subject: tpl.subject,
        htmlContent: tpl.html,
        textContent: tpl.text,
      }),
      signal: AbortSignal.timeout(8000),
    });

    if (res.ok) {
      return { sent: true, provider: "brevo" };
    }
    const errBody = await res.text().catch(() => "");
    return {
      sent: false,
      provider: "brevo",
      error: errBody || `HTTP ${res.status}`,
      hint: "Verify your sender email in Brevo Senders & IP settings and set EMAIL_FROM to that verified email.",
    };
  } catch (err) {
    return {
      sent: false,
      provider: "brevo",
      error: err instanceof Error ? err.message : "Brevo send failed",
    };
  }
}

async function sendViaResend(
  toEmail: string,
  tpl: { subject: string; text: string; html: string }
): Promise<SendEmailResult> {
  const resendKey = process.env.RESEND_API_KEY?.trim() || process.env.EMAIL_API_KEY?.trim();
  if (!resendKey) return { sent: false, provider: "none" };

  try {
    const fromAddress = process.env.EMAIL_FROM?.trim() || "MyPrepMaster <onboarding@resend.dev>";
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${resendKey}`,
      },
      body: JSON.stringify({
        from: fromAddress,
        to: [toEmail],
        subject: tpl.subject,
        html: tpl.html,
        text: tpl.text,
      }),
      signal: AbortSignal.timeout(8000),
    });

    if (res.ok) {
      return { sent: true, provider: "resend" };
    }
    const errBody = await res.text().catch(() => "");
    const isSandboxRestriction =
      res.status === 403 && errBody.toLowerCase().includes("only send testing emails");
    return {
      sent: false,
      provider: "resend",
      error: errBody || `HTTP ${res.status}`,
      hint: isSandboxRestriction
        ? "Resend's onboarding@resend.dev sender can only email your own Resend account. Verify a domain in Resend OR configure Gmail SMTP (GMAIL_USER + GMAIL_APP_PASSWORD) / Brevo (BREVO_API_KEY) to email all students."
        : undefined,
    };
  } catch (err) {
    return {
      sent: false,
      provider: "resend",
      error: err instanceof Error ? err.message : "Resend send failed",
    };
  }
}

/**
 * Dispatches transactional OTP emails through configured providers with automatic fallback:
 * Supports Gmail/Custom SMTP (Nodemailer), Brevo HTTPS API, and Resend HTTPS API.
 */
export async function sendOtpEmail(params: {
  toEmail: string;
  recipientName?: string;
  otp: string;
  purpose: OtpEmailPurpose;
}): Promise<SendEmailResult> {
  const summary = getEmailProviderSummary();
  if (!summary.configured) {
    return {
      sent: false,
      provider: "none",
      error: "No email delivery provider configured.",
      hint: "Add GMAIL_USER + GMAIL_APP_PASSWORD, BREVO_API_KEY, or RESEND_API_KEY in environment variables.",
    };
  }

  const tpl = buildOtpEmailTemplate(params);
  const order: Array<"smtp" | "brevo" | "resend"> = [];
  if (summary.activeProvider !== "none") {
    order.push(summary.activeProvider);
  }
  for (const cand of ["smtp", "brevo", "resend"] as const) {
    if (!order.includes(cand) && summary.providers[cand]) {
      order.push(cand);
    }
  }

  let lastResult: SendEmailResult = { sent: false, provider: "none" };
  for (const provider of order) {
    const res =
      provider === "smtp"
        ? await sendViaSmtp(params.toEmail, tpl)
        : provider === "brevo"
        ? await sendViaBrevo(params.toEmail, params.recipientName, tpl)
        : await sendViaResend(params.toEmail, tpl);

    if (res.sent) return res;
    lastResult = res;
  }

  return lastResult;
}
