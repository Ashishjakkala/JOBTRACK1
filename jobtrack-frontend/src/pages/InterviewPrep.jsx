import { useEffect, useState } from "react";
import {
  Sparkles,
  Calendar,
  ShieldCheck,
  X,
  Loader2,
  CheckCircle2,
  RefreshCw,
  Code2,
  CircleHelp,
  CheckSquare,
  FileText,
  ChevronDown,
} from "lucide-react";
import client from "../api/client";

/* ============================================================
   HELPERS
   ============================================================ */

const safeText = (value, fallback = "") => {
  if (value === null || value === undefined) {
    return fallback;
  }

  if (typeof value === "string") {
    return value;
  }

  if (
    typeof value === "number" ||
    typeof value === "boolean"
  ) {
    return String(value);
  }

  if (Array.isArray(value)) {
    return value
      .map((item) => safeText(item))
      .filter(Boolean)
      .join(", ");
  }

  if (typeof value === "object") {
    return (
      value.text ||
      value.label ||
      value.title ||
      value.name ||
      value.value ||
      ""
    );
  }

  return fallback;
};


/* ============================================================
   QUESTION NORMALIZATION
   ============================================================ */

const normalizeQuestion = (item, index) => {
  if (typeof item === "string") {
    return {
      id: index,
      type: "normal",
      question: item,
      answer: "",
      explanation: "",
      options: [],
      category: "",
    };
  }

  if (item && typeof item === "object") {
    const type = String(
      item.type ||
      item.question_type ||
      item.kind ||
      "normal"
    ).toLowerCase();

    const options = Array.isArray(item.options)
      ? item.options
      : Array.isArray(item.choices)
        ? item.choices
        : [];

    return {
      id: item.id || index,
      type,

      question: safeText(
        item.question ||
        item.text ||
        item.prompt ||
        item.question_text
      ),

      answer: safeText(
        item.answer ||
        item.correct_answer ||
        item.expected_answer ||
        item.solution
      ),

      explanation: safeText(
        item.explanation ||
        item.reason ||
        item.answer_explanation
      ),

      options,

      category: safeText(
        item.category ||
        item.topic ||
        item.subject
      ),
    };
  }

  return {
    id: index,
    type: "normal",
    question: "",
    answer: "",
    explanation: "",
    options: [],
    category: "",
  };
};


/* ============================================================
   QUESTION TYPE LABEL
   ============================================================ */

const getQuestionTypeLabel = (type) => {
  const normalized = String(
    type || "normal"
  ).toLowerCase();

  const labels = {
    mcq: "MCQ",
    multiple_choice: "MCQ",
    multiplechoice: "MCQ",

    msq: "MSQ",
    multiple_select: "MSQ",
    multiple_selection: "MSQ",

    oneword: "One Word",
    one_word: "One Word",

    oneline: "One Line",
    one_line: "One Line",

    coding: "Coding",
    code: "Coding",

    normal: "Interview Question",
    written: "Written Question",
    descriptive: "Written Question",
  };

  return (
    labels[normalized] ||
    "Interview Question"
  );
};


/* ============================================================
   QUESTION ICON
   ============================================================ */

const QuestionIcon = ({ type }) => {
  const normalized = String(
    type || ""
  ).toLowerCase();

  if (
    normalized === "coding" ||
    normalized === "code"
  ) {
    return <Code2 size={15} />;
  }

  if (
    normalized === "mcq" ||
    normalized === "multiple_choice" ||
    normalized === "multiplechoice"
  ) {
    return <CircleHelp size={15} />;
  }

  if (
    normalized === "msq" ||
    normalized === "multiple_select" ||
    normalized === "multiple_selection"
  ) {
    return <CheckSquare size={15} />;
  }

  return <FileText size={15} />;
};


/* ============================================================
   INTERVIEW PREP
   ============================================================ */

function InterviewPrep({
  application,
  onClose,
}) {
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [notes, setNotes] = useState("");
  const [showAnswers, setShowAnswers] = useState(false);
  const [showCompanyDetails, setShowCompanyDetails] = useState(false);

  /* ============================================================
     GOOGLE CALENDAR STATE
     ============================================================ */

  const [calendarOpen, setCalendarOpen] =
    useState(false);

  const [calendarLoading, setCalendarLoading] =
    useState(false);

  const [calendarError, setCalendarError] =
    useState("");

  const [calendarSuccess, setCalendarSuccess] =
    useState("");

  const [interviewDateInput, setInterviewDateInput] =
    useState("");

  const [interviewTimeInput, setInterviewTimeInput] =
    useState("");

  const [durationMinutes, setDurationMinutes] =
    useState("60");


  /* ============================================================
     GENERATE PREPARATION
     ============================================================ */

  const generatePrep = async () => {
    if (!application?.id) {
      setError(
        "No application was selected."
      );

      setLoading(false);

      return;
    }

    setLoading(true);
    setError("");
    setData(null);

    try {
      console.log(
        "Generating interview prep for application:",
        application.id
      );

      const response = await client.post(
        "/interview-prep/",
        {
          application_id:
            application.id,
        }
      );

      console.log(
        "Interview prep response:",
        response.data
      );

      setData(response.data);

    } catch (err) {
      console.error(
        "Interview prep error:",
        err
      );

      const message =
        err?.response?.data?.detail ||
        err?.response?.data?.error ||
        err?.response?.data?.message ||
        "Could not generate interview prep. Try again.";

      setError(
        typeof message === "string"
          ? message
          : safeText(
              message,
              "Could not generate interview prep."
            )
      );

    } finally {
      setLoading(false);
    }
  };


  /* ============================================================
     GOOGLE CALENDAR
     ============================================================ */

  const openCalendarModal = () => {
    setCalendarError("");
    setCalendarSuccess("");

    /*
      Pre-fill the calendar form when the AI
      already returned an interview date.
    */

    if (data?.interview_date) {
      const interviewDate =
        new Date(
          data.interview_date
        );

      if (
        !Number.isNaN(
          interviewDate.getTime()
        )
      ) {
        const localDate =
          new Date(
            interviewDate.getTime() -
              interviewDate.getTimezoneOffset() *
                60000
          );

        setInterviewDateInput(
          localDate
            .toISOString()
            .slice(0, 10)
        );

        setInterviewTimeInput(
          localDate
            .toISOString()
            .slice(11, 16)
        );
      }
    }

    setCalendarOpen(true);
  };


  const handleScheduleInterview =
    async () => {

      if (!application?.id) {
        setCalendarError(
          "No application was selected."
        );

        return;
      }

      if (
        !interviewDateInput ||
        !interviewTimeInput
      ) {
        setCalendarError(
          "Select an interview date and time."
        );

        return;
      }

      setCalendarLoading(true);
      setCalendarError("");
      setCalendarSuccess("");

      try {

        /*
          Backend expects India timezone.
        */

        const startTime =
          `${interviewDateInput}T${interviewTimeInput}:00+05:30`;

        const response =
          await client.post(
            "/calendar/schedule/",
            {
              application_id:
                application.id,

              start_time:
                startTime,

              duration_minutes:
                Number(
                  durationMinutes
                ),

              notes,
            }
          );

        if (
          response.data?.success
        ) {

          setCalendarSuccess(
            "Interview added to Google Calendar successfully."
          );

          window.setTimeout(
            () => {
              setCalendarOpen(false);
              setCalendarSuccess("");
            },
            1200
          );

        } else {

          setCalendarError(
            "Calendar event could not be created."
          );
        }

      } catch (err) {

        console.error(
          "Calendar scheduling error:",
          err
        );

        const message =
          err?.response?.data?.error ||
          err?.response?.data?.detail ||
          err?.response?.data?.message ||
          "Could not create calendar event.";

        setCalendarError(
          typeof message === "string"
            ? message
            : "Could not create calendar event."
        );

      } finally {

        setCalendarLoading(false);

      }
    };


  /* ============================================================
     LOAD PREPARATION
     ============================================================ */

  useEffect(() => {
    generatePrep();
  }, [application?.id]);


  /* ============================================================
     NORMALIZE QUESTIONS
     ============================================================ */

  if (!application) {
    return null;
  }

  const rawQuestions =
    Array.isArray(data?.questions)
      ? data.questions
      : Array.isArray(
          data?.generated_questions
        )
        ? data.generated_questions
        : [];

  const questions =
    rawQuestions.map(
      (item, index) =>
        normalizeQuestion(
          item,
          index
        )
    );


  /* ============================================================
     RENDER OPTIONS
     ============================================================ */

  const renderOptions = (
    question
  ) => {

    if (
      !Array.isArray(
        question.options
      ) ||
      question.options.length === 0
    ) {
      return null;
    }

    return (
      <div className="mt-4 space-y-2">

        {question.options.map(
          (
            option,
            optionIndex
          ) => {

            const optionText =
              safeText(option);

            if (!optionText) {
              return null;
            }

            return (
              <div
                key={optionIndex}
                className="flex items-center gap-3 px-3 py-2.5 rounded-lg border border-[#e2ded7] bg-white"
              >

                <div className="w-6 h-6 rounded-full bg-[#f2eee6] border border-[#ddd7cc] flex items-center justify-center text-[10px] font-semibold text-[#705c31] flex-shrink-0">

                  {String.fromCharCode(
                    65 + optionIndex
                  )}

                </div>

                <span className="text-[13px] text-[#44413b]">
                  {optionText}
                </span>
                     </div>
            );
          }
        )}

      </div>
    );
  };


  /* ============================================================
     RETURN
     ============================================================ */

  return (
    <div
      className="fixed inset-0 z-[9999] bg-black/50 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={onClose}
    >

      <div
        className="w-full max-w-[1150px] max-h-[92vh] overflow-hidden bg-[#fcf9f5] text-[#1c1c1a] rounded-2xl shadow-2xl border border-[#d9d6d0]"
        onClick={(e) =>
          e.stopPropagation()
        }
      >

        {/* ====================================================
            HEADER
        ==================================================== */}

        <div className="flex items-center justify-between px-6 md:px-8 py-5 bg-white border-b border-[#d9d6d0]">

          <div className="min-w-0">

            <div className="flex items-center gap-2 mb-1">

              <Sparkles
                size={15}
                className="text-[#806a43]"
              />

              <span className="text-[10px] uppercase tracking-[0.16em] font-semibold text-[#806a43]">
                JobTrack Intelligence
              </span>

            </div>

            <h2 className="font-serif text-[22px] md:text-[26px] font-semibold truncate">
              Interview Preparation
            </h2>

            <p className="text-[12px] text-[#77726e] mt-1 truncate">

              {safeText(
                application.role_title,
                "Untitled position"
              )}

              <span className="text-[#b0aaa1]">
                {" "}
                @{" "}
              </span>

              {safeText(
                application.company,
                "Unknown company"
              )}

            </p>

          </div>

          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-lg border border-[#d9d6d0] bg-[#f7f4ef] flex items-center justify-center text-[#66615a] hover:bg-[#1c1c1a] hover:text-white transition-all flex-shrink-0"
            aria-label="Close"
          >
            <X size={17} />
          </button>

        </div>


        {/* ====================================================
            CONTENT
        ==================================================== */}

        <div className="overflow-y-auto max-h-[calc(92vh-85px)] p-5 md:p-8">

          {/* ==================================================
              LOADING
          ================================================== */}

          {loading && (
            <div className="min-h-[500px] flex items-center justify-center">

              <div className="text-center max-w-md">

                <div className="w-16 h-16 mx-auto rounded-2xl bg-[#f2eee6] border border-[#ddd7cc] flex items-center justify-center">

                  <Sparkles
                    size={28}
                    className="text-[#806a43] animate-pulse"
                  />

                </div>

                <h3 className="font-serif text-[25px] font-semibold mt-6">
                  Preparing your interview
                </h3>

                <p className="text-[13px] text-[#77726e] mt-3 leading-6">
                  JobTrack Intelligence is
                  analyzing the role and
                  preparing personalized
                  interview questions for you.
                </p>

                <div className="mt-6 flex items-center justify-center gap-2 text-[10px] uppercase tracking-[0.14em] font-semibold text-[#806a43]">

                  <Loader2
                    size={14}
                    className="animate-spin"
                  />

                  Generating with AI...

                </div>

              </div>

            </div>
          )}


          {/* ==================================================
              ERROR
          ================================================== */}

          {!loading &&
            error && (
              <div className="min-h-[500px] flex items-center justify-center">

                <div className="w-full max-w-lg bg-white border border-[#ded8cd] rounded-2xl p-8 text-center">

                  <div className="w-14 h-14 mx-auto rounded-xl bg-[#f5eeee] border border-[#e2d2d2] flex items-center justify-center">

                    <ShieldCheck
                      size={24}
                      className="text-[#8b5e5e]"
                    />

                  </div>

                  <h3 className="font-serif text-[23px] font-semibold mt-5">
                    Preparation couldn't be generated
                  </h3>

                  <p className="text-[13px] text-[#77726e] mt-3 leading-6">
                    {safeText(
                      error,
                      "Something went wrong."
                    )}
                  </p>

                  <button
                    type="button"
                    onClick={
                      generatePrep
                    }
                    className="mt-6 inline-flex items-center gap-2 h-10 px-5 bg-[#1c1c1a] text-white rounded-lg text-[10px] uppercase tracking-[0.12em] font-semibold hover:bg-[#735d35] transition-colors"
                  >
                    <RefreshCw
                      size={14}
                    />

                    Try again
                  </button>

                </div>

              </div>
            )}


          {/* ==================================================
              GENERATED PREPARATION
          ================================================== */}

          {!loading &&
            !error &&
            data && (

              <div className="grid grid-cols-1 xl:grid-cols-[1fr_330px] gap-6">

                {/* ==================================================
                    MAIN CONTENT
                ================================================== */}

                <div className="space-y-5">

                  {/* COMPANY RESEARCH */}

                  <section className="bg-white border border-[#d9d6d0] rounded-xl overflow-hidden">

                    <div className="border-l-[3px] border-[#8a7041]">

                      <div className="p-6">

                        <div className="flex items-center gap-3">

                          <div className="w-9 h-9 rounded-lg bg-[#f2eee6] border border-[#ddd7cc] flex items-center justify-center">

                            <Sparkles
                              size={17}
                              className="text-[#806a43]"
                            />

                          </div>

                          <div>

                            <p className="text-[9px] uppercase tracking-[0.16em] font-semibold text-[#806a43]">
                              Company research
                            </p>

                            <h3 className="font-serif text-[21px] font-semibold">
                              Know the company
                            </h3>

                          </div>

                        </div>

                        <div className="mt-5">
                          <p
                            className={`text-[13px] leading-7 text-[#66615a] whitespace-pre-line ${
                              showCompanyDetails
                                ? ""
                                : "max-h-[84px] overflow-hidden"
                            }`}
                          >
                            {safeText(
                              data.company_info,
                              "No company research information was returned."
                            )}
                          </p>

                          {safeText(data.company_info) && (
                            <button
                              type="button"
                              onClick={() =>
                                setShowCompanyDetails(
                                  (previous) => !previous
                                )
                              }
                              className="mt-3 inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#806a43] hover:text-[#5f4b2b] transition-colors"
                            >
                              {showCompanyDetails
                                ? "See less"
                                : "See more"}

                              <ChevronDown
                                size={13}
                                className={`transition-transform ${
                                  showCompanyDetails
                                    ? "rotate-180"
                                    : ""
                                }`}
                              />
                            </button>
                          )}
                        </div>

                      </div>

                    </div>

                  </section>


                  {/* AI QUESTIONS */}

                  <section className="bg-white border border-[#d9d6d0] rounded-xl">

                    <div className="p-6">

                      <div className="flex items-center justify-between gap-4">

                        <div className="flex items-center gap-3">

                          <div className="w-9 h-9 rounded-lg bg-[#f2eee6] border border-[#ddd7cc] flex items-center justify-center">

                            <Sparkles
                              size={17}
                              className="text-[#806a43]"
                            />

                          </div>

                          <div>

                            <p className="text-[9px] uppercase tracking-[0.16em] font-semibold text-[#806a43]">
                              AI generated
                            </p>

                            <h3 className="font-serif text-[21px] font-semibold">
                              Interview questions
                            </h3>

                          </div>

                        </div>


                        <div className="flex items-center gap-3">

                          <button
                            type="button"
                            onClick={() =>
                              setShowAnswers(
                                (previous) =>
                                  !previous
                              )
                            }
                            className="hidden sm:inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md bg-[#f3f0e9] border border-[#d6d0c4] text-[8px] tracking-[0.07em] font-semibold text-[#66563a] hover:bg-[#ebe5da]"
                          >

                            <ChevronDown
                              size={10}
                              className={
                                showAnswers
                                  ? "rotate-180 transition-transform"
                                  : "transition-transform"
                              }
                            />

                            {showAnswers
                              ? "Hide answers"
                              : "Show answers"}

                          </button>


                          <span className="hidden md:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-[#f3f0e9] border border-[#d6d0c4] text-[9px] uppercase tracking-[0.1em] font-semibold text-[#66563a]">

                            <CheckCircle2
                              size={11}
                            />

                            {questions.length} Questions

                          </span>

                        </div>

                      </div>


                      {/* MOBILE SHOW ANSWERS */}

                      <button
                        type="button"
                        onClick={() =>
                          setShowAnswers(
                            (previous) =>
                              !previous
                          )
                        }
                        className="sm:hidden mt-3 inline-flex items-center gap-1 px-2 py-1 rounded-md bg-[#f3f0e9] border border-[#d6d0c4] text-[8px] tracking-[0.06em] font-semibold text-[#66563a]"
                      >

                        <ChevronDown
                          size={8}
                          className={
                            showAnswers
                              ? "rotate-180 transition-transform"
                              : "transition-transform"
                          }
                        />

                        {showAnswers
                          ? "Hide answers"
                          : "Show answers"}

                      </button>


                      <div className="mt-6 space-y-3">

                        {questions.length >
                        0 ? (

                          questions.map(
                            (
                              question,
                              index
                            ) => (

                              <div
                                key={
                                  question.id ??
                                  index
                                }
                                className="border border-[#e2ded7] rounded-xl p-5 bg-[#fcfaf7] hover:border-[#c9c1b3] transition-colors"
                              >

                                <div className="flex items-start gap-4">

                                  <div className="w-7 h-7 rounded-lg bg-[#1c1c1a] text-white flex items-center justify-center text-[10px] font-semibold flex-shrink-0">

                                    {String(
                                      index + 1
                                    ).padStart(
                                      2,
                                      "0"
                                    )}

                                  </div>


                                  <div className="min-w-0 flex-1">

                                    <div className="mb-3 flex items-center gap-2 flex-wrap">

                                      <span className="inline-flex items-center gap-1.5 px-2 py-1 rounded-md bg-[#f0ece5] border border-[#ddd7cc] text-[9px] uppercase tracking-[0.1em] font-semibold text-[#705c31]">

                                        <QuestionIcon
                                          type={
                                            question.type
                                          }
                                        />

                                        {getQuestionTypeLabel(
                                          question.type
                                        )}

                                      </span>


                                      {question.category && (
                                        <span className="inline-flex px-2 py-1 rounded-md bg-white border border-[#ddd7cc] text-[9px] uppercase tracking-[0.08em] font-semibold text-[#858078]">
                                          {
                                            question.category
                                          }
                                        </span>
                                      )}

                                    </div>


                                    <p className="text-[14px] leading-6 text-[#33312d] font-medium whitespace-pre-line">
                                      {safeText(
                                        question.question,
                                        "Question unavailable."
                                      )}
                                    </p>


                                    {renderOptions(
                                      question
                                    )}


                                    {showAnswers &&
                                      question.answer && (

                                        <div className="mt-4 p-4 rounded-lg bg-[#f0f8f5] border border-[#cfe6de]">

                                          <div className="flex items-start gap-2">

                                            <CheckCircle2
                                              size={15}
                                              className="text-[#15947e] mt-0.5 flex-shrink-0"
                                            />

                                            <div>

                                              <div className="text-[10px] uppercase tracking-[0.1em] font-semibold text-[#147c6c]">
                                                Expected answer
                                              </div>

                                              <p className="mt-1 text-[12px] leading-5 text-[#3d625b] whitespace-pre-line">
                                                {safeText(
                                                  question.answer
                                                )}
                                              </p>

                                            </div>

                                          </div>

                                        </div>
                                      )}


                                    {showAnswers &&
                                      question.explanation && (

                                        <div className="mt-3 p-4 rounded-lg bg-[#f7f4ef] border border-[#ded8cd]">

                                          <div className="text-[10px] uppercase tracking-[0.1em] font-semibold text-[#806a43]">
                                            Explanation
                                          </div>

                                          <p className="mt-1 text-[12px] leading-5 text-[#77726e] whitespace-pre-line">
                                            {safeText(
                                              question.explanation
                                            )}
                                          </p>

                                        </div>
                                      )}

                                  </div>

                                </div>

                              </div>
                            )
                          )

                        ) : (

                          <div className="text-center py-10">

                            <p className="text-[13px] text-[#77726e]">
                              No interview questions were returned.
                            </p>

                          </div>

                        )}

                      </div>


                      <div className="mt-5 p-4 rounded-lg bg-[#f7f4ef] border border-[#ded8cd]">

                        <div className="flex items-start gap-2.5">

                          <ShieldCheck
                            size={14}
                            className="text-[#806a43] mt-0.5 flex-shrink-0"
                          />

                          <p className="text-[11px] leading-5 text-[#77726e]">

                            <span className="font-semibold text-[#66563a]">
                              AI note:
                            </span>{" "}

                            Verify AI-generated information
                            against the official job description
                            and latest company information.

                          </p>

                        </div>

                      </div>

                    </div>

                  </section>


                  {/* NOTES */}

                  <section className="bg-white border border-[#d9d6d0] rounded-xl">

                    <div className="p-6">

                      <div>

                        <p className="text-[9px] uppercase tracking-[0.16em] font-semibold text-[#806a43]">
                          Your workspace
                        </p>

                        <h3 className="font-serif text-[21px] font-semibold mt-1">
                          My notes & drafts
                        </h3>

                      </div>

                      <textarea
                        className="mt-5 w-full min-h-[180px] resize-y rounded-lg border border-[#d9d6d0] bg-[#fcfaf7] px-4 py-3 text-[13px] text-[#33312d] outline-none focus:border-[#8a7041] focus:ring-2 focus:ring-[#8a7041]/10 transition-all"
                                   placeholder="Draft your answers here. Use bullet points for STAR method examples..."
                        value={notes}
                        onChange={(e) =>
                          setNotes(
                            e.target.value
                          )
                        }
                      />

                    </div>

                  </section>

                </div>


                {/* ==================================================
                    SIDEBAR
                ================================================== */}

                <div className="space-y-5">

                  {/* APPLICATION */}

                  <section className="bg-[#1c1c1a] text-white rounded-xl p-6">

                    <p className="text-[9px] uppercase tracking-[0.15em] text-[#c7b185] font-semibold">
                      Preparing for
                    </p>

                    <h3 className="font-serif text-[23px] font-semibold mt-3">
                      {safeText(
                        application.company,
                        "Unknown company"
                      )}
                    </h3>

                    <p className="text-[12px] text-white/60 mt-1">
                      {safeText(
                        application.role_title,
                        "Untitled position"
                      )}
                    </p>

                    <div className="mt-5 pt-5 border-t border-white/10">

                      <div className="flex items-center gap-2 text-[9px] uppercase tracking-[0.12em] text-white/50">

                        <Sparkles
                          size={12}
                          className="text-[#c7b185]"
                        />

                        AI Preparation

                      </div>

                    </div>

                  </section>


                  {/* INTERVIEW / GOOGLE CALENDAR */}

                  <section className="bg-white border border-[#d9d6d0] rounded-xl p-6">

                    <p className="text-[9px] uppercase tracking-[0.15em] font-semibold text-[#806a43]">
                      Interview
                    </p>

                    <h3 className="font-serif text-[21px] font-semibold mt-1">
                      Schedule interview
                    </h3>

                    <p className="text-[11px] leading-5 text-[#77726e] mt-2">
                      Add your interview date and time to Google Calendar.
                    </p>

                    {data.interview_date && (
                      <div className="flex items-center gap-3 mt-4">

                        <div className="w-12 h-12 rounded-lg bg-[#f2eee6] border border-[#ddd7cc] flex flex-col items-center justify-center">

                          <span className="text-[9px] uppercase tracking-[0.1em] font-semibold text-[#806a43]">
                            {new Date(
                              data.interview_date
                            ).toLocaleString(
                              "en-US",
                              {
                                month: "short",
                              }
                            )}
                          </span>

                          <span className="text-[17px] font-semibold text-[#1c1c1a]">
                            {new Date(
                              data.interview_date
                            ).getDate()}
                          </span>

                        </div>

                        <div>

                          <div className="font-semibold text-[13px]">
                            {new Date(
                              data.interview_date
                            ).toLocaleString(
                              "en-US",
                              {
                                weekday: "long",
                              }
                            )}
                          </div>

                          <div className="text-[11px] text-[#77726e] mt-1">
                            {new Date(
                              data.interview_date
                            ).toLocaleTimeString(
                              "en-US",
                              {
                                hour: "2-digit",
                                minute: "2-digit",
                              }
                            )}
                          </div>

                        </div>

                      </div>
                    )}

                    <button
                      type="button"
                      onClick={openCalendarModal}
                      className="mt-5 w-full h-10 rounded-lg border border-[#d9d6d0] bg-[#f7f4ef] text-[#4f4a43] flex items-center justify-center gap-2 text-[10px] uppercase tracking-[0.1em] font-semibold hover:bg-[#1c1c1a] hover:text-white hover:border-[#1c1c1a] transition-all"
                    >

                      <Calendar
                        size={14}
                      />

                      Add to calendar

                    </button>

                  </section>


                  {/* TO DOS */}

                  <section className="bg-white border border-[#d9d6d0] rounded-xl p-6">

                    <p className="text-[9px] uppercase tracking-[0.15em] font-semibold text-[#806a43]">
                      Checklist
                    </p>

                    <h3 className="font-serif text-[21px] font-semibold mt-1">
                      Pre-interview to-dos
                    </h3>

                    <div className="mt-5 space-y-3">

                      {Array.isArray(
                        data.todos
                      ) &&
                      data.todos.length >
                        0 ? (

                        data.todos.map(
                          (
                            todo,
                            index
                          ) => {

                            const todoTitle =
                              typeof todo ===
                              "object"
                                ? safeText(
                                    todo.title ||
                                    todo.name ||
                                    todo.text
                                  )
                                : safeText(
                                    todo
                                  );

                            const todoSubtitle =
                              typeof todo ===
                              "object"
                                ? safeText(
                                    todo.subtitle ||
                                    todo.description
                                  )
                                : "";

                            const todoDone =
                              typeof todo ===
                              "object"
                                ? Boolean(
                                    todo.done
                                  )
                                : false;

                            return (
                              <label
                                key={
                                  index
                                }
                                className="flex items-start gap-3 p-3 rounded-lg bg-[#fcfaf7] border border-[#e4dfd7] cursor-pointer"
                              >

                                <input
                                  type="checkbox"
                                  defaultChecked={
                                    todoDone
                                  }
                                  className="mt-1 accent-[#735d35]"
                                />

                                <div>

                                  <div className="text-[12px] font-semibold text-[#3c3934]">
                                    {todoTitle ||
                                      "Checklist item"}
                                  </div>

                                  {todoSubtitle && (
                                    <div className="text-[10px] leading-4 text-[#858078] mt-1">
                                      {
                                        todoSubtitle
                                      }
                                    </div>
                                  )}

                                </div>

                              </label>
                            );
                          }
                        )

                      ) : (

                        <p className="text-[12px] text-[#858078] py-3">
                          No checklist items yet.
                        </p>

                      )}

                    </div>

                  </section>

                </div>

              </div>
            )}

        </div>


        {/* ============================================================
            GOOGLE CALENDAR MODAL
        ============================================================ */}

        {calendarOpen && (

          <div
            className="fixed inset-0 z-[10000] bg-black/50 backdrop-blur-sm flex items-center justify-center p-4"
            onClick={() => {
              if (!calendarLoading) {
                setCalendarOpen(false);
              }
            }}
          >

            <div
              className="w-full max-w-[460px] bg-[#fcf9f5] rounded-2xl border border-[#d9d6d0] shadow-2xl overflow-hidden"
              onClick={(e) =>
                e.stopPropagation()
              }
            >

              {/* MODAL HEADER */}

              <div className="flex items-center justify-between px-6 py-5 border-b border-[#d9d6d0] bg-white">

                <div>

                  <p className="text-[9px] uppercase tracking-[0.15em] font-semibold text-[#806a43]">
                    Google Calendar
                  </p>

                  <h3 className="font-serif text-[23px] font-semibold mt-1">
                    Schedule interview
                  </h3>

                  <p className="text-[11px] text-[#77726e] mt-1">

                    {safeText(
                      application.company,
                      "Unknown company"
                    )}

                    {" · "}

                    {safeText(
                      application.role_title,
                      "Untitled position"
                    )}

                  </p>

                </div>


                <button
                  type="button"
                  disabled={
                    calendarLoading
                  }
                  onClick={() =>
                    setCalendarOpen(
                      false
                    )
                  }
                  className="w-8 h-8 rounded-lg border border-[#d9d6d0] bg-[#f7f4ef] flex items-center justify-center text-[#66615a] hover:bg-[#1c1c1a] hover:text-white disabled:opacity-50"
                  aria-label="Close calendar"
                >

                  <X size={15} />

                </button>

              </div>


              {/* MODAL BODY */}

              <div className="p-6 space-y-4">

                {/* DATE */}

                <div>

                  <label className="block text-[10px] uppercase tracking-[0.1em] font-semibold text-[#66563a] mb-2">
                    Interview date
                  </label>

                  <input
                    type="date"
                    value={
                      interviewDateInput
                    }
                    onChange={(e) =>
                      setInterviewDateInput(
                        e.target.value
                      )
                    }
                    min={
                      new Date()
                        .toISOString()
                        .slice(0, 10)
                    }
                    className="w-full h-10 px-3 rounded-lg border border-[#d9d6d0] bg-white text-[13px] outline-none focus:border-[#8a7041]"
                  />

                </div>


                {/* TIME */}

                <div>

                  <label className="block text-[10px] uppercase tracking-[0.1em] font-semibold text-[#66563a] mb-2">
                    Interview time
                  </label>

                  <input
                    type="time"
                    value={
                      interviewTimeInput
                    }
                    onChange={(e) =>
                      setInterviewTimeInput(
                        e.target.value
                      )
                    }
                    className="w-full h-10 px-3 rounded-lg border border-[#d9d6d0] bg-white text-[13px] outline-none focus:border-[#8a7041]"
                  />

                </div>


                {/* DURATION */}

                <div>

                  <label className="block text-[10px] uppercase tracking-[0.1em] font-semibold text-[#66563a] mb-2">
                    Duration
                  </label>

                  <select
                    value={
                      durationMinutes
                    }
                    onChange={(e) =>
                      setDurationMinutes(
                        e.target.value
                      )
                    }
                    className="w-full h-10 px-3 rounded-lg border border-[#d9d6d0] bg-white text-[13px] outline-none focus:border-[#8a7041]"
                  >

                    <option value="30">
                      30 minutes
                    </option>

                    <option value="45">
                      45 minutes
                    </option>

                    <option value="60">
                      1 hour
                    </option>

                    <option value="90">
                      1 hour 30 minutes
                    </option>

                    <option value="120">
                      2 hours
                    </option>

                  </select>

                </div>


                {/* NOTES */}

                <div>

                  <label className="block text-[10px] uppercase tracking-[0.1em] font-semibold text-[#66563a] mb-2">
                    Notes
                  </label>

                  <textarea
                    value={notes}
                    onChange={(e) =>
                      setNotes(
                        e.target.value
                      )
                    }
                    placeholder="Interview preparation notes..."
                    className="w-full min-h-[90px] px-3 py-2.5 rounded-lg border border-[#d9d6d0] bg-white text-[13px] outline-none resize-y focus:border-[#8a7041]"
                  />

                </div>


                {/* ERROR */}

                {calendarError && (

                  <div className="px-3 py-2.5 rounded-lg bg-[#fbeeee] border border-[#e4d0d0] text-[11px] text-[#8b3a3a]">

                    {calendarError}

                  </div>

                )}


                {/* SUCCESS */}

                {calendarSuccess && (

                  <div className="px-3 py-2.5 rounded-lg bg-[#eef8f4] border border-[#cce5dc] text-[11px] text-[#287766]">

                    {calendarSuccess}

                  </div>

                )}

              </div>


              {/* MODAL FOOTER */}

              <div className="flex items-center justify-end gap-3 px-6 py-4 border-t border-[#d9d6d0] bg-white">

                <button
                  type="button"
                  disabled={
                    calendarLoading
                  }
                  onClick={() =>
                    setCalendarOpen(
                      false
                    )
                  }
                  className="h-9 px-4 rounded-lg border border-[#d9d6d0] bg-[#f7f4ef] text-[10px] uppercase tracking-[0.1em] font-semibold text-[#665f57] disabled:opacity-50"
                >
                  Cancel
                </button>


                <button
                  type="button"
                  disabled={
                    calendarLoading
                  }
                  onClick={
                    handleScheduleInterview
                  }
                  className="h-9 px-5 rounded-lg bg-[#1c1c1a] text-white text-[10px] uppercase tracking-[0.1em] font-semibold flex items-center gap-2 hover:bg-[#735d35] disabled:opacity-50"
                >

                  {calendarLoading ? (
                    <>
                      <Loader2
                        size={13}
                        className="animate-spin"
                      />

                      Creating...
                    </>
                  ) : (
                    <>
                      <Calendar
                        size={13}
                      />

                      Create event
                    </>
                  )}

                </button>

              </div>

            </div>

          </div>

        )}

      </div>

    </div>
  );
}

export default InterviewPrep;