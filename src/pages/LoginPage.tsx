import { useState, type FormEvent } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowLeft, ArrowRight, Eye, EyeOff, ShieldCheck } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { DayflowLogo } from "../components/brand/DayflowLogo";
import { Modal } from "../components/ui/Modal";
import { useDemoAuth, type DemoRole } from "../context/DemoAuthContext";

export function LoginPage() {
  const [selectedRole, setSelectedRole] = useState<Exclude<DemoRole, null>>("employee");
  const [showPassword, setShowPassword] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [help, setHelp] = useState<"forgot" | "signup" | null>(null);
  const navigate = useNavigate();
  const { login } = useDemoAuth();
  const isEmployee = selectedRole === "employee";

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    const nextErrors: Record<string, string> = {};
    if (!email.includes("@")) nextErrors.email = "Enter a valid work email.";
    if (password.length < 4) nextErrors.password = "Enter your password.";
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) return;
    setSubmitting(true);
    const authenticated = await login(email, password, selectedRole);
    setSubmitting(false);
    if (!authenticated) {
      setErrors({ auth: `Email or password does not match a ${isEmployee ? "employee" : "HR"} account.` });
      return;
    }
    navigate(isEmployee ? "/employee/dashboard" : "/admin/dashboard");
  };

  return (
    <main className="login-page">
      <section className="login-story">
        <video autoPlay muted loop playsInline aria-hidden="true">
          <source src="https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20260518_003132_8b7edcb6-c64d-4a52-a9ca-879942e122ad.mp4" type="video/mp4" />
        </video>
        <div className="login-story-overlay" />
        <div className="login-story-content">
          <DayflowLogo />
          <motion.div initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}>
            <span className="eyebrow">People, in rhythm.</span>
            <h1>One calm place for every workday.</h1>
            <p>Attendance, leave, payroll, and people operations—thoughtfully connected.</p>
          </motion.div>
          <div className="trust-note"><ShieldCheck size={18} /> Secure workspace access</div>
        </div>
      </section>

      <section className="login-form-side">
        <div className="login-mobile-logo"><DayflowLogo /></div>
        <Link to="/" className="back-link"><ArrowLeft size={16} /> Back to home</Link>
        <motion.div className="login-panel" initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.08, duration: 0.55, ease: [0.22, 1, 0.36, 1] }}>
          <div className="role-tabs" role="tablist" aria-label="Choose login role">
            {(["employee", "hr"] as const).map((role) => (
              <button
                key={role}
                type="button"
                role="tab"
                aria-selected={selectedRole === role}
                className={selectedRole === role ? "active" : ""}
                onClick={() => setSelectedRole(role)}
              >
                {role === "employee" ? "Employee Login" : "HR Login"}
              </button>
            ))}
          </div>

          <AnimatePresence mode="wait">
            <motion.div
              key={selectedRole}
              initial={{ opacity: 0, x: 12 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -12 }}
              transition={{ duration: 0.25 }}
            >
              <h2>{isEmployee ? "Welcome back" : "Welcome back, HR"}</h2>
              <p className="login-copy">
                {isEmployee
                  ? "Sign in to access your Dayflow workspace."
                  : "Sign in to manage your organization's people and operations."}
              </p>
              <form onSubmit={submit} noValidate>
                <label>
                  <span>{isEmployee ? "Email" : "Work Email"}</span>
                  <input className={errors.email ? "is-invalid" : ""} type="email" placeholder="you@company.com" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} required />
                  {errors.email && <small className="field-error">{errors.email}</small>}
                </label>
                <label>
                  <span>Password</span>
                  <div className="password-field">
                    <input className={errors.password ? "is-invalid" : ""} type={showPassword ? "text" : "password"} placeholder="Enter your password" autoComplete="current-password" value={password} onChange={(event) => setPassword(event.target.value)} required />
                    <button type="button" onClick={() => setShowPassword((value) => !value)} aria-label={showPassword ? "Hide password" : "Show password"}>
                      {showPassword ? <EyeOff size={19} /> : <Eye size={19} />}
                    </button>
                  </div>
                  {errors.password && <small className="field-error">{errors.password}</small>}
                </label>
                <div className="form-meta">
                  {!isEmployee && <span>Authorized HR and administrative access only.</span>}
                  <button type="button" onClick={() => setHelp("forgot")}>Forgot password?</button>
                </div>
                <motion.button className="primary-button login-submit" type="submit" whileHover={{ scale: 1.01 }} whileTap={{ scale: 0.98 }}>
                  {submitting ? "Signing in..." : isEmployee ? "Sign In" : "Sign In as HR"} <ArrowRight size={18} />
                </motion.button>
                {errors.auth && <small className="field-error">{errors.auth}</small>}
              </form>
              <p className="signup-copy">
                Demo: {isEmployee ? "rahil.masood@dayflow.com / demo123" : "aisha.khan@dayflow.com / admin123"}
              </p>
              {isEmployee && <p className="signup-copy">Don't have an account? <button type="button" onClick={() => setHelp("signup")}>Sign up</button></p>}
            </motion.div>
          </AnimatePresence>
        </motion.div>
        <p className="login-footer">© 2026 Dayflow. Built for better workdays.</p>
      </section>
      <Modal
        open={Boolean(help)}
        title={help === "signup" ? "Create an account" : "Reset password"}
        description="Demo accounts are stored in local JSON files. Account recovery is not connected."
        onClose={() => setHelp(null)}
        footer={<button type="button" className="secondary-button" onClick={() => setHelp(null)}>Back to sign in</button>}
      >
        <p className="modal-copy">Ask HR to add an employee account, then use the saved email and password to sign in.</p>
      </Modal>
    </main>
  );
}
