
"use client";

import { useState } from "react";
import {
  Activity,
  Gauge,
  Smartphone,
  Monitor,
  RefreshCw,
  AlertCircle,
  CheckCircle2,
  Zap,
  Accessibility,
  ShieldCheck,
  Search,
  Clock,
  ChevronDown,
  ChevronUp,
  CircleHelp,
  X,
} from "lucide-react";

import { useAuth } from "@/lib/auth-context";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL;

const SCORE_CONFIG = [
  {
    key: "performance",
    label: "Performance",
    icon: Gauge,
    explanation:
      "Measures how quickly your website loads and becomes usable. It considers loading speed, visual stability and responsiveness.",
    importance:
      "A slow website can frustrate visitors and make it harder for them to use your application.",
    threshold:
      "90–100: Good. 50–89: Needs improvement. Below 50: Poor.",
  },
  {
    key: "accessibility",
    label: "Accessibility",
    icon: Accessibility,
    explanation:
      "Checks whether people with different abilities can use your website, including people who rely on assistive technologies.",
    importance:
      "Accessible websites are easier to navigate and use for more people.",
    threshold:
      "90–100: Good. 50–89: Needs improvement. Below 50: Poor.",
  },
  {
    key: "best_practices",
    label: "Best practices",
    icon: ShieldCheck,
    explanation:
      "Checks for recommended web development practices, including security-related and browser compatibility issues.",
    importance:
      "Following best practices helps improve website reliability, security and maintainability.",
    threshold:
      "90–100: Good. 50–89: Needs improvement. Below 50: Poor.",
  },
  {
    key: "seo",
    label: "SEO",
    icon: Search,
    explanation:
      "Checks basic technical SEO practices that help search engines understand and access your website.",
    importance:
      "Good technical SEO helps search engines discover and interpret your pages.",
    threshold:
      "90–100: Good. 50–89: Needs improvement. Below 50: Poor.",
  },
];

const METRIC_CONFIG = [
  {
    key: "first_contentful_paint",
    label: "First Contentful Paint (FCP)",
    description: "When the first content appears",
    explanation:
      "Measures the time from navigation until the browser displays the first piece of page content, such as text or an image.",
    importance:
      "It gives visitors an early sign that the website is loading.",
    threshold: "Good: 1.8 seconds or less.",
  },
  {
    key: "largest_contentful_paint",
    label: "Largest Contentful Paint (LCP)",
    description: "When the main content appears",
    explanation:
      "Measures how long it takes for the largest visible image or text block in the viewport to appear.",
    importance:
      "It helps show whether the main content becomes visible quickly.",
    threshold: "Good: 2.5 seconds or less.",
  },
  {
    key: "cumulative_layout_shift",
    label: "Cumulative Layout Shift (CLS)",
    description: "Visual layout stability",
    explanation:
      "Measures unexpected movement of visible page elements while the page loads and during its lifetime.",
    importance:
      "Unexpected movement can make visitors lose their place or accidentally interact with the wrong element.",
    threshold: "Good: 0.1 or less.",
  },
  {
    key: "interaction_to_next_paint",
    label: "Interaction to Next Paint (INP)",
    description: "Responsiveness to interactions",
    explanation:
      "Measures how quickly a page responds visually after a visitor interacts with it, such as clicking a button or tapping a menu.",
    importance:
      "A good INP makes a website feel responsive rather than delayed or unresponsive.",
    threshold: "Good: 200 milliseconds or less.",
  },
  {
    key: "time_to_first_byte",
    label: "Time to First Byte (TTFB)",
    description: "Time until the first server response byte",
    explanation:
      "Measures the time between a browser requesting a page and receiving the first byte of the server's response.",
    importance:
      "Slow server responses can delay everything that needs to load afterward.",
    threshold: "Good: 800 milliseconds or less.",
  },
  {
    key: "total_blocking_time",
    label: "Total Blocking Time (TBT)",
    description: "Main-thread blocking time",
    explanation:
      "Measures how much time the browser's main thread is blocked by long tasks during page loading.",
    importance:
      "Long blocking tasks can delay interactions and make the page feel unresponsive.",
    threshold: "A lower value is better. Under 200 milliseconds is a good target.",
  },
  {
    key: "speed_index",
    label: "Speed Index",
    description: "How quickly content becomes visible",
    explanation:
      "Measures how quickly visible parts of a page are populated during loading.",
    importance:
      "It gives an indication of how quickly visitors see the page taking shape.",
    threshold: "A lower value is better. Under 3.4 seconds is a good target.",
  },
];

function getScoreColor(score) {
  if (score === null || score === undefined) {
    return "text-gray-400";
  }

  if (score >= 90) return "text-green-600";
  if (score >= 50) return "text-amber-600";

  return "text-red-600";
}

function HelpButton({ id, openHelp, setOpenHelp, title, explanation, importance, threshold }) {
  const isOpen = openHelp === id;

  return (
    <div className="relative shrink-0">
      <button
        type="button"
        onClick={() => setOpenHelp(isOpen ? null : id)}
        aria-label={`Learn about ${title}`}
        aria-expanded={isOpen}
        className="inline-flex h-7 w-7 items-center justify-center rounded-full text-gray-400 transition hover:bg-gray-100 hover:text-gray-700 focus:outline-none focus:ring-2 focus:ring-gray-300"
      >
        {isOpen ? <X size={15} /> : <CircleHelp size={16} />}
      </button>

      {isOpen && (
        <div
          role="dialog"
          aria-label={`${title} explanation`}
          className="absolute right-0 top-9 z-30 w-64 max-w-[calc(100vw-3rem)] rounded-xl border border-gray-200 bg-white p-4 text-left shadow-xl"
        >
          <p className="text-xs font-semibold text-gray-900">
            {title}
          </p>

          <p className="mt-2 text-xs leading-5 text-gray-600">
            {explanation}
          </p>

          <p className="mt-3 text-[11px] font-semibold text-gray-800">
            Why it matters
          </p>

          <p className="mt-1 text-xs leading-5 text-gray-500">
            {importance}
          </p>

          <div className="mt-3 rounded-lg bg-gray-50 p-2.5">
            <p className="text-[11px] font-semibold text-gray-800">
              Recommended threshold
            </p>
            <p className="mt-1 text-xs leading-5 text-gray-600">
              {threshold}
            </p>
          </div>
        </div>
      )}
    </div>
  );
}

function ScoreCard({
  label,
  score,
  icon: Icon,
  help,
  openHelp,
  setOpenHelp,
}) {
  const validScore =
    typeof score === "number" && Number.isFinite(score);

  return (
    <div className="rounded-2xl border border-gray-200/80 bg-white p-4 shadow-sm">
      <div className="flex items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-1">
          <p className="truncate text-xs font-medium text-gray-500">
            {label}
          </p>

          <HelpButton
            id={`score-${help.key}`}
            title={label}
            explanation={help.explanation}
            importance={help.importance}
            threshold={help.threshold}
            openHelp={openHelp}
            setOpenHelp={setOpenHelp}
          />
        </div>

        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-gray-100 text-gray-600">
          <Icon size={16} />
        </div>
      </div>

      <div className="mt-4 flex items-end gap-1">
        <span
          className={`text-3xl font-semibold tracking-tight ${
            validScore ? getScoreColor(score) : "text-gray-400"
          }`}
        >
          {validScore ? score : "—"}
        </span>

        {validScore && (
          <span className="mb-1 text-xs text-gray-400">
            /100
          </span>
        )}
      </div>

      <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-gray-100">
        <div
          className={`h-full rounded-full ${
            validScore
              ? score >= 90
                ? "bg-green-500"
                : score >= 50
                  ? "bg-amber-500"
                  : "bg-red-500"
              : "bg-gray-200"
          }`}
          style={{
            width: `${validScore ? score : 0}%`,
          }}
        />
      </div>
    </div>
  );
}

function MetricRow({
  item,
  metric,
  openHelp,
  setOpenHelp,
}) {
  const displayValue = metric?.display_value;

  return (
    <div className="flex items-center justify-between gap-3 border-b border-gray-100 py-3 last:border-0">
      <div className="flex min-w-0 items-center gap-1">
        <div className="min-w-0">
          <p className="text-xs font-medium text-gray-800">
            {item.label}
          </p>

          <p className="mt-1 text-[11px] text-gray-400">
            {item.description}
          </p>
        </div>

        <HelpButton
          id={`metric-${item.key}`}
          title={item.label}
          explanation={item.explanation}
          importance={item.importance}
          threshold={item.threshold}
          openHelp={openHelp}
          setOpenHelp={setOpenHelp}
        />
      </div>

      <span className="shrink-0 text-right text-sm font-semibold tabular-nums text-gray-800">
        {displayValue || "Unavailable"}
      </span>
    </div>
  );
}

export default function PageSpeedPanel() {
  const { user } = useAuth();

  const [strategy, setStrategy] = useState("mobile");
  const [results, setResults] = useState({});
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});
  const [expanded, setExpanded] = useState(false);
  const [openHelp, setOpenHelp] = useState(null);

  const currentResult = results[strategy] || null;
  const currentError = errors[strategy] || "";

  async function runScan(forceRefresh = false) {
    if (!user) {
      setErrors((previous) => ({
        ...previous,
        [strategy]: "Please sign in to run a PageSpeed scan.",
      }));
      return;
    }

    if (!API_BASE_URL) {
      setErrors((previous) => ({
        ...previous,
        [strategy]: "Backend API URL is not configured.",
      }));
      return;
    }

    setLoading(true);

    setErrors((previous) => ({
      ...previous,
      [strategy]: "",
    }));

    try {
      const idToken = await user.getIdToken();

      const params = new URLSearchParams({
        strategy,
      });

      if (forceRefresh) {
        params.set("refresh", "true");
      }

      const response = await fetch(
        `${API_BASE_URL}/api/v1/seo/pagespeed?${params.toString()}`,
        {
          method: "GET",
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
            : "Could not complete PageSpeed analysis."
        );
      }

      setResults((previous) => ({
        ...previous,
        [strategy]: data,
      }));
    } catch (error) {
      setErrors((previous) => ({
        ...previous,
        [strategy]:
          error.message || "PageSpeed analysis failed.",
      }));
    } finally {
      setLoading(false);
    }
  }

  function selectStrategy(value) {
    setStrategy(value);
    setExpanded(false);
    setOpenHelp(null);
  }

  return (
    <section className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-lg font-semibold tracking-tight text-gray-900">
              PageSpeed Insights
            </h2>

            {currentResult && (
              <span className="rounded-full bg-green-50 px-2.5 py-1 text-xs font-medium text-green-700">
                Analyzed
              </span>
            )}
          </div>

          <p className="mt-1 text-sm text-gray-500">
            Website performance and experience
          </p>
        </div>

        <button
          type="button"
          onClick={() => runScan(true)}
          disabled={loading}
          className="inline-flex items-center gap-2 rounded-xl border border-gray-200 bg-white px-3.5 py-2 text-sm font-medium text-gray-700 transition hover:bg-gray-50 disabled:opacity-50"
        >
          <RefreshCw
            size={15}
            className={loading ? "animate-spin" : ""}
          />
          Refresh scan
        </button>
      </div>

      <div className="flex rounded-xl border border-gray-200 bg-gray-50 p-1">
        <button
          type="button"
          onClick={() => selectStrategy("mobile")}
          className={`flex flex-1 items-center justify-center gap-2 rounded-lg px-3 py-2.5 text-sm font-medium transition ${
            strategy === "mobile"
              ? "bg-white text-gray-900 shadow-sm"
              : "text-gray-500 hover:text-gray-800"
          }`}
        >
          <Smartphone size={16} />
          Mobile
        </button>

        <button
          type="button"
          onClick={() => selectStrategy("desktop")}
          className={`flex flex-1 items-center justify-center gap-2 rounded-lg px-3 py-2.5 text-sm font-medium transition ${
            strategy === "desktop"
              ? "bg-white text-gray-900 shadow-sm"
              : "text-gray-500 hover:text-gray-800"
          }`}
        >
          <Monitor size={16} />
          Desktop
        </button>
      </div>

      {currentError && (
        <div className="rounded-xl border border-red-100 bg-red-50 p-4">
          <div className="flex items-center gap-2 text-sm font-medium text-red-700">
            <AlertCircle size={17} />
            PageSpeed analysis failed
          </div>

          <p className="mt-1 text-xs text-red-600">
            {currentError}
          </p>
        </div>
      )}

      {!currentResult && !loading && (
        <div className="rounded-2xl border border-dashed border-gray-200 bg-white px-5 py-9 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-gray-100 text-gray-700">
            <Activity size={23} />
          </div>

          <h3 className="mt-4 text-sm font-semibold text-gray-900">
            Analyze your website
          </h3>

          <p className="mx-auto mt-2 max-w-sm text-xs leading-5 text-gray-500">
            Run a Google PageSpeed scan to see performance,
            accessibility, SEO and best-practice scores.
          </p>

          <button
            type="button"
            onClick={() => runScan(false)}
            className="mt-5 inline-flex items-center gap-2 rounded-xl bg-gray-900 px-5 py-2.5 text-sm font-medium text-white transition hover:bg-gray-800"
          >
            <Zap size={15} />
            Run {strategy} scan
          </button>
        </div>
      )}

      {loading && (
        <div className="rounded-2xl border border-gray-200 bg-white px-5 py-12 text-center">
          <RefreshCw
            size={25}
            className="mx-auto animate-spin text-gray-500"
          />

          <p className="mt-4 text-sm font-medium text-gray-800">
            Analyzing your website
          </p>

          <p className="mt-1 text-xs text-gray-400">
            Google PageSpeed is running the {strategy} scan.
            This may take a little while.
          </p>
        </div>
      )}

      {currentResult && !loading && (
        <>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            {SCORE_CONFIG.map((item) => (
              <ScoreCard
                key={item.key}
                label={item.label}
                icon={item.icon}
                score={currentResult.scores?.[item.key]}
                help={item}
                openHelp={openHelp}
                setOpenHelp={setOpenHelp}
              />
            ))}
          </div>

          <div className="rounded-2xl border border-gray-200/80 bg-white p-5 shadow-sm">
            <div className="mb-2 flex items-center justify-between">
              <div>
                <h3 className="text-sm font-semibold text-gray-900">
                  Core performance metrics
                </h3>

                <p className="mt-1 text-xs text-gray-500">
                  {strategy === "mobile" ? "Mobile" : "Desktop"}{" "}
                  Lighthouse measurements
                </p>
              </div>

              <Gauge size={19} className="text-gray-400" />
            </div>

            <div className="mt-3">
              {METRIC_CONFIG.map((item) => (
                <MetricRow
                  key={item.key}
                  item={item}
                  metric={currentResult.metrics?.[item.key]}
                  openHelp={openHelp}
                  setOpenHelp={setOpenHelp}
                />
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-gray-200/80 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-semibold text-gray-900">
                  Improvement opportunities
                </h3>

                <p className="mt-1 text-xs text-gray-500">
                  Recommended performance improvements
                </p>
              </div>

              <span className="rounded-lg bg-gray-100 px-2.5 py-1 text-xs font-medium text-gray-600">
                {currentResult.opportunities?.length || 0} issues
              </span>
            </div>

            {!currentResult.opportunities?.length ? (
              <div className="mt-5 flex items-center gap-2 rounded-xl bg-green-50 p-4 text-xs text-green-700">
                <CheckCircle2 size={17} />
                No scored performance opportunities found.
              </div>
            ) : (
              <div className="mt-4 space-y-3">
                {(expanded
                  ? currentResult.opportunities
                  : currentResult.opportunities.slice(0, 4)
                ).map((item) => (
                  <div
                    key={item.id}
                    className="rounded-xl border border-gray-100 bg-gray-50/70 p-3"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-gray-800">
                          {item.title || item.id}
                        </p>

                        {item.description && (
                          <p className="mt-1 text-xs leading-5 text-gray-500">
                            {item.description.replace(
                              /\[([^\]]+)\]\(([^)]+)\)/g,
                              "$1"
                            )}
                          </p>
                        )}
                      </div>

                      <div className="shrink-0 text-right">
                        {item.display_value && (
                          <span className="text-xs font-semibold text-amber-600">
                            {item.display_value}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                ))}

                
{currentResult.opportunities.length > 4 && (
  <button
    type="button"
    onClick={() => setExpanded(!expanded)}
    className="flex w-full items-center justify-center gap-2 rounded-xl py-2 text-xs font-medium text-gray-600 transition hover:bg-gray-50"
  >
    {expanded ? (
      <>
        Show less
        <ChevronUp size={14} />
      </>
    ) : (
      <>
        Show all opportunities
        <ChevronDown size={14} />
      </>
    )}
  </button>
)}
</div>
)}
</div>

<div className="flex flex-wrap items-center justify-between gap-2 text-xs text-gray-400">
  <span className="flex items-center gap-1.5">
    <Clock size={13} />
    {currentResult.cached ? "Cached result" : "Fresh scan"}
  </span>

  <span>
    {currentResult.fetched_at
      ? new Date(currentResult.fetched_at).toLocaleString("en-IN")
      : ""}
  </span>
</div>
</>
)}
</section>
);
}
      