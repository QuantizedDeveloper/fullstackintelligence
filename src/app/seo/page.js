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
  Globe,
} from "lucide-react";
import { useAuth } from "@/lib/auth-context";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL;
const PENDING_SITE_KEY = "infra_pending_seo_site";

function normalizeWebsiteUrl(value) {
  let input = value.trim();

  if (!input) {
    throw new Error("Please enter your website URL.");
  }

  if (!/^https?:\/\//i.test(input)) {
    input = `https://${input}`;
  }

  let parsed;

  try {
    parsed = new URL(input);
  } catch {
    throw new Error("Please enter a valid website URL.");
  }

  if (!["http:", "https:"].includes(parsed.protocol)) {
    throw new Error("Please enter a valid HTTP or HTTPS website URL.");
  }

  return parsed.href;
}


function findMatchingSite(inputUrl, sites) {
  const input = new URL(inputUrl);
  const inputHost = input.hostname.replace(/^www\./i, "").toLowerCase();

  // First: prefer an exact URL-prefix property.
  const exactUrlPrefix = sites.find((site) => {
    const siteUrl = site.siteUrl || "";

    if (siteUrl.startsWith("sc-domain:")) {
      return false;
    }

    try {
      const property = new URL(siteUrl);

      return (
        property.origin.toLowerCase() === input.origin.toLowerCase() &&
        property.pathname.replace(/\/+$/, "") ===
          input.pathname.replace(/\/+$/, "")
      );
    } catch {
      return false;
    }
  });

  if (exactUrlPrefix) {
    return exactUrlPrefix;
  }

  // Second: use a matching Domain property only as a fallback.
  return sites.find((site) => {
    const siteUrl = site.siteUrl || "";

    if (!siteUrl.startsWith("sc-domain:")) {
      return false;
    }

    const domain = siteUrl
      .replace("sc-domain:", "")
      .replace(/^www\./i, "")
      .toLowerCase();

    return inputHost === domain || inputHost.endsWith(`.${domain}`);
  });
}


export default function SEOPage() {
  const { user, loading, isAuthenticated } = useAuth();

  const [websiteUrl, setWebsiteUrl] = useState("");
  const [connecting, setConnecting] = useState(false);
  const [checking, setChecking] = useState(true);
  const [connected, setConnected] = useState(false);
  const [selectedSite, setSelectedSite] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const selectWebsite = useCallback(async (url) => {
    if (!user) return;

    setConnecting(true);
    setError("");
    setSuccess("");

    try {
      const token = await user.getIdToken();

      const sitesResponse = await fetch(
        `${API_BASE_URL}/api/v1/seo/google/sites`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
          cache: "no-store",
        }
      );

      const sitesData = await sitesResponse.json();

      if (!sitesResponse.ok) {
        throw new Error(
          sitesData.detail || "Could not retrieve Google websites."
        );
      }

      const matchingSite = findMatchingSite(
        url,
        sitesData.sites || []
      );

      if (!matchingSite) {
        throw new Error(
          "This website was not found in your Google Search Console account. Add and verify it in Google Search Console first."
        );
      }

      const response = await fetch(
        `${API_BASE_URL}/api/v1/seo/google/select-site`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            site_url: matchingSite.siteUrl,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.detail || "Could not select this website."
        );
      }

      setSelectedSite(data.site_url);
      setWebsiteUrl(url);
      setSuccess("Your website has been connected successfully.");
      sessionStorage.removeItem(PENDING_SITE_KEY);
    } catch (err) {
      setError(err.message || "Could not connect your website.");
    } finally {
      setConnecting(false);
    }
  }, [user]);

  const connectGoogle = useCallback(async () => {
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

      sessionStorage.setItem(PENDING_SITE_KEY, websiteUrl.trim());

      window.location.href = data.authorization_url;
    } catch (err) {
      setError(err.message || "Could not connect Google.");
      setConnecting(false);
    }
  }, [user, websiteUrl]);

  useEffect(() => {
    if (loading) return;

    if (!isAuthenticated || !user) {
      setChecking(false);
      return;
    }

    let cancelled = false;

    async function initialize() {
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

        const data = await response.json();

        if (!response.ok) {
          throw new Error(
            data.detail || "Could not check Google connection."
          );
        }

        if (cancelled) return;

        const isConnected = Boolean(data.connected);
        setConnected(isConnected);

        const params = new URLSearchParams(window.location.search);
        const googleError = params.get("google_error");

        if (googleError) {
          setError(googleError.replaceAll("_", " "));
        }

        if (
          params.has("google_connected") ||
          params.has("google_error")
        ) {
          window.history.replaceState({}, "", "/seo");
        }

        if (isConnected) {
          const pendingUrl = sessionStorage.getItem(PENDING_SITE_KEY);

          if (pendingUrl) {
            setWebsiteUrl(pendingUrl);

            await selectWebsite(normalizeWebsiteUrl(pendingUrl));
          }
        }
      } catch (err) {
        if (!cancelled) {
          setError(err.message || "Something went wrong.");
        }
      } finally {
        if (!cancelled) {
          setChecking(false);
        }
      }
    }

    initialize();

    return () => {
      cancelled = true;
    };
  }, [loading, isAuthenticated, user, selectWebsite]);

  async function handleConnectWebsite() {
    setError("");
    setSuccess("");

    let normalizedUrl;

    try {
      normalizedUrl = normalizeWebsiteUrl(websiteUrl);
    } catch (err) {
      setError(err.message);
      return;
    }

    setWebsiteUrl(normalizedUrl);

    if (!connected) {
      await connectGoogle();
      return;
    }

    await selectWebsite(normalizedUrl);
  }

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
      <div className="mx-auto max-w-3xl">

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
            Connect your website
          </h1>

          <p className="mt-2 text-sm text-gray-500">
            Connect Google Search Console to monitor your website's
            search performance.
          </p>
        </div>

        <section className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm md:p-8">

          <div className="mb-6 flex h-12 w-12 items-center justify-center rounded-xl bg-gray-100">
            <Globe size={23} />
          </div>

          <h2 className="text-lg font-semibold">
            Website URL
          </h2>

          <p className="mt-2 text-sm leading-6 text-gray-500">
            Enter the website you want to monitor. It must already
            be added and verified in your Google Search Console account.
          </p>

          <label
            htmlFor="website-url"
            className="mt-6 mb-2 block text-sm font-medium"
          >
            Your website
          </label>

          <input
            id="website-url"
            type="text"
            value={websiteUrl}
            onChange={(event) => setWebsiteUrl(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter" && !connecting) {
                handleConnectWebsite();
              }
            }}
            placeholder="https://example.com"
            disabled={connecting}
            className="w-full rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm outline-none transition placeholder:text-gray-400 focus:border-gray-500 disabled:opacity-60"
          />

          <button
            type="button"
            onClick={handleConnectWebsite}
            disabled={connecting || !websiteUrl.trim()}
            className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#17191f] px-5 py-3 text-sm font-medium text-white transition hover:bg-black disabled:cursor-not-allowed disabled:opacity-50"
          >
            {connecting ? (
              <Loader2 size={17} className="animate-spin" />
            ) : connected ? (
              <Search size={17} />
            ) : (
              <ExternalLink size={17} />
            )}

            {connecting
              ? "Connecting website..."
              : connected
                ? "Connect website"
                : "Connect Google and website"}
          </button>

          <div className="mt-5 flex items-start gap-2 text-xs leading-5 text-gray-500">
            <Search size={15} className="mt-0.5 shrink-0" />
            <p>
              Google authorization is required to access clicks,
              impressions, CTR and search position data.
            </p>
          </div>
        </section>

        {connected && (
          <section className="mt-5 rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
            <div className="flex items-center gap-2 text-sm">
              <CheckCircle2 size={18} className="text-green-600" />
              <span className="font-medium text-green-700">
                Google Search Console connected
              </span>
            </div>

            <button
              type="button"
              onClick={connectGoogle}
              disabled={connecting}
              className="mt-4 text-sm text-gray-500 underline transition hover:text-gray-900 disabled:opacity-50"
            >
              Reconnect Google account
            </button>
          </section>
        )}

        {selectedSite && (
          <section className="mt-5 rounded-2xl border border-green-200 bg-green-50 p-5">
            <div className="flex items-center gap-2 text-sm font-medium text-green-800">
              <CheckCircle2 size={18} />
              Website successfully connected
            </div>

            <p className="mt-2 break-all text-sm text-green-800">
              {selectedSite}
            </p>
          </section>
        )}

        {success && (
          <div className="mt-5 rounded-xl border border-green-200 bg-green-50 p-4 text-sm text-green-800">
            {success}
          </div>
        )}

        {error && (
          <div className="mt-5 flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            <AlertCircle size={17} className="mt-0.5 shrink-0" />
            <p>{error}</p>
          </div>
        )}

      </div>
    </main>
  );
}