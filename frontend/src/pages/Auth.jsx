
import { useEffect, useState } from "react";
import { GoogleLogin } from "@react-oauth/google";

function Auth({ onAuthenticated }) {
  const API =  "https://studysync-backend-mtgo.onrender.com/api/auth";

  const [isRegister, setIsRegister] = useState(false);
  const [form, setForm] = useState({
    fullName: "",
    email: "",
    password: "",
  });

  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    const verifyAccount = async () => {
      const params = new URLSearchParams(window.location.search);
      const token = params.get("token");

      if (!window.location.pathname.includes("/verify-email") || !token) {
        return;
      }

      setLoading(true);

      try {
        const response = await fetch(`${API}/verify-email`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ token }),
        });

        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.message || "Verification failed");
        }

        localStorage.setItem("studysyncToken", data.token);
        localStorage.setItem("studysyncUser", JSON.stringify(data.user));

        window.history.replaceState({}, "", "/");

        onAuthenticated(data.user);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    verifyAccount();
  }, [onAuthenticated]);

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setMessage("");
    setError("");

    try {
      const endpoint = isRegister ? "register" : "login";

      const response = await fetch(`${API}/${endpoint}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Authentication failed");
      }

      if (isRegister) {
        setMessage(data.message);
        setForm({ fullName: "", email: "", password: "" });
      } else {
        localStorage.setItem("studysyncToken", data.token);
        localStorage.setItem("studysyncUser", JSON.stringify(data.user));
        onAuthenticated(data.user);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleSuccess = async (credentialResponse) => {
    setLoading(true);
    setError("");
    setMessage("");

    try {
      const response = await fetch(`${API}/google`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          credential: credentialResponse.credential,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Google login failed");
      }

      localStorage.setItem("studysyncToken", data.token);
      localStorage.setItem("studysyncUser", JSON.stringify(data.user));

      onAuthenticated(data.user);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  if (loading && window.location.pathname.includes("/verify-email")) {
    return (
      <div className="auth-page">
        <div className="auth-card">
          <h2>Verifying your email...</h2>
          <p>Please wait.</p>
        </div>
      </div>
    );
  }

  if (window.location.pathname.includes("/verify-email") && error) {
    return (
      <div className="auth-page">
        <div className="auth-card">
          <h2>Email Verification</h2>
          <p className="auth-error">{error}</p>
          <button onClick={() => {
            window.history.replaceState({}, "", "/");
            setError("");
          }}>
            Back to Login
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="auth-page">
      <div className="auth-card">
        <div className="auth-logo">✦ StudySync</div>

        <h1>{isRegister ? "Create Account" : "Welcome Back"}</h1>
        <p className="auth-subtitle">
          {isRegister
            ? "Create your account and start planning your studies."
            : "Login to continue your study journey."}
        </p>

        <form onSubmit={handleSubmit}>
          {isRegister && (
            <div className="auth-field">
              <label>Full Name</label>
              <input
                name="fullName"
                value={form.fullName}
                onChange={handleChange}
                placeholder="Enter your full name"
                required
              />
            </div>
          )}

          <div className="auth-field">
            <label>Email Address</label>
            <input
              type="email"
              name="email"
              value={form.email}
              onChange={handleChange}
              placeholder="Enter your email"
              required
            />
          </div>

          <div className="auth-field">
            <label>Password</label>
            <input
              type="password"
              name="password"
              value={form.password}
              onChange={handleChange}
              placeholder="Minimum 8 characters"
              minLength={8}
              required
            />
          </div>

          <button className="auth-submit" disabled={loading}>
            {loading
              ? "Please wait..."
              : isRegister
                ? "Create Account"
                : "Login"}
          </button>
        </form>

        {message && <p className="auth-success">{message}</p>}
        {error && <p className="auth-error">{error}</p>}

        <div className="auth-divider">
          <span>OR CONTINUE WITH</span>
        </div>

        <div className="google-login">
          <GoogleLogin
            onSuccess={handleGoogleSuccess}
            onError={() => setError("Google Sign-In was unsuccessful")}
            theme="outline"
            size="large"
            width="280"
            text="continue_with"
          />
        </div>

        <p className="auth-switch">
          {isRegister
            ? "Already have an account?"
            : "Don't have an account?"}

          <button
            type="button"
            onClick={() => {
              setIsRegister(!isRegister);
              setMessage("");
              setError("");
              setForm({ fullName: "", email: "", password: "" });
            }}
          >
            {isRegister ? " Login" : " Register"}
          </button>
        </p>
      </div>
    </div>
  );
}

export default Auth;
