import React, { useState, useEffect, useRef, useMemo } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  X,
  Lock,
  UserPlus,
  Eye,
  EyeOff,
  Loader2,
  AlertCircle,
  CheckCircle2,
  ShieldCheck,
  Mail,
  ArrowLeft,
  Check,
  KeyRound,
} from "lucide-react";

const SURFACE_BG = "#14110f";
const SURFACE_ELEVATED = "#1d1815";
const TEXT_PRIMARY = "#f5efe6";
const TEXT_MUTED = "rgba(245, 239, 230, 0.72)";
const GOLD_ACCENT = "#d7ae68";
const GOLD_DARK_TEXT = "#14110f";
const BORDER_SUBTLE = "rgba(215, 174, 104, 0.24)";
const ERROR_COLOR = "#fca5a5";
const ERROR_BORDER = "rgba(248, 113, 113, 0.55)";
const ERROR_BG = "rgba(127, 29, 29, 0.25)";
const SUCCESS_COLOR = "#4ade80";
const SUCCESS_BG = "rgba(22, 101, 52, 0.22)";
const SUCCESS_BORDER = "rgba(74, 222, 128, 0.4)";

function getInputStyle(hasError, extra = {}) {
  return {
    width: "100%",
    minHeight: "42px",
    padding: "10px 12px",
    fontSize: "0.86rem",
    borderRadius: "6px",
    border: `1px solid ${hasError ? ERROR_BORDER : BORDER_SUBTLE}`,
    background: SURFACE_ELEVATED,
    color: TEXT_PRIMARY,
    outline: "none",
    boxSizing: "border-box",
    transition: "border-color 0.18s ease, box-shadow 0.18s ease",
    ...extra,
  };
}

function isValidEmail(raw) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(raw.trim());
}

function isValidNepalPhone(raw) {
  const cleaned = raw.replace(/[\s()-]/g, "");
  return /^(\+977)?9[6-8]\d{8}$/.test(cleaned) || /^0?1\d{6,7}$/.test(cleaned);
}

function getPasswordChecks(pw) {
  return {
    minLength: pw.length >= 6,
    mixedCase: /[A-Z]/.test(pw) && /[a-z]/.test(pw),
    numberOrSymbol: /\d/.test(pw) || /[^A-Za-z0-9]/.test(pw),
  };
}

function evaluatePasswordStrength(pw) {
  if (!pw) return { score: 0, label: "", color: "transparent" };
  const checks = getPasswordChecks(pw);
  let score = 0;
  if (checks.minLength) score += 1;
  if (pw.length >= 10) score += 1;
  if (checks.mixedCase) score += 1;
  if (checks.numberOrSymbol) score += 1;

  if (score <= 1) return { score: 1, label: "Weak", color: "#f87171" };
  if (score === 2) return { score: 2, label: "Fair", color: "#fbbf24" };
  if (score === 3) return { score: 3, label: "Good", color: "#d7ae68" };
  return { score: 4, label: "Strong", color: "#4ade80" };
}

export default function AuthModal({
  isOpen,
  initialMode = "login", // 'login' | 'register' | 'forgot'
  requireForOrder = false,
  requireForAdmin = false,
  prefillName = "",
  prefillPhone = "",
  onClose,
  onSuccess,
  onForgotPassword, // optional: async (email) => ({ ok, error })
  onToast,
}) {
  const [mode, setMode] = useState(initialMode);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [rememberMe, setRememberMe] = useState(true);
  const [acceptTerms, setAcceptTerms] = useState(false);

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [capsLockOn, setCapsLockOn] = useState(false);

  const [fieldErrors, setFieldErrors] = useState({});
  const [formError, setFormError] = useState("");
  const [resetSent, setResetSent] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const dialogRef = useRef(null);
  const firstInputRef = useRef(null);
  const prefersReducedMotion = useReducedMotion();

  const passwordChecks = useMemo(
    () => getPasswordChecks(password),
    [password]
  );

  const strength = useMemo(
    () => (mode === "register" ? evaluatePasswordStrength(password) : null),
    [mode, password]
  );

  useEffect(() => {
    if (!isOpen) return;

    setMode(
      ["login", "register", "forgot"].includes(initialMode)
        ? initialMode
        : "login"
    );
    setFormError("");
    setFieldErrors({});
    setResetSent(false);
    setSubmitting(false);
    setPassword("");
    setConfirmPassword("");
    setShowPassword(false);
    setShowConfirmPassword(false);
    setCapsLockOn(false);
    setAcceptTerms(false);
    if (prefillName) setName(prefillName);
    if (prefillPhone) setPhone(prefillPhone);

    const previousFocus = document.activeElement;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const focusTimer = setTimeout(() => {
      firstInputRef.current?.focus();
    }, 80);

    const onKeyDown = (e) => {
      if (e.key === "Escape" && !submitting) {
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
  }, [isOpen, initialMode, prefillName, prefillPhone, onClose, submitting]);

  const handleCapsLockCheck = (e) => {
    if (typeof e.getModifierState === "function") {
      setCapsLockOn(e.getModifierState("CapsLock"));
    }
  };

  const clearFieldError = (field) => {
    setFieldErrors((prev) => {
      if (!prev[field]) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });
    if (formError) setFormError("");
  };

  const switchMode = (nextMode) => {
    if (submitting || nextMode === mode) return;
    setMode(nextMode);
    setFormError("");
    setFieldErrors({});
    setResetSent(false);
    setConfirmPassword("");
    setShowPassword(false);
    setShowConfirmPassword(false);
    setCapsLockOn(false);
    setTimeout(() => firstInputRef.current?.focus(), 60);
  };

  const validateForm = () => {
    const errors = {};
    const trimmedName = name.trim();
    const trimmedEmail = email.trim().toLowerCase();
    const trimmedPhone = phone.trim();

    if (!trimmedEmail) {
      errors.email = "Email address is required.";
    } else if (!isValidEmail(trimmedEmail)) {
      errors.email = "Please enter a valid email address.";
    }

    if (mode === "forgot") {
      return errors;
    }

    if (mode === "register" && trimmedName.length < 2) {
      errors.name = "Please enter your full name.";
    }

    if (mode === "register" && trimmedPhone && !isValidNepalPhone(trimmedPhone)) {
      errors.phone =
        "Enter a valid Nepal number (e.g. 98XXXXXXXX or +97798XXXXXXXX).";
    }

    if (!password) {
      errors.password = "Password is required.";
    } else if (mode === "register" && password.length < 6) {
      errors.password = "Password must be at least 6 characters.";
    }

    if (mode === "register") {
      if (!confirmPassword) {
        errors.confirmPassword = "Please confirm your password.";
      } else if (confirmPassword !== password) {
        errors.confirmPassword = "Passwords do not match.";
      }

      if (!acceptTerms) {
        errors.terms = "Please accept the terms to create an account.";
      }
    }

    return errors;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitting) return;
    setFormError("");

    const errors = validateForm();
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }

    setFieldErrors({});
    setSubmitting(true);

    try {
      if (mode === "forgot") {
        if (typeof onForgotPassword === "function") {
          const res = await onForgotPassword(email.trim().toLowerCase());
          if (res && res.ok === false) {
            setFormError(res.error || "Could not send reset link.");
            return;
          }
        }
        setResetSent(true);
        onToast?.("If an account exists, a reset link has been sent.");
        return;
      }

      const result = await onSuccess?.(mode, {
        name: name.trim(),
        email: email.trim().toLowerCase(),
        phone: phone.trim(),
        password,
        rememberMe,
      });

      if (result && result.ok === false) {
        setFormError(result.error || "Authentication failed. Please try again.");
        return;
      }

      setPassword("");
      setConfirmPassword("");
      onToast?.(
        mode === "register"
          ? "Account created. Welcome to Sisterhood."
          : "Signed in successfully."
      );
      onClose?.();
    } catch (err) {
      setFormError(err?.message || "Authentication failed. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  const passwordsMatch =
    mode === "register" &&
    confirmPassword.length > 0 &&
    confirmPassword === password;

  const titleText =
    mode === "login"
      ? "Member Login"
      : mode === "register"
      ? "Create Account"
      : "Reset Password";

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: prefersReducedMotion ? 0.12 : 0.2 }}
          onClick={() => {
            if (!submitting) onClose?.();
          }}
          style={{
            position: "fixed",
            inset: 0,
            zIndex: "var(--z-auth, 1400)",
            backgroundColor: "rgba(0, 0, 0, 0.76)",
            backdropFilter: "blur(6px)",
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
                : { opacity: 0, y: 16, scale: 0.98 }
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
              maxWidth: "438px",
              maxHeight: "92vh",
              overflowY: "auto",
              backgroundColor: SURFACE_BG,
              color: TEXT_PRIMARY,
              border: `1px solid ${BORDER_SUBTLE}`,
              borderRadius: "12px",
              padding: "24px",
              boxShadow: "0 24px 60px rgba(0, 0, 0, 0.6)",
            }}
          >
            {/* Header */}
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
                  style={{ margin: 0, fontSize: "1.3rem", fontWeight: 500 }}
                >
                  {titleText}
                </h2>
              </div>

              <button
                type="button"
                disabled={submitting}
                onClick={onClose}
                aria-label="Close authentication modal"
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
                  flexShrink: 0,
                }}
              >
                <X size={16} aria-hidden="true" />
              </button>
            </div>

            {/* Context Banners */}
            {requireForOrder && mode !== "forgot" && (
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
                Sign in or create an account to confirm your order. Your bag and
                delivery details stay saved.
              </p>
            )}

            {requireForAdmin && mode !== "forgot" && (
              <div
                style={{
                  margin: "0 0 14px",
                  padding: "10px 12px",
                  borderRadius: "6px",
                  fontSize: "0.78rem",
                  lineHeight: 1.45,
                  color: GOLD_ACCENT,
                  background: "rgba(215, 174, 104, 0.1)",
                  border: `1px solid ${BORDER_SUBTLE}`,
                  display: "flex",
                  alignItems: "center",
                  gap: "8px",
                }}
              >
                <ShieldCheck size={16} aria-hidden="true" />
                <span>Admin credentials are required to access the console.</span>
              </div>
            )}

            {/* Mode Switcher (hidden in Forgot Password view) */}
            {mode !== "forgot" ? (
              <div
                role="tablist"
                aria-label="Authentication mode"
                style={{
                  display: "grid",
                  gridTemplateColumns: "1fr 1fr",
                  gap: "6px",
                  padding: "4px",
                  borderRadius: "8px",
                  background: SURFACE_ELEVATED,
                  border: `1px solid ${BORDER_SUBTLE}`,
                  marginBottom: "18px",
                }}
              >
                {["login", "register"].map((tab) => {
                  const active = mode === tab;
                  return (
                    <button
                      key={tab}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      disabled={submitting}
                      onClick={() => switchMode(tab)}
                      style={{
                        minHeight: "36px",
                        borderRadius: "6px",
                        fontSize: "0.8rem",
                        fontWeight: 600,
                        border: "none",
                        cursor: submitting ? "wait" : "pointer",
                        background: active ? GOLD_ACCENT : "transparent",
                        color: active ? GOLD_DARK_TEXT : TEXT_MUTED,
                        transition:
                          "background-color 0.18s ease, color 0.18s ease",
                      }}
                    >
                      {tab === "login" ? "Login" : "Register"}
                    </button>
                  );
                })}
              </div>
            ) : (
              <button
                type="button"
                disabled={submitting}
                onClick={() => switchMode("login")}
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "6px",
                  marginBottom: "14px",
                  fontSize: "0.78rem",
                  color: GOLD_ACCENT,
                  cursor: "pointer",
                }}
              >
                <ArrowLeft size={14} aria-hidden="true" />
                <span>Back to Login</span>
              </button>
            )}

            {/* Forgot Password Confirmation */}
            {mode === "forgot" && resetSent ? (
              <div
                style={{
                  padding: "16px",
                  borderRadius: "8px",
                  background: SUCCESS_BG,
                  border: `1px solid ${SUCCESS_BORDER}`,
                  color: TEXT_PRIMARY,
                  display: "grid",
                  gap: "8px",
                }}
              >
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "8px",
                    color: SUCCESS_COLOR,
                    fontWeight: 600,
                    fontSize: "0.88rem",
                  }}
                >
                  <CheckCircle2 size={18} aria-hidden="true" />
                  <span>Reset link requested</span>
                </div>
                <p
                  style={{
                    margin: 0,
                    fontSize: "0.8rem",
                    lineHeight: 1.5,
                    color: TEXT_MUTED,
                  }}
                >
                  If an account exists for <strong>{email.trim()}</strong>, we
                  have sent password reset instructions. Check your inbox and
                  spam folder.
                </p>
                <button
                  type="button"
                  onClick={() => switchMode("login")}
                  style={{
                    marginTop: "6px",
                    minHeight: "40px",
                    borderRadius: "6px",
                    border: "none",
                    background: GOLD_ACCENT,
                    color: GOLD_DARK_TEXT,
                    fontWeight: 600,
                    fontSize: "0.8rem",
                    cursor: "pointer",
                  }}
                >
                  Return to Login
                </button>
              </div>
            ) : (
              <form
                onSubmit={handleSubmit}
                noValidate
                style={{ display: "grid", gap: "12px" }}
              >
                {mode === "forgot" && (
                  <p
                    style={{
                      margin: 0,
                      fontSize: "0.8rem",
                      lineHeight: 1.45,
                      color: TEXT_MUTED,
                    }}
                  >
                    Enter your registered email address and we&apos;ll send you
                    a link to reset your password.
                  </p>
                )}

                <AnimatePresence mode="wait" initial={false}>
                  {mode === "register" && (
                    <motion.div
                      key="register-extra"
                      initial={
                        prefersReducedMotion ? false : { opacity: 0, y: -6 }
                      }
                      animate={{ opacity: 1, y: 0 }}
                      exit={
                        prefersReducedMotion ? undefined : { opacity: 0, y: -6 }
                      }
                      transition={{ duration: 0.16 }}
                      style={{ display: "grid", gap: "12px" }}
                    >
                      <div>
                        <input
                          ref={mode === "register" ? firstInputRef : undefined}
                          type="text"
                          autoComplete="name"
                          aria-label="Full Name"
                          aria-invalid={Boolean(fieldErrors.name)}
                          placeholder="Full Name"
                          value={name}
                          onChange={(e) => {
                            setName(e.target.value);
                            clearFieldError("name");
                          }}
                          style={getInputStyle(Boolean(fieldErrors.name))}
                        />
                        {fieldErrors.name && (
                          <span
                            style={{
                              display: "block",
                              marginTop: "4px",
                              fontSize: "0.73rem",
                              color: ERROR_COLOR,
                            }}
                          >
                            {fieldErrors.name}
                          </span>
                        )}
                      </div>

                      <div>
                        <input
                          type="tel"
                          autoComplete="tel"
                          aria-label="Mobile Number"
                          aria-invalid={Boolean(fieldErrors.phone)}
                          placeholder="Mobile Number (+977 / 98XXXXXXXX)"
                          value={phone}
                          onChange={(e) => {
                            setPhone(e.target.value);
                            clearFieldError("phone");
                          }}
                          style={getInputStyle(Boolean(fieldErrors.phone))}
                        />
                        {fieldErrors.phone && (
                          <span
                            style={{
                              display: "block",
                              marginTop: "4px",
                              fontSize: "0.73rem",
                              color: ERROR_COLOR,
                            }}
                          >
                            {fieldErrors.phone}
                          </span>
                        )}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>

                <div>
                  <div style={{ position: "relative" }}>
                    <input
                      ref={mode !== "register" ? firstInputRef : undefined}
                      type="email"
                      autoComplete="email"
                      aria-label="Email Address"
                      aria-invalid={Boolean(fieldErrors.email)}
                      placeholder="Email Address"
                      value={email}
                      onChange={(e) => {
                        setEmail(e.target.value);
                        clearFieldError("email");
                      }}
                      style={getInputStyle(Boolean(fieldErrors.email), {
                        paddingLeft: "36px",
                      })}
                    />
                    <Mail
                      size={15}
                      aria-hidden="true"
                      style={{
                        position: "absolute",
                        left: "12px",
                        top: "50%",
                        transform: "translateY(-50%)",
                        color: TEXT_MUTED,
                        pointerEvents: "none",
                      }}
                    />
                  </div>
                  {fieldErrors.email && (
                    <span
                      style={{
                        display: "block",
                        marginTop: "4px",
                        fontSize: "0.73rem",
                        color: ERROR_COLOR,
                      }}
                    >
                      {fieldErrors.email}
                    </span>
                  )}
                </div>

                {mode !== "forgot" && (
                  <div>
                    <div style={{ position: "relative" }}>
                      <input
                        type={showPassword ? "text" : "password"}
                        autoComplete={
                          mode === "register"
                            ? "new-password"
                            : "current-password"
                        }
                        aria-label="Password"
                        aria-invalid={Boolean(fieldErrors.password)}
                        placeholder={
                          mode === "register"
                            ? "Password (min 6 characters)"
                            : "Password"
                        }
                        value={password}
                        onKeyUp={handleCapsLockCheck}
                        onKeyDown={handleCapsLockCheck}
                        onBlur={() => setCapsLockOn(false)}
                        onChange={(e) => {
                          setPassword(e.target.value);
                          clearFieldError("password");
                        }}
                        style={getInputStyle(Boolean(fieldErrors.password), {
                          paddingRight: "42px",
                        })}
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((prev) => !prev)}
                        aria-label={
                          showPassword ? "Hide password" : "Show password"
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
                        {showPassword ? (
                          <EyeOff size={16} aria-hidden="true" />
                        ) : (
                          <Eye size={16} aria-hidden="true" />
                        )}
                      </button>
                    </div>

                    {capsLockOn && (
                      <span
                        style={{
                          display: "inline-flex",
                          alignItems: "center",
                          gap: "4px",
                          marginTop: "4px",
                          fontSize: "0.72rem",
                          color: "#fbbf24",
                        }}
                      >
                        <KeyRound size={12} aria-hidden="true" />
                        <span>Caps Lock is on</span>
                      </span>
                    )}

                    {fieldErrors.password && (
                      <span
                        style={{
                          display: "block",
                          marginTop: "4px",
                          fontSize: "0.73rem",
                          color: ERROR_COLOR,
                        }}
                      >
                        {fieldErrors.password}
                      </span>
                    )}

                    {mode === "register" && password.length > 0 && strength && (
                      <div style={{ marginTop: "8px" }}>
                        <div
                          style={{
                            display: "grid",
                            gridTemplateColumns: "repeat(4, 1fr)",
                            gap: "4px",
                            height: "4px",
                          }}
                        >
                          {[1, 2, 3, 4].map((level) => (
                            <div
                              key={level}
                              style={{
                                borderRadius: "999px",
                                background:
                                  strength.score >= level
                                    ? strength.color
                                    : "rgba(245, 239, 230, 0.14)",
                                transition: "background-color 0.2s ease",
                              }}
                            />
                          ))}
                        </div>
                        <div
                          style={{
                            display: "flex",
                            justifyContent: "space-between",
                            alignItems: "center",
                            marginTop: "5px",
                            fontSize: "0.71rem",
                          }}
                        >
                          <span style={{ color: strength.color }}>
                            Strength: {strength.label}
                          </span>
                        </div>

                        <div
                          style={{
                            display: "grid",
                            gridTemplateColumns: "repeat(3, auto)",
                            gap: "6px 10px",
                            marginTop: "6px",
                            fontSize: "0.69rem",
                          }}
                        >
                          {[
                            {
                              ok: passwordChecks.minLength,
                              text: "6+ chars",
                            },
                            {
                              ok: passwordChecks.mixedCase,
                              text: "Upper & lower",
                            },
                            {
                              ok: passwordChecks.numberOrSymbol,
                              text: "Number/symbol",
                            },
                          ].map((rule) => (
                            <span
                              key={rule.text}
                              style={{
                                display: "inline-flex",
                                alignItems: "center",
                                gap: "3px",
                                color: rule.ok ? SUCCESS_COLOR : TEXT_MUTED,
                              }}
                            >
                              <Check size={11} aria-hidden="true" />
                              <span>{rule.text}</span>
                            </span>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {mode === "register" && (
                  <>
                    <div>
                      <div style={{ position: "relative" }}>
                        <input
                          type={showConfirmPassword ? "text" : "password"}
                          autoComplete="new-password"
                          aria-label="Confirm Password"
                          aria-invalid={Boolean(fieldErrors.confirmPassword)}
                          placeholder="Confirm Password"
                          value={confirmPassword}
                          onChange={(e) => {
                            setConfirmPassword(e.target.value);
                            clearFieldError("confirmPassword");
                          }}
                          style={getInputStyle(
                            Boolean(fieldErrors.confirmPassword),
                            { paddingRight: "42px" }
                          )}
                        />
                        <button
                          type="button"
                          onClick={() =>
                            setShowConfirmPassword((prev) => !prev)
                          }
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

                      {fieldErrors.confirmPassword ? (
                        <span
                          style={{
                            display: "block",
                            marginTop: "4px",
                            fontSize: "0.73rem",
                            color: ERROR_COLOR,
                          }}
                        >
                          {fieldErrors.confirmPassword}
                        </span>
                      ) : (
                        passwordsMatch && (
                          <span
                            style={{
                              display: "inline-flex",
                              alignItems: "center",
                              gap: "4px",
                              marginTop: "4px",
                              fontSize: "0.73rem",
                              color: SUCCESS_COLOR,
                            }}
                          >
                            <CheckCircle2 size={12} aria-hidden="true" />
                            <span>Passwords match</span>
                          </span>
                        )
                      )}
                    </div>

                    <div>
                      <label
                        style={{
                          display: "flex",
                          alignItems: "flex-start",
                          gap: "8px",
                          fontSize: "0.74rem",
                          color: TEXT_MUTED,
                          lineHeight: 1.4,
                          cursor: "pointer",
                        }}
                      >
                        <input
                          type="checkbox"
                          checked={acceptTerms}
                          onChange={(e) => {
                            setAcceptTerms(e.target.checked);
                            clearFieldError("terms");
                          }}
                          style={{
                            marginTop: "2px",
                            accentColor: GOLD_ACCENT,
                            cursor: "pointer",
                          }}
                        />
                        <span>
                          I agree to Sisterhood Atelier&apos;s Terms of Service
                          and Privacy Policy.
                        </span>
                      </label>
                      {fieldErrors.terms && (
                        <span
                          style={{
                            display: "block",
                            marginTop: "4px",
                            fontSize: "0.73rem",
                            color: ERROR_COLOR,
                          }}
                        >
                          {fieldErrors.terms}
                        </span>
                      )}
                    </div>
                  </>
                )}

                {mode === "login" && (
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      gap: "12px",
                      fontSize: "0.76rem",
                    }}
                  >
                    <label
                      style={{
                        display: "inline-flex",
                        alignItems: "center",
                        gap: "7px",
                        color: TEXT_MUTED,
                        cursor: "pointer",
                      }}
                    >
                      <input
                        type="checkbox"
                        checked={rememberMe}
                        onChange={(e) => setRememberMe(e.target.checked)}
                        style={{ accentColor: GOLD_ACCENT, cursor: "pointer" }}
                      />
                      <span>Remember me</span>
                    </label>

                    <button
                      type="button"
                      onClick={() => switchMode("forgot")}
                      style={{
                        color: GOLD_ACCENT,
                        fontSize: "0.76rem",
                        cursor: "pointer",
                      }}
                    >
                      Forgot password?
                    </button>
                  </div>
                )}

                {formError && (
                  <div
                    role="alert"
                    style={{
                      display: "flex",
                      alignItems: "flex-start",
                      gap: "8px",
                      padding: "10px 12px",
                      borderRadius: "6px",
                      fontSize: "0.78rem",
                      lineHeight: 1.4,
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
                    <span>{formError}</span>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  style={{
                    marginTop: "4px",
                    width: "100%",
                    minHeight: "44px",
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
                    opacity: submitting ? 0.8 : 1,
                  }}
                >
                  {submitting ? (
                    <>
                      <Loader2
                        size={16}
                        aria-hidden="true"
                        style={{ animation: "spin 0.8s linear infinite" }}
                      />
                      <span>
                        {mode === "login"
                          ? "Signing In..."
                          : mode === "register"
                          ? "Creating Account..."
                          : "Sending Link..."}
                      </span>
                    </>
                  ) : mode === "login" ? (
                    <>
                      <Lock size={15} aria-hidden="true" />
                      <span>
                        {requireForOrder ? "Login & Place Order" : "Login"}
                      </span>
                    </>
                  ) : mode === "register" ? (
                    <>
                      <UserPlus size={15} aria-hidden="true" />
                      <span>
                        {requireForOrder
                          ? "Register & Place Order"
                          : "Create Account"}
                      </span>
                    </>
                  ) : (
                    <>
                      <Mail size={15} aria-hidden="true" />
                      <span>Send Reset Link</span>
                    </>
                  )}
                </button>
              </form>
            )}

            <p
              style={{
                margin: "14px 0 0",
                fontSize: "0.72rem",
                color: TEXT_MUTED,
                lineHeight: 1.45,
                textAlign: "center",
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