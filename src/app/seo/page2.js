
"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Search,
  CheckCircle2,
  AlertCircle,
  Loader2,
  ExternalLink,
} from "lucide-react";
import { useAuth } from "@/lib/auth-context";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL;

export default function SEOPage() {
  const { user, loading, isAuthenticated } = useAuth();

  const [connecting, setConnecting] = useState(false);
  const [checking, setChecking] = useState(true);
  const [connected, setConnected] = useState(false);
  const [sites, setSites] = useState([]);
  const [loadingSites, setLoadingSites] = useState(false);
  const [selectedSite, setSelectedSite] = useState("");
  const [selectingSite, setSelectingSite] = useState("");
  const [error, setError] = useState("");

  // Retrieve websites from Google Search Console
  const fetchGoogleSites = useCallback(async () => {
    if (!user) return;

    setLoadingSites(true);
    setError("");

    try {
      const token = await user.getIdToken();

      const response = await fetch(
        `${API_BASE_URL}/api/v1/seo/google/sites`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
          cache: "no-store",
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.detail || "Could not retrieve websites."
        );
      }

      setSites(data.sites || []);
    } catch (err) {
      setError(err.message || "Could not retrieve websites.");
    } finally {
      setLoadingSites(false);
    }
  }, [user]);

 async function selectWebsite(siteUrl) {
  if (!user) return;

  setSelectingSite(siteUrl);
  setError("");

  try {
    const token = await user.getIdToken();

    const response = await fetch(
      `${API_BASE_URL}/api/v1/seo/google/select-site`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ site_url: siteUrl }),
      }
    );

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.detail || "Could not select website.");
    }

    setSelectedSite(data.site_url);
  } catch (err) {
    setError(err.message || "Could not select website.");
  } finally {
    setSelectingSite("");
  }
 }
  // Check Google connection when the page loads
  useEffect(() => {
    if (loading) return;

    if (!isAuthenticated || !user) {
      setChecking(false);
      return;
    }

    async function checkConnection() {
      try {
        const token = await user.getIdToken();

        const response = await fetch(
          `${API_BASE_URL}/api/v1/seo/google/status`,
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
            cache: "no-store",
          }
        );

        if (!response.ok) {
          throw new Error("Could not check Google connection.");
        }

        const data = await response.json();
        const isConnected = Boolean(data.connected);

        setConnected(isConnected);

        if (isConnected) {
          await fetchGoogleSites();
        } else {
          setSites([]);
        }
      } catch (err) {
        setError(err.message || "Something went wrong.");
      } finally {
        setChecking(false);
      }
    }

    checkConnection();
  }, [loading, isAuthenticated, user, fetchGoogleSites]);

  // Start Google OAuth connection
  async function connectGoogle() {
    if (!user) return;

    setConnecting(true);
    setError("");

    try {
      const token = await user.getIdToken();

      const response = await fetch(
        `${API_BASE_URL}/api/v1/seo/google/connect`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
          cache: "no-store",
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.detail || "Could not start Google connection."
        );
      }

      if (!data.authorization_url) {
        throw new Error("Google authorization URL was not returned.");
      }

      window.location.href = data.authorization_url;
    } catch (err) {
      setError(err.message || "Could not connect Google.");
      setConnecting(false);
    }
  }

  // Handle OAuth callback messages
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);

    if (params.get("google_connected") === "1") {
      setConnected(true);
      window.history.replaceState({}, "", "/seo");
    }

    const googleError = params.get("google_error");

    if (googleError) {
      setError(googleError.replaceAll("_", " "));
      window.history.replaceState({}, "", "/seo");
    }
  }, []);

  if (loading || checking) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#f7f8fa]">
        <Loader2 className="animate-spin text-gray-500" size={26} />
      </main>
    );
  }

  if (!isAuthenticated) {
    return (
      <main className="flex min-h-screen flex-col items-center justify-center gap-4 bg-[#f7f8fa] px-5">
        <p className="text-gray-600">
          Please sign in to access SEO monitoring.
        </p>

        <Link
          href="/auth"
          className="rounded-xl bg-[#17191f] px-5 py-3 text-sm text-white"
        >
          Sign in
        </Link>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#f7f8fa] px-5 py-8 text-[#17191f] md:px-8">
      <div className="mx-auto max-w-5xl">

        <Link
          href="/"
          className="mb-8 inline-flex items-center gap-2 text-sm text-gray-500 transition hover:text-gray-900"
        >
          <ArrowLeft size={17} />
          Back to dashboard
        </Link>

        <div className="mb-8">
          <p className="mb-2 text-sm text-gray-500">
            Website monitoring
          </p>

          <h1 className="text-3xl font-semibold tracking-tight">
            SEO Overview
          </h1>

          <p className="mt-2 text-sm text-gray-500">
            Understand how your website performs in Google Search.
          </p>
        </div>

        {/* Google Search Console connection */}
        <section className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm md:p-8">
          <div className="flex items-start gap-4">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-gray-100">
              <Search size={23} />
            </div>

            <div className="min-w-0 flex-1">
              <h2 className="text-lg font-semibold">
                Google Search Console
              </h2>

              <p className="mt-2 text-sm leading-6 text-gray-500">
                Connect your Google Search Console account to retrieve
                search clicks, impressions, average position, and
                performance data for your website.
              </p>

              <div className="mt-5 flex items-center gap-2 text-sm">
                {connected ? (
                  <>
                    <CheckCircle2 size={17} className="text-green-600" />
                    <span className="text-green-700">
                      Google account connected
                    </span>
                  </>
                ) : (
                  <>
                    <AlertCircle size={17} className="text-gray-400" />
                    <span className="text-gray-500">
                      Not connected
                    </span>
                  </>
                )}
              </div>

              <button
                type="button"
                onClick={connectGoogle}
                disabled={connecting}
                className="mt-6 inline-flex items-center justify-center gap-2 rounded-xl bg-[#17191f] px-5 py-3 text-sm font-medium text-white transition hover:bg-black disabled:cursor-not-allowed disabled:opacity-60"
              >
                {connecting ? (
                  <Loader2 size={17} className="animate-spin" />
                ) : (
                  <ExternalLink size={17} />
                )}

                {connecting
                  ? "Connecting..."
                  : connected
                    ? "Reconnect Google"
                    : "Connect Google Search Console"}
              </button>
            </div>
          </div>
        </section>

        {/* Available websites */}
        {connected && (
          <section className="mt-5 rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-semibold">
                  Your websites
                </h2>

                <p className="mt-1 text-sm text-gray-500">
                  Websites available in your Google Search Console account.
                </p>
              </div>

              <button
                type="button"
                onClick={fetchGoogleSites}
                disabled={loadingSites}
                className="shrink-0 rounded-lg border border-gray-200 px-3 py-2 text-sm transition hover:bg-gray-50 disabled:opacity-50"
              >
                Refresh
              </button>
            </div>

            {loadingSites ? (
              <div className="mt-5 flex items-center gap-2 text-sm text-gray-500">
                <Loader2 size={17} className="animate-spin" />
                Loading websites...
              </div>
            ) : sites.length > 0 ? (
              <div className="mt-5 space-y-3">
                {sites.map((site) => {
  const isSelected = selectedSite === site.siteUrl;

  return (
    <div
      key={site.siteUrl}
      className="flex flex-col gap-3 rounded-xl border border-gray-100 p-4 sm:flex-row sm:items-center sm:justify-between"
    >
      <div className="min-w-0">
        <p className="break-all text-sm font-medium">
          {site.siteUrl}
        </p>

        <p className="mt-1 text-xs text-gray-500">
          Permission: {site.permissionLevel}
        </p>
      </div>

      <button
        type="button"
        onClick={() => selectWebsite(site.siteUrl)}
        disabled={Boolean(selectingSite)}
        className={`shrink-0 rounded-lg px-4 py-2 text-sm font-medium transition disabled:opacity-50 ${
          isSelected
            ? "border border-green-200 bg-green-50 text-green-700"
            : "bg-[#17191f] text-white hover:bg-black"
        }`}
      >
        {selectingSite === site.siteUrl
          ? "Selecting..."
          : isSelected
            ? "Selected"
            : "Select website"}
      </button>
    </div>
  );
})}
              </div>
            ) : (
              <p className="mt-5 text-sm text-gray-500">
                No websites found in this Google Search Console account.
              </p>
            )}
          </section>
        )}

        {/* Error messages */}
        {error && (
          <div className="mt-5 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            {error}
          </div>
        )}

      </div>
    </main>
  );
}