import { useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowRight,
  ArrowLeft,
  Mail,
  ShieldCheck,
  CheckCircle2,
  RotateCcw,
} from "lucide-react";
import client from "../api/client";

function ForgotPassword({ onBackToLogin, onLanding }) {
  const navigate = useNavigate();

  const handleGoLanding = () => {
    if (onLanding) {
      onLanding();
    } else {
      navigate("/landing");
    }
  };

  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [sent, setSent] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();

    setError("");
    setLoading(true);

    try {
      await client.post("/auth/password-reset/", {
        email,
      });

      setSent(true);
    } catch (err) {
      console.error(err);
      setError("Could not send reset link. Try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#f7faf7] text-[#082c1d] overflow-hidden">

      {/* Background */}
      <div className="fixed inset-0 pointer-events-none">
        <div className="absolute inset-0 bg-[linear-gradient(rgba(10,90,55,0.035)_1px,transparent_1px),linear-gradient(90deg,rgba(10,90,55,0.035)_1px,transparent_1px)] bg-[size:48px_48px]" />

        <div className="absolute -top-48 -left-48 w-[600px] h-[600px] rounded-full bg-[#c8f5dc]/60 blur-3xl" />

        <div className="absolute -bottom-48 -right-48 w-[600px] h-[600px] rounded-full bg-[#d9f5e7]/70 blur-3xl" />
      </div>

      <div className="relative min-h-screen flex items-center justify-center px-6 py-10">

        <div className="w-full max-w-[1040px] min-h-[650px] bg-white/90 backdrop-blur-xl rounded-[32px] border border-[#dce9e1] shadow-[0_30px_90px_rgba(11,55,35,0.12)] overflow-hidden grid lg:grid-cols-[0.8fr_1.2fr]">

          {/* LEFT */}
          <div className="hidden lg:flex relative flex-col justify-between p-12 bg-gradient-to-br from-[#e9f8ef] via-[#f3fbf6] to-[#d7f5e4] overflow-hidden">

            <div className="absolute -top-32 -left-32 w-80 h-80 rounded-full border border-[#75d29d]/30" />

            <div className="absolute bottom-[-160px] right-[-80px] w-96 h-96 rounded-full bg-[#b8efd0]/40 blur-3xl" />

            {/* Logo */}
            <div
              role="button"
              tabIndex={0}
              onClick={handleGoLanding}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  handleGoLanding();
                }
              }}
              className="relative z-10 flex items-center gap-3 cursor-pointer transition hover:opacity-85 select-none"
              title="Go to JobTrack Landing Page"
              aria-label="Go to JobTrack Landing Page"
            >
              <div className="w-11 h-11 rounded-xl bg-[#087f4f] text-white flex items-center justify-center shadow-[0_8px_24px_rgba(8,127,79,0.25)]">
                <span className="text-xl font-bold">J</span>
              </div>

              <div>
                <div className="text-[20px] font-bold text-[#073522]">
                  JobTrack
                </div>

                <div className="text-[9px] tracking-[0.22em] uppercase text-[#6d9481]">
                  Career Intelligence
                </div>
              </div>
            </div>

            {/* Content */}
            <div className="relative z-10 max-w-[430px]">

              <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/70 border border-[#b9e5ca] text-[#087f4f] text-[10px] font-semibold tracking-[0.15em] uppercase mb-8">
                <ShieldCheck size={14} />
                Secure recovery
              </div>

              <h1 className="font-serif text-[58px] leading-[0.98] tracking-[-0.045em] text-[#062d1d]">
                Get back to
                <br />
                <span className="text-[#078451]">
                  your career.
                </span>
              </h1>

              <p className="mt-7 text-[17px] leading-8 text-[#527465] max-w-[400px]">
                No worries. We'll help you securely regain access
                to your JobTrack workspace.
              </p>

              <div className="mt-10 flex items-center gap-4">

                <div className="w-12 h-12 rounded-2xl bg-white/80 border border-[#c6e8d3] flex items-center justify-center text-[#087f4f]">
                  <RotateCcw size={21} />
                </div>

                <div>
                  <p className="font-semibold text-[#174c36]">
                    Simple & secure
                  </p>

                  <p className="text-xs text-[#769688] mt-1">
                    Reset your password in moments.
                  </p>
                </div>

              </div>
            </div>

            {/* Bottom */}
            <div className="relative z-10 flex justify-between text-[10px] tracking-[0.18em] uppercase text-[#719786]">
              <span>JOBTRACK</span>

              <span className="flex items-center gap-2">
                <ShieldCheck size={14} />
                Private & Secure
              </span>
            </div>

          </div>

          {/* RIGHT */}
          <div className="flex items-center justify-center px-7 sm:px-12 lg:px-16 py-12">

            <div className="w-full max-w-[500px]">

              {/* Mobile Logo */}
              <div className="lg:hidden flex items-center gap-3 mb-12">
                <div className="w-10 h-10 rounded-xl bg-[#087f4f] text-white flex items-center justify-center">
                  <span className="font-bold">J</span>
                </div>

                <div>
                  <div className="font-bold text-[#073522]">
                    JobTrack
                  </div>

                  <div className="text-[8px] tracking-[0.2em] uppercase text-[#719786]">
                    Career Intelligence
                  </div>
                </div>
              </div>

              {/* Header */}
              <div className="flex items-center gap-3 mb-5">
                <div className="w-10 h-px bg-[#15925d]" />

                <span className="text-[10px] font-semibold tracking-[0.22em] uppercase text-[#168152]">
                  Password recovery
                </span>
              </div>

              <h2 className="font-serif text-[43px] sm:text-[52px] leading-[1] tracking-[-0.04em] text-[#062d1d]">
                Forgot your
                <br />
                <span className="text-[#078451]">
                  password?
                </span>
              </h2>

              {!sent ? (
                <>
                  <p className="mt-5 text-[16px] leading-7 text-[#668273]">
                    Enter the email associated with your account and
                    we'll send you a secure link to reset your password.
                  </p>

                  <form
                    onSubmit={handleSubmit}
                    className="mt-9"
                  >

                    <label className="block mb-2 text-[10px] font-bold tracking-[0.16em] uppercase text-[#355c4a]">
                      Email address
                    </label>

                    <div className="relative">

                      <Mail
                        size={18}
                        className="absolute left-4 top-1/2 -translate-y-1/2 text-[#8eaa9d]"
                      />

                      <input
                        type="email"
                        value={email}
                        onChange={(e) => {
                          setEmail(e.target.value);
                          if (error) setError("");
                        }}
                        required
                        placeholder="you@example.com"
                        className="w-full h-[60px] pl-12 pr-4 rounded-xl border border-[#d5e5dc] bg-[#edf5f0] text-[#163a2a] placeholder-[#9ab0a4] outline-none transition-all focus:border-[#14945c] focus:ring-4 focus:ring-[#14945c]/10"
                      />

                    </div>

                    {error && (
                      <div className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-600">
                        {error}
                      </div>
                    )}

                    <button
                      type="submit"
                      disabled={loading}
                      className="group mt-6 w-full h-[58px] rounded-xl bg-[#087f4f] text-white font-semibold tracking-wide shadow-[0_12px_30px_rgba(8,127,79,0.22)] hover:bg-[#076d43] transition-all flex items-center justify-center gap-3 disabled:opacity-60"
                    >
                      {loading
                        ? "Sending..."
                        : "Send reset link"}

                      {!loading && (
                        <ArrowRight
                          size={18}
                          className="transition-transform group-hover:translate-x-1"
                        />
                      )}
                    </button>

                  </form>
                </>
              ) : (
                /* SUCCESS */
                <div className="mt-9">

                  <div className="w-16 h-16 rounded-2xl bg-[#e5f8ed] border border-[#bce7ce] flex items-center justify-center text-[#087f4f] mb-6">
                    <CheckCircle2 size={30} />
                  </div>

                  <h3 className="font-serif text-[30px] text-[#062d1d]">
                    Check your inbox.
                  </h3>

                  <p className="mt-4 text-[16px] leading-7 text-[#668273]">
                    Reset link sent — check your inbox.
                  </p>

                  <div className="mt-5 rounded-xl bg-[#f2faf5] border border-[#d7ebe0] px-4 py-3 text-sm text-[#477360] break-all">
                    {email}
                  </div>

                </div>
              )}

              {/* Divider */}
              <div className="flex items-center gap-4 mt-8 mb-7">
                <div className="h-px flex-1 bg-[#e0e9e4]" />
                <span className="text-[9px] tracking-[0.2em] uppercase text-[#94aa9f]">
                  JobTrack
                </span>
                <div className="h-px flex-1 bg-[#e0e9e4]" />
              </div>

              {/* Back */}
              <button
                type="button"
                onClick={onBackToLogin}
                className="w-full h-[56px] rounded-xl border border-[#8cc7a8] text-[#087f4f] font-medium hover:bg-[#f0faf4] transition-all flex items-center justify-center gap-2"
              >
                <ArrowLeft size={17} />
                Back to sign in
              </button>

              {/* Privacy */}
              <div className="flex items-center justify-center gap-2 mt-7 text-[10px] tracking-[0.12em] uppercase text-[#8da79a]">
                <ShieldCheck
                  size={14}
                  className="text-[#43b77d]"
                />
                Your career data stays private
              </div>

            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default ForgotPassword;