import { useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { motion, AnimatePresence, type Variants } from "framer-motion";
import { Button } from "@/components/admin/ui/button";
import { Input } from "@/components/admin/ui/input";
import { getAuthState, setAuthState, type UserRole } from "@/lib/auth";
import { login, setupPassword, requestForgotPassword, resetPasswordWithCode } from "@/lib/apiClient";
import { setEmployeeAuth } from "@/Employee/lib/auth";
import { Eye, EyeOff, Lock, User, LogIn, KeyRound, AlertCircle, ArrowLeft, CheckCircle2, Mail, Clock, ShieldCheck, Activity, Layers } from "lucide-react";
import logoImage from "../../../public/new_logo.jpeg";
import { useTheme } from "@/contexts/ThemeContext";

type Step = "login" | "setup-password" | "password-done" | "no-role" | "forgot-password" | "reset-password";

const EMPLOYEE_ROLES = ["employee", "team-lead", "coder"];
const ADMIN_ROLES = ["admin", "super-admin", "manager", "developer"];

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
      // Honor meeting invite / deep-link redirects instead of always dumping to dashboard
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
    if (!formData.username || !formData.password) return;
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

      // Unknown / no role — contact admin
      if (!role || (!EMPLOYEE_ROLES.includes(role) && !ADMIN_ROLES.includes(role))) {
        setStep("no-role");
        return;
      }

      if (EMPLOYEE_ROLES.includes(role)) {
        // Employee-type users go to the employee portal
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

      // Admin / manager / developer
      setAuthState({
        isAuthenticated: true,
        role: role as UserRole,
        username,
        name: name || username,
        token,
      });
      const defaultLanding =
        role === "developer" ? "/developer" :
        role === "admin" || role === "super-admin" ? "/admin" :
        "/manager";

      let nextPath = defaultLanding;
      if (redirectTo && redirectTo !== "/" && redirectTo !== "/login") {
        if (redirectTo.startsWith("/join/meeting/") || redirectTo.includes("/meetings/room/")) {
          nextPath = redirectTo;
        } else if (
          (role === "admin" || role === "super-admin") && redirectTo.startsWith("/admin")
        ) {
          nextPath = redirectTo;
        } else if (
          (role === "manager" || role === "team-lead") && redirectTo.startsWith("/manager")
        ) {
          nextPath = redirectTo;
        } else if (role === "developer" && redirectTo.startsWith("/developer")) {
          nextPath = redirectTo;
        }
      }

      loadFromBackend().catch(() => {});
      navigate(nextPath, { replace: true });    } catch (e) {
      setError(e instanceof Error ? e.message : "Login failed");
    } finally {
      setIsLoading(false);
    }
  };

  const onSetupPassword = async () => {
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
      setError(e instanceof Error ? e.message : "Failed to set password");
    } finally {
      setIsLoading(false);
    }
  };

  const onRequestForgotPassword = async () => {
    if (!forgotEmail || !forgotEmail.includes("@")) {
      setError("Please enter a valid email address");
      return;
    }
    setIsLoading(true);
    setError(null);
    setInfoMessage(null);
    try {
      const res = await requestForgotPassword(forgotEmail);
      setInfoMessage(res.message || "Reset code sent! Check your inbox.");
      setStep("reset-password");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to request password reset code");
    } finally {
      setIsLoading(false);
    }
  };

  const onResetPassword = async () => {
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
      setError(e instanceof Error ? e.message : "Failed to reset password. Code may be invalid or expired.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") {
      if (step === "login") onLogin();
      else if (step === "setup-password") onSetupPassword();
      else if (step === "forgot-password") onRequestForgotPassword();
      else if (step === "reset-password") onResetPassword();
    }
  };

  // Smooth executive motion curves
  const easeOut = [0.22, 1, 0.36, 1] as const;

  const panelVariants: Variants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: { staggerChildren: 0.08, delayChildren: 0.12 },
    },
  };

  const brandItemVariants: Variants = {
    hidden: { opacity: 0, y: 16 },
    visible: {
      opacity: 1,
      y: 0,
      transition: { duration: 0.55, ease: easeOut },
    },
  };

  const stepVariants: Variants = {
    initial: { opacity: 0, y: 14 },
    animate: { opacity: 1, y: 0, transition: { duration: 0.32, ease: easeOut } },
    exit: { opacity: 0, y: -10, transition: { duration: 0.2, ease: easeOut } },
  };

  const errorVariants: Variants = {
    hidden: { opacity: 0, y: -4, scale: 0.98 },
    visible: { opacity: 1, y: 0, scale: 1, transition: { duration: 0.22, ease: easeOut } },
    exit: { opacity: 0, y: -4, scale: 0.98, transition: { duration: 0.15 } },
  };

  const highlights = [
    {
      icon: Layers,
      title: "Projects & Tasks",
      desc: "Track deliverables, priorities, deadlines, and team assignments in real time.",
    },
    {
      icon: Activity,
      title: "Live Operations",
      desc: "Monitor attendance, locations, vehicles, compliance, and active websites.",
    },
  ];

  return (
    <div className="min-h-screen w-full bg-[#f8fafc] grid grid-cols-1 lg:grid-cols-12">
      {/* ── LEFT EXECUTIVE BRAND PANEL (Desktop) ── */}
      <div className="hidden lg:flex lg:col-span-6 xl:col-span-7 relative overflow-hidden bg-[#0a1d3a] text-white flex-col justify-between p-12 xl:p-16">
        {/* Layered Navy Architectural Depth */}
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_left,_rgba(30,86,160,0.45)_0%,_rgba(10,29,58,0.92)_58%,_rgba(6,16,33,1)_100%)]"
        />

        {/* Background Logo Watermark */}
        <motion.div
          aria-hidden="true"
          initial={{ opacity: 0, scale: 0.96 }}
          animate={{ opacity: 0.18, scale: [1, 1.03, 1] }}
          transition={{
            opacity: { duration: 1.1, ease: easeOut },
            scale: { duration: 18, repeat: Infinity, ease: "easeInOut" },
          }}
          className="pointer-events-none absolute inset-0 flex items-center justify-center p-10 mix-blend-screen"
          style={{
            maskImage: "radial-gradient(ellipse at center, black 42%, transparent 86%)",
            WebkitMaskImage: "radial-gradient(ellipse at center, black 42%, transparent 86%)",
          }}
        >
          <img
            src={logoImage}
            alt=""
            className="w-[88%] max-w-[680px] object-contain invert hue-rotate-180 select-none"
            onError={(e) => { e.currentTarget.style.display = "none"; }}
          />
        </motion.div>

        {/* Crisp Architectural Blueprint Grid */}
        <div
          aria-hidden="true"
          className="absolute inset-0 opacity-[0.11]"
          style={{
            backgroundImage:
              "linear-gradient(to right, rgba(255,255,255,0.5) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.5) 1px, transparent 1px)",
            backgroundSize: "56px 56px",
            maskImage: "radial-gradient(circle at 35% 40%, black 20%, transparent 78%)",
            WebkitMaskImage: "radial-gradient(circle at 35% 40%, black 20%, transparent 78%)",
          }}
        />

        {/* Animated Scanning Hairline Beam (Horizontal) */}
        <motion.div
          aria-hidden="true"
          initial={{ y: "-10vh", opacity: 0 }}
          animate={{ y: ["0vh", "105vh"], opacity: [0, 0.55, 0.55, 0] }}
          transition={{ duration: 11, repeat: Infinity, ease: "linear", repeatDelay: 2 }}
          className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-sky-300/60 to-transparent"
        />

        {/* Animated Precision Geometric Rings */}
        <motion.div
          aria-hidden="true"
          animate={{ rotate: 360 }}
          transition={{ duration: 90, repeat: Infinity, ease: "linear" }}
          className="pointer-events-none absolute -right-44 -bottom-44 h-[520px] w-[520px] rounded-full border border-white/[0.08]"
        >
          <div className="absolute top-12 left-1/2 -translate-x-1/2 h-2 w-2 rounded-full bg-sky-300/60" />
        </motion.div>
        <motion.div
          aria-hidden="true"
          animate={{ rotate: -360 }}
          transition={{ duration: 130, repeat: Infinity, ease: "linear" }}
          className="pointer-events-none absolute -right-28 -bottom-28 h-[360px] w-[360px] rounded-full border border-dashed border-sky-200/[0.1]"
        />

        {/* Top Brand Mark */}
        <motion.div
          variants={panelVariants}
          initial="hidden"
          animate="visible"
          className="relative z-10 flex items-center gap-3.5"
        >
          <motion.div
            variants={brandItemVariants}
            className="h-11 w-11 rounded-xl bg-white p-1.5 shadow-lg shadow-black/25 flex items-center justify-center shrink-0"
          >
            <img
              src={logoImage}
              alt="SE7EN Logo"
              className="h-full w-full object-contain"
              onError={(e) => { e.currentTarget.style.display = "none"; }}
            />
          </motion.div>
          <motion.div variants={brandItemVariants} className="leading-tight">
            <div className="text-base font-bold tracking-wide text-white">SE7EN</div>
            <div className="text-xs text-sky-200/75 font-medium">Task Manager</div>
          </motion.div>
        </motion.div>

        {/* Center Editorial Headline & Feature Stack */}
        <motion.div
          variants={panelVariants}
          initial="hidden"
          animate="visible"
          className="relative z-10 max-w-lg space-y-8 my-auto py-8"
        >
          <div className="space-y-4">
            <motion.h1
              variants={brandItemVariants}
              className="text-4xl xl:text-[2.85rem] font-semibold tracking-tight leading-[1.12] text-white"
            >
              One workspace for every Se7en company.
            </motion.h1>
            <motion.p
              variants={brandItemVariants}
              className="text-base text-slate-300/90 leading-relaxed max-w-md"
            >
              Coordinate tasks, field teams, operations, and reporting from a single fast, unified command center.
            </motion.p>
          </div>

          <motion.div variants={brandItemVariants} className="divide-y divide-white/10 border-y border-white/10">
            {highlights.map((item, idx) => {
              const Icon = item.icon;
              return (
                <motion.div
                  key={item.title}
                  initial={{ opacity: 0, x: -12 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ duration: 0.45, delay: 0.35 + idx * 0.1, ease: easeOut }}
                  className="flex items-start gap-4 py-4"
                >
                  <div className="mt-0.5 h-9 w-9 rounded-lg bg-white/[0.08] border border-white/10 flex items-center justify-center shrink-0">
                    <Icon className="h-4 w-4 text-sky-300" />
                  </div>
                  <div className="space-y-0.5">
                    <div className="text-sm font-semibold text-white">{item.title}</div>
                    <div className="text-xs leading-relaxed text-slate-300/80">{item.desc}</div>
                  </div>
                </motion.div>
              );
            })}
          </motion.div>
        </motion.div>

        {/* Bottom Subtle Status / Attribution */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.6, delay: 0.7 }}
          className="relative z-10 flex items-center justify-between text-xs text-slate-300/75"
        >
          <span>SE7EN Operations Platform</span>
          <span className="inline-flex items-center gap-2 text-sky-100/85">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
            Secure sign-in
          </span>
        </motion.div>
      </div>

      {/* ── RIGHT FORM PANEL ── */}
      <div className="lg:col-span-6 xl:col-span-5 flex flex-col min-h-screen bg-[#f8fafc]">
        {/* Mobile Compact Brand Header */}
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, ease: easeOut }}
          className="lg:hidden relative overflow-hidden bg-[#0a1d3a] text-white px-6 py-6 flex items-center gap-3.5"
        >
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_left,_rgba(30,86,160,0.45)_0%,_rgba(10,29,58,1)_75%)]"
          />
          <img
            src={logoImage}
            alt=""
            aria-hidden="true"
            className="pointer-events-none absolute -right-4 top-1/2 -translate-y-1/2 h-28 w-auto object-contain opacity-[0.18] invert hue-rotate-180 mix-blend-screen select-none"
            onError={(e) => { e.currentTarget.style.display = "none"; }}
          />
          <div className="relative z-10 h-10 w-10 rounded-xl bg-white p-1.5 shadow-md flex items-center justify-center shrink-0">
            <img
              src={logoImage}
              alt="SE7EN Logo"
              className="h-full w-full object-contain"
              onError={(e) => { e.currentTarget.style.display = "none"; }}
            />
          </div>
          <div className="relative z-10 leading-tight">
            <div className="text-base font-bold tracking-wide">SE7EN Task Manager</div>
            <div className="text-xs text-sky-200/80">One workspace for every Se7en company</div>
          </div>
        </motion.div>

        {/* Centered Auth Form */}
        <div className="flex-1 flex items-center justify-center px-5 py-8 sm:px-10">
          <div className="w-full max-w-[400px]">
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, ease: easeOut }}
              className="bg-white rounded-2xl border border-slate-200/90 shadow-[0_12px_40px_-16px_rgba(15,23,42,0.12)] p-6 sm:p-8"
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
                    className="space-y-6"
                  >
                    <div className="space-y-1.5">
                      <h2 className="text-2xl font-semibold tracking-tight text-slate-900">
                        Welcome back
                      </h2>
                      <p className="text-sm text-slate-500">
                        Sign in to continue to your workspace.
                      </p>
                    </div>

                    <div className="space-y-4">
                      <div className="space-y-1.5">
                        <label htmlFor="login-username" className="block text-sm font-medium text-slate-700">
                          Username or Email
                        </label>
                        <div className="relative group">
                          <User className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-[#133767] transition-colors" size={17} />
                          <Input
                            id="login-username"
                            value={formData.username}
                            onChange={(e) => {
                              const v = e.target.value;
                              setFormData({ ...formData, username: v.charAt(0).toLowerCase() + v.slice(1) });
                            }}
                            onKeyDown={handleKeyDown}
                            placeholder="name@se7eninc.com"
                            autoComplete="username"
                            className="h-11 text-sm pl-10 pr-4 bg-white border-slate-200 rounded-lg focus:border-[#133767] focus:ring-2 focus:ring-[#133767]/15 transition-all"
                          />
                        </div>
                      </div>

                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between">
                          <label htmlFor="login-password" className="block text-sm font-medium text-slate-700">
                            Password
                          </label>
                          <button
                            type="button"
                            onClick={() => {
                              setForgotEmail(formData.username.includes("@") ? formData.username : "");
                              setError(null);
                              setStep("forgot-password");
                            }}
                            className="text-xs font-medium text-[#133767] hover:text-[#1a4585] hover:underline transition-colors"
                          >
                            Forgot password?
                          </button>
                        </div>
                        <div className="relative group">
                          <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-[#133767] transition-colors" size={17} />
                          <Input
                            id="login-password"
                            value={formData.password}
                            onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                            onKeyDown={handleKeyDown}
                            type={showPassword ? "text" : "password"}
                            placeholder="Enter your password"
                            autoComplete="current-password"
                            className="h-11 text-sm pl-10 pr-11 bg-white border-slate-200 rounded-lg focus:border-[#133767] focus:ring-2 focus:ring-[#133767]/15 transition-all"
                          />
                          <button
                            type="button"
                            aria-label={showPassword ? "Hide password" : "Show password"}
                            onClick={() => setShowPassword(!showPassword)}
                            className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-[#133767] transition-colors p-1.5 rounded-md hover:bg-slate-100"
                          >
                            {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                          </button>
                        </div>
                      </div>
                    </div>

                    <AnimatePresence mode="wait">
                      {error && (
                        <motion.div
                          variants={errorVariants}
                          initial="hidden"
                          animate="visible"
                          exit="exit"
                          className="flex items-start gap-2.5 rounded-lg bg-red-50 p-3 border border-red-200/80"
                        >
                          <AlertCircle className="h-4 w-4 text-red-600 shrink-0 mt-0.5" />
                          <p className="text-xs leading-relaxed text-red-700 break-words">{error}</p>
                        </motion.div>
                      )}
                    </AnimatePresence>

                    <motion.div whileHover={{ y: -1 }} whileTap={{ scale: 0.99 }} transition={{ duration: 0.15 }}>
                      <Button
                        className="w-full h-11 rounded-lg bg-[#133767] hover:bg-[#194682] text-white text-sm font-semibold shadow-sm shadow-[#133767]/25 transition-colors disabled:opacity-70"
                        onClick={onLogin}
                        disabled={isLoading}
                      >
                        {isLoading ? (
                          <span className="flex items-center justify-center gap-2">
                            <span className="h-4 w-4 border-2 border-white/80 border-t-transparent rounded-full animate-spin" />
                            Signing in...
                          </span>
                        ) : (
                          <span className="flex items-center justify-center gap-2">
                            <LogIn size={17} />
                            Sign in
                          </span>
                        )}
                      </Button>
                    </motion.div>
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
                    className="space-y-5"
                  >
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <div className="h-10 w-10 rounded-xl bg-[#133767]/10 flex items-center justify-center">
                          <Mail className="h-5 w-5 text-[#133767]" />
                        </div>
                        <div className="flex items-center gap-1.5">
                          <span className="h-1.5 w-5 rounded-full bg-[#133767]" />
                          <span className="h-1.5 w-2 rounded-full bg-slate-200" />
                        </div>
                      </div>
                      <h2 className="text-2xl font-semibold tracking-tight text-slate-900">
                        Reset your password
                      </h2>
                      <p className="text-sm text-slate-500">
                        Enter your account email and we will send a 6-digit reset code.
                      </p>
                      <div className="inline-flex items-center gap-1.5 text-xs text-amber-800 bg-amber-50 border border-amber-200/80 rounded-md px-2.5 py-1 font-medium">
                        <Clock size={13} className="text-amber-600" />
                        <span>Code expires in 60 minutes</span>
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <label htmlFor="forgot-email" className="block text-sm font-medium text-slate-700">
                        Account Email
                      </label>
                      <div className="relative group">
                        <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-[#133767] transition-colors" size={17} />
                        <Input
                          id="forgot-email"
                          value={forgotEmail}
                          onChange={(e) => setForgotEmail(e.target.value)}
                          onKeyDown={handleKeyDown}
                          type="email"
                          placeholder="name@se7eninc.com"
                          autoFocus
                          className="h-11 text-sm pl-10 pr-4 bg-white border-slate-200 rounded-lg focus:border-[#133767] focus:ring-2 focus:ring-[#133767]/15 transition-all"
                        />
                      </div>
                    </div>

                    <AnimatePresence mode="wait">
                      {error && (
                        <motion.div
                          variants={errorVariants}
                          initial="hidden"
                          animate="visible"
                          exit="exit"
                          className="flex items-start gap-2.5 rounded-lg bg-red-50 p-3 border border-red-200/80"
                        >
                          <AlertCircle className="h-4 w-4 text-red-600 shrink-0 mt-0.5" />
                          <p className="text-xs leading-relaxed text-red-700 break-words">{error}</p>
                        </motion.div>
                      )}
                    </AnimatePresence>

                    <motion.div whileHover={{ y: -1 }} whileTap={{ scale: 0.99 }} transition={{ duration: 0.15 }}>
                      <Button
                        className="w-full h-11 rounded-lg bg-[#133767] hover:bg-[#194682] text-white text-sm font-semibold shadow-sm shadow-[#133767]/25 disabled:opacity-70"
                        onClick={onRequestForgotPassword}
                        disabled={isLoading}
                      >
                        {isLoading ? (
                          <span className="flex items-center justify-center gap-2">
                            <span className="h-4 w-4 border-2 border-white/80 border-t-transparent rounded-full animate-spin" />
                            Sending code...
                          </span>
                        ) : (
                          <span className="flex items-center justify-center gap-2">
                            <Mail size={16} />
                            Send reset code
                          </span>
                        )}
                      </Button>
                    </motion.div>

                    <button
                      type="button"
                      onClick={() => { setStep("login"); setError(null); }}
                      className="w-full text-xs font-medium text-slate-500 hover:text-[#133767] transition-colors flex items-center justify-center gap-1.5 pt-1"
                    >
                      <ArrowLeft size={14} />
                      Back to sign in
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
                        <div className="h-10 w-10 rounded-xl bg-[#133767]/10 flex items-center justify-center">
                          <KeyRound className="h-5 w-5 text-[#133767]" />
                        </div>
                        <div className="flex items-center gap-1.5">
                          <span className="h-1.5 w-2 rounded-full bg-[#133767]/35" />
                          <span className="h-1.5 w-5 rounded-full bg-[#133767]" />
                        </div>
                      </div>
                      <h2 className="text-2xl font-semibold tracking-tight text-slate-900">
                        Enter reset code
                      </h2>
                      <p className="text-sm text-slate-500 break-words">
                        Sent to <span className="font-medium text-slate-700">{forgotEmail}</span>. Valid for 60 minutes.
                      </p>
                    </div>

                    {infoMessage && (
                      <div className="rounded-lg bg-emerald-50 p-3 border border-emerald-200/80 text-xs text-emerald-800 font-medium">
                        {infoMessage}
                      </div>
                    )}

                    <div className="space-y-3.5">
                      <div className="space-y-1.5">
                        <label htmlFor="reset-code" className="block text-sm font-medium text-slate-700">
                          6-Digit Code
                        </label>
                        <Input
                          id="reset-code"
                          value={resetCode}
                          onChange={(e) => setResetCode(e.target.value)}
                          onKeyDown={handleKeyDown}
                          placeholder="123456"
                          maxLength={6}
                          className="h-11 text-center tracking-[0.35em] text-base font-mono bg-white border-slate-200 rounded-lg focus:border-[#133767] focus:ring-2 focus:ring-[#133767]/15"
                        />
                      </div>

                      <div className="space-y-1.5">
                        <label htmlFor="reset-new-password" className="block text-sm font-medium text-slate-700">
                          New Password
                        </label>
                        <div className="relative group">
                          <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-[#133767]" size={17} />
                          <Input
                            id="reset-new-password"
                            value={resetNewPassword}
                            onChange={(e) => setResetNewPassword(e.target.value)}
                            onKeyDown={handleKeyDown}
                            type={showResetNewPass ? "text" : "password"}
                            placeholder="Minimum 6 characters"
                            className="h-11 text-sm pl-10 pr-11 bg-white border-slate-200 rounded-lg focus:border-[#133767] focus:ring-2 focus:ring-[#133767]/15"
                          />
                          <button
                            type="button"
                            onClick={() => setShowResetNewPass(!showResetNewPass)}
                            className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-[#133767] p-1.5 rounded-md hover:bg-slate-100"
                          >
                            {showResetNewPass ? <EyeOff size={17} /> : <Eye size={17} />}
                          </button>
                        </div>
                      </div>

                      <div className="space-y-1.5">
                        <label htmlFor="reset-confirm-password" className="block text-sm font-medium text-slate-700">
                          Confirm New Password
                        </label>
                        <div className="relative group">
                          <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-[#133767]" size={17} />
                          <Input
                            id="reset-confirm-password"
                            value={resetConfirmPassword}
                            onChange={(e) => setResetConfirmPassword(e.target.value)}
                            onKeyDown={handleKeyDown}
                            type={showResetConfirmPass ? "text" : "password"}
                            placeholder="Re-enter new password"
                            className="h-11 text-sm pl-10 pr-11 bg-white border-slate-200 rounded-lg focus:border-[#133767] focus:ring-2 focus:ring-[#133767]/15"
                          />
                          <button
                            type="button"
                            onClick={() => setShowResetConfirmPass(!showResetConfirmPass)}
                            className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-[#133767] p-1.5 rounded-md hover:bg-slate-100"
                          >
                            {showResetConfirmPass ? <EyeOff size={17} /> : <Eye size={17} />}
                          </button>
                        </div>
                      </div>
                    </div>

                    <AnimatePresence mode="wait">
                      {error && (
                        <motion.div
                          variants={errorVariants}
                          initial="hidden"
                          animate="visible"
                          exit="exit"
                          className="flex items-start gap-2.5 rounded-lg bg-red-50 p-3 border border-red-200/80"
                        >
                          <AlertCircle className="h-4 w-4 text-red-600 shrink-0 mt-0.5" />
                          <p className="text-xs leading-relaxed text-red-700 break-words">{error}</p>
                        </motion.div>
                      )}
                    </AnimatePresence>

                    <motion.div whileHover={{ y: -1 }} whileTap={{ scale: 0.99 }} transition={{ duration: 0.15 }}>
                      <Button
                        className="w-full h-11 rounded-lg bg-[#133767] hover:bg-[#194682] text-white text-sm font-semibold shadow-sm shadow-[#133767]/25 disabled:opacity-70"
                        onClick={onResetPassword}
                        disabled={isLoading}
                      >
                        {isLoading ? (
                          <span className="flex items-center justify-center gap-2">
                            <span className="h-4 w-4 border-2 border-white/80 border-t-transparent rounded-full animate-spin" />
                            Resetting...
                          </span>
                        ) : (
                          <span className="flex items-center justify-center gap-2">
                            <ShieldCheck size={16} />
                            Reset password
                          </span>
                        )}
                      </Button>
                    </motion.div>

                    <button
                      type="button"
                      onClick={() => { setStep("forgot-password"); setError(null); }}
                      className="w-full text-xs font-medium text-slate-500 hover:text-[#133767] transition-colors flex items-center justify-center gap-1.5 pt-1"
                    >
                      <ArrowLeft size={14} />
                      Resend code or change email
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
                    className="space-y-5"
                  >
                    <div className="space-y-2">
                      <div className="h-10 w-10 rounded-xl bg-[#133767]/10 flex items-center justify-center">
                        <KeyRound className="h-5 w-5 text-[#133767]" />
                      </div>
                      <h2 className="text-2xl font-semibold tracking-tight text-slate-900">
                        Set your password
                      </h2>
                      <p className="text-sm text-slate-500">
                        Welcome! Create a password for your account. This is a one-time setup.
                      </p>
                    </div>

                    <div className="space-y-3.5">
                      <div className="space-y-1.5">
                        <label htmlFor="setup-new-password" className="block text-sm font-medium text-slate-700">
                          New Password
                        </label>
                        <div className="relative group">
                          <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-[#133767]" size={17} />
                          <Input
                            id="setup-new-password"
                            value={newPassword}
                            onChange={(e) => setNewPassword(e.target.value)}
                            onKeyDown={handleKeyDown}
                            type={showNewPassword ? "text" : "password"}
                            placeholder="Minimum 6 characters"
                            autoFocus
                            className="h-11 text-sm pl-10 pr-11 bg-white border-slate-200 rounded-lg focus:border-[#133767] focus:ring-2 focus:ring-[#133767]/15"
                          />
                          <button
                            type="button"
                            onClick={() => setShowNewPassword(!showNewPassword)}
                            className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-[#133767] p-1.5 rounded-md hover:bg-slate-100"
                          >
                            {showNewPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                          </button>
                        </div>
                      </div>

                      <div className="space-y-1.5">
                        <label htmlFor="setup-confirm-password" className="block text-sm font-medium text-slate-700">
                          Confirm Password
                        </label>
                        <div className="relative group">
                          <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-[#133767]" size={17} />
                          <Input
                            id="setup-confirm-password"
                            value={confirmPassword}
                            onChange={(e) => setConfirmPassword(e.target.value)}
                            onKeyDown={handleKeyDown}
                            type={showConfirmPassword ? "text" : "password"}
                            placeholder="Re-enter your password"
                            className="h-11 text-sm pl-10 pr-11 bg-white border-slate-200 rounded-lg focus:border-[#133767] focus:ring-2 focus:ring-[#133767]/15"
                          />
                          <button
                            type="button"
                            onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                            className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-[#133767] p-1.5 rounded-md hover:bg-slate-100"
                          >
                            {showConfirmPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                          </button>
                        </div>
                      </div>
                    </div>

                    <AnimatePresence mode="wait">
                      {error && (
                        <motion.div
                          variants={errorVariants}
                          initial="hidden"
                          animate="visible"
                          exit="exit"
                          className="flex items-start gap-2.5 rounded-lg bg-red-50 p-3 border border-red-200/80"
                        >
                          <AlertCircle className="h-4 w-4 text-red-600 shrink-0 mt-0.5" />
                          <p className="text-xs leading-relaxed text-red-700 break-words">{error}</p>
                        </motion.div>
                      )}
                    </AnimatePresence>

                    <motion.div whileHover={{ y: -1 }} whileTap={{ scale: 0.99 }} transition={{ duration: 0.15 }}>
                      <Button
                        className="w-full h-11 rounded-lg bg-[#133767] hover:bg-[#194682] text-white text-sm font-semibold shadow-sm shadow-[#133767]/25 disabled:opacity-70"
                        onClick={onSetupPassword}
                        disabled={isLoading}
                      >
                        {isLoading ? (
                          <span className="flex items-center justify-center gap-2">
                            <span className="h-4 w-4 border-2 border-white/80 border-t-transparent rounded-full animate-spin" />
                            Saving...
                          </span>
                        ) : (
                          <span className="flex items-center justify-center gap-2">
                            <KeyRound size={16} />
                            Set password
                          </span>
                        )}
                      </Button>
                    </motion.div>

                    <button
                      type="button"
                      onClick={() => { setStep("login"); setError(null); }}
                      className="w-full text-xs font-medium text-slate-500 hover:text-[#133767] transition-colors flex items-center justify-center gap-1.5 pt-1"
                    >
                      <ArrowLeft size={14} />
                      Back to sign in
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
                  >
                    <div className="space-y-3">
                      <motion.div
                        initial={{ scale: 0.6, opacity: 0 }}
                        animate={{ scale: 1, opacity: 1 }}
                        transition={{ type: "spring", stiffness: 260, damping: 18 }}
                        className="mx-auto h-12 w-12 rounded-full bg-emerald-100 flex items-center justify-center"
                      >
                        <CheckCircle2 className="h-6 w-6 text-emerald-600" />
                      </motion.div>
                      <h2 className="text-2xl font-semibold tracking-tight text-slate-900">
                        Password updated
                      </h2>
                      <p className="text-sm text-slate-500">
                        Your password has been saved. You can sign in now with your new credentials.
                      </p>
                    </div>

                    <motion.div whileHover={{ y: -1 }} whileTap={{ scale: 0.99 }} transition={{ duration: 0.15 }}>
                      <Button
                        className="w-full h-11 rounded-lg bg-[#133767] hover:bg-[#194682] text-white text-sm font-semibold"
                        onClick={() => { setStep("login"); setError(null); }}
                      >
                        <LogIn size={16} className="mr-2" />
                        Go to sign in
                      </Button>
                    </motion.div>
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
                  >
                    <div className="space-y-3">
                      <div className="mx-auto h-12 w-12 rounded-full bg-amber-100 flex items-center justify-center">
                        <AlertCircle className="h-6 w-6 text-amber-600" />
                      </div>
                      <h2 className="text-2xl font-semibold tracking-tight text-slate-900">
                        Access not configured
                      </h2>
                      <p className="text-sm text-slate-500">
                        Your account does not have a role assigned yet. Please contact your administrator to enable access.
                      </p>
                    </div>

                    <motion.div whileHover={{ y: -1 }} whileTap={{ scale: 0.99 }} transition={{ duration: 0.15 }}>
                      <Button
                        variant="outline"
                        className="w-full h-11 rounded-lg border-slate-300 text-slate-700 hover:bg-slate-50 text-sm font-semibold"
                        onClick={() => { setStep("login"); setError(null); }}
                      >
                        <ArrowLeft size={16} className="mr-2" />
                        Back to sign in
                      </Button>
                    </motion.div>
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>
          </div>
        </div>

        {/* Footer */}
        <footer className="px-6 py-5 border-t border-slate-200/70 text-center text-xs text-slate-500">
          Part of the{" "}
          <a
            href="https://se7eninc.com"
            target="_blank"
            rel="noopener noreferrer"
            className="font-semibold text-[#133767] hover:underline"
          >
            Se7en
          </a>{" "}
          family of companies.
        </footer>
      </div>
    </div>
  );
}
