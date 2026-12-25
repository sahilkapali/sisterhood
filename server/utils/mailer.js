import nodemailer from "nodemailer";

let cachedTransporter = null;

function getTransporter() {
  if (cachedTransporter) return cachedTransporter;

  const host = process.env.SMTP_HOST?.trim();
  const port = Number(process.env.SMTP_PORT || 587);
  const secure =
    process.env.SMTP_SECURE === "true" || port === 465;
  const user = process.env.SMTP_USER?.trim();
  const pass = process.env.SMTP_PASS?.trim();

  if (!host || !user || !pass) {
    return null;
  }

  cachedTransporter = nodemailer.createTransport({
    host,
    port,
    secure,
    auth: { user, pass },
  });

  return cachedTransporter;
}

function escapeHtml(value = "") {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function sanitizeResetUrl(rawUrl = "") {
  try {
    const parsed = new URL(String(rawUrl).trim());
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      return "";
    }
    return parsed.toString();
  } catch {
    return "";
  }
}

export async function verifyMailerConnection() {
  const transporter = getTransporter();
  if (!transporter) return false;
  await transporter.verify();
  return true;
}

export async function sendPasswordResetEmail({ to, name, resetUrl }) {
  const transporter = getTransporter();
  const safeUrl = sanitizeResetUrl(resetUrl);

  if (!safeUrl) {
    throw new Error("Invalid password reset URL.");
  }

  const from =
    process.env.MAIL_FROM?.trim() ||
    `"Sisterhood Atelier" <${process.env.SMTP_USER}>`;

  if (!transporter) {
    if (process.env.NODE_ENV !== "production") {
      console.info(
        `[MAILER DISABLED - DEV] Reset URL for ${to}: ${safeUrl}`
      );
    }
    return { delivered: false, reason: "smtp_not_configured" };
  }

  const safeName = escapeHtml(String(name || "Member").trim() || "Member");
  const escapedHref = escapeHtml(safeUrl);

  const text = [
    `Hello ${safeName},`,
    "",
    "We received a request to reset your Sisterhood Atelier password.",
    `Reset your password (valid for 15 minutes): ${safeUrl}`,
    "",
    "If you did not request this, you can safely ignore this email.",
  ].join("\n");

  const html = `
    <div style="font-family: Georgia, serif; background:#14110f; color:#f5efe6; padding:28px; border-radius:10px; max-width:520px;">
      <p style="letter-spacing:0.14em; font-size:11px; color:#d7ae68; text-transform:uppercase; margin:0 0 8px;">
        Sisterhood Atelier
      </p>
      <h2 style="margin:0 0 12px; font-weight:500;">Reset Your Password</h2>
      <p style="font-size:14px; line-height:1.6; color:rgba(245,239,230,0.85);">
        Hello ${safeName}, click below to choose a new password. This link expires in <strong>15 minutes</strong>.
      </p>
      <p style="margin:22px 0;">
        <a href="${escapedHref}" style="display:inline-block; background:#d7ae68; color:#14110f; text-decoration:none; font-weight:600; padding:12px 20px; border-radius:6px;">
          Reset Password
        </a>
      </p>
      <p style="font-size:12px; color:rgba(245,239,230,0.65); word-break:break-all;">
        Or paste this link: ${escapedHref}
      </p>
    </div>
  `;

  const info = await transporter.sendMail({
    from,
    to,
    subject: "Reset your Sisterhood Atelier password",
    text,
    html,
  });

  return { delivered: true, messageId: info.messageId };
}