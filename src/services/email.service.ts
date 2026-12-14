export type OtpEmailPurpose = "verify_email" | "login_otp" | "reset_password";

export interface SendEmailResult {
  sent: boolean;
  provider: "resend" | "brevo" | "none";
  error?: string;
}

export function isEmailProviderConfigured(): boolean {
  return Boolean(
    process.env.RESEND_API_KEY?.trim() ||
      process.env.EMAIL_API_KEY?.trim() ||
      process.env.BREVO_API_KEY?.trim()
  );
}

function buildOtpEmailTemplate(params: {
  recipientName?: string;
  otp: string;
  purpose: OtpEmailPurpose;
}): { subject: string; text: string; html: string } {
  const name = params.recipientName?.trim() || "Aspirant";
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

  const text = `Hello ${name},\n\n${actionLine}\n\nYour 6-digit OTP is: ${params.otp}\n\nThis code expires in 10 minutes. If you did not request this, you can safely ignore this email.\n\n— MyPrepMaster Team`;

  const html = `
  <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background:#faf6f2; padding:24px; color:#1f1216;">
    <div style="max-width:480px; margin:0 auto; background:#ffffff; border:1px solid #eadcdf; border-radius:16px; overflow:hidden;">
      <div style="background:#7a0d27; color:#ffffff; padding:20px 24px;">
        <div style="font-size:12px; font-weight:700; color:#e5b339; letter-spacing:0.06em; text-transform:uppercase;">MyPrepMaster</div>
        <h1 style="margin:6px 0 0; font-size:18px; font-weight:800;">${purposeTitle}</h1>
      </div>
      <div style="padding:24px;">
        <p style="margin:0 0 12px; font-size:14px;">Hello <strong>${name}</strong>,</p>
        <p style="margin:0 0 18px; font-size:14px; color:#4b383d; line-height:1.5;">${actionLine}</p>
        <div style="background:#fdf2f4; border:1px solid #e7c5ce; border-radius:12px; padding:16px; text-align:center; margin-bottom:18px;">
          <div style="font-size:11px; text-transform:uppercase; letter-spacing:0.08em; color:#7a0d27; font-weight:700;">Verification Code</div>
          <div style="font-size:32px; font-weight:800; letter-spacing:8px; color:#1f1216; margin-top:6px;">${params.otp}</div>
        </div>
        <p style="margin:0; font-size:12px; color:#6e5a60; line-height:1.5;">
          This code expires in <strong>10 minutes</strong>. Never share this code with anyone.
        </p>
      </div>
    </div>
  </div>`;

  return { subject: `${purposeTitle}: ${params.otp}`, text, html };
}

/**
 * Dispatches transactional OTP emails over Resend or Brevo HTTPS APIs (serverless-safe, zero SMTP port blocking).
 */
export async function sendOtpEmail(params: {
  toEmail: string;
  recipientName?: string;
  otp: string;
  purpose: OtpEmailPurpose;
}): Promise<SendEmailResult> {
  const resendKey = process.env.RESEND_API_KEY?.trim() || process.env.EMAIL_API_KEY?.trim();
  const brevoKey = process.env.BREVO_API_KEY?.trim();

  if (!resendKey && !brevoKey) {
    return { sent: false, provider: "none" };
  }

  const tpl = buildOtpEmailTemplate(params);
  const configuredFrom = process.env.EMAIL_FROM?.trim();

  // Prefer Brevo only when explicitly requested or when Resend key is absent
  if (brevoKey && (process.env.EMAIL_PROVIDER === "brevo" || !resendKey)) {
    try {
      const senderEmail = configuredFrom || "noreply@mpscmaster.in";
      const res = await fetch("https://api.brevo.com/v3/smtp/email", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "api-key": brevoKey,
        },
        body: JSON.stringify({
          sender: { name: "MyPrepMaster", email: senderEmail },
          to: [{ email: params.toEmail, name: params.recipientName || "Aspirant" }],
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
      return { sent: false, provider: "brevo", error: errBody || `HTTP ${res.status}` };
    } catch (err) {
      return {
        sent: false,
        provider: "brevo",
        error: err instanceof Error ? err.message : "Brevo send failed",
      };
    }
  }

  if (resendKey) {
    try {
      const fromAddress = configuredFrom || "MyPrepMaster <onboarding@resend.dev>";
      const res = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${resendKey}`,
        },
        body: JSON.stringify({
          from: fromAddress,
          to: [params.toEmail],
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
      return { sent: false, provider: "resend", error: errBody || `HTTP ${res.status}` };
    } catch (err) {
      return {
        sent: false,
        provider: "resend",
        error: err instanceof Error ? err.message : "Resend send failed",
      };
    }
  }

  return { sent: false, provider: "none" };
}
