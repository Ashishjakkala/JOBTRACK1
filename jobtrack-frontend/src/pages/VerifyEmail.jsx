import { useEffect, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  CheckCircle,
  XCircle,
  Loader2,
} from "lucide-react";
import client from "../api/client";

function VerifyEmail() {
  const [searchParams] = useSearchParams();

  const [status, setStatus] = useState("verifying");
  const [message, setMessage] = useState("");

  const verificationStarted = useRef(false);

  useEffect(() => {
    const token = searchParams.get("token");

    if (!token) {
      setStatus("error");
      setMessage("Verification token is missing.");
      return;
    }

    // Prevent React development mode from
    // sending the verification request twice.
    if (verificationStarted.current) {
      return;
    }

    verificationStarted.current = true;

    const verify = async () => {
      try {
        const response = await client.get(
          `/auth/verify-email/?token=${encodeURIComponent(token)}`
        );

        setStatus("success");

        setMessage(
          response.data?.message ||
            "Your email has been verified successfully."
        );

      } catch (err) {
        console.error(
          "EMAIL VERIFICATION ERROR:",
          err
        );

        setStatus("error");

        setMessage(
          err?.response?.data?.error ||
            "This verification link is invalid or expired."
        );
      }
    };

    verify();

  }, [searchParams]);

  return (
    <div className="min-h-screen bg-[#f7faf8] flex items-center justify-center px-6">

      <div className="w-full max-w-[560px]">

        <div className="rounded-[32px] border border-[#dce9e1] bg-white p-10 text-center shadow-[0_30px_90px_rgba(11,55,35,0.12)]">

          {status === "verifying" && (
            <>
              <div className="mx-auto mb-7 flex h-20 w-20 items-center justify-center rounded-full bg-[#e8f8ef]">
                <Loader2
                  size={40}
                  className="animate-spin text-[#087f4f]"
                />
              </div>

              <p className="mb-3 text-[11px] font-bold uppercase tracking-[0.25em] text-[#168152]">
                JobTrack
              </p>

              <h1 className="font-serif text-4xl font-semibold text-[#082c1d]">
                Verifying your email
              </h1>

              <p className="mt-5 text-[#66857c]">
                Please wait while we verify your email address.
              </p>
            </>
          )}

          {status === "success" && (
            <>
              <div className="mx-auto mb-7 flex h-20 w-20 items-center justify-center rounded-full bg-[#e6f8ee]">
                <CheckCircle
                  size={46}
                  className="text-[#087f4f]"
                />
              </div>

              <p className="mb-3 text-[11px] font-bold uppercase tracking-[0.25em] text-[#168152]">
                Email Verified
              </p>

              <h1 className="font-serif text-4xl font-semibold text-[#082c1d]">
                You're all set!
              </h1>

              <p className="mt-5 leading-7 text-[#66857c]">
                {message}
              </p>

              <Link
                to="/"
                className="mt-8 inline-flex h-12 items-center justify-center rounded-xl bg-[#087f4f] px-8 font-semibold text-white"
              >
                Go to JobTrack
              </Link>
            </>
          )}

          {status === "error" && (
            <>
              <div className="mx-auto mb-7 flex h-20 w-20 items-center justify-center rounded-full bg-red-50">
                <XCircle
                  size={46}
                  className="text-red-500"
                />
              </div>

              <p className="mb-3 text-[11px] font-bold uppercase tracking-[0.25em] text-red-500">
                Verification Failed
              </p>

              <h1 className="font-serif text-4xl font-semibold text-[#082c1d]">
                Link Invalid
              </h1>

              <p className="mt-5 leading-7 text-[#66857c]">
                {message}
              </p>

              <Link
                to="/"
                className="mt-8 inline-flex h-12 items-center justify-center rounded-xl border border-[#8cc7a8] px-8 font-semibold text-[#087f4f]"
              >
                Back to JobTrack
              </Link>
            </>
          )}

        </div>
      </div>
    </div>
  );
}

export default VerifyEmail;