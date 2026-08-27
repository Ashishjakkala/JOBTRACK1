import { useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import client from "../api/client";
import "../App.css";

function ResetPassword() {
  const { uid, token } = useParams();
  const navigate = useNavigate();
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleSubmit = (e) => {
    e.preventDefault();
    setError("");

    if (password.length < 8) {
      setError("Password must be at least 8 characters.");
      return;
    }
    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setLoading(true);

    client
      .post("/auth/password-reset/confirm/", {
        uid,
        token,
        new_password: password,
      })
      .then(() => {
        setSuccess(true);
        setTimeout(() => navigate("/"), 2000);
      })
      .catch(() => {
        setError("This reset link is invalid or has expired.");
      })
      .finally(() => setLoading(false));
  };

  return (
    <div className="login-wrap">
      <div className="login-card">
        <h1>Set New Password</h1>

        {success ? (
          <p className="success-text">
            Password updated. Redirecting to log in...
          </p>
        ) : (
          <form onSubmit={handleSubmit}>
            <div className="field">
              <label>New Password</label>
              <input
                type="password"
                className="input"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoFocus
                required
              />
            </div>

            <div className="field">
              <label>Confirm Password</label>
              <input
                type="password"
                className="input"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                required
              />
            </div>

            {error && <p className="error-text">{error}</p>}

            <button
              type="submit"
              className="btn btn-primary"
              style={{ width: "100%" }}
              disabled={loading}
            >
              {loading ? "Updating..." : "Update Password"}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}

export default ResetPassword;