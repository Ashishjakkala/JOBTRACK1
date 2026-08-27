import { useEffect } from "react";
import { useNavigate } from "react-router-dom";

function OAuthCallback() {
  const navigate = useNavigate();

  useEffect(() => {

    const hash = window.location.hash.substring(1);

    const params = new URLSearchParams(hash);

    const access = params.get("access");
    const refresh = params.get("refresh");

    if (!access) {
      navigate("/?oauth_error=missing_token", {
        replace: true,
      });

      return;
    }

    localStorage.setItem(
      "access",
      access
    );

    if (refresh) {
      localStorage.setItem(
        "refresh",
        refresh
      );
    }

    // Remove tokens from browser URL
    window.history.replaceState(
      {},
      document.title,
      "/oauth/callback"
    );

    // Reload so App.jsx sees localStorage.access
    window.location.replace("/");

  }, [navigate]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#f7faf8]">
      <div className="text-center">

        <div className="mx-auto mb-5 h-12 w-12 animate-spin rounded-full border-4 border-[#d8eee2] border-t-[#087f4f]" />

        <h1 className="text-xl font-semibold text-[#082c1d]">
          Signing you in...
        </h1>

        <p className="mt-2 text-sm text-[#66857c]">
          Please wait.
        </p>

      </div>
    </div>
  );
}

export default OAuthCallback;