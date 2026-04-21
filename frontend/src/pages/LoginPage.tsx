import { FormEvent, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

type LoginRole = "STUDENT" | "FACULTY" | "ADMIN";

export function LoginPage() {
  const navigate = useNavigate();
  const { login } = useAuth();
  const [role, setRole] = useState<LoginRole>("STUDENT");
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    setLoading(true);

    try {
      await login(identifier, password);
      navigate("/");
    } catch (requestError: any) {
      setError(requestError?.response?.data?.message ?? "Login failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="erp-login-layout">
      <form className="erp-login-card" onSubmit={onSubmit}>
        <div className="erp-login-banner">
          <h1>Student Registration and Enrollment System</h1>
          <p>Secure Access Portal</p>
        </div>

        <div className="erp-role-tabs">
          <button type="button" className={role === "STUDENT" ? "active" : ""} onClick={() => setRole("STUDENT")}>
            STUDENT
          </button>
          <button type="button" className={role === "FACULTY" ? "active" : ""} onClick={() => setRole("FACULTY")}>
            HOD/ADV/FACULTY
          </button>
          <button type="button" className={role === "ADMIN" ? "active" : ""} onClick={() => setRole("ADMIN")}>
            ADMIN
          </button>
        </div>

        <div className="form-grid">
          <label>
            {role === "STUDENT" ? "REGISTRATION NUMBER / EMAIL" : "EMAIL"}
            <input
              value={identifier}
              onChange={(event) => setIdentifier(event.target.value)}
              placeholder={role === "STUDENT" ? "Enter RegNo. or Email" : "Enter Email"}
              required
            />
          </label>

          <label>
            <span className="label-inline">
              PASSWORD
              <a href="#" onClick={(event) => event.preventDefault()}>
                Forgot Password?
              </a>
            </span>
            <input
              type="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              required
            />
          </label>

          {error ? <p className="error">{error}</p> : null}

          <button className="btn-primary" type="submit" disabled={loading}>
            {loading ? "Logging in..." : `Log in as ${role === "STUDENT" ? "Student" : role === "ADMIN" ? "Admin" : "Faculty"}`}
          </button>

          <p className="erp-login-note">
            New student? <Link to="/register">Create account</Link>
          </p>
        </div>
      </form>
    </div>
  );
}

