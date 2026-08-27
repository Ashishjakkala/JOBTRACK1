import React from "react";
import {
  ArrowRight,
  ArrowUpRight,
  CalendarCheck,
  GraduationCap,
  Sparkles,
  TrendingUp,
} from "lucide-react";

const LandingPage = ({ onLogin, onGetStarted }) => {
  return (
    <div className="min-h-screen bg-[#f4f8f4] text-[#07152f] overflow-x-hidden">

      {/* =========================================================
          NAVBAR
      ========================================================= */}
      <header className="relative z-50 h-[86px] bg-[#f7faf7] border-b border-[#e3ebe5]">
        <div className="mx-auto flex h-full max-w-[1280px] items-center justify-between px-8 lg:px-10">

          {/* Logo */}
          <button
            onClick={onGetStarted}
            className="text-[24px] font-bold tracking-[-0.04em] text-[#087443] transition hover:opacity-80"
          >
            JobTrack
          </button>

          {/* Navigation */}
          <nav className="hidden items-center gap-10 md:flex">
            <a
              href="#how-it-works"
              className="text-[13px] font-semibold tracking-[0.02em] text-[#37453f] transition hover:text-[#07804a]"
            >
              HOW IT WORKS
            </a>

            <a
              href="#features"
              className="text-[13px] font-semibold tracking-[0.02em] text-[#37453f] transition hover:text-[#07804a]"
            >
              FEATURES
            </a>

            <a
              href="#pricing"
              className="text-[13px] font-semibold tracking-[0.02em] text-[#37453f] transition hover:text-[#07804a]"
            >
              PRICING
            </a>

            <a
              href="#about"
              className="text-[13px] font-semibold tracking-[0.02em] text-[#37453f] transition hover:text-[#07804a]"
            >
              ABOUT
            </a>
          </nav>

          {/* Right actions */}
          <div className="flex items-center gap-5">
            <button
              onClick={onLogin}
              className="hidden text-[13px] font-bold tracking-wide text-[#102039] transition hover:text-[#07804a] sm:block"
            >
              LOGIN
            </button>

            <button
              onClick={onGetStarted}
              className="rounded-full bg-[#49dc84] px-7 py-3.5 text-[13px] font-bold tracking-wide text-white shadow-[0_8px_20px_rgba(39,191,108,0.20)] transition duration-300 hover:-translate-y-0.5 hover:bg-[#35d375]"
            >
              GET STARTED
            </button>
          </div>
        </div>
      </header>

      {/* =========================================================
          HERO
      ========================================================= */}
      <main>
        <section
          className="
            relative min-h-[calc(100vh-86px)]
            overflow-hidden
            bg-[radial-gradient(circle_at_38%_45%,rgba(113,244,173,0.70),transparent_29%),radial-gradient(circle_at_70%_52%,rgba(211,247,226,0.92),transparent_40%),linear-gradient(120deg,#b9dfc8_0%,#d8eadc_48%,#edf2ed_100%)]
          "
        >

          {/* Background decorative circles */}
          <div className="pointer-events-none absolute left-[9%] top-[18%] h-6 w-6 rounded-full border-2 border-[#36db86]" />

          <div className="pointer-events-none absolute right-[13%] top-[24%] h-[480px] w-[480px] rounded-full border border-[#a9d8c0]/50" />

          <div className="pointer-events-none absolute right-[17%] top-[29%] h-[390px] w-[390px] rounded-full border border-[#a9d8c0]/40" />

          {/* Tiny orbit dot */}
          <div className="absolute right-[14.5%] top-[58%] h-3 w-3 rounded-full bg-[#3edfa0] shadow-[0_0_0_8px_rgba(62,223,160,0.10)]" />

          {/* Main hero container */}
          <div className="relative mx-auto grid min-h-[calc(100vh-86px)] max-w-[1280px] grid-cols-1 items-center px-8 py-16 lg:grid-cols-[48%_52%] lg:px-10 lg:py-10">

            {/* =====================================================
                LEFT CONTENT
            ===================================================== */}
            <div className="relative z-20 max-w-[620px]">

              {/* Badge */}
              <div className="mb-8 inline-flex items-center gap-2 rounded-full border border-white/80 bg-white/75 px-4 py-2.5 shadow-[0_4px_16px_rgba(36,122,75,0.08)] backdrop-blur-sm">
                <span className="h-2 w-2 rounded-full bg-[#4ade80] shadow-[0_0_0_4px_rgba(74,222,128,0.12)]" />

                <span className="text-[12px] font-bold tracking-[0.06em] text-[#138451]">
                  YOUR AI CAREER COPILOT
                </span>
              </div>

              {/* Main heading */}
              <h1 className="max-w-[650px] text-[64px] font-semibold leading-[0.94] tracking-[-0.055em] text-[#07152f] sm:text-[76px] lg:text-[82px] xl:text-[88px]">

                <span className="block">
                  From{" "}
                  <span className="bg-gradient-to-r from-[#087f45] via-[#0ca963] to-[#18c7b5] bg-clip-text text-transparent">
                    graduation
                  </span>
                </span>

                <span className="block">
                  to your next
                </span>

                <span className="block bg-gradient-to-r from-[#078d4c] via-[#08ae76] to-[#20cfc1] bg-clip-text text-transparent">
                  opportunity.
                </span>
              </h1>

              {/* Description */}
              <p className="mt-8 max-w-[610px] text-[18px] font-medium leading-[1.65] tracking-[-0.01em] text-[#40584d] sm:text-[20px]">
                JobTrack brings your applications, interview preparation,
                and career progress into one intelligent workspace.
              </p>

              {/* CTA buttons */}
              <div className="mt-9 flex flex-wrap items-center gap-4">

                <button
                  onClick={onGetStarted}
                  className="
                    group flex items-center gap-3
                    rounded-full
                    bg-[#45db82]
                    px-8 py-4
                    text-[13px]
                    font-extrabold
                    tracking-[0.04em]
                    text-white
                    shadow-[0_12px_28px_rgba(47,203,116,0.24)]
                    transition-all duration-300
                    hover:-translate-y-1
                    hover:bg-[#34d575]
                    hover:shadow-[0_16px_32px_rgba(47,203,116,0.30)]
                  "
                >
                  START YOUR JOURNEY

                  <ArrowRight
                    size={18}
                    strokeWidth={2.3}
                    className="transition-transform duration-300 group-hover:translate-x-1"
                  />
                </button>

                <button
                  onClick={onGetStarted}
                  className="
                    group flex items-center gap-3
                    rounded-full
                    border border-[#52c98a]
                    bg-white/10
                    px-8 py-4
                    text-[13px]
                    font-extrabold
                    tracking-[0.04em]
                    text-[#087443]
                    backdrop-blur-sm
                    transition-all duration-300
                    hover:-translate-y-1
                    hover:bg-white/60
                  "
                >
                  EXPLORE JOBTRACK

                  <ArrowUpRight
                    size={18}
                    strokeWidth={2.2}
                    className="transition-transform duration-300 group-hover:translate-x-1 group-hover:-translate-y-1"
                  />
                </button>

              </div>
            </div>

            {/* =====================================================
                RIGHT VISUAL
            ===================================================== */}
            <div className="relative hidden h-[650px] lg:block">

              {/* Orbit */}
              <div className="absolute left-[8%] top-[20%] h-[520px] w-[520px] rounded-full border border-[#9acdb5]/45" />

              <div className="absolute left-[14%] top-[26%] h-[405px] w-[405px] rounded-full border border-[#9acdb5]/30" />

              {/* =================================================
                  AI CARD
              ================================================= */}
              <div className="absolute left-[4%] top-[16%] z-30">
                <div className="flex min-w-[210px] items-center gap-4 rounded-2xl border border-white/80 bg-white/90 px-5 py-4 shadow-[0_15px_40px_rgba(34,95,63,0.12)] backdrop-blur-md">

                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#e7faee]">
                    <Sparkles
                      size={20}
                      className="text-[#07844a]"
                      strokeWidth={2}
                    />
                  </div>

                  <div>
                    <p className="text-[11px] font-bold tracking-wide text-[#7c9086]">
                      JOBTRACK AI
                    </p>

                    <p className="mt-0.5 text-[15px] font-bold text-[#15283b]">
                      3 matches found
                    </p>
                  </div>

                </div>
              </div>

              {/* AI connector dot */}
              <div className="absolute left-[13%] top-[31%] z-20 h-3 w-3 rounded-full bg-[#40dc86]" />

              {/* =================================================
                  GRADUATION CAP
              ================================================= */}
              <div className="absolute left-[27%] top-[38%] z-20">

                {/* glow */}
                <div className="absolute -inset-10 rounded-full bg-[#65efa6]/25 blur-3xl" />

                <div className="relative flex h-[180px] w-[230px] items-center justify-center">

                  <div className="absolute top-[35px] h-[82px] w-[150px] rotate-[2deg] bg-gradient-to-br from-[#575b5c] via-[#303233] to-[#1e2020] shadow-[0_18px_30px_rgba(0,0,0,0.18)] [clip-path:polygon(50%_0%,100%_48%,50%_100%,0%_48%)]" />

                  <div className="absolute top-[78px] h-[62px] w-[110px] rounded-b-[45%] bg-gradient-to-b from-[#393b3c] to-[#202222]" />

                  <div className="absolute left-[72px] top-[43px] h-[10px] w-[10px] rounded-full bg-[#4c4e4e]" />

                  <div className="absolute left-[74px] top-[42px] h-[70px] w-[4px] bg-[#f6d400]" />

                </div>
              </div>

              {/* =================================================
                  RESUME SCORE CARD
              ================================================= */}
              <div className="absolute right-[0%] top-[48%] z-30">
                <div className="w-[205px] rounded-2xl border border-white/80 bg-white/90 px-5 py-5 shadow-[0_15px_40px_rgba(34,95,63,0.13)] backdrop-blur-md">

                  <div className="flex items-start justify-between">

                    <div>
                      <p className="text-[11px] font-bold tracking-wide text-[#7d91a5]">
                        RESUME SCORE
                      </p>

                      <p className="mt-1 text-[32px] font-bold leading-none text-[#07814a]">
                        87%
                      </p>
                    </div>

                    <TrendingUp
                      size={23}
                      className="mt-1 text-[#0a8a55]"
                    />

                  </div>

                  <div className="mt-4 h-1.5 overflow-hidden rounded-full bg-[#dfece5]">
                    <div className="h-full w-[87%] rounded-full bg-gradient-to-r from-[#43df87] to-[#1fcbb7]" />
                  </div>

                </div>
              </div>

              {/* =================================================
                  NEXT UP CARD
              ================================================= */}
              <div className="absolute bottom-[9%] left-[18%] z-30">
                <div className="flex min-w-[225px] items-center gap-4 rounded-2xl border border-white/80 bg-white/90 px-5 py-4 shadow-[0_15px_40px_rgba(34,95,63,0.12)] backdrop-blur-md">

                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#e7faee]">
                    <CalendarCheck
                      size={22}
                      className="text-[#087e49]"
                    />
                  </div>

                  <div>
                    <p className="text-[11px] font-bold tracking-wide text-[#7d91a5]">
                      NEXT UP
                    </p>

                    <p className="mt-1 text-[15px] font-bold text-[#17283b]">
                      Interview tomorrow
                    </p>
                  </div>

                </div>
              </div>

              {/* Arrow decorative line */}
              <div className="absolute left-[5%] top-[12%] h-10 w-10 rotate-45 border-l-4 border-t-4 border-white/90" />

            </div>
          </div>
        </section>

        {/* =========================================================
            SMALL FOLLOWING SECTION
        ========================================================= */}
        <section
          id="how-it-works"
          className="bg-[#f7faf7] px-8 py-24"
        >
          <div className="mx-auto max-w-[1100px] text-center">
            <p className="text-[12px] font-bold tracking-[0.15em] text-[#15905a]">
              YOUR CAREER, ORGANIZED
            </p>

            <h2 className="mt-4 text-4xl font-semibold tracking-[-0.04em] text-[#07152f] sm:text-5xl">
              Everything you need to move forward.
            </h2>

            <p className="mx-auto mt-5 max-w-[650px] text-lg leading-8 text-[#64766e]">
              Track applications, prepare for interviews, manage emails,
              and understand your career progress from one intelligent workspace.
            </p>
          </div>
        </section>

      </main>
    </div>
  );
};

export default LandingPage;