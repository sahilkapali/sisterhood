import React, { useState, useEffect, useRef } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { X, Lock, UserPlus } from "lucide-react";

const SURFACE_BG = "#14110f";
const SURFACE_ELEVATED = "#1d1815";
const TEXT_PRIMARY = "#f5efe6";
const TEXT_MUTED = "rgba(245, 239, 230, 0.74)";
const GOLD_ACCENT = "#d7ae68";
const GOLD_DARK_TEXT = "#14110f";
const BORDER_SUBTLE = "rgba(215, 174, 104, 0.24)";

const inputStyle = {
  width: "100%",
  minHeight: "40px",
  padding: "10px 12px",
  fontSize: "0.85rem",
  borderRadius: "6px",
  border: `1px solid ${BORDER_SUBTLE}`,
  background: SURFACE_ELEVATED,
  color: TEXT_PRIMARY,
  outline: "none",
  boxSizing: "border-box",
};

function isValidEmail(raw) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(raw.trim());
}

function isValidNepalPhone(raw) {
  const cleaned = raw.replace(/[\s()-]/g, "");
  return /^(\+977)?9[6-8]\d{8}$/.test(cleaned) || /^0?1\d{6,7}$/.test(cleaned);
}

export default function AuthModal({
  isOpen,
  initialMode = "login", // 'login' | 'register'
  requireForOrder = false,
  prefillName = "",
  prefillPhone = "",
  onClose,
  onSuccess,
  onToast,
}) {
  const [mode, setMode] = useState(initialMode);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const dialogRef = useRef(null);
  const closeBtnRef = useRef(null);
  const prefersReducedMotion = useReducedMotion();

  useEffect(() => {
    if (!isOpen) return;

    setMode(initialMode === "register" ? "register" : "login");
    setError("");
    setSubmitting(false);
    setPassword("");
    if (prefillName) setName(prefillName);
    if (prefillPhone) setPhone(prefillPhone);

    const previousFocus = document.activeElement;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const focusTimer = setTimeout(() => {
      closeBtnRef.current?.focus();
    }, 60);

    const onKeyDown = (e) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose?.();
        return;
      }

      if (e.key === "Tab" && dialogRef.current) {
        const focusables = Array.from(
          dialogRef.current.querySelectorAll(
            'button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [href], [tabindex]:not([tabindex="-1"])'
          )
        );
        if (focusables.length === 0) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];

        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    window.addEventListener("keydown", onKeyDown);

    return () => {
      clearTimeout(focusTimer);
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
      previousFocus?.focus?.();
    };
  }, [isOpen, initialMode, prefillName, prefillPhone, onClose]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitting) return;
    setError("");

    const trimmedName = name.trim();
    const trimmedEmail = email.trim().toLowerCase();
    const trimmedPhone = phone.trim();

    if (mode === "register" && !trimmedName) {
      setError("Please enter your full name to register.");
      return;
    }

    if (!trimmedEmail || !password) {
      setError("Please enter your email and password.");
      return;
    }

    if (!isValidEmail(trimmedEmail)) {
      setError("Please enter a valid email address.");
      return;
    }

    if (mode === "register" && password.length < 6) {
      setError("Password must be at least 6 characters.");
      return;
    }

    if (mode === "register" && trimmedPhone && !isValidNepalPhone(trimmedPhone)) {
      setError(
        "Enter a valid Nepal mobile number (e.g. 98XXXXXXXX or +97798XXXXXXXX)."
      );
      return;
    }

    setSubmitting(true);
    try {
      const result = await onSuccess?.(mode, {
        name: trimmedName,
        email: trimmedEmail,
        phone: trimmedPhone,
        password,
      });

      if (result && result.ok === false) {
        setError(result.error || "Authentication failed.");
        return;
      }

      setPassword("");
      onToast?.(
        mode === "register"
          ? "Account created. Welcome to Sisterhood."
          : "Signed in successfully."
      );
      onClose?.();
    } catch (err) {
      setError(err?.message || "Authentication failed.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: prefersReducedMotion ? 0.12 : 0.2 }}
          onClick={onClose}
          style={{
            position: "fixed",
            inset: 0,
            zIndex: "var(--z-auth, 1400)",
            backgroundColor: "rgba(0, 0, 0, 0.72)",
            backdropFilter: "blur(4px)",
            display: "grid",
            placeItems: "center",
            padding: "16px",
          }}
        >
          <motion.div
            ref={dialogRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby="auth-modal-title"
            initial={
              prefersReducedMotion
                ? { opacity: 0 }
                : { opacity: 0, y: 14, scale: 0.98 }
            }
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={
              prefersReducedMotion
                ? { opacity: 0 }
                : { opacity: 0, y: 10, scale: 0.98 }
            }
            transition={{ duration: prefersReducedMotion ? 0.12 : 0.22 }}
            onClick={(e) => e.stopPropagation()}
            style={{
              width: "100%",
              maxWidth: "410px",
              backgroundColor: SURFACE_BG,
              color: TEXT_PRIMARY,
              border: `1px solid ${BORDER_SUBTLE}`,
              borderRadius: "10px",
              padding: "24px",
              boxShadow: "0 20px 50px rgba(0, 0, 0, 0.55)",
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
                  id="auth-modal-title"
                  style={{ margin: 0, fontSize: "1.2rem", fontWeight: 500 }}
                >
                  {mode === "login" ? "Member Login" : "Create Account"}
                </h2>
              </div>

              <button
                ref={closeBtnRef}
                type="button"
                onClick={onClose}
                aria-label="Close authentication modal"
                style={{
                  minWidth: "40px",
                  minHeight: "40px",
                  width: "40px",
                  height: "40px",
                  borderRadius: "50%",
                  border: `1px solid ${BORDER_SUBTLE}`,
                  background: SURFACE_ELEVATED,
                  color: TEXT_PRIMARY,
                  display: "grid",
                  placeItems: "center",
                  cursor: "pointer",
                  flexShrink: 0,
                }}
              >
                <X size={16} aria-hidden="true" />
              </button>
            </div>

            {requireForOrder && (
              <p
                style={{
                  margin: "0 0 14px",
                  padding: "10px 12px",
                  borderRadius: "6px",
                  fontSize: "0.78rem",
                  lineHeight: 1.45,
                  color: TEXT_PRIMARY,
                  background: "rgba(215, 174, 104, 0.1)",
                  border: `1px solid ${BORDER_SUBTLE}`,
                }}
              >
                Log in or register to confirm your order. Your bag and delivery
                details remain saved.
              </p>
            )}

            <div
              role="group"
              aria-label="Authentication mode"
              style={{
                display: "grid",
                gridTemplateColumns: "1fr 1fr",
                gap: "8px",
                marginBottom: "16px",
              }}
            >
              <button
                type="button"
                aria-pressed={mode === "login"}
                disabled={submitting}
                onClick={() => {
                  setMode("login");
                  setError("");
                }}
                style={{
                  minHeight: "40px",
                  padding: "8px 10px",
                  borderRadius: "6px",
                  fontSize: "0.78rem",
                  fontWeight: 600,
                  cursor: "pointer",
                  border: `1px solid ${
                    mode === "login" ? GOLD_ACCENT : BORDER_SUBTLE
                  }`,
                  background:
                    mode === "login" ? GOLD_ACCENT : SURFACE_ELEVATED,
                  color: mode === "login" ? GOLD_DARK_TEXT : TEXT_PRIMARY,
                }}
              >
                Login
              </button>
              <button
                type="button"
                aria-pressed={mode === "register"}
                disabled={submitting}
                onClick={() => {
                  setMode("register");
                  setError("");
                }}
                style={{
                  minHeight: "40px",
                  padding: "8px 10px",
                  borderRadius: "6px",
                  fontSize: "0.78rem",
                  fontWeight: 600,
                  cursor: "pointer",
                  border: `1px solid ${
                    mode === "register" ? GOLD_ACCENT : BORDER_SUBTLE
                  }`,
                  background:
                    mode === "register" ? GOLD_ACCENT : SURFACE_ELEVATED,
                  color: mode === "register" ? GOLD_DARK_TEXT : TEXT_PRIMARY,
                }}
              >
                Register
              </button>
            </div>

            <form
              onSubmit={handleSubmit}
              noValidate
              style={{ display: "grid", gap: "12px" }}
            >
              {mode === "register" && (
                <>
                  <input
                    type="text"
                    autoComplete="name"
                    aria-label="Full Name"
                    placeholder="Full Name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    style={inputStyle}
                  />
                  <input
                    type="tel"
                    autoComplete="tel"
                    aria-label="Mobile Number"
                    placeholder="Mobile Number (+977 / 98XXXXXXXX)"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    style={inputStyle}
                  />
                </>
              )}

              <input
                type="email"
                autoComplete="email"
                aria-label="Email Address"
                placeholder="Email Address"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                style={inputStyle}
              />

              <input
                type="password"
                autoComplete={
                  mode === "register" ? "new-password" : "current-password"
                }
                aria-label="Password"
                placeholder={
                  mode === "register" ? "Password (min 6 characters)" : "Password"
                }
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                style={inputStyle}
              />

              {error && (
                <p
                  role="alert"
                  style={{
                    margin: 0,
                    fontSize: "0.78rem",
                    color: "#fca5a5",
                  }}
                >
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={submitting}
                style={{
                  marginTop: "4px",
                  width: "100%",
                  minHeight: "42px",
                  padding: "11px 16px",
                  borderRadius: "6px",
                  border: "none",
                  background: GOLD_ACCENT,
                  color: GOLD_DARK_TEXT,
                  fontWeight: 600,
                  fontSize: "0.82rem",
                  letterSpacing: "0.08em",
                  textTransform: "uppercase",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: "8px",
                  cursor: submitting ? "wait" : "pointer",
                  opacity: submitting ? 0.75 : 1,
                }}
              >
                {mode === "login" ? (
                  <>
                    <Lock size={15} aria-hidden="true" />
                    <span>
                      {submitting
                        ? "Signing In..."
                        : requireForOrder
                        ? "Login & Place Order"
                        : "Login"}
                    </span>
                  </>
                ) : (
                  <>
                    <UserPlus size={15} aria-hidden="true" />
                    <span>
                      {submitting
                        ? "Creating Account..."
                        : requireForOrder
                        ? "Register & Place Order"
                        : "Create Account"}
                    </span>
                  </>
                )}
              </button>
            </form>

            <p
              style={{
                margin: "14px 0 0",
                fontSize: "0.72rem",
                color: TEXT_MUTED,
                lineHeight: 1.45,
              }}
            >
              Browsing, wishlisting, and adding to bag remain open anytime.
            </p>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}