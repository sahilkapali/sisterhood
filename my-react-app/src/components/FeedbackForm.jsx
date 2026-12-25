import { useState } from "react";
import { apiRequest } from "../utils/api.js";

export default function FeedbackForm({ onSubmitted }) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [rating, setRating] = useState(5);
  const [message, setMessage] = useState("");
  const [status, setStatus] = useState({ type: "", text: "" });
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    if (loading) return;

    setLoading(true);
    setStatus({ type: "", text: "" });

    try {
      const data = await apiRequest("/feedback", {
        method: "POST",
        body: JSON.stringify({ name, email, rating, message }),
      });

      const confirmation =
        data?.message || "Thank you! Your feedback has been sent.";
      setStatus({ type: "success", text: confirmation });
      setName("");
      setEmail("");
      setRating(5);
      setMessage("");
      onSubmitted?.(confirmation);
    } catch (err) {
      setStatus({
        type: "error",
        text: err?.message || "Failed to send feedback.",
      });
    } finally {
      setLoading(false);
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      style={{ display: "flex", flexDirection: "column", gap: "14px", width: "100%" }}
    >
      <div>
        <label style={{ display: "block", fontSize: "13px", marginBottom: "5px" }}>
          Name (optional)
        </label>
        <input
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Your name"
          style={{
            width: "100%",
            padding: "9px 12px",
            borderRadius: "8px",
            backgroundColor: "#211c19",
            color: "#f5efe6",
            border: "1px solid rgba(215, 174, 104, 0.35)",
            fontSize: "14px",
          }}
        />
      </div>

      <div>
        <label style={{ display: "block", fontSize: "13px", marginBottom: "5px" }}>
          Email (optional, for reply)
        </label>
        <input
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="you@example.com"
          style={{
            width: "100%",
            padding: "9px 12px",
            borderRadius: "8px",
            backgroundColor: "#211c19",
            color: "#f5efe6",
            border: "1px solid rgba(215, 174, 104, 0.35)",
            fontSize: "14px",
          }}
        />
      </div>

      <div>
        <label style={{ display: "block", fontSize: "13px", marginBottom: "5px" }}>
          Rating
        </label>
        <select
          value={rating}
          onChange={(e) => setRating(Number(e.target.value))}
          style={{
            width: "100%",
            padding: "9px 12px",
            borderRadius: "8px",
            backgroundColor: "#211c19",
            color: "#f5efe6",
            border: "1px solid rgba(215, 174, 104, 0.35)",
            fontSize: "14px",
          }}
        >
          <option value={5}>5 - Excellent</option>
          <option value={4}>4 - Good</option>
          <option value={3}>3 - Okay</option>
          <option value={2}>2 - Needs work</option>
          <option value={1}>1 - Poor</option>
        </select>
      </div>

      <div>
        <label style={{ display: "block", fontSize: "13px", marginBottom: "5px" }}>
          Message
        </label>
        <textarea
          required
          minLength={5}
          rows={4}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder="Share your thoughts about Sisterhood..."
          style={{
            width: "100%",
            padding: "9px 12px",
            borderRadius: "8px",
            backgroundColor: "#211c19",
            color: "#f5efe6",
            border: "1px solid rgba(215, 174, 104, 0.35)",
            fontSize: "14px",
            resize: "vertical",
          }}
        />
      </div>

      {status.text && (
        <p
          style={{
            margin: 0,
            fontSize: "13px",
            color: status.type === "error" ? "#f87171" : "#34d399",
          }}
        >
          {status.text}
        </p>
      )}

      <button
        type="submit"
        disabled={loading}
        style={{
          width: "100%",
          padding: "11px 14px",
          borderRadius: "8px",
          backgroundColor: "#d7ae68",
          color: "#14110f",
          fontWeight: 700,
          border: "none",
          cursor: loading ? "not-allowed" : "pointer",
          opacity: loading ? 0.65 : 1,
        }}
      >
        {loading ? "Sending..." : "Send Feedback"}
      </button>
    </form>
  );
}