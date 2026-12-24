import React, { useState } from "react";
import {
  X,
  KeyRound,
  Eye,
  EyeOff,
  Loader2,
  CheckCircle2,
  AlertCircle,
} from "lucide-react";
import { apiRequest } from "../utils/api.js";

const SURFACE_BG = "#14110f";
const SURFACE_ELEVATED = "#1d1815";
const TEXT_PRIMARY = "#f5efe6";
const TEXT_MUTED = "rgba(245, 239, 230, 0.72)";
const GOLD_ACCENT = "#d7ae68";
const GOLD_DARK_TEXT = "#14110f";
const BORDER_SUBTLE = "rgba(215, 174, 104, 0.28)";
const ERROR_COLOR = "#fca5a5";
const ERROR_BORDER = "rgba(248, 113, 113, 0.55)";
const ERROR_BG = "rgba(127, 29, 29, 0.25)";
const SUCCESS_COLOR = "#4ade80";

export default function ResetPasswordModal({ token, onClose, onToast }) {
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);

  if (!token) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitting) return;
    setError("");

    if (password.length < 6) {
      setError("Password must be at least 6 characters.");
      return;
    }

    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setSubmitting(true);
    try {
      await apiRequest("/auth/reset-password", {
        method: "POST",
        body: JSON.stringify({ token, password }),
      });
      setDone(true);
      setPassword("");
      setConfirmPassword("");
      onToast?.("Password updated. You can now sign in.");
    } catch (err) {
      setError(err?.message || "This reset link is invalid or has expired.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="reset-pw-title"
      style={{
        position: "fixed",
        inset: 0,
        zIndex: "var(--z-auth, 1400)",
        backgroundColor: "rgba(0, 0, 0, 0.78)",
        backdropFilter: "blur(6px)",
        display: "grid",
        placeItems: "center",
        padding: "16px",
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          width: "100%",
          maxWidth: "420px",
          backgroundColor: SURFACE_BG,
          color: TEXT_PRIMARY,
          border: `1px solid ${BORDER_SUBTLE}`,
          borderRadius: "12px",
          padding: "24px",
          boxShadow: "0 24px 60px rgba(0, 0, 0, 0.6)",
        }}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "flex-start",
            gap: "12px",
            marginBottom: "16px",
          }}
        >
          <div>
            <span
              style={{
                display: "block",
                fontSize: "0.7rem",
                letterSpacing: "0.14em",
                textTransform: "uppercase",
                color: GOLD_ACCENT,
                marginBottom: "4px",
              }}
            >
              SISTERHOOD ATELIER
            </span>
            <h2
              id="reset-pw-title"
              style={{ margin: 0, fontSize: "1.25rem", fontWeight: 500 }}
            >
              Set New Password
            </h2>
          </div>

          <button
            type="button"
            disabled={submitting}
            onClick={onClose}
            aria-label="Close reset password modal"
            style={{
              minWidth: "38px",
              minHeight: "38px",
              width: "38px",
              height: "38px",
              borderRadius: "50%",
              border: `1px solid ${BORDER_SUBTLE}`,
              background: SURFACE_ELEVATED,
              color: TEXT_PRIMARY,
              display: "grid",
              placeItems: "center",
              cursor: submitting ? "not-allowed" : "pointer",
            }}
          >
            <X size={16} aria-hidden="true" />
          </button>
        </div>

        {done ? (
          <div style={{ display: "grid", gap: "14px" }}>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: "8px",
                color: SUCCESS_COLOR,
                fontSize: "0.86rem",
              }}
            >
              <CheckCircle2 size={18} aria-hidden="true" />
              <span>Your password has been updated.</span>
            </div>
            <button
              type="button"
              onClick={onClose}
              style={{
                minHeight: "42px",
                borderRadius: "6px",
                border: "none",
                background: GOLD_ACCENT,
                color: GOLD_DARK_TEXT,
                fontWeight: 600,
                fontSize: "0.82rem",
                letterSpacing: "0.06em",
                textTransform: "uppercase",
                cursor: "pointer",
              }}
            >
              Continue to Login
            </button>
          </div>
        ) : (
          <form
            onSubmit={handleSubmit}
            noValidate
            style={{ display: "grid", gap: "12px" }}
          >
            <p
              style={{
                margin: 0,
                fontSize: "0.8rem",
                lineHeight: 1.45,
                color: TEXT_MUTED,
              }}
            >
              Enter a new password for your account. Reset links expire after 15
              minutes.
            </p>

            <div style={{ position: "relative" }}>
              <input
                type={showPassword ? "text" : "password"}
                autoComplete="new-password"
                aria-label="New password"
                placeholder="New password (min 6 characters)"
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  if (error) setError("");
                }}
                style={{
                  width: "100%",
                  minHeight: "42px",
                  padding: "10px 42px 10px 12px",
                  borderRadius: "6px",
                  border: `1px solid ${error ? ERROR_BORDER : BORDER_SUBTLE}`,
                  background: SURFACE_ELEVATED,
                  color: TEXT_PRIMARY,
                  boxSizing: "border-box",
                }}
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                style={{
                  position: "absolute",
                  right: "6px",
                  top: "50%",
                  transform: "translateY(-50%)",
                  width: "32px",
                  height: "32px",
                  border: "none",
                  background: "transparent",
                  color: TEXT_MUTED,
                  display: "grid",
                  placeItems: "center",
                  cursor: "pointer",
                }}
              >
                {showPassword ? (
                  <EyeOff size={16} aria-hidden="true" />
                ) : (
                  <Eye size={16} aria-hidden="true" />
                )}
              </button>
            </div>

            <div style={{ position: "relative" }}>
              <input
                type={showConfirmPassword ? "text" : "password"}
                autoComplete="new-password"
                aria-label="Confirm new password"
                placeholder="Confirm new password"
                value={confirmPassword}
                onChange={(e) => {
                  setConfirmPassword(e.target.value);
                  if (error) setError("");
                }}
                style={{
                  width: "100%",
                  minHeight: "42px",
                  padding: "10px 42px 10px 12px",
                  borderRadius: "6px",
                  border: `1px solid ${error ? ERROR_BORDER : BORDER_SUBTLE}`,
                  background: SURFACE_ELEVATED,
                  color: TEXT_PRIMARY,
                  boxSizing: "border-box",
                }}
              />
              <button
                type="button"
                onClick={() => setShowConfirmPassword((prev) => !prev)}
                aria-label={
                  showConfirmPassword
                    ? "Hide confirm password"
                    : "Show confirm password"
                }
                style={{
                  position: "absolute",
                  right: "6px",
                  top: "50%",
                  transform: "translateY(-50%)",
                  width: "32px",
                  height: "32px",
                  border: "none",
                  background: "transparent",
                  color: TEXT_MUTED,
                  display: "grid",
                  placeItems: "center",
                  cursor: "pointer",
                }}
              >
                {showConfirmPassword ? (
                  <EyeOff size={16} aria-hidden="true" />
                ) : (
                  <Eye size={16} aria-hidden="true" />
                )}
              </button>
            </div>

            {error && (
              <div
                role="alert"
                style={{
                  display: "flex",
                  alignItems: "flex-start",
                  gap: "8px",
                  padding: "10px 12px",
                  borderRadius: "6px",
                  fontSize: "0.78rem",
                  color: ERROR_COLOR,
                  background: ERROR_BG,
                  border: `1px solid ${ERROR_BORDER}`,
                }}
              >
                <AlertCircle
                  size={15}
                  aria-hidden="true"
                  style={{ flexShrink: 0, marginTop: "1px" }}
                />
                <span>{error}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              style={{
                minHeight: "44px",
                borderRadius: "6px",
                border: "none",
                background: GOLD_ACCENT,
                color: GOLD_DARK_TEXT,
                fontWeight: 600,
                fontSize: "0.82rem",
                letterSpacing: "0.08em",
                textTransform: "uppercase",
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
                gap: "8px",
                cursor: submitting ? "wait" : "pointer",
                opacity: submitting ? 0.8 : 1,
              }}
            >
              {submitting ? (
                <Loader2
                  size={16}
                  aria-hidden="true"
                  style={{ animation: "spin 0.8s linear infinite" }}
                />
              ) : (
                <KeyRound size={15} aria-hidden="true" />
              )}
              <span>{submitting ? "Updating..." : "Update Password"}</span>
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
