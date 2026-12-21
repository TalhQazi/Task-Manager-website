import { useEffect, useMemo, useState, type FormEvent } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { motion, AnimatePresence, MotionConfig, type Variants } from "framer-motion";
import { getAuthState, setAuthState, type UserRole } from "@/lib/auth";
import { login, setupPassword, requestForgotPassword, resetPasswordWithCode } from "@/lib/apiClient";
import { setEmployeeAuth } from "@/Employee/lib/auth";
import {
  Eye,
  EyeOff,
  Lock,
  User,
  LogIn,
  KeyRound,
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Mail,
  Clock,
  ShieldCheck,
  Wrench,
  CalendarDays,
  CheckSquare,
  Users,
  BarChart3,
  Layers,
  FileText,
} from "lucide-react";
import { useTheme } from "@/contexts/ThemeContext";

type Step =
  | "login"
  | "setup-password"
  | "password-done"
  | "no-role"
  | "forgot-password"
  | "reset-password";

const EMPLOYEE_ROLES = ["employee", "team-lead", "coder"];
const ADMIN_ROLES = ["admin", "super-admin", "manager", "developer"];

// Verified store listings; override via env when needed.
const DEFAULT_APP_STORE_URL =
  "https://apps.apple.com/us/app/task-manager-pro/id6804164089";
const DEFAULT_GOOGLE_PLAY_URL =
  "https://play.google.com/store/apps/details?id=app.rork.employee_mobile_app_50y6sgn";

function resolveStoreUrl(raw: unknown): string | null {
  const value = typeof raw === "string" ? raw.trim() : "";
  if (!value) return null;
  if (!/^https:\/\//i.test(value)) return null;
  if (/coming[-_]?soon/i.test(value)) return null;
  return value;
}

const APP_STORE_URL =
  resolveStoreUrl(import.meta.env.VITE_APP_STORE_URL) || DEFAULT_APP_STORE_URL;
const GOOGLE_PLAY_URL =
  resolveStoreUrl(import.meta.env.VITE_GOOGLE_PLAY_URL) || DEFAULT_GOOGLE_PLAY_URL;

const PLATFORM_FEATURES = [
  { label: "Projects", icon: Wrench },
  { label: "Schedule", icon: CalendarDays },
  { label: "Tasks", icon: CheckSquare },
  { label: "Employees", icon: Users },
  { label: "Analytics", icon: BarChart3 },
  { label: "Documents", icon: Layers },
  { label: "Reports", icon: FileText },
] as const;

const easeOut = [0.22, 1, 0.36, 1] as const;

const stepVariants: Variants = {
  initial: { opacity: 0, y: 12 },
  animate: { opacity: 1, y: 0, transition: { duration: 0.28, ease: easeOut } },
  exit: { opacity: 0, y: -8, transition: { duration: 0.18, ease: easeOut } },
};

const alertVariants: Variants = {
  hidden: { opacity: 0, y: -4, scale: 0.98 },
  visible: { opacity: 1, y: 0, scale: 1, transition: { duration: 0.2, ease: easeOut } },
  exit: { opacity: 0, y: -4, scale: 0.98, transition: { duration: 0.14 } },
};

function isNetworkError(err: unknown): boolean {
  if (!(err instanceof Error)) return false;
  const msg = err.message.toLowerCase();
  return (
    err.name === "TypeError" ||
    msg.includes("failed to fetch") ||
    msg.includes("network") ||
    msg.includes("timeout") ||
    msg.includes("unable to connect") ||
    msg.includes("load failed") ||
    msg.includes("offline")
  );
}

const inputBaseClass =
  "box-border w-full min-h-[48px] h-12 rounded-[10px] border border-[#a8d8f1]/85 bg-[#17334a] text-[#f5f8fc] placeholder:text-[#9cb6cb] text-base leading-normal transition-colors duration-150 focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-[2px] focus-visible:outline-[#70e6ff] focus:border-[#70e6ff] hover:border-[#c8e7f8]";

const primaryButtonClass =
  "w-full min-h-[52px] h-[52px] rounded-[12px] text-white text-[18px] sm:text-[19px] font-bold tracking-[0.01em] bg-[linear-gradient(180deg,#ff2534_0%,#da001d_52%,#a8000d_100%)] border border-[#ff707a]/45 shadow-[0_6px_22px_rgba(226,0,25,0.42),inset_0_1px_0_rgba(255,255,255,0.28)] hover:brightness-110 active:brightness-95 transition-all duration-150 disabled:opacity-65 disabled:cursor-not-allowed focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-[3px] focus-visible:outline-[#70e6ff] flex items-center justify-center gap-2.5 cursor-pointer";

const focusRingClass =
  "focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-[3px] focus-visible:outline-[#70e6ff] rounded";

export default function Login() {
  const navigate = useNavigate();
  const location = useLocation();
  const { loadFromBackend } = useTheme();

  const redirectTo = useMemo(() => {
    const state = location.state as { from?: { pathname?: string } } | null;
    return state?.from?.pathname ?? "/";
  }, [location.state]);

  const [step, setStep] = useState<Step>("login");
  const [formData, setFormData] = useState<{ username: string; password: string }>({
    username: "",
    password: "",
  });
  const [setupIdentifier, setSetupIdentifier] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  // Forgot / Reset Password state
  const [forgotEmail, setForgotEmail] = useState("");
  const [resetCode, setResetCode] = useState("");
  const [resetNewPassword, setResetNewPassword] = useState("");
  const [resetConfirmPassword, setResetConfirmPassword] = useState("");
  const [showResetNewPass, setShowResetNewPass] = useState(false);
  const [showResetConfirmPass, setShowResetConfirmPass] = useState(false);
  const [infoMessage, setInfoMessage] = useState<string | null>(null);

  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    const auth = getAuthState();
    if (auth.isAuthenticated && auth.role) {
      if (
        redirectTo &&
        redirectTo !== "/" &&
        redirectTo !== "/login" &&
        (redirectTo.includes("/meetings/room/") || redirectTo.startsWith("/join/meeting/"))
      ) {
        navigate(redirectTo, { replace: true });
        return;
      }

      const to =
        auth.role === "developer"
          ? "/developer"
          : auth.role === "admin" || auth.role === "super-admin"
            ? "/admin"
            : "/manager";
      navigate(to, { replace: true });
    }
  }, [navigate, redirectTo]);

  const onLogin = async () => {
    if (isLoading) return;
    if (!formData.username.trim() || !formData.password) {
      setError("Please enter both your username or email and password.");
      return;
    }
    setIsLoading(true);
    try {
      setError(null);
      const result = await login(formData.username, formData.password);

      if (result.status === "needs-password-setup") {
        setSetupIdentifier(result.identifier);
        setStep("setup-password");
        return;
      }

      if (result.status === "role-not-defined") {
        setStep("no-role");
        return;
      }

      const { role, username, name, token } = result;

      if (!role || (!EMPLOYEE_ROLES.includes(role) && !ADMIN_ROLES.includes(role))) {
        setStep("no-role");
        return;
      }

      if (EMPLOYEE_ROLES.includes(role)) {
        setEmployeeAuth({
          token,
          username,
          name,
          role: role as "employee" | "team-lead" | "coder",
          expiresAt: Date.now() + 24 * 60 * 60 * 1000,
        });
        localStorage.setItem("token", token);
        loadFromBackend().catch(() => {});
        const employeeNext =
          redirectTo &&
          redirectTo !== "/" &&
          redirectTo !== "/login" &&
          (redirectTo.startsWith("/employee") ||
            redirectTo.startsWith("/join/meeting/") ||
            redirectTo.includes("/meetings/room/"))
            ? redirectTo
            : "/employee";
        navigate(employeeNext, { replace: true });
        return;
      }

      setAuthState({
        isAuthenticated: true,
        role: role as UserRole,
        username,
        name: name || username,
        token,
      });
      const defaultLanding =
        role === "developer"
          ? "/developer"
          : role === "admin" || role === "super-admin"
            ? "/admin"
            : "/manager";

      let nextPath = defaultLanding;
      if (redirectTo && redirectTo !== "/" && redirectTo !== "/login") {
        if (redirectTo.startsWith("/join/meeting/") || redirectTo.includes("/meetings/room/")) {
          nextPath = redirectTo;
        } else if ((role === "admin" || role === "super-admin") && redirectTo.startsWith("/admin")) {
          nextPath = redirectTo;
        } else if (
          (role === "manager" || role === "team-lead") &&
          redirectTo.startsWith("/manager")
        ) {
          nextPath = redirectTo;
        } else if (role === "developer" && redirectTo.startsWith("/developer")) {
          nextPath = redirectTo;
        }
      }

      loadFromBackend().catch(() => {});
      navigate(nextPath, { replace: true });
    } catch (e) {
      if (isNetworkError(e)) {
        setError("Connection problem. Please check your internet and try again.");
      } else {
        // Keep username, clear password on rejected credentials
        setFormData((prev) => ({ ...prev, password: "" }));
        const message = e instanceof Error && e.message.trim() ? e.message.trim() : "";
        setError(message || "Sign-in failed. Check your credentials and try again.");
      }
    } finally {
      setIsLoading(false);
    }
  };

  const onSetupPassword = async () => {
    if (isLoading) return;
    if (!newPassword || newPassword.length < 6) {
      setError("Password must be at least 6 characters");
      return;
    }
    if (newPassword !== confirmPassword) {
      setError("Passwords do not match");
      return;
    }
    setIsLoading(true);
    try {
      setError(null);
      await setupPassword(setupIdentifier, newPassword);
      setStep("password-done");
      setFormData({ username: setupIdentifier, password: "" });
      setNewPassword("");
      setConfirmPassword("");
    } catch (e) {
      setError(
        isNetworkError(e)
          ? "Connection problem. Please check your internet and try again."
          : e instanceof Error
            ? e.message
            : "Failed to set password"
      );
    } finally {
      setIsLoading(false);
    }
  };

  const onRequestForgotPassword = async () => {
    if (isLoading) return;
    if (!forgotEmail || !forgotEmail.includes("@")) {
      setError("Please enter a valid email address");
      return;
    }
    setIsLoading(true);
    setError(null);
    setInfoMessage(null);
    try {
      await requestForgotPassword(forgotEmail);
      // Neutral confirmation wording so account existence is not disclosed
      setInfoMessage("If an account matches that email, a 6-digit reset code has been sent.");
      setStep("reset-password");
    } catch (e) {
      setError(
        isNetworkError(e)
          ? "Connection problem. Please check your internet and try again."
          : e instanceof Error
            ? e.message
            : "Failed to request password reset code"
      );
    } finally {
      setIsLoading(false);
    }
  };

  const onResetPassword = async () => {
    if (isLoading) return;
    if (!forgotEmail || !resetCode || !resetNewPassword) {
      setError("Please fill in all fields");
      return;
    }
    if (resetNewPassword.length < 6) {
      setError("New password must be at least 6 characters");
      return;
    }
    if (resetNewPassword !== resetConfirmPassword) {
      setError("Passwords do not match");
      return;
    }
    setIsLoading(true);
    setError(null);
    try {
      await resetPasswordWithCode(forgotEmail, resetCode, resetNewPassword);
      setStep("password-done");
      setFormData({ username: forgotEmail, password: "" });
      setForgotEmail("");
      setResetCode("");
      setResetNewPassword("");
      setResetConfirmPassword("");
    } catch (e) {
      setError(
        isNetworkError(e)
          ? "Connection problem. Please check your internet and try again."
          : e instanceof Error
            ? e.message
            : "Failed to reset password. Code may be invalid or expired."
      );
    } finally {
      setIsLoading(false);
    }
  };

  const handleFormSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (step === "login") onLogin();
    else if (step === "setup-password") onSetupPassword();
    else if (step === "forgot-password") onRequestForgotPassword();
    else if (step === "reset-password") onResetPassword();
  };

  const errorAlertId = "login-form-error";

  return (
    <MotionConfig reducedMotion="user">
      <main
        className="relative min-h-screen min-h-[100svh] w-full bg-[#03111d] text-[#f5f8fc] flex flex-col items-center justify-center overflow-x-clip px-4 sm:px-6 py-5 sm:py-7 pb-[max(1.5rem,env(safe-area-inset-bottom))] pt-[max(1.25rem,env(safe-area-inset-top))]"
        style={{ fontFamily: "'Inter', system-ui, -apple-system, sans-serif" }}
      >
        {/* ── DECORATIVE FULL-BLEED BACKGROUND (fetch only matching breakpoint asset) ── */}
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 z-0 overflow-hidden bg-[#03111d]"
        >
          <picture className="block h-full w-full">
            <source media="(max-width: 599px)" srcSet="/assets/login-bg-mobile.webp" type="image/webp" />
            <img
              src="/assets/login-bg-desktop.webp"
              alt=""
              loading="eager"
              decoding="async"
              fetchPriority="high"
              className="h-full w-full object-cover object-center select-none"
              onError={(e) => {
                e.currentTarget.style.display = "none";
              }}
            />
          </picture>
          {/* Controlled center scrim keeping text & card ultra-legible while preserving artwork energy */}
          <div
            className="absolute inset-0"
            style={{
              background:
                "radial-gradient(ellipse 68% 72% at 50% 48%, rgba(3, 17, 29, 0.42) 0%, rgba(3, 17, 29, 0.24) 60%, rgba(3, 17, 29, 0.56) 100%)",
            }}
          />
          <div
            className="absolute inset-0"
            style={{
              background:
                "linear-gradient(180deg, rgba(3, 17, 29, 0.22) 0%, rgba(3, 17, 29, 0.36) 52%, rgba(3, 17, 29, 0.62) 100%)",
            }}
          />
        </div>

        {/* ── SEMANTIC CONTENT LAYER ── */}
        <div className="relative z-10 w-full max-w-[900px] flex flex-col items-center text-center my-auto">
          {/* 1. Brand Logo Lockup */}
          <motion.header
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, ease: easeOut }}
            className="w-full flex flex-col items-center"
          >
            <picture className="block w-full max-w-[420px] sm:max-w-[540px] lg:max-w-[600px]">
              <source srcSet="/assets/se7en-task-logo.webp" type="image/webp" />
              <img
                src="/assets/se7en-task-logo.png"
                alt="SE7EN Task Manager"
                width={1130}
                height={546}
                loading="eager"
                decoding="async"
                className="w-full h-auto object-contain mx-auto drop-shadow-[0_10px_28px_rgba(0,0,0,0.65)] select-none"
              />
            </picture>

            <p className="mt-1 sm:mt-1.5 text-[11px] sm:text-[13px] lg:text-[15px] font-semibold tracking-[0.16em] sm:tracking-[0.2em] text-[#f5f8fc] uppercase drop-shadow-[0_2px_10px_rgba(0,0,0,0.85)]">
              One Workspace For Every Se
              <span className="text-[#ff2534] font-bold">7</span>
              en Company
              <sup className="text-[0.62em] ml-0.5 font-normal align-super">®</sup>
            </p>
          </motion.header>

          {/* 2. Seven Informational Feature Tiles */}
          <motion.ul
            aria-label="Platform capabilities"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, delay: 0.08, ease: easeOut }}
            className="w-full max-w-[760px] mt-4 sm:mt-5 mb-5 sm:mb-6 flex flex-wrap justify-center gap-x-2 gap-y-2.5 sm:gap-x-3 lg:grid lg:grid-cols-7 lg:gap-3 list-none p-0"
          >
            {PLATFORM_FEATURES.map(({ label, icon: Icon }) => (
              <li
                key={label}
                className="w-[calc(25%-6px)] sm:w-[calc(25%-9px)] lg:w-auto flex flex-col items-center gap-1.5 select-none"
              >
                <div className="h-[46px] w-[46px] sm:h-[54px] sm:w-[54px] lg:h-[58px] lg:w-[58px] rounded-[13px] sm:rounded-[14px] bg-[#061725]/82 border border-[#00c8ff]/70 shadow-[0_0_14px_rgba(0,200,255,0.28),inset_0_1px_0_rgba(168,216,241,0.22)] backdrop-blur-sm flex items-center justify-center">
                  <Icon
                    aria-hidden="true"
                    className="h-5 w-5 sm:h-6 sm:w-6 text-[#f5f8fc] stroke-[1.85]"
                  />
                </div>
                <span className="text-[10px] sm:text-xs font-medium text-[#e6f0f8] leading-tight drop-shadow-[0_1px_6px_rgba(0,0,0,0.9)]">
                  {label}
                </span>
              </li>
            ))}
          </motion.ul>

          {/* 3. Glowing Cyan Login Card */}
          <motion.div
            initial={{ opacity: 0, y: 14, scale: 0.99 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ duration: 0.45, delay: 0.14, ease: easeOut }}
            className="w-full max-w-[480px] lg:max-w-[510px] mx-auto"
          >
            <form
              onSubmit={handleFormSubmit}
              noValidate
              aria-labelledby="auth-card-title"
              className="box-border w-full text-left rounded-[20px] sm:rounded-[24px] p-5 sm:p-7 lg:p-8 bg-[#061725]/[0.92] border-2 border-[#00c8ff] backdrop-blur-md shadow-[0_0_24px_rgba(0,200,255,0.45),0_20px_50px_rgba(0,0,0,0.65),inset_0_1px_0_rgba(168,216,241,0.24)]"
            >
              <AnimatePresence mode="wait">
                {/* ── STEP: LOGIN ── */}
                {step === "login" && (
                  <motion.div
                    key="step-login"
                    variants={stepVariants}
                    initial="initial"
                    animate="animate"
                    exit="exit"
                    className="space-y-4 sm:space-y-5"
                  >
                    <div className="text-center space-y-1">
                      <h1
                        id="auth-card-title"
                        className="text-[26px] sm:text-[31px] font-bold tracking-tight text-[#f5f8fc] leading-tight"
                      >
                        Welcome Back
                      </h1>
                      <p className="text-sm sm:text-[15px] text-[#c5d5e4]">
                        Sign in to continue to your workspace.
                      </p>
                    </div>

                    <div className="space-y-4">
                      {/* Username or Email */}
                      <div className="space-y-1.5">
                        <label
                          htmlFor="login-username"
                          className="flex items-center gap-2 text-sm font-semibold text-[#f5f8fc]"
                        >
                          <User aria-hidden="true" className="h-4 w-4 text-[#a8d8f1]" />
                          <span>Username or Email</span>
                        </label>
                        <div className="relative">
                          <User
                            aria-hidden="true"
                            className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-[18px] w-[18px] text-[#9cb6cb]"
                          />
                          <input
                            id="login-username"
                            name="username"
                            type="text"
                            inputMode="email"
                            value={formData.username}
                            onChange={(e) => {
                              const v = e.target.value;
                              setFormData({
                                ...formData,
                                username: v.charAt(0).toLowerCase() + v.slice(1),
                              });
                            }}
                            placeholder="name@se7eninc.com"
                            autoComplete="username"
                            autoCapitalize="none"
                            spellCheck={false}
                            aria-invalid={error ? true : undefined}
                            aria-describedby={error ? errorAlertId : undefined}
                            className={`${inputBaseClass} pl-10 pr-4`}
                          />
                        </div>
                      </div>

                      {/* Password */}
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between gap-2">
                          <label
                            htmlFor="login-password"
                            className="flex items-center gap-2 text-sm font-semibold text-[#f5f8fc]"
                          >
                            <Lock aria-hidden="true" className="h-4 w-4 text-[#a8d8f1]" />
                            <span>Password</span>
                          </label>
                          <button
                            type="button"
                            onClick={() => {
                              setForgotEmail(formData.username.includes("@") ? formData.username : "");
                              setError(null);
                              setInfoMessage(null);
                              setStep("forgot-password");
                            }}
                            className={`text-xs sm:text-[13px] font-semibold text-[#70e6ff] hover:text-[#a8efff] hover:underline transition-colors cursor-pointer py-1 px-1 ${focusRingClass}`}
                          >
                            Forgot password?
                          </button>
                        </div>
                        <div className="relative">
                          <Lock
                            aria-hidden="true"
                            className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-[18px] w-[18px] text-[#9cb6cb]"
                          />
                          <input
                            id="login-password"
                            name="password"
                            type={showPassword ? "text" : "password"}
                            value={formData.password}
                            onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                            placeholder="Enter your password"
                            autoComplete="current-password"
                            aria-invalid={error ? true : undefined}
                            aria-describedby={error ? errorAlertId : undefined}
                            className={`${inputBaseClass} pl-10 pr-12`}
                          />
                          <button
                            type="button"
                            aria-label={showPassword ? "Hide password" : "Show password"}
                            aria-pressed={showPassword}
                            onClick={() => setShowPassword((prev) => !prev)}
                            className={`absolute right-1 top-1/2 -translate-y-1/2 min-h-[44px] min-w-[44px] flex items-center justify-center text-[#b7cfdf] hover:text-[#70e6ff] transition-colors cursor-pointer rounded-lg ${focusRingClass}`}
                          >
                            {showPassword ? (
                              <EyeOff aria-hidden="true" className="h-[19px] w-[19px]" />
                            ) : (
                              <Eye aria-hidden="true" className="h-[19px] w-[19px]" />
                            )}
                          </button>
                        </div>
                      </div>
                    </div>

                    <AnimatePresence mode="wait">
                      {error && (
                        <motion.div
                          id={errorAlertId}
                          role="alert"
                          aria-live="assertive"
                          variants={alertVariants}
                          initial="hidden"
                          animate="visible"
                          exit="exit"
                          className="flex items-start gap-2.5 rounded-[10px] bg-[#3b0b12]/90 border border-[#ff5261]/70 px-3.5 py-3"
                        >
                          <AlertCircle
                            aria-hidden="true"
                            className="h-4 w-4 text-[#ff8792] shrink-0 mt-0.5"
                          />
                          <p className="text-[13px] leading-snug text-[#ffe4e7] break-words">
                            {error}
                          </p>
                        </motion.div>
                      )}
                    </AnimatePresence>

                    <button type="submit" disabled={isLoading} className={primaryButtonClass}>
                      {isLoading ? (
                        <>
                          <span
                            aria-hidden="true"
                            className="h-5 w-5 border-2 border-white/85 border-t-transparent rounded-full animate-spin"
                          />
                          <span>Signing In…</span>
                        </>
                      ) : (
                        <>
                          <LogIn aria-hidden="true" className="h-5 w-5" />
                          <span>Sign In</span>
                        </>
                      )}
                    </button>
                  </motion.div>
                )}

                {/* ── STEP: FORGOT PASSWORD ── */}
                {step === "forgot-password" && (
                  <motion.div
                    key="step-forgot"
                    variants={stepVariants}
                    initial="initial"
                    animate="animate"
                    exit="exit"
                    className="space-y-4 sm:space-y-5"
                  >
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <div className="h-10 w-10 rounded-xl bg-[#00c8ff]/15 border border-[#00c8ff]/50 flex items-center justify-center">
                          <Mail aria-hidden="true" className="h-5 w-5 text-[#70e6ff]" />
                        </div>
                        <div className="flex items-center gap-1.5" aria-hidden="true">
                          <span className="h-1.5 w-6 rounded-full bg-[#00c8ff]" />
                          <span className="h-1.5 w-2 rounded-full bg-[#a8d8f1]/30" />
                        </div>
                      </div>
                      <h1
                        id="auth-card-title"
                        className="text-2xl sm:text-[26px] font-bold tracking-tight text-[#f5f8fc]"
                      >
                        Reset your password
                      </h1>
                      <p className="text-sm text-[#c5d5e4]">
                        Enter your account email and we will send a 6-digit reset code.
                      </p>
                      <div className="inline-flex items-center gap-1.5 text-xs font-medium text-[#ffe3a3] bg-[#3b2908]/85 border border-[#eab308]/50 rounded-md px-2.5 py-1">
                        <Clock aria-hidden="true" className="h-3.5 w-3.5 text-[#facc15]" />
                        <span>Code expires in 60 minutes</span>
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <label htmlFor="forgot-email" className="block text-sm font-semibold text-[#f5f8fc]">
                        Account Email
                      </label>
                      <div className="relative">
                        <Mail
                          aria-hidden="true"
                          className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-[18px] w-[18px] text-[#9cb6cb]"
                        />
                        <input
                          id="forgot-email"
                          type="email"
                          autoComplete="email"
                          value={forgotEmail}
                          onChange={(e) => setForgotEmail(e.target.value)}
                          placeholder="name@se7eninc.com"
                          autoFocus
                          aria-invalid={error ? true : undefined}
                          aria-describedby={error ? errorAlertId : undefined}
                          className={`${inputBaseClass} pl-10 pr-4`}
                        />
                      </div>
                    </div>

                    <AnimatePresence mode="wait">
                      {error && (
                        <motion.div
                          id={errorAlertId}
                          role="alert"
                          aria-live="assertive"
                          variants={alertVariants}
                          initial="hidden"
                          animate="visible"
                          exit="exit"
                          className="flex items-start gap-2.5 rounded-[10px] bg-[#3b0b12]/90 border border-[#ff5261]/70 px-3.5 py-3"
                        >
                          <AlertCircle aria-hidden="true" className="h-4 w-4 text-[#ff8792] shrink-0 mt-0.5" />
                          <p className="text-[13px] leading-snug text-[#ffe4e7] break-words">{error}</p>
                        </motion.div>
                      )}
                    </AnimatePresence>

                    <button type="submit" disabled={isLoading} className={primaryButtonClass}>
                      {isLoading ? (
                        <>
                          <span
                            aria-hidden="true"
                            className="h-5 w-5 border-2 border-white/85 border-t-transparent rounded-full animate-spin"
                          />
                          <span>Sending Code…</span>
                        </>
                      ) : (
                        <>
                          <Mail aria-hidden="true" className="h-5 w-5" />
                          <span>Send Reset Code</span>
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setStep("login");
                        setError(null);
                      }}
                      className={`w-full min-h-[44px] text-sm font-medium text-[#c5d5e4] hover:text-[#70e6ff] transition-colors flex items-center justify-center gap-1.5 cursor-pointer ${focusRingClass}`}
                    >
                      <ArrowLeft aria-hidden="true" className="h-4 w-4" />
                      <span>Back to sign in</span>
                    </button>
                  </motion.div>
                )}

                {/* ── STEP: RESET PASSWORD WITH CODE ── */}
                {step === "reset-password" && (
                  <motion.div
                    key="step-reset"
                    variants={stepVariants}
                    initial="initial"
                    animate="animate"
                    exit="exit"
                    className="space-y-4"
                  >
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <div className="h-10 w-10 rounded-xl bg-[#00c8ff]/15 border border-[#00c8ff]/50 flex items-center justify-center">
                          <KeyRound aria-hidden="true" className="h-5 w-5 text-[#70e6ff]" />
                        </div>
                        <div className="flex items-center gap-1.5" aria-hidden="true">
                          <span className="h-1.5 w-2 rounded-full bg-[#a8d8f1]/30" />
                          <span className="h-1.5 w-6 rounded-full bg-[#00c8ff]" />
                        </div>
                      </div>
                      <h1
                        id="auth-card-title"
                        className="text-2xl sm:text-[26px] font-bold tracking-tight text-[#f5f8fc]"
                      >
                        Enter reset code
                      </h1>
                      <p className="text-sm text-[#c5d5e4] break-words">
                        If an account exists for{" "}
                        <span className="font-semibold text-[#f5f8fc]">{forgotEmail}</span>, enter the
                        6-digit code below.
                      </p>
                    </div>

                    {infoMessage && (
                      <div
                        role="status"
                        className="rounded-[10px] bg-[#083327]/90 border border-[#34d399]/60 px-3.5 py-2.5 text-[13px] text-[#d1fae5]"
                      >
                        {infoMessage}
                      </div>
                    )}

                    <div className="space-y-3.5">
                      <div className="space-y-1.5">
                        <label htmlFor="reset-code" className="block text-sm font-semibold text-[#f5f8fc]">
                          6-Digit Code
                        </label>
                        <input
                          id="reset-code"
                          value={resetCode}
                          onChange={(e) => setResetCode(e.target.value)}
                          placeholder="123456"
                          maxLength={6}
                          inputMode="numeric"
                          autoComplete="one-time-code"
                          className={`${inputBaseClass} text-center tracking-[0.35em] font-mono px-4`}
                        />
                      </div>

                      <div className="space-y-1.5">
                        <label htmlFor="reset-new-password" className="block text-sm font-semibold text-[#f5f8fc]">
                          New Password
                        </label>
                        <div className="relative">
                          <Lock
                            aria-hidden="true"
                            className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-[18px] w-[18px] text-[#9cb6cb]"
                          />
                          <input
                            id="reset-new-password"
                            type={showResetNewPass ? "text" : "password"}
                            autoComplete="new-password"
                            value={resetNewPassword}
                            onChange={(e) => setResetNewPassword(e.target.value)}
                            placeholder="Minimum 6 characters"
                            className={`${inputBaseClass} pl-10 pr-12`}
                          />
                          <button
                            type="button"
                            aria-label={showResetNewPass ? "Hide new password" : "Show new password"}
                            aria-pressed={showResetNewPass}
                            onClick={() => setShowResetNewPass((prev) => !prev)}
                            className={`absolute right-1 top-1/2 -translate-y-1/2 min-h-[44px] min-w-[44px] flex items-center justify-center text-[#b7cfdf] hover:text-[#70e6ff] cursor-pointer rounded-lg ${focusRingClass}`}
                          >
                            {showResetNewPass ? <EyeOff className="h-[19px] w-[19px]" /> : <Eye className="h-[19px] w-[19px]" />}
                          </button>
                        </div>
                      </div>

                      <div className="space-y-1.5">
                        <label
                          htmlFor="reset-confirm-password"
                          className="block text-sm font-semibold text-[#f5f8fc]"
                        >
                          Confirm New Password
                        </label>
                        <div className="relative">
                          <Lock
                            aria-hidden="true"
                            className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-[18px] w-[18px] text-[#9cb6cb]"
                          />
                          <input
                            id="reset-confirm-password"
                            type={showResetConfirmPass ? "text" : "password"}
                            autoComplete="new-password"
                            value={resetConfirmPassword}
                            onChange={(e) => setResetConfirmPassword(e.target.value)}
                            placeholder="Re-enter new password"
                            className={`${inputBaseClass} pl-10 pr-12`}
                          />
                          <button
                            type="button"
                            aria-label={
                              showResetConfirmPass ? "Hide confirm password" : "Show confirm password"
                            }
                            aria-pressed={showResetConfirmPass}
                            onClick={() => setShowResetConfirmPass((prev) => !prev)}
                            className={`absolute right-1 top-1/2 -translate-y-1/2 min-h-[44px] min-w-[44px] flex items-center justify-center text-[#b7cfdf] hover:text-[#70e6ff] cursor-pointer rounded-lg ${focusRingClass}`}
                          >
                            {showResetConfirmPass ? <EyeOff className="h-[19px] w-[19px]" /> : <Eye className="h-[19px] w-[19px]" />}
                          </button>
                        </div>
                      </div>
                    </div>

                    <AnimatePresence mode="wait">
                      {error && (
                        <motion.div
                          id={errorAlertId}
                          role="alert"
                          aria-live="assertive"
                          variants={alertVariants}
                          initial="hidden"
                          animate="visible"
                          exit="exit"
                          className="flex items-start gap-2.5 rounded-[10px] bg-[#3b0b12]/90 border border-[#ff5261]/70 px-3.5 py-3"
                        >
                          <AlertCircle aria-hidden="true" className="h-4 w-4 text-[#ff8792] shrink-0 mt-0.5" />
                          <p className="text-[13px] leading-snug text-[#ffe4e7] break-words">{error}</p>
                        </motion.div>
                      )}
                    </AnimatePresence>

                    <button type="submit" disabled={isLoading} className={primaryButtonClass}>
                      {isLoading ? (
                        <>
                          <span
                            aria-hidden="true"
                            className="h-5 w-5 border-2 border-white/85 border-t-transparent rounded-full animate-spin"
                          />
                          <span>Resetting…</span>
                        </>
                      ) : (
                        <>
                          <ShieldCheck aria-hidden="true" className="h-5 w-5" />
                          <span>Reset Password</span>
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setStep("forgot-password");
                        setError(null);
                      }}
                      className={`w-full min-h-[44px] text-sm font-medium text-[#c5d5e4] hover:text-[#70e6ff] transition-colors flex items-center justify-center gap-1.5 cursor-pointer ${focusRingClass}`}
                    >
                      <ArrowLeft aria-hidden="true" className="h-4 w-4" />
                      <span>Resend code or change email</span>
                    </button>
                  </motion.div>
                )}

                {/* ── STEP: SET PASSWORD (first time only) ── */}
                {step === "setup-password" && (
                  <motion.div
                    key="step-setup"
                    variants={stepVariants}
                    initial="initial"
                    animate="animate"
                    exit="exit"
                    className="space-y-4 sm:space-y-5"
                  >
                    <div className="space-y-2">
                      <div className="h-10 w-10 rounded-xl bg-[#00c8ff]/15 border border-[#00c8ff]/50 flex items-center justify-center">
                        <KeyRound aria-hidden="true" className="h-5 w-5 text-[#70e6ff]" />
                      </div>
                      <h1
                        id="auth-card-title"
                        className="text-2xl sm:text-[26px] font-bold tracking-tight text-[#f5f8fc]"
                      >
                        Set your password
                      </h1>
                      <p className="text-sm text-[#c5d5e4]">
                        Welcome! Create a password for your account. This is a one-time setup.
                      </p>
                    </div>

                    <div className="space-y-3.5">
                      <div className="space-y-1.5">
                        <label htmlFor="setup-new-password" className="block text-sm font-semibold text-[#f5f8fc]">
                          New Password
                        </label>
                        <div className="relative">
                          <Lock
                            aria-hidden="true"
                            className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-[18px] w-[18px] text-[#9cb6cb]"
                          />
                          <input
                            id="setup-new-password"
                            type={showNewPassword ? "text" : "password"}
                            autoComplete="new-password"
                            value={newPassword}
                            onChange={(e) => setNewPassword(e.target.value)}
                            placeholder="Minimum 6 characters"
                            autoFocus
                            className={`${inputBaseClass} pl-10 pr-12`}
                          />
                          <button
                            type="button"
                            aria-label={showNewPassword ? "Hide new password" : "Show new password"}
                            aria-pressed={showNewPassword}
                            onClick={() => setShowNewPassword((prev) => !prev)}
                            className={`absolute right-1 top-1/2 -translate-y-1/2 min-h-[44px] min-w-[44px] flex items-center justify-center text-[#b7cfdf] hover:text-[#70e6ff] cursor-pointer rounded-lg ${focusRingClass}`}
                          >
                            {showNewPassword ? <EyeOff className="h-[19px] w-[19px]" /> : <Eye className="h-[19px] w-[19px]" />}
                          </button>
                        </div>
                      </div>

                      <div className="space-y-1.5">
                        <label
                          htmlFor="setup-confirm-password"
                          className="block text-sm font-semibold text-[#f5f8fc]"
                        >
                          Confirm Password
                        </label>
                        <div className="relative">
                          <Lock
                            aria-hidden="true"
                            className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-[18px] w-[18px] text-[#9cb6cb]"
                          />
                          <input
                            id="setup-confirm-password"
                            type={showConfirmPassword ? "text" : "password"}
                            autoComplete="new-password"
                            value={confirmPassword}
                            onChange={(e) => setConfirmPassword(e.target.value)}
                            placeholder="Re-enter your password"
                            className={`${inputBaseClass} pl-10 pr-12`}
                          />
                          <button
                            type="button"
                            aria-label={
                              showConfirmPassword ? "Hide confirm password" : "Show confirm password"
                            }
                            aria-pressed={showConfirmPassword}
                            onClick={() => setShowConfirmPassword((prev) => !prev)}
                            className={`absolute right-1 top-1/2 -translate-y-1/2 min-h-[44px] min-w-[44px] flex items-center justify-center text-[#b7cfdf] hover:text-[#70e6ff] cursor-pointer rounded-lg ${focusRingClass}`}
                          >
                            {showConfirmPassword ? <EyeOff className="h-[19px] w-[19px]" /> : <Eye className="h-[19px] w-[19px]" />}
                          </button>
                        </div>
                      </div>
                    </div>

                    <AnimatePresence mode="wait">
                      {error && (
                        <motion.div
                          id={errorAlertId}
                          role="alert"
                          aria-live="assertive"
                          variants={alertVariants}
                          initial="hidden"
                          animate="visible"
                          exit="exit"
                          className="flex items-start gap-2.5 rounded-[10px] bg-[#3b0b12]/90 border border-[#ff5261]/70 px-3.5 py-3"
                        >
                          <AlertCircle aria-hidden="true" className="h-4 w-4 text-[#ff8792] shrink-0 mt-0.5" />
                          <p className="text-[13px] leading-snug text-[#ffe4e7] break-words">{error}</p>
                        </motion.div>
                      )}
                    </AnimatePresence>

                    <button type="submit" disabled={isLoading} className={primaryButtonClass}>
                      {isLoading ? (
                        <>
                          <span
                            aria-hidden="true"
                            className="h-5 w-5 border-2 border-white/85 border-t-transparent rounded-full animate-spin"
                          />
                          <span>Saving…</span>
                        </>
                      ) : (
                        <>
                          <KeyRound aria-hidden="true" className="h-5 w-5" />
                          <span>Set Password</span>
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setStep("login");
                        setError(null);
                      }}
                      className={`w-full min-h-[44px] text-sm font-medium text-[#c5d5e4] hover:text-[#70e6ff] transition-colors flex items-center justify-center gap-1.5 cursor-pointer ${focusRingClass}`}
                    >
                      <ArrowLeft aria-hidden="true" className="h-4 w-4" />
                      <span>Back to sign in</span>
                    </button>
                  </motion.div>
                )}

                {/* ── STEP: PASSWORD SET / RESET SUCCESSFULLY ── */}
                {step === "password-done" && (
                  <motion.div
                    key="step-done"
                    variants={stepVariants}
                    initial="initial"
                    animate="animate"
                    exit="exit"
                    className="space-y-5 text-center"
                    role="status"
                    aria-live="polite"
                  >
                    <div className="space-y-3">
                      <motion.div
                        initial={{ scale: 0.7, opacity: 0 }}
                        animate={{ scale: 1, opacity: 1 }}
                        transition={{ type: "spring", stiffness: 260, damping: 20 }}
                        className="mx-auto h-12 w-12 rounded-full bg-[#083327] border border-[#34d399]/60 flex items-center justify-center"
                      >
                        <CheckCircle2 aria-hidden="true" className="h-6 w-6 text-[#34d399]" />
                      </motion.div>
                      <h1
                        id="auth-card-title"
                        className="text-2xl font-bold tracking-tight text-[#f5f8fc]"
                      >
                        Password Updated
                      </h1>
                      <p className="text-sm text-[#c5d5e4]">
                        Your password has been saved. You can sign in now with your new credentials.
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        setStep("login");
                        setError(null);
                      }}
                      className={primaryButtonClass}
                    >
                      <LogIn aria-hidden="true" className="h-5 w-5" />
                      <span>Go to Sign In</span>
                    </button>
                  </motion.div>
                )}

                {/* ── STEP: NO ROLE DEFINED ── */}
                {step === "no-role" && (
                  <motion.div
                    key="step-norole"
                    variants={stepVariants}
                    initial="initial"
                    animate="animate"
                    exit="exit"
                    className="space-y-5 text-center"
                    role="alert"
                  >
                    <div className="space-y-3">
                      <div className="mx-auto h-12 w-12 rounded-full bg-[#3b2908] border border-[#eab308]/60 flex items-center justify-center">
                        <AlertCircle aria-hidden="true" className="h-6 w-6 text-[#facc15]" />
                      </div>
                      <h1
                        id="auth-card-title"
                        className="text-2xl font-bold tracking-tight text-[#f5f8fc]"
                      >
                        Access Not Configured
                      </h1>
                      <p className="text-sm text-[#c5d5e4]">
                        Your account does not have a role assigned yet. Please contact your
                        administrator to enable access.
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        setStep("login");
                        setError(null);
                      }}
                      className={`w-full min-h-[48px] rounded-[12px] border border-[#a8d8f1]/80 bg-[#17334a] hover:bg-[#1e405c] text-[#f5f8fc] text-sm font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer ${focusRingClass}`}
                    >
                      <ArrowLeft aria-hidden="true" className="h-4 w-4" />
                      <span>Back to Sign In</span>
                    </button>
                  </motion.div>
                )}
              </AnimatePresence>
            </form>
          </motion.div>

          {/* 4. App Download Section (Outside Login Card Border) */}
          <motion.section
            aria-label="Download the SE7EN Task Manager mobile app"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, delay: 0.22, ease: easeOut }}
            className="w-full max-w-[520px] mt-5 sm:mt-6 flex flex-col items-center gap-3"
          >
            <div className="w-full flex items-center gap-3 px-2">
              <span aria-hidden="true" className="h-px flex-1 bg-gradient-to-r from-transparent to-[#c5d5e4]/55" />
              <p className="text-[11px] sm:text-xs font-semibold tracking-[0.14em] uppercase text-[#e6f0f8] whitespace-nowrap drop-shadow-[0_1px_6px_rgba(0,0,0,0.9)]">
                Get The Se<span className="text-[#ff2534] font-bold">7</span>en Task Manager App
              </p>
              <span aria-hidden="true" className="h-px flex-1 bg-gradient-to-l from-transparent to-[#c5d5e4]/55" />
            </div>

            <div className="flex flex-wrap items-center justify-center gap-4 sm:gap-6">
              {/* App Store first */}
              {APP_STORE_URL ? (
                <a
                  href={APP_STORE_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Download SE7EN Task Manager on the Apple App Store"
                  className={`block shrink-0 ${focusRingClass}`}
                >
                  <img
                    src="/assets/badge-app-store.svg"
                    alt="Download on the App Store"
                    width={160}
                    height={48}
                    className="block h-[48px] w-auto"
                  />
                </a>
              ) : (
                <div
                  aria-label="Apple App Store listing coming soon"
                  className="h-[48px] min-w-[160px] px-4 rounded-[8px] border border-[#a8d8f1]/45 bg-[#061725]/80 text-[#c5d5e4] flex flex-col items-center justify-center leading-tight select-none"
                >
                  <span className="text-[10px] uppercase tracking-[0.1em] text-[#9cb6cb]">
                    App Store
                  </span>
                  <span className="text-xs font-semibold text-[#f5f8fc]">Coming soon</span>
                </div>
              )}

              {/* Google Play second */}
              <a
                href={GOOGLE_PLAY_URL}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Get SE7EN Task Manager on Google Play"
                className={`block shrink-0 ${focusRingClass}`}
              >
                <img
                  src="/assets/badge-google-play.svg"
                  alt="Get it on Google Play"
                  width={166}
                  height={48}
                  className="block h-[48px] w-auto"
                />
              </a>
            </div>
          </motion.section>

          {/* Subtle Compliance Footer */}
          <footer className="mt-5 sm:mt-6 text-center text-xs text-[#c5d5e4]/90 drop-shadow-[0_1px_6px_rgba(0,0,0,0.9)]">
            Part of the{" "}
            <a
              href="https://se7eninc.com"
              target="_blank"
              rel="noopener noreferrer"
              className={`font-semibold text-[#70e6ff] hover:underline ${focusRingClass}`}
            >
              Se7en
            </a>{" "}
            family of companies.
          </footer>
        </div>
      </main>
    </MotionConfig>
  );
}
