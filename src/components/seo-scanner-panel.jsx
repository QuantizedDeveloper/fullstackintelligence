
"use client";

import { useState } from "react";
import {
  Search,
  RefreshCw,
  AlertCircle,
  CheckCircle2,
  AlertTriangle,
  Info,
  Globe,
} from "lucide-react";

import { useAuth } from "@/lib/auth-context";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL;

const severityConfig = {
  high: {
    label: "High",
    icon: AlertCircle,
    className: "bg-red-50 text-red-700",
  },
  medium: {
    label: "Medium",
    icon: AlertTriangle,
    className: "bg-amber-50 text-amber-700",
  },
  low: {
    label: "Low",
    icon: Info,
    className: "bg-blue-50 text-blue-700",
  },
};

function SummaryCard({ label, value, color = "text-gray-900" }) {
  return (
    <div className="rounded-xl border border-gray-200 bg-white p-4">
      <p className="text-xs text-gray-500">{label}</p>
      <p className={`mt-2 text-2xl font-semibold ${color}`}>
        {value ?? 0}
      </p>
    </div>
  );
}

export default function SEOScannerPanel() {
  const { user } = useAuth();

  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function runScan() {
    if (!user || !API_BASE_URL) {
      setError("Authentication or backend configuration is unavailable.");
      return;
    }

    setLoading(true);
    setError("");

    try {
      const idToken = await user.getIdToken();

      const response = await fetch(
        `${API_BASE_URL}/api/v1/seo/scanner`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${idToken}`,
          },
          cache: "no-store",
        }
      );

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(
          typeof data.detail === "string"
            ? data.detail
            : "Could not complete the SEO scan."
        );
      }

      setResult(data);
    } catch (err) {
      setError(err.message || "Something went wrong during the scan.");
    } finally {
      setLoading(false);
    }
  }

  const summary = result?.summary || {};
  const issues = result?.issues || [];
  const pages = result?.pages || [];

  return (
    <section className="space-y-5 rounded-2xl border border-gray-200/80 bg-white p-5 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gray-100 text-gray-700">
            <Globe size={19} />
          </div>

          <div>
            <h3 className="text-sm font-semibold text-gray-900">
              Website SEO audit
            </h3>
            <p className="mt-1 text-xs text-gray-500">
              Crawl your website and identify technical SEO issues
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={runScan}
          disabled={loading}
          className="inline-flex items-center gap-2 rounded-xl bg-gray-900 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-gray-800 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {loading ? (
            <RefreshCw size={15} className="animate-spin" />
          ) : (
            <Search size={15} />
          )}
          {loading ? "Scanning..." : result ? "Run again" : "Run SEO scan"}
        </button>
      </div>

      {loading && (
        <div className="rounded-xl border border-gray-100 bg-gray-50 p-5">
          <div className="flex items-center gap-3">
            <RefreshCw size={18} className="animate-spin text-gray-500" />
            <div>
              <p className="text-sm font-medium text-gray-800">
                Crawling your website
              </p>
              <p className="mt-1 text-xs text-gray-500">
                Checking pages and identifying SEO issues. This may take a while.
              </p>
            </div>
          </div>
        </div>
      )}

      {error && (
        <div className="flex items-start gap-2 rounded-xl border border-red-100 bg-red-50 p-4 text-sm text-red-700">
          <AlertCircle size={17} className="mt-0.5 shrink-0" />
          <p>{error}</p>
        </div>
      )}

      {result && !loading && (
        <>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <SummaryCard
              label="Pages scanned"
              value={summary.total_pages_scanned}
            />
            <SummaryCard
              label="Total issues"
              value={summary.total_issues}
            />
            <SummaryCard
              label="High severity"
              value={summary.high}
              color="text-red-600"
            />
            <SummaryCard
              label="Medium severity"
              value={summary.medium}
              color="text-amber-600"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-sm font-semibold text-gray-900">
              <CheckCircle2 size={17} className="text-green-600" />
              Scan completed
            </div>

            <span className="text-xs text-gray-400">
              {summary.low ?? 0} low severity issues
            </span>
          </div>

          {issues.length === 0 ? (
            <div className="rounded-xl border border-green-100 bg-green-50 p-4 text-sm text-green-800">
              No SEO issues were detected in the scanned pages.
            </div>
          ) : (
            <div className="space-y-3">
              <h4 className="text-sm font-semibold text-gray-900">
                Detected issues
              </h4>

              {issues.map((issue, index) => {
                const config =
                  severityConfig[issue.severity?.toLowerCase()] ||
                  severityConfig.low;

                const SeverityIcon = config.icon;

                return (
                  <div
                    key={`${issue.type}-${issue.url}-${index}`}
                    className="rounded-xl border border-gray-100 p-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-sm font-medium text-gray-900">
                        {issue.type?.replaceAll("_", " ") || "SEO issue"}
                      </span>

                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium ${config.className}`}
                      >
                        <SeverityIcon size={13} />
                        {config.label}
                      </span>
                    </div>

                    <p className="mt-2 break-words text-xs leading-5 text-gray-600">
                      {issue.message}
                    </p>

                    <p className="mt-2 break-all text-xs text-gray-400">
                      {issue.url}
                    </p>
                  </div>
                );
              })}
            </div>
          )}

          <div className="space-y-3">
            <h4 className="text-sm font-semibold text-gray-900">
              Scanned pages ({pages.length})
            </h4>

            {pages.map((page, index) => (
              <div
                key={`${page.url}-${index}`}
                className="rounded-xl border border-gray-100 p-3"
              >
                <p className="break-all text-xs font-medium text-gray-800">
                  {page.url}
                </p>

                <p className="mt-1 text-xs text-gray-500">
                  HTTP {page.status_code} · {page.h1_count} H1 headings ·{" "}
                  {page.image_count} images · {page.missing_alt_count} images
                  without alt text
                </p>
              </div>
            ))}
          </div>

          <p className="text-right text-xs text-gray-400">
            Scanned at:{" "}
            {result.scanned_at
              ? new Date(result.scanned_at).toLocaleString("en-IN")
              : "Unknown"}
          </p>
        </>
      )}

      {!result && !loading && !error && (
        <div className="rounded-xl border border-dashed border-gray-200 bg-gray-50/60 p-6 text-center">
          <Search size={22} className="mx-auto text-gray-400" />
          <p className="mt-3 text-sm font-medium text-gray-700">
            No SEO audit yet
          </p>
          <p className="mt-1 text-xs text-gray-500">
            Run your first scan to discover technical SEO issues.
          </p>
        </div>
      )}
    </section>
  );
}