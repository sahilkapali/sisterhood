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

function getResendConfig() {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  if (!apiKey) {
    return null;
  }

  const from =
    process.env.MAIL_FROM?.trim() ||
    "Sisterhood Atelier <onboarding@resend.dev>";

  return { apiKey, from };
}

export async function verifyMailerConnection() {
  const config = getResendConfig();
  if (!config) return false;

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 8000);

  try {
    const res = await fetch("https://api.resend.com/domains", {
      method: "GET",
      headers: {
        Authorization: `Bearer ${config.apiKey}`,
      },
      signal: controller.signal,
    });

    if (!res.ok) {
      throw new Error(`Resend verification failed with HTTP ${res.status}`);
    }

    return true;
  } finally {
    clearTimeout(timeout);
  }
}

export async function sendPasswordResetEmail({ to, name, resetUrl }) {
  const safeUrl = sanitizeResetUrl(resetUrl);
  if (!safeUrl) {
    throw new Error("Invalid password reset URL.");
  }

  const config = getResendConfig();
  if (!config) {
    if (process.env.NODE_ENV !== "production") {
      console.info(
        `[MAILER DISABLED - DEV] Reset URL for ${to}: ${safeUrl}`
      );
    }
    return { delivered: false, reason: "resend_not_configured" };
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

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 10000);

  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${config.apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: config.from,
        to: [to],
        subject: "Reset your Sisterhood Atelier password",
        text,
        html,
      }),
      signal: controller.signal,
    });

    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(data?.message || `Resend send failed with HTTP ${res.status}`);
    }

    return { delivered: true, messageId: data?.id || null };
  } finally {
    clearTimeout(timeout);
  }
}

export async function sendFeedbackEmail({ name, email, rating, message }) {
  const config = getResendConfig();
  const recipient = process.env.FEEDBACK_TO_EMAIL?.trim() || "sahilkapali@gmail.com";

  if (!config) {
    if (process.env.NODE_ENV !== "production") {
      console.info(
        `[FEEDBACK - DEV] From: ${name} <${email}> | Rating: ${rating}/5 | ${message}`
      );
    }
    return { delivered: false, reason: "resend_not_configured" };
  }

  const safeName = escapeHtml(String(name || "Anonymous").trim() || "Anonymous");
  const safeEmail = escapeHtml(String(email || "Not provided").trim() || "Not provided");
  const safeRating = Number.isFinite(Number(rating)) ? Number(rating) : 5;
  const cleanMessage = String(message || "").trim();
  const safeMessage = escapeHtml(cleanMessage).replace(/\n/g, "<br/>");
  const replyTo =
    email && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email).trim())
      ? String(email).trim().toLowerCase()
      : undefined;

  const text = [
    "New Sisterhood Website Feedback",
    `Name: ${safeName}`,
    `Email: ${safeEmail}`,
    `Rating: ${safeRating}/5`,
    "",
    cleanMessage,
  ].join("\n");

  const html = `
    <div style="font-family: Georgia, serif; background:#14110f; color:#f5efe6; padding:24px; border-radius:10px; max-width:520px;">
      <p style="letter-spacing:0.14em; font-size:11px; color:#d7ae68; text-transform:uppercase; margin:0 0 8px;">
        Sisterhood Feedback
      </p>
      <p style="margin:6px 0;"><strong>Name:</strong> ${safeName}</p>
      <p style="margin:6px 0;"><strong>Email:</strong> ${safeEmail}</p>
      <p style="margin:6px 0;"><strong>Rating:</strong> ${safeRating} / 5</p>
      <hr style="border:none; border-top:1px solid rgba(215,174,104,0.25); margin:16px 0;" />
      <p style="font-size:14px; line-height:1.6; color:rgba(245,239,230,0.9);">${safeMessage}</p>
    </div>
  `;

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 10000);

  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${config.apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: config.from,
        to: [recipient],
        reply_to: replyTo,
        subject: `Sisterhood Feedback (${safeRating}/5) from ${safeName}`,
        text,
        html,
      }),
      signal: controller.signal,
    });

    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(data?.message || `Resend send failed with HTTP ${res.status}`);
    }

    return { delivered: true, messageId: data?.id || null };
  } finally {
    clearTimeout(timeout);
  }
}