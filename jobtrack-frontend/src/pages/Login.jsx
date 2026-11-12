import { useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Mail,
  Lock,
  Eye,
  EyeOff,
  ArrowRight,
  ShieldCheck,
} from "lucide-react";

import Logo from "../components/Logo";
import client from "../api/client";

function Login({
  onLoginSuccess,
  onForgotPassword,
  onRegister,
  onLanding,
}) {
  const navigate = useNavigate();

  const handleGoLanding = () => {
    if (onLanding) {
      onLanding();
    } else {
      navigate("/landing");
    }
  };

  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  // =========================================================
  // NORMAL LOGIN
  // =========================================================

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    const identifier = username.trim();

    if (!identifier || !password) {
      setError("Please enter your username/email and password.");
      return;
    }

    try {
      setLoading(true);

      const response = await client.post("/auth/login/", {
        username: identifier,
        password,
      });

      const data = response?.data || {};

      const access = data.access || data.access_token;
      const refresh = data.refresh || data.refresh_token;
      const user = data.user;

      if (!access) {
        throw new Error(
          "Login response did not contain an access token. Check the Django login API response."
        );
      }

      localStorage.setItem("access", access);

      if (refresh) {
        localStorage.setItem("refresh", refresh);
      }

      if (user) {
        localStorage.setItem("user", JSON.stringify(user));
      }

      if (typeof onLoginSuccess === "function") {
        onLoginSuccess(user);
      }
    } catch (err) {
      console.error("Login error:", err);

      const apiData = err?.response?.data;

      let message =
        apiData?.detail ||
        apiData?.message ||
        apiData?.error ||
        apiData?.non_field_errors?.[0] ||
        apiData?.username?.[0] ||
        apiData?.email?.[0] ||
        apiData?.password?.[0];

      if (err?.response?.status === 401) {
        message = "Invalid username/email or password.";
      } else if (err?.response?.status === 400 && !message) {
        message = "Please check your username/email and password.";
      } else if (err?.response?.status >= 500) {
        message =
          "Server error. Please check the Django backend and try again.";
      } else if (!err?.response && !message) {
        message =
          "Unable to connect to the server. Make sure Django is running.";
      }

      setError(message || "Login failed. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  // =========================================================
  // GOOGLE LOGIN
  // =========================================================

  const handleGoogleLogin = () => {
    setError("");

    window.location.href =
      "http://localhost:8000/api/auth/google/login/";
  };

  // =========================================================
  // GITHUB LOGIN
  // =========================================================

  const handleGithubLogin = () => {
    setError("");

    window.location.href =
      "http://localhost:8000/api/auth/github/login/";
  };

  return (
    <div className="min-h-screen w-full bg-[#f8fbf9] overflow-hidden">

      <div className="min-h-screen grid grid-cols-1 lg:grid-cols-[1.08fr_0.92fr]">

        {/* =========================================================
            LEFT — JOBTRACK HERO
        ========================================================== */}

        <section className="relative min-h-[680px] lg:min-h-screen overflow-hidden bg-[#dff5e9]">

          {/* Background glow */}

          <div className="absolute inset-0">

            <div
              className="
                absolute
                -left-32
                -top-32
                h-[520px]
                w-[520px]
                rounded-full
                bg-[#b7efd4]/60
                blur-3xl
              "
            />

            <div
              className="
                absolute
                right-[-180px]
                top-[120px]
                h-[620px]
                w-[620px]
                rounded-full
                bg-[#c7f8e3]/70
                blur-3xl
              "
            />

            <div
              className="
                absolute
                bottom-[-180px]
                left-[25%]
                h-[500px]
                w-[500px]
                rounded-full
                bg-[#a6ead0]/50
                blur-3xl
              "
            />

          </div>

          {/* Subtle grid */}

          <div
            className="absolute inset-0 opacity-[0.25]"
            style={{
              backgroundImage: `
                linear-gradient(
                  rgba(13, 112, 76, 0.08) 1px,
                  transparent 1px
                ),
                linear-gradient(
                  90deg,
                  rgba(13, 112, 76, 0.08) 1px,
                  transparent 1px
                )
              `,
              backgroundSize: "44px 44px",
            }}
          />

          {/* Decorative circles */}

          <div
            className="
              absolute
              right-[8%]
              top-[8%]
              h-[420px]
              w-[420px]
              rounded-full
              border
              border-[#0c8054]/10
            "
          />

          <div
            className="
              absolute
              right-[15%]
              top-[15%]
              h-[280px]
              w-[280px]
              rounded-full
              border
              border-[#0c8054]/10
            "
          />

          {/* Content */}

          <div
            className="
              relative
              z-10
              flex
              min-h-screen
              flex-col
              px-8
              py-10
              sm:px-12
              lg:px-[9%]
              lg:py-12
            "
          >

            {/* =====================================================
                NEW LOGO
            ====================================================== */}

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
              className="flex items-center cursor-pointer transition hover:opacity-85 select-none"
              title="Go to JobTrack Landing Page"
              aria-label="Go to JobTrack Landing Page"
            >

              <Logo
                size={48}
                alt="JobTrack logo"
              />

              <div className="ml-3">

                <div
                  className="
                    text-[22px]
                    font-bold
                    tracking-[-0.04em]
                    text-[#082d22]
                  "
                >
                  JobTrack
                </div>

                <div
                  className="
                    mt-[-2px]
                    text-[9px]
                    font-semibold
                    tracking-[0.25em]
                    text-[#568576]
                  "
                >
                  CAREER INTELLIGENCE
                </div>

              </div>

            </div>

            {/* Main hero */}

            <div className="mt-16 max-w-[620px] lg:mt-[7vh]">

              {/* Pill */}

              <div
                className="
                  inline-flex
                  items-center
                  gap-2
                  rounded-full
                  border
                  border-[#8bcdb2]
                  bg-white/65
                  px-4
                  py-2
                  shadow-sm
                  backdrop-blur-md
                "
              >

                <span
                  className="
                    h-2.5
                    w-2.5
                    rounded-full
                    bg-[#36d78c]
                    shadow-[0_0_0_4px_rgba(54,215,140,0.12)]
                  "
                />

                <span
                  className="
                    text-[11px]
                    font-bold
                    uppercase
                    tracking-[0.16em]
                    text-[#087d51]
                  "
                >
                  Your AI Career Copilot
                </span>

              </div>

              {/* Heading */}

              <h1
                className="
                  mt-10
                  font-serif
                  text-[clamp(3.5rem,5.5vw,5.9rem)]
                  font-semibold
                  leading-[0.92]
                  tracking-[-0.055em]
                  text-[#062d21]
                "
              >

                Your next

                <br />

                <span className="text-[#078552]">
                  opportunity
                </span>

                <br />

                starts here.

              </h1>

              {/* Description */}

              <p
                className="
                  mt-8
                  max-w-[590px]
                  text-[17px]
                  leading-[1.7]
                  text-[#55766d]
                  sm:text-[18px]
                "
              >
                Track applications, prepare for interviews,
                discover better opportunities, and turn your
                job search into a system that actually works.
              </p>

            </div>

            {/* Premium illustration */}

            <div
              className="
                relative
                mt-12
                flex
                flex-1
                items-center
                justify-center
                lg:mt-0
              "
            >

              {/* Orbit */}

              <div
                className="
                  absolute
                  right-[5%]
                  top-[5%]
                  h-[350px]
                  w-[350px]
                  rounded-full
                  border
                  border-[#0c8054]/10
                "
              />

              <div
                className="
                  absolute
                  right-[10%]
                  top-[10%]
                  h-[270px]
                  w-[270px]
                  rounded-full
                  border
                  border-[#0c8054]/10
                "
              />

              {/* Floating green sphere */}

              <div
                className="
                  absolute
                  right-[13%]
                  top-[5%]
                  h-7
                  w-7
                  rounded-full
                  bg-gradient-to-br
                  from-[#61e4ac]
                  to-[#16a86f]
                  shadow-lg
                "
              />

              <div
                className="
                  absolute
                  right-[7%]
                  top-[39%]
                  h-5
                  w-5
                  rounded-full
                  bg-[#54d9a4]
                "
              />

              {/* Illustration */}

              <div
                className="
                  relative
                  h-[310px]
                  w-[480px]
                  max-w-full
                "
              >

                {/* Platform */}

                <div
                  className="
                    absolute
                    bottom-5
                    left-[12%]
                    h-8
                    w-[76%]
                    rounded-[50%]
                    bg-[#b8ead5]
                    shadow-[0_15px_30px_rgba(8,133,82,0.12)]
                  "
                />

                <div
                  className="
                    absolute
                    bottom-8
                    left-[17%]
                    h-12
                    w-[66%]
                    rounded-[50%]
                    border-8
                    border-white/80
                    bg-[#8ee3c2]
                  "
                />

                {/* Career bars */}

                <div
                  className="
                    absolute
                    bottom-[75px]
                    left-[48%]
                    flex
                    items-end
                    gap-3
                  "
                >

                  <div
                    className="
                      h-[110px]
                      w-12
                      rounded-t-xl
                      bg-[#75d8b1]
                    "
                  />

                  <div
                    className="
                      h-[155px]
                      w-12
                      rounded-t-xl
                      bg-[#f8ffff]
                      shadow-sm
                    "
                  />

                  <div
                    className="
                      h-[130px]
                      w-12
                      rounded-t-xl
                      bg-[#35bf8b]
                    "
                  />

                </div>

                {/* Briefcase */}

                <div
                  className="
                    absolute
                    bottom-[62px]
                    left-[29%]
                    h-[105px]
                    w-[155px]
                    rounded-[22px]
                    bg-gradient-to-br
                    from-[#075d43]
                    to-[#138d63]
                    shadow-[0_22px_35px_rgba(4,87,61,0.25)]
                  "
                >

                  <div
                    className="
                      absolute
                      left-1/2
                      top-[-25px]
                      h-10
                      w-16
                      -translate-x-1/2
                      rounded-t-2xl
                      border-[9px]
                      border-b-0
                      border-[#075d43]
                    "
                  />

                  <div
                    className="
                      absolute
                      left-1/2
                      top-1/2
                      h-8
                      w-8
                      -translate-x-1/2
                      -translate-y-1/2
                      rounded-lg
                      bg-[#f4c957]
                      shadow-md
                    "
                  />

                </div>

                {/* Graduation cap */}

                <div
                  className="
                    absolute
                    left-[20%]
                    top-[22px]
                  "
                >

                  <div
                    className="
                      relative
                      h-[60px]
                      w-[190px]
                      rotate-[7deg]
                      bg-gradient-to-br
                      from-[#202522]
                      to-[#414744]
                      shadow-2xl
                      [clip-path:polygon(50%_0%,100%_38%,50%_75%,0%_38%)]
                    "
                  />

                  <div
                    className="
                      absolute
                      left-[47%]
                      top-[45px]
                      h-[62px]
                      w-[75px]
                      -translate-x-1/2
                      rounded-b-[45%]
                      bg-[#242a27]
                      shadow-lg
                    "
                  />

                  <div
                    className="
                      absolute
                      left-[42%]
                      top-[17px]
                      h-2
                      w-[95px]
                      rotate-[7deg]
                      rounded-full
                      bg-[#e8bf38]
                    "
                  />

                  <div
                    className="
                      absolute
                      left-[29px]
                      top-[44px]
                      h-14
                      w-2
                      rounded-full
                      bg-[#e8bf38]
                    "
                  />

                  <div
                    className="
                      absolute
                      left-[21px]
                      top-[93px]
                      h-4
                      w-5
                      rounded-full
                      bg-[#e8bf38]
                    "
                  />

                </div>

                {/* Growth arrow */}

                <div
                  className="
                    absolute
                    bottom-[60px]
                    right-[5%]
                    rotate-[-18deg]
                  "
                >

                  <div
                    className="
                      h-5
                      w-[230px]
                      rounded-full
                      bg-gradient-to-r
                      from-[#2cc486]
                      to-[#0a9b65]
                      shadow-lg
                    "
                  />

                  <div
                    className="
                      absolute
                      right-[-6px]
                      top-[-30px]
                      h-[75px]
                      w-[75px]
                      rotate-45
                      border-r-[20px]
                      border-t-[20px]
                      border-[#0a9b65]
                    "
                  />

                </div>

                {/* Leaf accents */}

                <div
                  className="
                    absolute
                    bottom-[68px]
                    left-[18%]
                    rotate-[-35deg]
                  "
                >

                  <div
                    className="
                      h-14
                      w-7
                      rounded-[100%_0%_100%_0%]
                      bg-[#168c61]
                    "
                  />

                  <div
                    className="
                      absolute
                      left-5
                      top-10
                      h-12
                      w-6
                      rounded-[100%_0%_100%_0%]
                      bg-[#39bb88]
                    "
                  />

                </div>

              </div>

            </div>

            {/* Bottom label */}

            <div
              className="
                mt-4
                flex
                items-center
                gap-4
                text-[10px]
                font-bold
                uppercase
                tracking-[0.28em]
                text-[#6b9689]
              "
            >

              <span
                className="
                  h-px
                  w-9
                  bg-[#11885b]
                "
              />

              Built for ambitious careers

            </div>

          </div>

        </section>


        {/* =========================================================
            RIGHT — LOGIN
        ========================================================== */}

        <section
          className="
            relative
            flex
            min-h-screen
            items-center
            justify-center
            overflow-hidden
            bg-[#fbfcfa]
            px-8
            py-12
            sm:px-12
            lg:px-[8%]
          "
        >

          {/* Background decoration */}

          <div
            className="
              absolute
              right-[-120px]
              top-[-120px]
              h-[300px]
              w-[300px]
              rounded-full
              border-[40px]
              border-[#dff5e9]
            "
          />

          <div
            className="
              absolute
              bottom-[-140px]
              left-[-120px]
              h-[320px]
              w-[320px]
              rounded-full
              border-[40px]
              border-[#eff9f4]
            "
          />

          <div
            className="
              relative
              z-10
              w-full
              max-w-[520px]
            "
          >

            {/* =====================================================
                NEW LOGO
            ====================================================== */}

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
                mb-10
                flex
                items-center
                cursor-pointer
                transition
                hover:opacity-85
                select-none
              "
              title="Go to JobTrack Landing Page"
              aria-label="Go to JobTrack Landing Page"
            >

              <Logo
                size={56}
                alt="JobTrack logo"
              />

              <div className="ml-4">

                <div
                  className="
                    text-[26px]
                    font-bold
                    tracking-[-0.04em]
                    text-[#092f23]
                  "
                >
                  JobTrack
                </div>

                <div
                  className="
                    text-[10px]
                    font-semibold
                    tracking-[0.28em]
                    text-[#7a9c91]
                  "
                >
                  CAREER INTELLIGENCE
                </div>

              </div>

            </div>

            {/* Heading */}

            <div className="mb-10">

              <div
                className="
                  mb-4
                  flex
                  items-center
                  gap-4
                "
              >

                <span
                  className="
                    h-px
                    w-12
                    bg-[#078552]
                  "
                />

                <span
                  className="
                    text-[11px]
                    font-bold
                    uppercase
                    tracking-[0.25em]
                    text-[#65a58f]
                  "
                >
                  Welcome back
                </span>

              </div>

              <h2
                className="
                  font-serif
                  text-[clamp(3.4rem,5vw,5rem)]
                  font-semibold
                  leading-[0.9]
                  tracking-[-0.06em]
                  text-[#092f23]
                "
              >

                Welcome

                <br />

                <span className="text-[#078552]">
                  back.
                </span>

              </h2>

              <p
                className="
                  mt-6
                  text-[17px]
                  leading-7
                  text-[#66857c]
                "
              >
                Sign in to continue managing your career pipeline.
              </p>

            </div>

            {/* Error */}

            {error && (

              <div
                className="
                  mb-6
                  rounded-2xl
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

            {/* =====================================================
                LOGIN FORM
            ====================================================== */}

            <form
              onSubmit={handleSubmit}
              className="space-y-7"
            >

              {/* Username */}

              <div>

                <label
                  htmlFor="username"
                  className="
                    mb-3
                    block
                    text-[11px]
                    font-bold
                    uppercase
                    tracking-[0.2em]
                    text-[#254d40]
                  "
                >
                  Username or Email
                </label>

                <div className="group relative">

                  <Mail
                    size={19}
                    className="
                      absolute
                      left-5
                      top-1/2
                      -translate-y-1/2
                      text-[#82a99b]
                      transition-colors
                      group-focus-within:text-[#078552]
                    "
                  />

                  <input
                    id="username"
                    type="text"
                    value={username}
                    onChange={(e) =>
                      setUsername(e.target.value)
                    }
                    placeholder="Enter your username or email"
                    autoComplete="username"
                    className="
                      h-[64px]
                      w-full
                      rounded-[18px]
                      border
                      border-[#d5e5df]
                      bg-[#edf5fb]
                      pl-14
                      pr-5
                      text-[16px]
                      text-[#18372d]
                      outline-none
                      transition-all
                      placeholder:text-[#9aafa8]
                      focus:border-[#35bd87]
                      focus:bg-white
                      focus:ring-4
                      focus:ring-[#35bd87]/10
                    "
                  />

                </div>

              </div>

              {/* Password */}

              <div>

                <div
                  className="
                    mb-3
                    flex
                    items-center
                    justify-between
                  "
                >

                  <label
                    htmlFor="password"
                    className="
                      text-[11px]
                      font-bold
                      uppercase
                      tracking-[0.2em]
                      text-[#254d40]
                    "
                  >
                    Password
                  </label>

                  <button
                    type="button"
                    onClick={onForgotPassword}
                    className="
                      text-[15px]
                      font-medium
                      text-[#078552]
                      transition-colors
                      hover:text-[#05623e]
                    "
                  >
                    Forgot password?
                  </button>

                </div>

                <div className="group relative">

                  <Lock
                    size={19}
                    className="
                      absolute
                      left-5
                      top-1/2
                      -translate-y-1/2
                      text-[#82a99b]
                      transition-colors
                      group-focus-within:text-[#078552]
                    "
                  />

                  <input
                    id="password"
                    type={
                      showPassword
                        ? "text"
                        : "password"
                    }
                    value={password}
                    onChange={(e) =>
                      setPassword(e.target.value)
                    }
                    placeholder="Enter your password"
                    autoComplete="current-password"
                    className="
                      h-[64px]
                      w-full
                      rounded-[18px]
                      border
                      border-[#d5e5df]
                      bg-[#edf5fb]
                      pl-14
                      pr-14
                      text-[16px]
                      text-[#18372d]
                      outline-none
                      transition-all
                      placeholder:text-[#9aafa8]
                      focus:border-[#35bd87]
                      focus:bg-white
                      focus:ring-4
                      focus:ring-[#35bd87]/10
                    "
                  />

                  <button
                    type="button"
                    onClick={() =>
                      setShowPassword(!showPassword)
                    }
                    className="
                      absolute
                      right-5
                      top-1/2
                      -translate-y-1/2
                      text-[#82a99b]
                      transition-colors
                      hover:text-[#078552]
                    "
                    aria-label={
                      showPassword
                        ? "Hide password"
                        : "Show password"
                    }
                  >

                    {showPassword ? (
                      <EyeOff size={20} />
                    ) : (
                      <Eye size={20} />
                    )}

                  </button>

                </div>

              </div>

              {/* Sign in */}

              <button
                type="submit"
                disabled={loading}
                className="
                  group
                  relative
                  flex
                  h-[64px]
                  w-full
                  items-center
                  justify-center
                  gap-3
                  overflow-hidden
                  rounded-[18px]
                  bg-gradient-to-r
                  from-[#087e51]
                  to-[#12c47d]
                  text-[15px]
                  font-bold
                  uppercase
                  tracking-[0.2em]
                  text-white
                  shadow-[0_18px_35px_rgba(8,133,82,0.20)]
                  transition-all
                  duration-300
                  hover:-translate-y-0.5
                  hover:shadow-[0_22px_40px_rgba(8,133,82,0.27)]
                  disabled:cursor-not-allowed
                  disabled:opacity-60
                "
              >

                <span>
                  {loading
                    ? "SIGNING IN..."
                    : "SIGN IN"}
                </span>

                {!loading && (

                  <ArrowRight
                    size={20}
                    className="
                      transition-transform
                      duration-300
                      group-hover:translate-x-1
                    "
                  />

                )}

              </button>

            </form>

            {/* =====================================================
                SOCIAL LOGIN DIVIDER
            ====================================================== */}

            <div className="my-8 flex items-center gap-4">

              <div className="h-px flex-1 bg-[#dfeae5]" />

              <div
                className="
                  flex
                  items-center
                  gap-2
                  rounded-full
                  border
                  border-[#e3ece8]
                  bg-white
                  px-4
                  py-1.5
                  shadow-sm
                "
              >

                <span
                  className="
                    h-1.5
                    w-1.5
                    rounded-full
                    bg-[#35bd87]
                  "
                />

                <span
                  className="
                    text-[10px]
                    font-semibold
                    uppercase
                    tracking-[0.25em]
                    text-[#9ab1a8]
                  "
                >
                  Or continue with
                </span>

              </div>

              <div className="h-px flex-1 bg-[#dfeae5]" />

            </div>

            {/* =====================================================
                GOOGLE + GITHUB
            ====================================================== */}

            <div
              className="
                grid
                grid-cols-1
                gap-4
                sm:grid-cols-2
              "
            >

              {/* Google */}

              <button
                type="button"
                onClick={handleGoogleLogin}
                className="
                  group
                  relative
                  flex
                  h-[68px]
                  w-full
                  items-center
                  justify-center
                  gap-3
                  overflow-hidden
                  rounded-[20px]
                  border
                  border-[#d9e7e1]
                  bg-white
                  text-[14px]
                  font-semibold
                  text-[#18372d]
                  shadow-[0_8px_25px_rgba(8,80,55,0.06)]
                  transition-all
                  duration-300
                  hover:-translate-y-1
                  hover:border-[#b8d8c9]
                  hover:shadow-[0_16px_35px_rgba(8,80,55,0.12)]
                  active:translate-y-0
                "
              >

                <span
                  className="
                    absolute
                    inset-0
                    bg-gradient-to-r
                    from-[#4285F4]/5
                    via-transparent
                    to-[#34A853]/5
                    opacity-0
                    transition-opacity
                    duration-300
                    group-hover:opacity-100
                  "
                />

                <span
                  className="
                    relative
                    z-10
                    flex
                    h-10
                    w-10
                    items-center
                    justify-center
                    rounded-xl
                    bg-[#f8faf9]
                    shadow-sm
                    transition-transform
                    duration-300
                    group-hover:scale-110
                  "
                >

                  <svg
                    width="21"
                    height="21"
                    viewBox="0 0 24 24"
                    fill="none"
                    xmlns="http://www.w3.org/2000/svg"
                  >

                    <path
                      d="
                        M21.805 10.023H12v3.954h5.64
                        c-.595 2.13-2.57 3.63-5.64 3.63
                        a5.61 5.61 0 1 1 0-11.214
                        c1.59 0 3.005.674 4.01 1.774
                        l2.94-2.94
                        C17.12 3.53 14.72 2.393 12 2.393
                        a9.607 9.607 0 1 0 0 19.214
                        c5.804 0 9.607-4.08 9.607-9.607
                        0-.646-.07-1.352-.197-1.977h-.605Z
                      "
                      fill="#4285F4"
                    />

                  </svg>

                </span>

                <span className="relative z-10">
                  Continue with Google
                </span>

                <ArrowRight
                  size={17}
                  className="
                    relative
                    z-10
                    -translate-x-2
                    text-[#4285F4]
                    opacity-0
                    transition-all
                    duration-300
                    group-hover:translate-x-0
                    group-hover:opacity-100
                  "
                />

              </button>

              {/* GitHub */}

              <button
                type="button"
                onClick={handleGithubLogin}
                className="
                  group
                  relative
                  flex
                  h-[68px]
                  w-full
                  items-center
                  justify-center
                  gap-3
                  overflow-hidden
                  rounded-[20px]
                  border
                  border-[#d9e7e1]
                  bg-[#101418]
                  text-[14px]
                  font-semibold
                  text-white
                  shadow-[0_8px_25px_rgba(0,0,0,0.10)]
                  transition-all
                  duration-300
                  hover:-translate-y-1
                  hover:border-[#30383f]
                  hover:bg-[#171c21]
                  hover:shadow-[0_18px_38px_rgba(0,0,0,0.18)]
                  active:translate-y-0
                "
              >

                <span
                  className="
                    absolute
                    inset-0
                    bg-gradient-to-r
                    from-[#078552]/15
                    via-transparent
                    to-[#35d795]/10
                    opacity-0
                    transition-opacity
                    duration-300
                    group-hover:opacity-100
                  "
                />

                <span
                  className="
                    relative
                    z-10
                    flex
                    h-10
                    w-10
                    items-center
                    justify-center
                    rounded-xl
                    bg-white/10
                    transition-all
                    duration-300
                    group-hover:scale-110
                    group-hover:bg-white/15
                  "
                >

                  <svg
                    width="22"
                    height="22"
                    viewBox="0 0 24 24"
                    fill="currentColor"
                    className="text-white"
                    aria-hidden="true"
                  >

                    <path
                      d="
                        M12 .5C5.65.5.5 5.66.5 12.01
                        c0 5.08 3.29 9.39 7.85 10.91
                        .57.1.78-.25.78-.55v-2.13
                        c-3.2.7-3.88-1.36-3.88-1.36
                        -.52-1.33-1.28-1.69-1.28-1.69
                        -1.04-.71.08-.7.08-.7
                        1.15.08 1.76 1.18 1.76 1.18
                        1.03 1.76 2.7 1.25 3.36.96
                        .1-.75.4-1.25.73-1.54
                        -2.56-.29-5.26-1.28-5.26-5.68
                        0-1.25.45-2.27 1.18-3.07
                        -.12-.29-.51-1.45.11-3.02
                        0 0 .96-.31 3.15 1.17
                        a10.9 10.9 0 0 1 5.74 0
                        c2.19-1.48 3.15-1.17 3.15-1.17
                        .62 1.57.23 2.73.11 3.02
                        .73.8 1.18 1.82 1.18 3.07
                        0 4.41-2.7 5.38-5.27 5.67
                        .41.36.78 1.06.78 2.14v3.17
                        c0 .3.21.66.79.55
                        A11.52 11.52 0 0 0 23.5 12
                        C23.5 5.66 18.35.5 12 .5Z
                      "
                    />

                  </svg>

                </span>

                <span className="relative z-10">
                  Continue with GitHub
                </span>

                <ArrowRight
                  size={17}
                  className="
                    relative
                    z-10
                    -translate-x-2
                    text-[#65e6ad]
                    opacity-0
                    transition-all
                    duration-300
                    group-hover:translate-x-0
                    group-hover:opacity-100
                  "
                />

              </button>

            </div>

            {/* =====================================================
                REGISTER
            ====================================================== */}

            <button
              type="button"
              onClick={onRegister}
              className="
                group
                mt-5
                flex
                h-[62px]
                w-full
                items-center
                justify-center
                gap-3
                rounded-[18px]
                border
                border-[#078552]
                bg-white
                text-[16px]
                font-medium
                text-[#08784f]
                transition-all
                duration-300
                hover:bg-[#078552]
                hover:text-white
                hover:shadow-lg
                hover:shadow-[#078552]/15
              "
            >

              <span>
                Create your account
              </span>

              <ArrowRight
                size={19}
                className="
                  transition-transform
                  duration-300
                  group-hover:translate-x-1
                "
              />

            </button>

            {/* Privacy */}

            <div
              className="
                mt-9
                flex
                items-center
                justify-center
                gap-2
                text-center
              "
            >

              <ShieldCheck
                size={17}
                className="text-[#3dbb8a]"
              />

              <span
                className="
                  text-[10px]
                  font-semibold
                  uppercase
                  tracking-[0.2em]
                  text-[#8ba79d]
                "
              >
                Your career data stays private
              </span>

            </div>

          </div>

        </section>

      </div>

    </div>
  );
}

export default Login;