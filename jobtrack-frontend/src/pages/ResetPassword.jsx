import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  LockKeyhole,
  ShieldCheck,
  Sparkles,
} from "lucide-react";

import client from "../api/client";

function ResetPassword() {
  const { uid, token } = useParams();
  const navigate = useNavigate();

  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");

    if (!uid || !token) {
      setError("This password reset link is invalid.");
      return;
    }

    if (!newPassword || !confirmPassword) {
      setError("Please enter and confirm your new password.");
      return;
    }

    if (newPassword.length < 8) {
      setError("Password must be at least 8 characters.");
      return;
    }

    if (newPassword !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    try {
      setLoading(true);

      const response = await client.post("/auth/password-reset/confirm/", {
        uid,
        token,
        new_password: newPassword,
      });

      if (response?.data?.success) {
        setSuccess(true);
        return;
      }

      setError("Your password could not be updated. Please try again.");
    } catch (err) {
      console.error("Password reset error:", err);

      const data = err?.response?.data;
      const message =
        data?.error ||
        data?.detail ||
        data?.message ||
        data?.new_password?.[0] ||
        "Unable to reset your password. The link may be invalid or expired.";

      setError(message);
    } finally {
      setLoading(false);
    }
  };

  const goToLogin = () => navigate("/login", { replace: true });

  if (success) {
    return (
      <div className="min-h-screen w-full bg-[#f8fbf9] text-[#18372d]">
        <div className="min-h-screen grid grid-cols-1 lg:grid-cols-[1.08fr_0.92fr]">
          <div className="relative hidden overflow-hidden bg-[#10231d] lg:flex">
            <div className="absolute -left-28 -top-28 h-80 w-80 rounded-full bg-[#35bd87]/20 blur-3xl" />
            <div className="absolute -right-24 bottom-[-80px] h-96 w-96 rounded-full bg-[#6d28d9]/25 blur-3xl" />
            <div className="relative z-10 flex w-full flex-col justify-between p-12 xl:p-16">
              <Brand />
              <div className="max-w-xl">
                <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.07] px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.18em] text-[#bcebd6]">
                  <Sparkles size={12} /> Career workspace
                </div>
                <h1 className="text-[48px] font-semibold leading-[1.03] tracking-[-0.04em] text-white xl:text-[58px]">
                  Your career,
                  <br />
                  securely yours.
                </h1>
                <p className="mt-5 max-w-lg text-[14px] leading-7 text-[#b6c9c2]">
                  JobTrack keeps your job search organized, protected, and ready for what comes next.
                </p>
              </div>
              <p className="text-[11px] uppercase tracking-[0.16em] text-white/40">JobTrack Career OS</p>
            </div>
          </div>

          <div className="flex min-h-screen items-center justify-center px-5 py-10 sm:px-8 lg:px-12">
            <div className="w-full max-w-[470px]">
              <div className="mb-8 lg:hidden"><Brand dark /></div>
              <div className="rounded-[28px] border border-[#dce8e2] bg-white p-7 shadow-[0_24px_70px_rgba(18,55,45,0.10)] sm:p-10">
                <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-[#eaf8f2] text-[#078552]">
                  <CheckCircle2 size={31} strokeWidth={1.8} />
                </div>
                <div className="mt-7 text-center">
                  <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#078552]">Password updated</p>
                  <h2 className="mt-3 text-[30px] font-semibold tracking-[-0.035em] text-[#18372d]">You’re all set.</h2>
                  <p className="mx-auto mt-3 max-w-sm text-[13px] leading-6 text-[#70837b]">
                    Your JobTrack password has been changed successfully. You can now sign in using your new password.
                  </p>
                </div>
                <button type="button" onClick={goToLogin} className="mt-8 inline-flex h-12 w-full items-center justify-center gap-2 rounded-[15px] bg-[#078552] text-[13px] font-semibold text-white shadow-[0_12px_28px_rgba(7,133,82,0.20)] transition-all hover:-translate-y-0.5 hover:bg-[#05623e] focus:outline-none focus:ring-4 focus:ring-[#35bd87]/20">
                  Continue to login <ArrowRight size={16} />
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen w-full bg-[#f8fbf9] text-[#18372d]">
      <div className="min-h-screen grid grid-cols-1 lg:grid-cols-[1.08fr_0.92fr]">
        <div className="relative hidden overflow-hidden bg-[#10231d] lg:flex">
          <div className="absolute -left-28 -top-28 h-80 w-80 rounded-full bg-[#35bd87]/20 blur-3xl" />
          <div className="absolute right-[-100px] top-[30%] h-96 w-96 rounded-full bg-[#6d28d9]/20 blur-3xl" />
          <div className="absolute -bottom-28 left-[35%] h-80 w-80 rounded-full bg-[#078552]/15 blur-3xl" />
          <div className="relative z-10 flex w-full flex-col justify-between p-12 xl:p-16">
            <Brand />
            <div className="max-w-xl">
              <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.07] px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.18em] text-[#c5e9dc]">
                <Sparkles size={12} /> Account security
              </div>
              <h1 className="text-[48px] font-semibold leading-[1.03] tracking-[-0.04em] text-white xl:text-[58px]">
                Protect your
                <br />
                career journey.
              </h1>
              <p className="mt-5 max-w-lg text-[14px] leading-7 text-[#b6c9c2]">
                Create a strong new password and get back to your JobTrack workspace with confidence.
              </p>
              <div className="mt-8 grid max-w-md grid-cols-2 gap-3">
                <SecurityPoint icon={<LockKeyhole size={15} />} title="Secure" text="Protected account" />
                <SecurityPoint icon={<ShieldCheck size={15} />} title="Private" text="Your data stays yours" />
              </div>
            </div>
            <p className="text-[11px] uppercase tracking-[0.16em] text-white/40">JobTrack Career OS</p>
          </div>
        </div>

        <div className="flex min-h-screen items-center justify-center px-5 py-8 sm:px-8 lg:px-12">
          <div className="w-full max-w-[470px]">
            <div className="mb-7 lg:hidden"><Brand dark /></div>
            <div className="mb-4">
              <Link to="/login" className="inline-flex items-center gap-2 text-[12px] font-semibold text-[#647870] transition-colors hover:text-[#078552]">
                <ArrowLeft size={15} /> Back to login
              </Link>
            </div>

            <div className="rounded-[28px] border border-[#dce8e2] bg-white p-7 shadow-[0_24px_70px_rgba(18,55,45,0.10)] sm:p-10">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-[#eaf8f2] to-[#f1ebfb] text-[#078552] ring-1 ring-[#d8e9e1]">
                <KeyRound size={25} strokeWidth={1.8} />
              </div>

              <div className="mt-7">
                <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#078552]">Account recovery</p>
                <h2 className="mt-2 text-[32px] font-semibold tracking-[-0.04em] text-[#18372d]">Set new password</h2>
                <p className="mt-3 text-[13px] leading-6 text-[#70837b]">
                  Choose a new password for your JobTrack account. Use at least 8 characters.
                </p>
              </div>

              {error && (
                <div className="mt-6 flex items-start gap-3 rounded-2xl border border-[#f2cccc] bg-[#fff5f5] px-4 py-3.5">
                  <AlertCircle size={17} className="mt-0.5 shrink-0 text-[#d14b4b]" />
                  <p className="text-[12px] leading-5 text-[#a63d3d]">{error}</p>
                </div>
              )}

              <form onSubmit={handleSubmit} className="mt-7">
                <PasswordField id="new-password" label="New password" value={newPassword} onChange={setNewPassword} show={showNewPassword} onToggle={() => setShowNewPassword((value) => !value)} autoComplete="new-password" />
                <div className="mt-5">
                  <PasswordField id="confirm-password" label="Confirm password" value={confirmPassword} onChange={setConfirmPassword} show={showConfirmPassword} onToggle={() => setShowConfirmPassword((value) => !value)} autoComplete="new-password" />
                </div>

                <div className="mt-5 rounded-2xl border border-[#e2ebe6] bg-[#f7faf8] px-4 py-3.5">
                  <div className="flex items-start gap-3">
                    <ShieldCheck size={16} className="mt-0.5 shrink-0 text-[#078552]" />
                    <div>
                      <p className="text-[12px] font-semibold text-[#394d45]">Password requirement</p>
                      <p className="mt-1 text-[11px] leading-5 text-[#788b83]">Your new password must contain at least 8 characters.</p>
                    </div>
                  </div>
                </div>

                <button type="submit" disabled={loading} className="mt-6 inline-flex h-12 w-full items-center justify-center gap-2 rounded-[15px] bg-[#078552] text-[13px] font-semibold text-white shadow-[0_12px_28px_rgba(7,133,82,0.20)] transition-all hover:-translate-y-0.5 hover:bg-[#05623e] focus:outline-none focus:ring-4 focus:ring-[#35bd87]/20 disabled:cursor-not-allowed disabled:opacity-60">
                  {loading ? "Updating password..." : "Update password"}
                  {!loading && <ArrowRight size={16} />}
                </button>
              </form>

              <div className="mt-7 border-t border-[#edf1ef] pt-5 text-center">
                <p className="text-[11px] text-[#87978f]">
                  Remember your password?
                  <Link to="/login" className="ml-1 font-semibold text-[#078552] hover:text-[#05623e]">Sign in</Link>
                </p>
              </div>
            </div>
            <p className="mt-5 text-center text-[10px] uppercase tracking-[0.16em] text-[#a0afa9]">Secure account recovery · JobTrack</p>
          </div>
        </div>
      </div>
    </div>
  );
}

function PasswordField({ id, label, value, onChange, show, onToggle, autoComplete }) {
  return (
    <div>
      <label htmlFor={id} className="mb-2.5 block text-[11px] font-bold uppercase tracking-[0.16em] text-[#254d40]">{label}</label>
      <div className="group relative">
        <LockKeyhole size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-[#82a99b] transition-colors group-focus-within:text-[#078552]" />
        <input id={id} type={show ? "text" : "password"} value={value} onChange={(event) => onChange(event.target.value)} autoComplete={autoComplete} placeholder={`Enter ${label.toLowerCase()}`} className="h-[56px] w-full rounded-[15px] border border-[#d5e5df] bg-[#edf5fb] pl-12 pr-12 text-[14px] text-[#18372d] outline-none transition-all placeholder:text-[#9aafa8] focus:border-[#35bd87] focus:bg-white focus:ring-4 focus:ring-[#35bd87]/10" />
        <button type="button" onClick={onToggle} aria-label={show ? `Hide ${label}` : `Show ${label}`} className="absolute right-3.5 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-lg text-[#7c9188] transition-colors hover:bg-white hover:text-[#078552]">
          {show ? <EyeOff size={17} /> : <Eye size={17} />}
        </button>
      </div>
    </div>
  );
}

function SecurityPoint({ icon, title, text }) {
  return (
    <div className="rounded-2xl border border-white/10 bg-white/[0.06] p-4 backdrop-blur-md">
      <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/[0.08] text-[#9de0c3]">{icon}</div>
      <p className="mt-3 text-[12px] font-semibold text-white">{title}</p>
      <p className="mt-1 text-[10px] text-white/45">{text}</p>
    </div>
  );
}

function Brand({ dark = false }) {
  return (
    <Link to="/" className="inline-flex items-center gap-3">
      <div className="flex h-11 w-11 items-center justify-center rounded-[13px] bg-gradient-to-br from-[#ffb45d] to-[#f47c35] text-white shadow-[0_10px_25px_rgba(244,124,53,0.22)]">
        <div className="flex h-7 w-7 items-center justify-center rounded-full border-2 border-white/90"><span className="text-[13px] font-bold">J</span></div>
      </div>
      <div>
        <p className={`text-[17px] font-bold tracking-[-0.02em] ${dark ? "text-[#18372d]" : "text-white"}`}>JobTrack</p>
        <p className={`mt-0.5 text-[9px] tracking-[0.08em] ${dark ? "text-[#83958d]" : "text-white/45"}`}>Career Assistant</p>
      </div>
    </Link>
  );
}

export default ResetPassword;
