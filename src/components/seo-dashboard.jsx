
"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  Search,
  MousePointerClick,
  Eye,
  Percent,
  TrendingUp,
  RefreshCw,
  ExternalLink,
  AlertCircle,
  Globe,
} from "lucide-react";
import SEOScannerPanel from "@/components/seo-scanner-panel";

import { useAuth } from "@/lib/auth-context";
import PageSpeedPanel from "@/components/pagespeed-panel";
const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL;

function formatNumber(value, digits = 0) {
  const number = Number(value);

  if (!Number.isFinite(number)) return "—";

  return number.toLocaleString("en-IN", {
    maximumFractionDigits: digits,
  });
}

function formatCTR(value) {
  const number = Number(value);

  if (!Number.isFinite(number)) return "—";

  return `${(number * 100).toFixed(2)}%`;
}

function formatDate(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

function getDateRange() {
  const end = new Date();
  end.setDate(end.getDate() - 1);

  const start = new Date(end);
  start.setDate(start.getDate() - 27);

  return {
    start_date: formatDate(start),
    end_date: formatDate(end),
  };
}

function MetricCard({ label, value, description, icon: Icon }) {
  return (
    <div className="rounded-2xl border border-gray-200/80 bg-white p-4 shadow-sm">
      <div className="flex items-center justify-between gap-3">
        <p className="text-xs font-medium text-gray-500">
          {label}
        </p>

        <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gray-100 text-gray-700">
          <Icon size={17} />
        </div>
      </div>

      <p className="mt-3 text-2xl font-semibold tracking-tight text-gray-900">
        {value}
      </p>

      <p className="mt-1 text-xs text-gray-400">
        {description}
      </p>
    </div>
  );
}

function EmptyTable({ message }) {
  return (
    <div className="flex min-h-24 items-center justify-center rounded-xl border border-dashed border-gray-200 bg-gray-50/60 px-4 text-center text-xs text-gray-400">
      {message}
    </div>
  );
}

function DataTable({ title, icon: Icon, rows, type }) {
  const isQueries = type === "queries";

  return (
    <section className="min-w-0 rounded-2xl border border-gray-200/80 bg-white p-5 shadow-sm">
      <div className="mb-4 flex items-center gap-3">
        <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gray-100 text-gray-700">
          <Icon size={17} />
        </div>

        <div>
          <h3 className="text-sm font-semibold text-gray-900">
            {title}
          </h3>

          <p className="mt-1 text-xs text-gray-500">
            Top 10 {isQueries ? "search queries" : "pages"}
          </p>
        </div>
      </div>

      {!rows || rows.length === 0 ? (
        <EmptyTable message="No search data available for this period." />
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[420px] text-left text-sm">
            <thead>
              <tr className="border-b border-gray-100 text-xs text-gray-400">
                <th className="pb-3 pr-3 font-medium">
                  {isQueries ? "Search query" : "Page"}
                </th>

                <th className="pb-3 px-2 text-right font-medium">
                  Clicks
                </th>

                <th className="pb-3 px-2 text-right font-medium">
                  Impressions
                </th>

                <th className="pb-3 pl-2 text-right font-medium">
                  Position
                </th>
              </tr>
            </thead>

            <tbody>
              {rows.map((row, index) => {
                const label = row.keys?.[0] || "Unknown";

                return (
                  <tr
                    key={`${label}-${index}`}
                    className="border-b border-gray-50 last:border-0"
                  >
                    <td className="max-w-[220px] py-3 pr-3">
                      <div
                        className="truncate text-xs font-medium text-gray-700"
                        title={label}
                      >
                        {label}
                      </div>
                    </td>

                    <td className="px-2 py-3 text-right text-xs tabular-nums text-gray-600">
                      {formatNumber(row.clicks)}
                    </td>

                    <td className="px-2 py-3 text-right text-xs tabular-nums text-gray-600">
                      {formatNumber(row.impressions)}
                    </td>

                    <td className="pl-2 py-3 text-right text-xs tabular-nums text-gray-600">
                      {formatNumber(row.position, 1)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

function LoadingState() {
  return (
    <div className="space-y-5 animate-pulse">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[1, 2, 3, 4].map((item) => (
          <div
            key={item}
            className="h-28 rounded-2xl bg-gray-100"
          />
        ))}
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <div className="h-64 rounded-2xl bg-gray-100" />
        <div className="h-64 rounded-2xl bg-gray-100" />
      </div>
    </div>
  );
}

export default function SEODashboard() {
  const { user } = useAuth();

  const [analytics, setAnalytics] = useState(null);
  const [siteUrl, setSiteUrl] = useState("");
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [connectionState, setConnectionState] = useState("checking");
  const [lastUpdated, setLastUpdated] = useState(null);

  const loadSEO = useCallback(
    async (isRefresh = false) => {
      if (!user) {
        setLoading(false);
        return;
      }

      if (!API_BASE_URL) {
        setError("Backend API URL is not configured.");
        setLoading(false);
        return;
      }

      if (isRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      setError("");

      try {
        const idToken = await user.getIdToken();

        const headers = {
          Authorization: `Bearer ${idToken}`,
        };

        // Check Google Search Console connection.
        const statusResponse = await fetch(
          `${API_BASE_URL}/api/v1/seo/google/status`,
          {
            headers,
            cache: "no-store",
          }
        );

        const statusData = await statusResponse.json().catch(() => ({}));

        if (!statusResponse.ok) {
          throw new Error(
            typeof statusData.detail === "string"
              ? statusData.detail
              : "Could not check Google connection."
          );
        }

        if (!statusData.connected) {
          setConnectionState("disconnected");
          setAnalytics(null);
          setSiteUrl("");
          return;
        }

        if (!statusData.site_url) {
          setConnectionState("no-site");
          setAnalytics(null);
          setSiteUrl("");
          return;
        }

        setConnectionState("connected");
        setSiteUrl(statusData.site_url);

        // Request the last 28 complete days.
        const range = getDateRange();

        const params = new URLSearchParams({
          site_url: statusData.site_url,
          start_date: range.start_date,
          end_date: range.end_date,
        });

        const analyticsResponse = await fetch(
          `${API_BASE_URL}/api/v1/seo/google/analytics?${params.toString()}`,
          {
            headers,
            cache: "no-store",
          }
        );

        const analyticsData = await analyticsResponse
          .json()
          .catch(() => ({}));

        if (!analyticsResponse.ok) {
          throw new Error(
            typeof analyticsData.detail === "string"
              ? analyticsData.detail
              : "Could not retrieve Search Console analytics."
          );
        }

        setAnalytics(analyticsData);
        setLastUpdated(new Date());
      } catch (err) {
        setError(
          err.message || "Could not load SEO analytics."
        );
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [user]
  );

  useEffect(() => {
    const timer = setTimeout(() => {
      loadSEO();
    }, 0);

    return () => clearTimeout(timer);
  }, [loadSEO]);

  const totals = analytics?.totals || {};

  const topQueries = analytics?.top_queries || [];
  const topPages = analytics?.top_pages || [];

  if (loading) {
    return (
      <section className="space-y-5">
        <div>
          <h2 className="text-lg font-semibold tracking-tight text-gray-900">
            SEO performance
          </h2>
          <p className="mt-1 text-sm text-gray-500">
            Google Search Console analytics
          </p>
        </div>

        <LoadingState />
      </section>
    );
  }

  return (
    <section className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <h2 className="text-lg font-semibold tracking-tight text-gray-900">
              SEO performance
            </h2>

            {connectionState === "connected" && (
              <span className="rounded-full bg-green-50 px-2.5 py-1 text-xs font-medium text-green-700">
                Connected
              </span>
            )}
          </div>

          <p className="mt-1 break-all text-sm text-gray-500">
            {siteUrl || "Google Search Console analytics"}
          </p>

          {analytics && (
            <p className="mt-1 text-xs text-gray-400">
              {analytics.start_date} — {analytics.end_date}
            </p>
          )}
        </div>

        <button
          type="button"
          onClick={() => loadSEO(true)}
          disabled={refreshing}
          className="inline-flex items-center gap-2 rounded-xl border border-gray-200 bg-white px-3.5 py-2 text-sm font-medium text-gray-700 transition hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <RefreshCw
            size={15}
            className={refreshing ? "animate-spin" : ""}
          />
          Refresh
        </button>
      </div>

      {error && (
        <div className="rounded-xl border border-red-100 bg-red-50 p-4 text-sm text-red-700">
          <div className="flex items-center gap-2 font-medium">
            <AlertCircle size={17} />
            Could not load SEO analytics
          </div>

          <p className="mt-1 text-xs">{error}</p>
        </div>
      )}

      {connectionState === "disconnected" && !error && (
        <div className="rounded-2xl border border-gray-200 bg-white p-6 text-center shadow-sm">
          <Globe size={25} className="mx-auto mb-3 text-gray-400" />

          <h3 className="text-sm font-semibold text-gray-900">
            Connect Google Search Console
          </h3>

          <p className="mx-auto mt-2 max-w-sm text-xs text-gray-500">
            Connect your Google account to see your website&apos;s search performance.
          </p>

          <Link
            href="/seo"
            className="mt-4 inline-flex items-center gap-2 rounded-xl bg-gray-900 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-gray-800"
          >
            Connect Google
            <ExternalLink size={14} />
          </Link>
        </div>
      )}

      {connectionState === "no-site" && !error && (
        <div className="rounded-2xl border border-gray-200 bg-white p-6 text-center shadow-sm">
          <Search size={25} className="mx-auto mb-3 text-gray-400" />

          <h3 className="text-sm font-semibold text-gray-900">
            Select a website
          </h3>

          <p className="mx-auto mt-2 max-w-sm text-xs text-gray-500">
            Your Google account is connected, but no Search Console property has been selected yet.
          </p>

          <Link
            href="/seo"
            className="mt-4 inline-flex items-center gap-2 rounded-xl bg-gray-900 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-gray-800"
          >
            Select website
            <ExternalLink size={14} />
          </Link>
        </div>
      )}

      {connectionState === "connected" && analytics && (
        <>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <MetricCard
              label="Total clicks"
              value={formatNumber(totals.clicks)}
              description="Google search clicks"
              icon={MousePointerClick}
            />

            <MetricCard
              label="Impressions"
              value={formatNumber(totals.impressions)}
              description="Times your site appeared"
              icon={Eye}
            />

            <MetricCard
              label="Average CTR"
              value={formatCTR(totals.ctr)}
              description="Click-through rate"
              icon={Percent}
            />

            <MetricCard
              label="Average position"
              value={formatNumber(totals.position, 1)}
              description="Average Google search position"
              icon={TrendingUp}
            />
          </div>

          <div className="grid min-w-0 gap-5 lg:grid-cols-2">
            <DataTable
              title="Top search queries"
              icon={Search}
              rows={topQueries}
              type="queries"
            />

            <DataTable
              title="Top performing pages"
              icon={Globe}
              rows={topPages}
              type="pages"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-gray-400">
            <span>
              Data provided by Google Search Console
            </span>

            <span>
              {lastUpdated
                ? `Updated ${lastUpdated.toLocaleTimeString("en-IN", {
                    hour: "2-digit",
                    minute: "2-digit",
                  })}`
                : ""}
            </span>
          </div>
        </>
      )}
      <PageSpeedPanel />
      <SEOScannerPanel />
    </section>
  );
}