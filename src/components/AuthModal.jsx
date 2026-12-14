import React, { useState, useEffect } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { X, Lock, UserPlus } from "lucide-react";

const SURFACE_BG = "#14110f";
const SURFACE_ELEVATED = "#1d1815";
const TEXT_PRIMARY = "#f5efe6";
const TEXT_MUTED = "rgba(245, 239, 230, 0.72)";
const GOLD_ACCENT = "#d7ae68";
const GOLD_DARK_TEXT = "#14110f";
const BORDER_SUBTLE = "rgba(215, 174, 104, 0.24)";

const inputStyle = {
  width: "100%",
  padding: "10px 12px",
  fontSize: "0.85rem",
  borderRadius: "6px",
  border: `1px solid ${BORDER_SUBTLE}`,
  background: SURFACE_ELEVATED,
  color: TEXT_PRIMARY,
  outline: "none",
  boxSizing: "border-box",
};

export default function AuthModal({
  isOpen,
  initialMode = "login", // 'login' | 'register'
  requireForOrder = false,
  prefillName = "",
  prefillPhone = "",
  onClose,
  onSuccess,
}) {
  const [mode, setMode] = useState(initialMode);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    if (!isOpen) return;
    setMode(initialMode);
    setError("");
    setPassword("");
    if (prefillName) setName(prefillName);
    if (prefillPhone) setPhone(prefillPhone);

    const onKeyDown = (e) => {
      if (e.key === "Escape") onClose?.();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen, initialMode, prefillName, prefillPhone, onClose]);

  const handleSubmit = (e) => {
    e.preventDefault();
    setError("");

    if (!email.trim() || !password.trim()) {
      setError("Please enter your email and password.");
      return;
    }
    if (mode === "register" && !name.trim()) {
      setError("Please enter your full name to register.");
      return;
    }

    const result = onSuccess?.(mode, {
      name: name.trim(),
      email: email.trim(),
      phone: phone.trim(),
      password,
    });

    if (result && result.ok === false && result.error) {
      setError(result.error);
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 1400,
            backgroundColor: "rgba(0, 0, 0, 0.72)",
            backdropFilter: "blur(4px)",
            display: "grid",
            placeItems: "center",
            padding: "16px",
          }}
        >
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label={mode === "login" ? "Login" : "Create Account"}
            initial={{ opacity: 0, y: 14, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.98 }}
            transition={{ duration: 0.22 }}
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
                    fontSize: "0.68rem",
                    letterSpacing: "0.14em",
                    textTransform: "uppercase",
                    color: GOLD_ACCENT,
                    marginBottom: "4px",
                  }}
                >
                  SISTERHOOD ATELIER
                </span>
                <h2 style={{ margin: 0, fontSize: "1.2rem", fontWeight: 500 }}>
                  {mode === "login" ? "Member Login" : "Create Account"}
                </h2>
              </div>

              <button
                type="button"
                onClick={onClose}
                aria-label="Close authentication modal"
                style={{
                  width: "32px",
                  height: "32px",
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
                <X size={16} />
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
              style={{
                display: "grid",
                gridTemplateColumns: "1fr 1fr",
                gap: "8px",
                marginBottom: "16px",
              }}
            >
              <button
                type="button"
                onClick={() => {
                  setMode("login");
                  setError("");
                }}
                style={{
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
                onClick={() => {
                  setMode("register");
                  setError("");
                }}
                style={{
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
              style={{ display: "grid", gap: "12px" }}
            >
              {mode === "register" && (
                <>
                  <input
                    type="text"
                    placeholder="Full Name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    style={inputStyle}
                  />
                  <input
                    type="tel"
                    placeholder="Mobile Number (+977 / 98XXXXXXXX)"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    style={inputStyle}
                  />
                </>
              )}

              <input
                type="email"
                placeholder="Email Address"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                style={inputStyle}
              />

              <input
                type="password"
                placeholder="Password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                style={inputStyle}
              />

              {error && (
                <p
                  style={{
                    margin: 0,
                    fontSize: "0.78rem",
                    color: "#f87171",
                  }}
                >
                  {error}
                </p>
              )}

              <button
                type="submit"
                style={{
                  marginTop: "4px",
                  width: "100%",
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
                  cursor: "pointer",
                }}
              >
                {mode === "login" ? (
                  <>
                    <Lock size={15} />
                    <span>
                      {requireForOrder ? "Login & Place Order" : "Login"}
                    </span>
                  </>
                ) : (
                  <>
                    <UserPlus size={15} />
                    <span>
                      {requireForOrder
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