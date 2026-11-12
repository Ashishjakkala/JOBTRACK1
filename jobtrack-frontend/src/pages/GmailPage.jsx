import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Mail,
  Link2,
  RefreshCw,
  CheckCircle2,
  Lock,
  Search,
  Filter,
  Clock3,
  CalendarDays,
  X,
  ShieldCheck,
  Sparkles,
  ArrowUpRight,
  Inbox,
  Zap,
  AlertTriangle,
} from "lucide-react";

import client, {
  disconnectGoogle,
} from "../api/client";


// ============================================================
// CLASSIFICATION STYLES
// ============================================================

const CLASSIFICATION_STYLE = {
  applied:
    "bg-blue-50 text-blue-700 border border-blue-200/80 shadow-[0_2px_8px_rgba(37,99,235,0.08)] dark:bg-blue-950/40 dark:text-blue-300 dark:border-blue-800/40",

  interview:
    "bg-amber-50 text-amber-700 border border-amber-200/80 shadow-[0_2px_8px_rgba(245,158,11,0.08)] dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800/40",

  rejected:
    "bg-rose-50 text-rose-700 border border-rose-200/80 dark:bg-rose-950/40 dark:text-rose-300 dark:border-rose-800/40",

  irrelevant:
    "bg-slate-100 text-slate-600 border border-slate-200/80 dark:bg-slate-800/50 dark:text-slate-400 dark:border-slate-700/50",
};


// ============================================================
// TIME AGO
// ============================================================

function timeAgo(dateStr) {
  if (!dateStr) return "";

  const diffMs =
    Date.now() -
    new Date(dateStr).getTime();

  if (Number.isNaN(diffMs)) return "";

  const mins =
    Math.floor(diffMs / 60000);

  if (mins < 1) return "just now";

  if (mins < 60) {
    return `${mins}m ago`;
  }

  const hrs =
    Math.floor(mins / 60);

  if (hrs < 24) {
    return `${hrs}h ago`;
  }

  const days =
    Math.floor(hrs / 24);

  return `${days}d ago`;
}


// ============================================================
// GMAIL PAGE
// ============================================================

function GmailPage({
  onConnectGmail,
  onSyncGmail,
}) {
  const navigate = useNavigate();

  // ----------------------------------------------------------
  // STATE
  // ----------------------------------------------------------

  const [connected, setConnected] =
    useState(false);

  const [email, setEmail] =
    useState("");

  const [emails, setEmails] =
    useState([]);

  const [totalProcessed, setTotalProcessed] =
    useState(0);

  const [syncing, setSyncing] =
    useState(false);

  const [disconnecting, setDisconnecting] =
    useState(false);

  const [disconnectModalOpen, setDisconnectModalOpen] =
    useState(false);

  const [disconnectError, setDisconnectError] =
    useState("");

  const [lastSynced, setLastSynced] =
    useState(null);

  const [searchTerm, setSearchTerm] =
    useState("");

  const [dateFilter, setDateFilter] =
    useState("all");

  const [customStartDate, setCustomStartDate] =
    useState("");

  const [customEndDate, setCustomEndDate] =
    useState("");

  const [filterOpen, setFilterOpen] =
    useState(false);


  // ==========================================================
  // APPLICATION ID
  // ==========================================================

  const getApplicationId = (
    emailItem
  ) =>
    emailItem.application_id ||
    emailItem.applicationId ||
    emailItem.application?.id ||
    null;


  // ==========================================================
  // OPEN EMAIL
  // ==========================================================

  const openEmail = (
    emailItem
  ) => {
    const applicationId =
      getApplicationId(emailItem);

    if (!applicationId) {
      console.warn(
        "This Gmail email is not linked to an application:",
        emailItem
      );

      return;
    }

    navigate(
      `/tracker/${applicationId}`
    );
  };


  // ==========================================================
  // LOAD GMAIL HISTORY
  // ==========================================================

  const loadHistory = async () => {
    try {
      const res = await client.get(
        "/gmail/history/"
      );

      const isConnected =
        !!res.data.connected;

      setConnected(
        isConnected
      );

      if (!isConnected) {
        setEmail("");
        setEmails([]);
        setTotalProcessed(0);
        setLastSynced(null);
        return;
      }

      setEmail(
        res.data.email || ""
      );

      setEmails(
        res.data.emails || []
      );

      setTotalProcessed(
        res.data.total_processed || 0
      );

      setLastSynced(
        new Date()
      );

    } catch (err) {
      console.error(
        "Failed to load Gmail history:",
        err
      );

      setConnected(false);
      setEmail("");
      setEmails([]);
      setTotalProcessed(0);
      setLastSynced(null);
    }
  };


  // ==========================================================
  // INITIAL LOAD
  // ==========================================================

  useEffect(() => {
    loadHistory();
  }, []);


  // ==========================================================
  // CLOSE FILTER WHEN CLICKING OUTSIDE
  // ==========================================================

  useEffect(() => {
    if (!filterOpen) {
      return undefined;
    }

    const handlePointerDown = (event) => {
      if (!event.target.closest("[data-gmail-filter]")) {
        setFilterOpen(false);
      }
    };

    document.addEventListener(
      "mousedown",
      handlePointerDown
    );

    return () => {
      document.removeEventListener(
        "mousedown",
        handlePointerDown
      );
    };
  }, [filterOpen]);


  // ==========================================================
  // SYNC GMAIL
  // ==========================================================

  const handleSync = async () => {
    if (
      syncing ||
      !connected
    ) {
      return;
    }

    setSyncing(true);

    try {
      await onSyncGmail();

      setTimeout(() => {
        loadHistory();
        setSyncing(false);
      }, 2500);

    } catch (error) {
      console.error(
        "Gmail sync error:",
        error
      );

      setSyncing(false);
    }
  };


  // ==========================================================
  // DISCONNECT GOOGLE
  // ==========================================================

  const openDisconnectModal = () => {
    if (disconnecting) {
      return;
    }

    setDisconnectError("");
    setDisconnectModalOpen(true);
  };


  const closeDisconnectModal = () => {
    if (disconnecting) {
      return;
    }

    setDisconnectModalOpen(false);
    setDisconnectError("");
  };


  const handleDisconnect = async () => {
    if (disconnecting) {
      return;
    }

    setDisconnecting(true);
    setDisconnectError("");

    try {
      const data =
        await disconnectGoogle();

      if (!data?.success) {
        throw new Error(
          data?.message ||
          data?.error ||
          "Failed to disconnect Google."
        );
      }

      // ------------------------------------------------------
      // CLEAR LOCAL GMAIL STATE
      // ------------------------------------------------------

      setConnected(false);
      setEmail("");
      setEmails([]);
      setTotalProcessed(0);
      setLastSynced(null);
      setSearchTerm("");
      setDisconnectModalOpen(false);

    } catch (error) {
      console.error(
        "Google disconnect error:",
        error
      );

      const message =
        error.response?.data?.message ||
        error.response?.data?.error ||
        error.message ||
        "Unable to disconnect Google.";

      setDisconnectError(message);

    } finally {
      setDisconnecting(false);
    }
  };


  // ==========================================================
  // DATE FILTER HELPERS
  // ==========================================================

  const getDateFilterStart = (filter) => {
    const now = new Date();

    if (filter === "3days") {
      const start = new Date(now);
      start.setDate(start.getDate() - 3);
      return start;
    }

    if (filter === "1week") {
      const start = new Date(now);
      start.setDate(start.getDate() - 7);
      return start;
    }

    if (filter === "1month") {
      const start = new Date(now);
      start.setMonth(start.getMonth() - 1);
      return start;
    }

    if (filter === "3months") {
      const start = new Date(now);
      start.setMonth(start.getMonth() - 3);
      return start;
    }

    if (filter === "6months") {
      const start = new Date(now);
      start.setMonth(start.getMonth() - 6);
      return start;
    }

    return null;
  };

  const getFilterLabel = () => {
    if (dateFilter === "3days") return "Last 3 days";
    if (dateFilter === "1week") return "Last 1 week";
    if (dateFilter === "1month") return "Last 1 month";
    if (dateFilter === "3months") return "Last 3 months";
    if (dateFilter === "6months") return "Last 6 months";
    if (dateFilter === "custom") return "Custom dates";
    return "Filter";
  };

  const clearDateFilter = () => {
    setDateFilter("all");
    setCustomStartDate("");
    setCustomEndDate("");
  };

  const isEmailInDateFilter = (emailItem) => {
    if (dateFilter === "all") {
      return true;
    }

    if (!emailItem.received_at) {
      return false;
    }

    const receivedDate = new Date(
      emailItem.received_at
    );

    if (Number.isNaN(receivedDate.getTime())) {
      return false;
    }

    if (dateFilter === "custom") {
      if (!customStartDate && !customEndDate) {
        return true;
      }

      const start = customStartDate
        ? new Date(`${customStartDate}T00:00:00`)
        : null;

      const end = customEndDate
        ? new Date(`${customEndDate}T23:59:59.999`)
        : null;

      if (start && Number.isNaN(start.getTime())) {
        return false;
      }

      if (end && Number.isNaN(end.getTime())) {
        return false;
      }

      if (start && receivedDate < start) {
        return false;
      }

      if (end && receivedDate > end) {
        return false;
      }

      return true;
    }

    const start = getDateFilterStart(dateFilter);

    return start
      ? receivedDate >= start
      : true;
  };




  // ==========================================================
  // FILTER EMAILS
  // ==========================================================

  const filteredEmails = !connected
    ? []
    : emails.filter(
        (emailItem) => {
          const subject =
            emailItem.subject || "";

          const classification =
            emailItem.classification || "";

          const status =
            emailItem.status || "";

          const company =
            emailItem.company || "";

          const sender =
            emailItem.sender || "";

          const search =
            searchTerm.toLowerCase();

          const matchesSearch =
            subject
              .toLowerCase()
              .includes(search) ||

            classification
              .toLowerCase()
              .includes(search) ||

            status
              .toLowerCase()
              .includes(search) ||

            company
              .toLowerCase()
              .includes(search) ||

            sender
              .toLowerCase()
              .includes(search);

          return (
            matchesSearch &&
            isEmailInDateFilter(emailItem)
          );
        }
      );


  // ==========================================================
  // COUNTS
  // ==========================================================

  const applicationCount = !connected
    ? 0
    : emails.filter(
        (item) =>
          item.classification ===
          "applied"
      ).length;

  const interviewCount = !connected
    ? 0
    : emails.filter(
        (item) =>
          item.classification ===
          "interview"
      ).length;


  // ==========================================================
  // RENDER
  // ==========================================================

  return (
    <div className="relative min-h-screen overflow-hidden bg-[#f7f9f8] text-slate-900">

      {/* =====================================================
          AURA BACKGROUND
      ====================================================== */}

      <div className="pointer-events-none absolute inset-0 overflow-hidden">

        <div className="absolute -top-40 right-0 h-[520px] w-[520px] rounded-full bg-emerald-200/20 blur-[120px]" />

        <div className="absolute top-[35%] -left-40 h-[420px] w-[420px] rounded-full bg-cyan-200/15 blur-[120px]" />

        <div className="absolute bottom-0 right-[20%] h-[350px] w-[350px] rounded-full bg-violet-200/10 blur-[110px]" />

      </div>


      <main className="relative mx-auto w-full max-w-[1400px] px-5 py-8 sm:px-8 lg:px-10 lg:py-10">

        {/* =====================================================
            HEADER
        ====================================================== */}

        <section className="mb-8">

          <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">

            <div className="max-w-3xl">

              <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-emerald-200/70 bg-white/70 px-3.5 py-1.5 shadow-sm backdrop-blur-xl">

                <span className="relative flex h-2 w-2">

                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-60" />

                  <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" />

                </span>

                <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-emerald-700">
                  Email Intelligence
                </span>

              </div>


              <h1 className="text-4xl font-semibold tracking-[-0.045em] text-slate-950 sm:text-5xl lg:text-[54px] lg:leading-[1.02]">

                Stay on top{" "}

                <span className="bg-gradient-to-r from-slate-950 via-slate-700 to-emerald-700 bg-clip-text text-transparent">
                  of every email.
                </span>

              </h1>


              <p className="mt-5 max-w-2xl text-[15px] leading-7 text-slate-500 sm:text-base">

                Connect your inbox and let JobTrack intelligently identify
                application updates, interview invitations, and employer
                responses.

              </p>

            </div>


            {/* =================================================
                SYNC BUTTON
            ================================================== */}

            <button
              type="button"
              onClick={handleSync}
              disabled={
                syncing ||
                !connected
              }
              className="
                group relative inline-flex h-12 shrink-0
                items-center justify-center gap-2.5
                overflow-hidden rounded-xl
                bg-slate-950 px-6
                text-[12px] font-bold
                tracking-[0.12em] text-white
                shadow-[0_12px_30px_rgba(15,23,42,0.18)]
                transition-all duration-300
                hover:-translate-y-0.5
                hover:shadow-[0_18px_40px_rgba(15,23,42,0.24)]
                disabled:cursor-not-allowed
                disabled:opacity-60
              "
            >

              <span className="absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/10 to-transparent transition-transform duration-700 group-hover:translate-x-full" />

              <RefreshCw
                size={16}
                className={
                  syncing
                    ? "animate-spin"
                    : ""
                }
              />

              <span className="relative">
                {syncing
                  ? "SYNCING..."
                  : "SYNC GMAIL"}
              </span>

              {!syncing && (
                <ArrowUpRight
                  size={15}
                  className="transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
                />
              )}

            </button>

          </div>

          <div className="mt-8 h-px bg-gradient-to-r from-slate-200 via-emerald-200/60 to-transparent" />

        </section>


        {/* =====================================================
            TOP FEATURE CARDS
        ====================================================== */}

        <section className="mb-8 grid grid-cols-1 gap-6 xl:grid-cols-[1.05fr_0.95fr]">


          {/* ===================================================
              GOOGLE ACCOUNT
          ==================================================== */}

          <div
            className="
              group relative overflow-hidden rounded-2xl
              border border-white/80
              bg-white/80
              p-6
              shadow-[0_20px_60px_rgba(15,23,42,0.06)]
              backdrop-blur-2xl
              transition-all duration-300
              hover:-translate-y-1
              hover:shadow-[0_28px_70px_rgba(15,23,42,0.09)]
              sm:p-7
            "
          >

            {/* Card glow */}

            <div className="pointer-events-none absolute -right-24 -top-24 h-48 w-48 rounded-full bg-emerald-300/10 blur-3xl transition-all duration-500 group-hover:bg-emerald-300/20" />


            {/* Header */}

            <div className="relative flex items-start justify-between gap-4 border-b border-slate-100 pb-6">

              <div className="flex min-w-0 items-center gap-4">

                <div className="relative flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border border-slate-200 bg-gradient-to-br from-white to-slate-100 shadow-inner">

                  <div className="absolute inset-1 rounded-xl bg-gradient-to-br from-blue-50 to-white" />

                  <span className="relative text-2xl font-semibold text-[#4285F4]">
                    G
                  </span>

                </div>


                <div className="min-w-0">

                  <p className="mb-1.5 text-[10px] font-bold uppercase tracking-[0.2em] text-slate-400">
                    Google Account
                  </p>

                  <p className="truncate text-[15px] font-semibold text-slate-900">
                    {connected
                      ? email
                      : "Not connected"}
                  </p>

                </div>

              </div>


              {connected ? (

                <span className="inline-flex shrink-0 items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-[9px] font-bold uppercase tracking-[0.15em] text-emerald-700">

                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.8)]" />

                  Connected

                </span>

              ) : (

                <span className="inline-flex shrink-0 items-center rounded-full border border-slate-200 bg-slate-50 px-3 py-1.5 text-[9px] font-bold uppercase tracking-[0.15em] text-slate-500">
                  Not Connected
                </span>

              )}

            </div>


            {/* =================================================
                STATS
            ================================================== */}

            {connected && (

              <div className="relative grid grid-cols-2 gap-3 py-6">

                {/* Last synced */}

                <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-4 transition-colors hover:bg-white">

                  <div className="mb-3 flex items-center justify-between">

                    <p className="text-[9px] font-bold uppercase tracking-[0.16em] text-slate-400">
                      Last Synced
                    </p>

                    <Clock3
                      size={14}
                      className="text-slate-400"
                    />

                  </div>

                  <p className="text-xl font-semibold tracking-tight text-slate-900">
                    {lastSynced
                      ? timeAgo(lastSynced)
                      : "—"}
                  </p>

                </div>


                {/* Processed */}

                <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-4 transition-colors hover:bg-white">

                  <div className="mb-3 flex items-center justify-between">

                    <p className="text-[9px] font-bold uppercase tracking-[0.16em] text-slate-400">
                      Emails Processed
                    </p>

                    <Inbox
                      size={14}
                      className="text-slate-400"
                    />

                  </div>

                  <p className="text-xl font-semibold tracking-tight text-slate-900">
                    {totalProcessed}
                  </p>

                </div>


                {/* Applications */}

                <div className="rounded-xl border border-blue-100 bg-blue-50/60 p-4 transition-colors hover:bg-blue-50 dark:border-blue-900/30 dark:bg-blue-950/20">

                  <div className="mb-3 flex items-center justify-between">

                    <p className="text-[9px] font-bold uppercase tracking-[0.16em] text-blue-600 dark:text-blue-400">
                      Applications
                    </p>

                    <CheckCircle2
                      size={14}
                      className="text-blue-500 dark:text-blue-400"
                    />

                  </div>

                  <p className="text-xl font-semibold tracking-tight text-blue-800 dark:text-blue-200">
                    {applicationCount}
                  </p>

                </div>


                {/* Interviews */}

                <div className="rounded-xl border border-amber-100 bg-amber-50/60 p-4 transition-colors hover:bg-amber-50">

                  <div className="mb-3 flex items-center justify-between">

                    <p className="text-[9px] font-bold uppercase tracking-[0.16em] text-amber-600">
                      Interviews
                    </p>

                    <Sparkles
                      size={14}
                      className="text-amber-500"
                    />

                  </div>

                  <p className="text-xl font-semibold tracking-tight text-amber-800">
                    {interviewCount}
                  </p>

                </div>

              </div>

            )}


            {/* =================================================
                NOT CONNECTED
            ================================================== */}

            {!connected && (

              <div className="relative py-8">

                <div className="mb-5 flex h-12 w-12 items-center justify-center rounded-xl bg-slate-100">

                  <Mail
                    size={20}
                    className="text-slate-500"
                  />

                </div>

                <p className="max-w-xl text-sm leading-6 text-slate-500">

                  Connect your Gmail account to automatically identify
                  application confirmations, interview invitations, and
                  employer responses.

                </p>

              </div>

            )}


            {/* =================================================
                CONNECTION ACTIONS
            ================================================== */}

            {connected ? (

              <div className="space-y-3">

                {/* Disconnect */}

                <button
                  type="button"
                  onClick={openDisconnectModal}
                  disabled={disconnecting}
                  className="
                    group relative flex h-11 w-full
                    items-center justify-center gap-2
                    overflow-hidden rounded-xl
                    border border-red-200
                    bg-white
                    text-[12px] font-semibold
                    text-red-600
                    shadow-sm
                    transition-all duration-300
                    hover:border-red-300
                    hover:bg-red-50
                    hover:shadow-md
                    disabled:cursor-not-allowed
                    disabled:opacity-60
                  "
                >

                  <Link2
                    size={16}
                    className={
                      disconnecting
                        ? "animate-spin"
                        : ""
                    }
                  />

                  <span>
                    {disconnecting
                      ? "Disconnecting..."
                      : "Disconnect Gmail"}
                  </span>

                </button>


                {/* Reconnect */}

                <button
                  type="button"
                  onClick={onConnectGmail}
                  disabled={disconnecting}
                  className="
                    flex h-10 w-full
                    items-center justify-center gap-2
                    rounded-xl
                    border border-slate-200
                    bg-slate-50
                    text-[11px] font-semibold
                    text-slate-600
                    transition-all duration-300
                    hover:border-slate-300
                    hover:bg-white
                    disabled:cursor-not-allowed
                    disabled:opacity-60
                  "
                >

                  <RefreshCw size={14} />

                  <span>
                    Reconnect Google
                  </span>

                </button>

              </div>

            ) : (

              <button
                type="button"
                onClick={onConnectGmail}
                className="
                  group relative flex h-11 w-full
                  items-center justify-center gap-2
                  overflow-hidden rounded-xl
                  border border-slate-200
                  bg-white
                  text-[12px] font-semibold
                  text-slate-800
                  shadow-sm
                  transition-all duration-300
                  hover:border-slate-300
                  hover:bg-slate-50
                  hover:shadow-md
                "
              >

                <Link2
                  size={16}
                  className="
                    transition-transform duration-300
                    group-hover:rotate-12
                  "
                />

                <span>
                  Connect Gmail
                </span>

                <ArrowUpRight
                  size={14}
                  className="
                    opacity-0
                    transition-all duration-300
                    group-hover:translate-x-0.5
                    group-hover:-translate-y-0.5
                    group-hover:opacity-100
                  "
                />

              </button>

            )}


            {/* Security */}

            <div className="mt-4 flex items-center justify-center gap-2 text-slate-400">

              <ShieldCheck size={14} />

              <span className="text-[10px] font-medium">
                Secure Google OAuth 2.0 access
              </span>

            </div>

          </div>


          {/* ===================================================
              HOW IT WORKS
          ==================================================== */}

          <div
            className="
              group relative overflow-hidden rounded-2xl
              border border-white/80
              bg-white/80
              p-6
              shadow-[0_20px_60px_rgba(15,23,42,0.06)]
              backdrop-blur-2xl
              transition-all duration-300
              hover:-translate-y-1
              hover:shadow-[0_28px_70px_rgba(15,23,42,0.09)]
              sm:p-7
            "
          >

            <div className="pointer-events-none absolute -right-20 -top-20 h-44 w-44 rounded-full bg-cyan-300/10 blur-3xl" />


            {/* Header */}

            <div className="relative mb-7 flex items-start justify-between">

              <div>

                <p className="mb-2 text-[10px] font-bold uppercase tracking-[0.2em] text-slate-400">
                  Automation
                </p>

                <h2 className="text-2xl font-semibold tracking-[-0.035em] text-slate-950">
                  How Gmail Sync Works
                </h2>

              </div>

              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-slate-100 bg-slate-50">

                <Zap
                  size={18}
                  className="text-emerald-600"
                />

              </div>

            </div>


            {/* Steps */}

            <div className="relative space-y-6">

              {/* Step 1 */}

              <div className="flex gap-4">

                <div className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-slate-950 text-[10px] font-bold text-white shadow-[0_6px_18px_rgba(15,23,42,0.2)]">
                  01
                </div>

                <div className="pt-0.5">

                  <h3 className="text-sm font-semibold text-slate-900">
                    Connect your Gmail
                  </h3>

                  <p className="mt-1.5 text-[12px] leading-6 text-slate-500">

                    Select your primary account used for job searching and
                    establish a secure connection.

                  </p>

                </div>

              </div>


              {/* Connector */}

              <div className="ml-[17px] h-4 w-px bg-gradient-to-b from-slate-200 to-transparent" />


              {/* Step 2 */}

              <div className="flex gap-4">

                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-slate-200 bg-white text-[10px] font-bold text-slate-600 shadow-sm">
                  02
                </div>

                <div className="pt-0.5">

                  <h3 className="text-sm font-semibold text-slate-900">
                    Secure email access
                  </h3>

                  <p className="mt-1.5 text-[12px] leading-6 text-slate-500">

                    Grant the permissions requested by Google. JobTrack uses
                    the authorized Gmail access to detect application updates
                    and interview responses.

                  </p>

                </div>

              </div>


              <div className="ml-[17px] h-4 w-px bg-gradient-to-b from-slate-200 to-transparent" />


              {/* Step 3 */}

              <div className="flex gap-4">

                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-emerald-200 bg-emerald-50 text-[10px] font-bold text-emerald-700 shadow-sm">
                  03
                </div>

                <div className="pt-0.5">

                  <h3 className="text-sm font-semibold text-slate-900">
                    Automatic detection
                  </h3>

                  <p className="mt-1.5 text-[12px] leading-6 text-slate-500">

                    Our system identifies application updates and interview
                    invitations and syncs them directly to your Tracker.

                  </p>

                </div>

              </div>

            </div>


            {/* Security note */}

            <div className="relative mt-7 flex items-center gap-3 rounded-xl border border-emerald-100 bg-gradient-to-r from-emerald-50/80 to-cyan-50/50 px-4 py-3.5">

              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white shadow-sm">

                <Lock
                  size={14}
                  className="text-emerald-600"
                />

              </div>

              <div>

                <p className="text-[11px] font-semibold text-slate-800">
                  Your Gmail password is never stored.
                </p>

                <p className="mt-0.5 text-[9px] text-slate-500">
                  Protected using OAuth 2.0 authorization.
                </p>

              </div>

            </div>

          </div>

        </section>


        {/* =====================================================
            EMAIL ACTIVITY
        ====================================================== */}

        <section
          className="
            overflow-hidden rounded-2xl
            border border-white/80
            bg-white/80
            shadow-[0_20px_60px_rgba(15,23,42,0.06)]
            backdrop-blur-2xl
          "
        >

          {/* Activity header */}

          <div className="flex flex-col gap-5 border-b border-slate-100 px-5 py-5 sm:px-6 md:flex-row md:items-center md:justify-between">

            <div className="flex items-center gap-3">

              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-950 text-white shadow-md">

                <Mail size={17} />

              </div>

              <div>

                <p className="text-[9px] font-bold uppercase tracking-[0.2em] text-slate-400">
                  Inbox
                </p>

                <h2 className="mt-0.5 text-lg font-semibold tracking-tight text-slate-950">
                  Email activity
                </h2>

              </div>

            </div>


            {/* Search + filter */}

            <div className="flex w-full items-center gap-2 sm:w-auto">

              <div className="relative flex-1 sm:w-[280px]">

                <Search
                  size={15}
                  className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
                />

                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) =>
                    setSearchTerm(
                      e.target.value
                    )
                  }
                  placeholder="Search emails..."
                  className="
                    h-10 w-full rounded-xl
                    border border-slate-200
                    bg-slate-50/70
                    pl-10 pr-4
                    text-[12px] text-slate-800
                    outline-none
                    transition-all
                    placeholder:text-slate-400
                    focus:border-emerald-300
                    focus:bg-white
                    focus:ring-4
                    focus:ring-emerald-500/5
                  "
                />

              </div>


              <div className="relative" data-gmail-filter>

                <button
                  type="button"
                  onClick={() =>
                    setFilterOpen((open) => !open)
                  }
                  aria-expanded={filterOpen}
                  className="
                    flex h-10 items-center gap-2
                    rounded-xl border border-slate-200
                    bg-white px-3.5
                    text-[11px] font-semibold text-slate-600
                    transition-all
                    hover:border-slate-300
                    hover:bg-slate-50
                  "
                >

                  <Filter size={14} />

                  <span>
                    {getFilterLabel()}
                  </span>

                </button>

                {filterOpen && (
                  <div
                    className="
                      absolute right-0 top-12 z-50 w-[290px]
                      rounded-2xl border border-slate-200
                      bg-white p-3 shadow-[0_20px_50px_rgba(15,23,42,0.16)]
                    "
                  >

                    <div className="mb-2 flex items-center justify-between px-2 py-1">

                      <div>
                        <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-slate-400">
                          Filter by date
                        </p>
                        <p className="mt-1 text-[11px] text-slate-500">
                          Choose a time range for emails
                        </p>
                      </div>

                      {dateFilter !== "all" && (
                        <button
                          type="button"
                          onClick={clearDateFilter}
                          className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700"
                          title="Clear date filter"
                        >
                          <X size={14} />
                        </button>
                      )}

                    </div>

                    <div className="space-y-1">

                      {[
                        ["all", "All emails"],
                        ["3days", "Last 3 days"],
                        ["1week", "Last 1 week"],
                        ["1month", "Last 1 month"],
                        ["3months", "Last 3 months"],
                        ["6months", "Last 6 months"],
                      ].map(([value, label]) => (
                        <button
                          key={value}
                          type="button"
                          onClick={() => {
                            setDateFilter(value);
                            setCustomStartDate("");
                            setCustomEndDate("");
                            setFilterOpen(false);
                          }}
                          className={`
                            flex w-full items-center justify-between
                            rounded-xl px-3 py-2.5 text-left
                            text-[11px] font-semibold
                            transition-colors
                            ${
                              dateFilter === value
                                ? "bg-emerald-50 text-emerald-700"
                                : "text-slate-600 hover:bg-slate-50"
                            }
                          `}
                        >
                          <span>{label}</span>

                          {dateFilter === value && (
                            <CheckCircle2
                              size={14}
                              className="text-emerald-600"
                            />
                          )}
                        </button>
                      ))}

                    </div>

                    <div className="my-3 h-px bg-slate-100" />

                    <div className="px-2">

                      <div className="mb-2 flex items-center gap-2">
                        <CalendarDays
                          size={14}
                          className="text-emerald-600"
                        />
                        <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-slate-400">
                          Custom dates
                        </p>
                      </div>

                      <div className="grid grid-cols-2 gap-2">

                        <label className="block">
                          <span className="mb-1 block text-[10px] font-medium text-slate-400">
                            From
                          </span>

                          <input
                            type="date"
                            value={customStartDate}
                            max={customEndDate || undefined}
                            onChange={(event) => {
                              setCustomStartDate(event.target.value);
                              setDateFilter("custom");
                            }}
                            className="h-9 w-full rounded-lg border border-slate-200 bg-slate-50 px-2 text-[10px] text-slate-700 outline-none focus:border-emerald-300 focus:ring-2 focus:ring-emerald-500/10"
                          />
                        </label>

                        <label className="block">
                          <span className="mb-1 block text-[10px] font-medium text-slate-400">
                            To
                          </span>

                          <input
                            type="date"
                            value={customEndDate}
                            min={customStartDate || undefined}
                            onChange={(event) => {
                              setCustomEndDate(event.target.value);
                              setDateFilter("custom");
                            }}
                            className="h-9 w-full rounded-lg border border-slate-200 bg-slate-50 px-2 text-[10px] text-slate-700 outline-none focus:border-emerald-300 focus:ring-2 focus:ring-emerald-500/10"
                          />
                        </label>

                      </div>

                      <button
                        type="button"
                        disabled={!customStartDate && !customEndDate}
                        onClick={() => setFilterOpen(false)}
                        className="mt-3 flex h-9 w-full items-center justify-center rounded-lg bg-slate-950 text-[10px] font-bold uppercase tracking-[0.12em] text-white transition-opacity disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        Apply custom dates
                      </button>

                    </div>

                  </div>
                )}

              </div>

            </div>

          </div>


          {/* Table header */}

          <div className="hidden grid-cols-[220px_1fr_130px_120px] gap-4 border-b border-slate-100 bg-slate-50/70 px-6 py-3.5 md:grid">

            <div className="text-[9px] font-bold uppercase tracking-[0.17em] text-slate-400">
              Company
            </div>

            <div className="text-[9px] font-bold uppercase tracking-[0.17em] text-slate-400">
              Subject & Preview
            </div>

            <div className="text-[9px] font-bold uppercase tracking-[0.17em] text-slate-400">
              Date
            </div>

            <div className="text-right text-[9px] font-bold uppercase tracking-[0.17em] text-slate-400">
              Category
            </div>

          </div>


          {/* =================================================
              EMPTY STATE
          ================================================== */}

          {filteredEmails.length === 0 ? (

            <div className="px-6 py-20 text-center">

              <div className="relative mx-auto mb-5 flex h-16 w-16 items-center justify-center">

                <div className="absolute inset-0 rounded-2xl bg-slate-200/60 dark:bg-slate-800 blur-xl" />

                <div className="relative flex h-16 w-16 items-center justify-center rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-700 dark:bg-slate-900">

                  <Mail
                    size={23}
                    className="text-slate-500 dark:text-slate-400"
                  />

                </div>

              </div>


              <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">

                {!connected
                  ? "Gmail account disconnected"
                  : searchTerm
                  ? "No emails found"
                  : "No synced emails yet"}

              </h3>


              <p className="mx-auto mt-2 max-w-md text-[12px] leading-6 text-slate-500 dark:text-slate-400">

                {!connected
                  ? "Connect your Gmail account above to sync and view your application emails."
                  : searchTerm
                  ? "Try changing your search term."
                  : "Connect Gmail and hit Sync Gmail to pull in your application updates."}

              </p>

            </div>

          ) : (

            <div className="divide-y divide-slate-100">

              {filteredEmails.map(
                (emailItem) => {

                  const classification =
                    emailItem.classification ||
                    "irrelevant";

                  return (

                    <div
                      key={emailItem.id}
                      role={
                        getApplicationId(
                          emailItem
                        )
                          ? "button"
                          : undefined
                      }
                      tabIndex={
                        getApplicationId(
                          emailItem
                        )
                          ? 0
                          : undefined
                      }
                      onClick={() =>
                        openEmail(
                          emailItem
                        )
                      }
                      onKeyDown={(
                        event
                      ) => {

                        if (
                          getApplicationId(
                            emailItem
                          ) &&
                          (
                            event.key ===
                              "Enter" ||
                            event.key ===
                              " "
                          )
                        ) {

                          event.preventDefault();

                          openEmail(
                            emailItem
                          );
                        }

                      }}
                      title={
                        getApplicationId(
                          emailItem
                        )
                          ? "Open application and view the original Gmail message"
                          : "This email is not linked to an application"
                      }
                      className={`
                        gmail-email-row
                        group grid grid-cols-1 gap-4
                        px-5 py-4
                        rounded-xl
                        transition-all duration-200 ease-out

                        ${
                          getApplicationId(
                            emailItem
                          )
                            ? "cursor-pointer hover:bg-white hover:shadow-[0_10px_25px_-5px_rgba(15,23,42,0.08),0_4px_10px_-3px_rgba(15,23,42,0.04)] hover:-translate-y-1 hover:scale-[1.01] relative hover:z-10 hover:border-l-4 hover:border-l-blue-600 dark:hover:bg-[#202522] dark:hover:shadow-[0_10px_25px_rgba(0,0,0,0.5)] dark:hover:border-l-blue-500"
                            : "hover:bg-slate-50/80 hover:-translate-y-0.5 hover:scale-[1.005] relative hover:z-10 dark:hover:bg-[#202522]"
                        }

                        md:grid-cols-[220px_1fr_130px_120px]
                        md:px-6
                        md:py-4
                        md:items-center
                      `}
                    >

                      {/* Company */}

                      <div className="flex min-w-0 items-center gap-3">

                        <div className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-gradient-to-br from-slate-50 to-white shadow-sm dark:border-slate-700 dark:from-slate-800 dark:to-slate-900">

                          <Mail
                            size={15}
                            className="text-slate-500 dark:text-slate-400"
                          />

                          <span className="absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full border-2 border-white bg-[#ea4335] dark:border-slate-800" />

                        </div>


                        <div className="min-w-0">

                          <p className="truncate text-[13px] font-semibold text-slate-800 dark:text-slate-200">

                            {emailItem.company ||
                              emailItem.sender ||
                              "Unknown sender"}

                          </p>

                          <p className="mt-0.5 text-[10px] text-slate-400">
                            Email detected
                          </p>

                        </div>

                      </div>


                      {/* Subject */}

                      <div className="min-w-0">

                        <div className="flex min-w-0 items-center gap-2">

                          <p className="truncate text-[13px] font-semibold text-slate-800 dark:text-slate-200">

                            {emailItem.subject ||
                              "No subject"}

                          </p>

                          {getApplicationId(
                            emailItem
                          ) && (

                            <ArrowUpRight
                              size={13}
                              className="shrink-0 text-slate-300 transition-all duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-blue-600 dark:group-hover:text-blue-400"
                            />

                          )}

                        </div>


                        <p className="mt-1 truncate text-[11px] text-slate-400">

                          {emailItem.preview ||
                            emailItem.snippet ||
                            "Email content detected by Gmail sync."}

                        </p>

                      </div>


                      {/* Date */}

                      <div className="flex items-center gap-2 text-[11px] text-slate-500">

                        <Clock3
                          size={13}
                          className="text-slate-400"
                        />

                        <span>

                          {emailItem.received_at
                            ? timeAgo(
                                emailItem.received_at
                              )
                            : "Recently"}

                        </span>

                      </div>


                      {/* Classification */}

                      <div className="md:text-right">

                        <span
                          className={`
                            inline-flex items-center rounded-lg
                            px-2.5 py-1.5
                            text-[9px] font-bold uppercase
                            tracking-[0.1em]

                            ${
                              CLASSIFICATION_STYLE[
                                classification
                              ] ||
                              CLASSIFICATION_STYLE.irrelevant
                            }
                          `}
                        >

                          {classification}

                        </span>

                      </div>

                    </div>

                  );
                }
              )}

            </div>

          )}


          {/* =================================================
              FOOTER
          ================================================== */}

          {filteredEmails.length > 0 && (

            <div className="flex flex-col gap-3 border-t border-slate-100 bg-slate-50/60 px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">

              <span className="text-[10px] font-medium text-slate-400">

                Showing{" "}

                <span className="font-semibold text-slate-600">
                  {filteredEmails.length}
                </span>{" "}

                of{" "}

                <span className="font-semibold text-slate-600">
                  {emails.length}
                </span>{" "}

                emails

              </span>


              <div className="flex items-center gap-2">

                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-emerald-50">

                  <CheckCircle2
                    size={13}
                    className="text-emerald-600"
                  />

                </span>

                <span className="text-[10px] font-semibold text-slate-500">
                  Gmail sync active
                </span>

              </div>

            </div>

          )}

        </section>


        {/* =====================================================
            SECURITY FOOTER
        ====================================================== */}

        <div className="mt-7 flex flex-wrap items-center justify-center gap-x-2 gap-y-1 text-center text-[10px] text-slate-400">

          <Lock size={12} />

          <span>
            JobTrack uses secure Google OAuth 2.0 and never
            stores your Gmail password.
          </span>

        </div>


      {/* =====================================================
          DISCONNECT GOOGLE MODAL
      ====================================================== */}

      {disconnectModalOpen && (
        <div
          className="fixed inset-0 z-[9999] flex items-center justify-center bg-slate-950/55 px-4 py-6 backdrop-blur-sm"
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget && !disconnecting) {
              closeDisconnectModal();
            }
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="disconnect-google-title"
            aria-describedby="disconnect-google-description"
            className="w-full max-w-[430px] overflow-hidden rounded-[22px] border border-slate-200 bg-white shadow-[0_30px_90px_rgba(15,23,42,0.25)]"
          >
            <div className="flex items-start gap-4 border-b border-slate-100 px-6 py-5">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-red-50 text-red-600 ring-1 ring-red-100">
                <AlertTriangle size={20} />
              </div>

              <div className="min-w-0 flex-1">
                <h2 id="disconnect-google-title" className="text-[16px] font-bold tracking-[-0.01em] text-slate-900">
                  Disconnect Google?
                </h2>
                <p id="disconnect-google-description" className="mt-1.5 text-[12px] leading-5 text-slate-500">
                  This will disconnect Gmail and Google Calendar from JobTrack because they use the same Google connection.
                </p>
              </div>

              <button
                type="button"
                onClick={closeDisconnectModal}
                disabled={disconnecting}
                aria-label="Close disconnect dialog"
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <X size={17} />
              </button>
            </div>

            <div className="px-6 py-5">
              <div className="rounded-xl border border-red-100 bg-red-50/70 px-4 py-3">
                <p className="text-[11px] font-semibold text-red-700">What will happen?</p>
                <p className="mt-1 text-[11px] leading-5 text-red-600/80">
                  Your Gmail connection and synchronized Gmail state will be removed from this JobTrack session.
                </p>
              </div>

              {disconnectError && (
                <div className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3" role="alert">
                  <p className="text-[11px] font-semibold text-red-700">Disconnect failed</p>
                  <p className="mt-1 text-[11px] leading-5 text-red-600">{disconnectError}</p>
                </div>
              )}
            </div>

            <div className="flex flex-col-reverse gap-2 border-t border-slate-100 bg-slate-50/70 px-6 py-4 sm:flex-row sm:justify-end">
              <button
                type="button"
                onClick={closeDisconnectModal}
                disabled={disconnecting}
                className="inline-flex h-10 items-center justify-center rounded-xl border border-slate-200 bg-white px-4 text-[11px] font-semibold text-slate-600 transition-all hover:border-slate-300 hover:bg-slate-50 hover:text-slate-800 disabled:cursor-not-allowed disabled:opacity-50"
              >
                Cancel
              </button>

              <button
                type="button"
                onClick={handleDisconnect}
                disabled={disconnecting}
                className="inline-flex h-10 min-w-[150px] items-center justify-center gap-2 rounded-xl bg-red-600 px-4 text-[11px] font-semibold text-white shadow-sm transition-all hover:bg-red-700 hover:shadow-md disabled:cursor-not-allowed disabled:opacity-60"
              >
                {disconnecting ? (
                  <>
                    <RefreshCw size={14} className="animate-spin" />
                    Disconnecting...
                  </>
                ) : (
                  <>
                    <Link2 size={14} />
                    Disconnect Gmail
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      </main>

    </div>
  );
}

export default GmailPage;