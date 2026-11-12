import { useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowRight,
  ArrowLeft,
  Eye,
  EyeOff,
  Mail,
  Lock,
  User,
  ShieldCheck,
} from "lucide-react";

import Logo from "../components/Logo";
import client from "../api/client";

function Register({ onRegistered, onBackToLogin, onLanding }) {
  const navigate = useNavigate();

  const handleGoLanding = () => {
    if (onLanding) {
      onLanding();
    } else {
      navigate("/landing");
    }
  };

  const [form, setForm] = useState({
    first_name: "",
    last_name: "",
    email: "",
    password: "",
  });

  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => {
    setForm({
      ...form,
      [e.target.name]: e.target.value,
    });

    if (error) {
      setError("");
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (form.password.length < 8) {
      setError("Password must contain at least 8 characters.");
      return;
    }

    const email = form.email.trim().toLowerCase();

    // Gmail-only registration
    if (!email.endsWith("@gmail.com")) {
      setError("Please use a valid Gmail address.");
      return;
    }

    setLoading(true);

    try {
      await client.post("/auth/register/", {
        ...form,
        email,
      });

      onRegistered();
    } catch (err) {
      console.error(err);

      const backendError =
        err?.response?.data?.error ||
        err?.response?.data?.detail ||
        err?.response?.data?.email?.[0] ||
        err?.response?.data?.password?.[0] ||
        "Could not create your account. Please try again.";

      setError(backendError);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#f7faf7] text-[#082c1d] overflow-hidden">

      {/* =====================================================
          BACKGROUND
      ===================================================== */}

      <div className="fixed inset-0 pointer-events-none">

        <div
          className="
            absolute
            inset-0
            bg-[linear-gradient(rgba(10,90,55,0.035)_1px,transparent_1px),linear-gradient(90deg,rgba(10,90,55,0.035)_1px,transparent_1px)]
            bg-[size:48px_48px]
          "
        />

        <div
          className="
            absolute
            -top-40
            -left-40
            w-[500px]
            h-[500px]
            rounded-full
            bg-[#c8f5dc]/60
            blur-3xl
          "
        />

        <div
          className="
            absolute
            -bottom-40
            -right-40
            w-[500px]
            h-[500px]
            rounded-full
            bg-[#d9f5e7]/70
            blur-3xl
          "
        />

      </div>


      {/* =====================================================
          PAGE WRAPPER
      ===================================================== */}

      <div className="relative min-h-screen flex items-center justify-center px-6 py-10">

        {/* ===================================================
            MAIN CARD
        =================================================== */}

        <div
          className="
            w-full
            max-w-[1120px]
            min-h-[700px]
            bg-white/90
            backdrop-blur-xl
            rounded-[32px]
            border
            border-[#dce9e1]
            shadow-[0_30px_90px_rgba(11,55,35,0.12)]
            overflow-hidden
            grid
            lg:grid-cols-[0.9fr_1.1fr]
          "
        >

          {/* =================================================
              LEFT SIDE
          ================================================= */}

          <div
            className="
              relative
              hidden
              lg:flex
              flex-col
              justify-between
              p-12
              bg-gradient-to-br
              from-[#e9f8ef]
              via-[#f3fbf6]
              to-[#d7f5e4]
              overflow-hidden
            "
          >

            {/* Decorative circles */}

            <div
              className="
                absolute
                -top-24
                -left-24
                w-72
                h-72
                rounded-full
                border
                border-[#79d6a3]/30
              "
            />

            <div
              className="
                absolute
                top-20
                right-[-100px]
                w-80
                h-80
                rounded-full
                border
                border-[#79d6a3]/20
              "
            />

            <div
              className="
                absolute
                bottom-[-160px]
                left-20
                w-96
                h-96
                rounded-full
                bg-[#b8efd0]/30
                blur-2xl
              "
            />


            {/* =================================================
                LOGO
            ================================================= */}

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

              <Logo
                size={48}
                alt="JobTrack logo"
              />

              <div>

                <div
                  className="
                    text-[20px]
                    font-bold
                    tracking-tight
                    text-[#073522]
                  "
                >
                  JobTrack
                </div>

                <div
                  className="
                    text-[9px]
                    tracking-[0.22em]
                    uppercase
                    text-[#6d9481]
                  "
                >
                  Career Intelligence
                </div>

              </div>

            </div>


            {/* =================================================
                MAIN MESSAGE
            ================================================= */}

            <div className="relative z-10 max-w-[470px]">

              {/* Career pill */}

              <div
                className="
                  inline-flex
                  items-center
                  gap-2
                  px-4
                  py-2
                  rounded-full
                  bg-white/70
                  border
                  border-[#b9e5ca]
                  text-[#087f4f]
                  text-[11px]
                  font-semibold
                  tracking-[0.15em]
                  uppercase
                  shadow-sm
                  mb-8
                "
              >

                <span
                  className="
                    w-2
                    h-2
                    rounded-full
                    bg-[#43d889]
                    shadow-[0_0_0_5px_rgba(67,216,137,0.12)]
                  "
                />

                Your career starts here

              </div>


              {/* Heading */}

              <h1
                className="
                  font-serif
                  text-[58px]
                  leading-[0.98]
                  tracking-[-0.045em]
                  text-[#062d1d]
                "
              >

                Build your

                <br />

                <span className="text-[#078451]">
                  career
                </span>{" "}

                with clarity.

              </h1>


              {/* Description */}

              <p
                className="
                  mt-7
                  max-w-[440px]
                  text-[17px]
                  leading-8
                  text-[#527465]
                "
              >
                One intelligent workspace for tracking applications,
                preparing for interviews, and moving confidently toward
                your next opportunity.
              </p>


              {/* =================================================
                  SIMPLE PREMIUM VISUAL
              ================================================= */}

              <div className="mt-10 flex items-center gap-4">

                <div className="flex -space-x-2">

                  <div
                    className="
                      w-10
                      h-10
                      rounded-full
                      bg-[#087f4f]
                      border-4
                      border-[#e9f8ef]
                    "
                  />

                  <div
                    className="
                      w-10
                      h-10
                      rounded-full
                      bg-[#35c77d]
                      border-4
                      border-[#e9f8ef]
                    "
                  />

                  <div
                    className="
                      w-10
                      h-10
                      rounded-full
                      bg-[#a4e8c0]
                      border-4
                      border-[#e9f8ef]
                    "
                  />

                </div>

                <div>

                  <p className="text-sm font-semibold text-[#174c36]">
                    Everything in one place
                  </p>

                  <p className="text-xs text-[#6c9180] mt-1">
                    Track. Prepare. Grow.
                  </p>

                </div>

              </div>

            </div>


            {/* =================================================
                BOTTOM
            ================================================= */}

            <div
              className="
                relative
                z-10
                flex
                items-center
                justify-between
                text-[10px]
                tracking-[0.18em]
                uppercase
                text-[#719786]
              "
            >

              <span>
                JOBTRACK
              </span>

              <span className="flex items-center gap-2">

                <ShieldCheck size={14} />

                Secure & Private

              </span>

            </div>

          </div>


          {/* =================================================
              RIGHT SIDE
          ================================================= */}

          <div
            className="
              flex
              flex-col
              justify-center
              px-7
              sm:px-12
              lg:px-16
              py-12
            "
          >

            {/* =================================================
                MOBILE LOGO
            ================================================= */}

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
              className="
                lg:hidden
                flex
                items-center
                gap-3
                mb-10
                cursor-pointer
                transition
                hover:opacity-85
                select-none
              "
              title="Go to JobTrack Landing Page"
              aria-label="Go to JobTrack Landing Page"
            >

              <Logo
                size={44}
                alt="JobTrack logo"
              />

              <div>

                <div className="font-bold text-[#073522]">
                  JobTrack
                </div>

                <div
                  className="
                    text-[8px]
                    tracking-[0.2em]
                    uppercase
                    text-[#719786]
                  "
                >
                  Career Intelligence
                </div>

              </div>

            </div>


            <div className="max-w-[520px] w-full mx-auto">


              {/* =================================================
                  SMALL LABEL
              ================================================= */}

              <div className="flex items-center gap-3 mb-5">

                <div
                  className="
                    w-10
                    h-px
                    bg-[#15925d]
                  "
                />

                <span
                  className="
                    text-[10px]
                    font-semibold
                    tracking-[0.22em]
                    uppercase
                    text-[#168152]
                  "
                >
                  Get started
                </span>

              </div>


              {/* =================================================
                  HEADING
              ================================================= */}

              <h2
                className="
                  font-serif
                  text-[42px]
                  sm:text-[50px]
                  leading-[1]
                  tracking-[-0.04em]
                  text-[#062d1d]
                "
              >

                Create your

                <br />

                <span className="text-[#078451]">
                  account.
                </span>

              </h2>


              {/* Description */}

              <p className="mt-4 text-[16px] text-[#668273]">
                Start organizing your job search in one intelligent workspace.
              </p>


              {/* =================================================
                  FORM
              ================================================= */}

              <form
                onSubmit={handleSubmit}
                className="mt-9 space-y-5"
              >

                {/* =================================================
                    NAME
                ================================================= */}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">

                  {/* First Name */}

                  <div>

                    <label
                      className="
                        block
                        mb-2
                        text-[10px]
                        font-bold
                        tracking-[0.16em]
                        uppercase
                        text-[#355c4a]
                      "
                    >
                      First name
                    </label>

                    <div className="relative">

                      <User
                        size={17}
                        className="
                          absolute
                          left-4
                          top-1/2
                          -translate-y-1/2
                          text-[#89a99a]
                        "
                      />

                      <input
                        type="text"
                        name="first_name"
                        value={form.first_name}
                        onChange={handleChange}
                        required
                        placeholder="First name"
                        className="
                          w-full
                          h-[56px]
                          pl-11
                          pr-4
                          rounded-xl
                          border
                          border-[#d5e5dc]
                          bg-[#f7faf8]
                          text-[#163a2a]
                          placeholder-[#9ab0a4]
                          outline-none
                          transition-all
                          focus:border-[#14945c]
                          focus:ring-4
                          focus:ring-[#14945c]/10
                        "
                      />

                    </div>

                  </div>


                  {/* Last Name */}

                  <div>

                    <label
                      className="
                        block
                        mb-2
                        text-[10px]
                        font-bold
                        tracking-[0.16em]
                        uppercase
                        text-[#355c4a]
                      "
                    >
                      Last name
                    </label>

                    <input
                      type="text"
                      name="last_name"
                      value={form.last_name}
                      onChange={handleChange}
                      required
                      placeholder="Last name"
                      className="
                        w-full
                        h-[56px]
                        px-4
                        rounded-xl
                        border
                        border-[#d5e5dc]
                        bg-[#f7faf8]
                        text-[#163a2a]
                        placeholder-[#9ab0a4]
                        outline-none
                        transition-all
                        focus:border-[#14945c]
                        focus:ring-4
                        focus:ring-[#14945c]/10
                      "
                    />

                  </div>

                </div>


                {/* =================================================
                    EMAIL
                ================================================= */}

                <div>

                  <label
                    className="
                      block
                      mb-2
                      text-[10px]
                      font-bold
                      tracking-[0.16em]
                      uppercase
                      text-[#355c4a]
                    "
                  >
                    Email address
                  </label>

                  <div className="relative">

                    <Mail
                      size={18}
                      className="
                        absolute
                        left-4
                        top-1/2
                        -translate-y-1/2
                        text-[#8eaa9d]
                      "
                    />

                    <input
                      type="email"
                      name="email"
                      value={form.email}
                      onChange={handleChange}
                      required
                      placeholder="you@example.com"
                      className="
                        w-full
                        h-[58px]
                        pl-12
                        pr-4
                        rounded-xl
                        border
                        border-[#d5e5dc]
                        bg-[#edf5f0]
                        text-[#163a2a]
                        placeholder-[#9ab0a4]
                        outline-none
                        transition-all
                        focus:border-[#14945c]
                        focus:ring-4
                        focus:ring-[#14945c]/10
                      "
                    />

                  </div>

                </div>


                {/* =================================================
                    PASSWORD
                ================================================= */}

                <div>

                  <label
                    className="
                      block
                      mb-2
                      text-[10px]
                      font-bold
                      tracking-[0.16em]
                      uppercase
                      text-[#355c4a]
                    "
                  >
                    Password
                  </label>

                  <div className="relative">

                    <Lock
                      size={18}
                      className="
                        absolute
                        left-4
                        top-1/2
                        -translate-y-1/2
                        text-[#8eaa9d]
                      "
                    />

                    <input
                      type={showPassword ? "text" : "password"}
                      name="password"
                      value={form.password}
                      onChange={handleChange}
                      required
                      minLength={8}
                      placeholder="Create a password"
                      className="
                        w-full
                        h-[58px]
                        pl-12
                        pr-12
                        rounded-xl
                        border
                        border-[#d5e5dc]
                        bg-[#edf5f0]
                        text-[#163a2a]
                        placeholder-[#9ab0a4]
                        outline-none
                        transition-all
                        focus:border-[#14945c]
                        focus:ring-4
                        focus:ring-[#14945c]/10
                      "
                    />


                    {/* Password visibility */}

                    <button
                      type="button"
                      onClick={() =>
                        setShowPassword(!showPassword)
                      }
                      className="
                        absolute
                        right-4
                        top-1/2
                        -translate-y-1/2
                        text-[#8ca89a]
                        hover:text-[#087f4f]
                      "
                      aria-label={
                        showPassword
                          ? "Hide password"
                          : "Show password"
                      }
                    >

                      {showPassword ? (
                        <EyeOff size={18} />
                      ) : (
                        <Eye size={18} />
                      )}

                    </button>

                  </div>

                  <p className="mt-2 text-[11px] text-[#86a094]">
                    Use at least 8 characters.
                  </p>

                </div>


                {/* =================================================
                    ERROR
                ================================================= */}

                {error && (
                  <div
                    className="
                      rounded-xl
                      border
                      border-red-200
                      bg-red-50
                      px-4
                      py-3
                      text-sm
                      text-red-600
                    "
                  >
                    {error}
                  </div>
                )}


                {/* =================================================
                    SUBMIT
                ================================================= */}

                <button
                  type="submit"
                  disabled={loading}
                  className="
                    group
                    w-full
                    h-[58px]
                    rounded-xl
                    bg-[#087f4f]
                    text-white
                    font-semibold
                    tracking-wide
                    shadow-[0_12px_30px_rgba(8,127,79,0.22)]
                    hover:bg-[#076d43]
                    transition-all
                    flex
                    items-center
                    justify-center
                    gap-3
                    disabled:opacity-60
                    disabled:cursor-not-allowed
                  "
                >

                  {loading
                    ? "Creating account..."
                    : "Create account"}

                  {!loading && (
                    <ArrowRight
                      size={18}
                      className="
                        transition-transform
                        group-hover:translate-x-1
                      "
                    />
                  )}

                </button>

              </form>


              {/* =================================================
                  DIVIDER
              ================================================= */}

              <div className="flex items-center gap-4 my-7">

                <div className="h-px flex-1 bg-[#e0e9e4]" />

                <span
                  className="
                    text-[9px]
                    tracking-[0.2em]
                    uppercase
                    text-[#94aa9f]
                  "
                >
                  Already on JobTrack?
                </span>

                <div className="h-px flex-1 bg-[#e0e9e4]" />

              </div>


              {/* =================================================
                  BACK TO LOGIN
              ================================================= */}

              <button
                type="button"
                onClick={onBackToLogin}
                className="
                  w-full
                  h-[56px]
                  rounded-xl
                  border
                  border-[#8cc7a8]
                  text-[#087f4f]
                  font-medium
                  hover:bg-[#f0faf4]
                  transition-all
                  flex
                  items-center
                  justify-center
                  gap-2
                "
              >

                <ArrowLeft size={17} />

                Back to sign in

              </button>


              {/* =================================================
                  PRIVACY
              ================================================= */}

              <div
                className="
                  flex
                  items-center
                  justify-center
                  gap-2
                  mt-7
                  text-[10px]
                  tracking-[0.12em]
                  uppercase
                  text-[#8da79a]
                "
              >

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

export default Register;