import { Wrench, ShieldCheck } from "lucide-react";

function MaintenancePage({ onLogout }) {
  return (
    <div className="min-h-screen bg-[#f7f9f8] text-slate-900">
      <div className="flex min-h-screen items-center justify-center px-6 py-12">
        <div className="w-full max-w-2xl text-center">
          <div className="mx-auto mb-7 flex h-20 w-20 items-center justify-center rounded-3xl border border-emerald-200 bg-white shadow-[0_20px_60px_rgba(15,23,42,0.08)]">
            <Wrench size={34} className="text-emerald-600" />
          </div>

          <p className="mb-3 text-[11px] font-bold uppercase tracking-[0.22em] text-emerald-600">
            JobTrack
          </p>

          <h1 className="text-4xl font-semibold tracking-[-0.04em] text-slate-950 sm:text-5xl">
            We&apos;ll be back shortly.
          </h1>

          <p className="mx-auto mt-5 max-w-xl text-sm leading-7 text-slate-500 sm:text-base">
            JobTrack is temporarily unavailable while we perform
            maintenance and improvements. Your account and data are safe.
            Please check back in a little while.
          </p>

          <div className="mx-auto mt-8 max-w-md rounded-2xl border border-slate-200 bg-white p-5 text-left shadow-sm">
            <div className="flex items-start gap-3">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
                <ShieldCheck size={18} />
              </div>

              <div>
                <p className="text-sm font-semibold text-slate-900">
                  Maintenance mode is active
                </p>
                <p className="mt-1 text-xs leading-5 text-slate-500">
                  Normal JobTrack features are temporarily paused. Please
                  return later to continue where you left off.
                </p>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onLogout}
            className="mt-7 inline-flex h-10 items-center justify-center rounded-xl border border-slate-200 bg-white px-5 text-xs font-semibold text-slate-600 shadow-sm transition hover:border-slate-300 hover:bg-slate-50"
          >
            Log out
          </button>
        </div>
      </div>
    </div>
  );
}

export default MaintenancePage;
