
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Activity,
  AlertTriangle,
  Database,
  RefreshCw,
  Server,
  Clock3,
  CircleAlert,
  TrendingUp,
} from "lucide-react";

import { useAuth } from "@/lib/auth-context";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL;
const TIMEZONE = "Asia/Kolkata";

const RANGES = [
  { label: "1H", value: "1h", hours: 1 },
  { label: "6H", value: "6h", hours: 6 },
  { label: "24H", value: "24h", hours: 24 },
  { label: "7D", value: "7d", hours: 24 * 7 },
  { label: "30D", value: "30d", hours: 24 * 30 },
];

const QUERY_CONFIG = [
  {
    key: "infrastructure",
    title: "Infrastructure health",
    description: "Server resource usage",
    icon: Server,
    eventType: "infrastructure_metrics",
    aggregations: [
      { field_path: "data.cpu_percent", operation: "avg" },
      { field_path: "data.memory.percent", operation: "avg" },
      { field_path: "data.disk.percent", operation: "avg" },
      { field_path: "data.network.bytes_sent", operation: "sum" },
      { field_path: "data.network.bytes_received", operation: "sum" },
    ],
    groupBy: [],
  },
  {
    key: "api",
    title: "API activity",
    description: "Requests and response times",
    icon: Activity,
    eventType: "api_request",
    aggregations: [
      { field_path: "data.duration_ms", operation: "avg" },
      { field_path: "data.status_code", operation: "count" },
    ],
    groupBy: ["data.method", "data.status_code"],
  },
  {
    key: "database",
    title: "Database operations",
    description: "Database activity and results",
    icon: Database,
    eventType: "database_operation",
    aggregations: [
      { field_path: "data.duration_ms", operation: "avg" },
    ],
    groupBy: [
      "data.operation",
      "data.database_type",
      "data.success",
    ],
  },
  {
    key: "errors",
    title: "Application errors",
    description: "Reported application errors",
    icon: AlertTriangle,
    eventType: "application_error",
    aggregations: [],
    groupBy: ["data.error_type", "data.exception_type"],
  },
    {
    key: "business",
    title: "Business activity",
    description: "Signups, payments, orders and custom events",
    icon: TrendingUp,
    eventType: "business_event",
    aggregations: [],
    groupBy: [
      "data.event_name",
      "data.properties.plan",
      "data.properties.source",
    ],
  },
];

const DISPLAY_CONFIG = [
  ...QUERY_CONFIG.filter((config) => config.key === "business"),
  ...QUERY_CONFIG.filter((config) => config.key !== "business"),
];

const COLORS = {
  blue: "#3b82f6",
  green: "#16a34a",
  purple: "#9333ea",
  red: "#ef4444",
};

function getNestedValue(object, path) {
  return path.split(".").reduce(
    (value, key) => value?.[key],
    object
  );
}

function getAggregation(data, field, operation) {
  return data?.aggregations?.[`${field}:${operation}`]?.value ?? null;
}

function formatNumber(value, digits = 1) {
  if (
    value === null ||
    value === undefined ||
    !Number.isFinite(Number(value))
  ) {
    return "—";
  }

  return Number(value).toLocaleString("en-IN", {
    maximumFractionDigits: digits,
  });
}

function formatBytes(value) {
  if (
    value === null ||
    value === undefined ||
    !Number.isFinite(Number(value))
  ) {
    return "—";
  }

  const bytes = Number(value);

  if (bytes < 1024) return `${formatNumber(bytes, 0)} B`;
  if (bytes < 1024 ** 2) return `${formatNumber(bytes / 1024)} KB`;
  if (bytes < 1024 ** 3) {
    return `${formatNumber(bytes / 1024 ** 2)} MB`;
  }

  return `${formatNumber(bytes / 1024 ** 3)} GB`;
}

function Metric({ label, value, suffix = "" }) {
  return (
    <div className="rounded-xl border border-gray-100 bg-gray-50/80 p-3">
      <p className="text-xs font-medium text-gray-500">{label}</p>
      <p className="mt-2 text-xl font-semibold tracking-tight text-gray-900">
        {value}
        {suffix && value !== "—" && (
          <span className="ml-1 text-xs font-medium text-gray-500">
            {suffix}
          </span>
        )}
      </p>
    </div>
  );
}

function GroupList({ title, items }) {
  if (!items || items.length === 0) return null;

  return (
    <div className="mt-4">
      <p className="mb-2 text-xs font-semibold text-gray-500">
        {title}
      </p>

      <div className="space-y-2">
        {items.slice(0, 4).map((item, index) => (
          <div
            key={`${title}-${item.value}-${index}`}
            className="flex items-center justify-between gap-3 text-sm"
          >
            <span className="min-w-0 truncate text-gray-600">
              {String(item.value)}
            </span>

            <span className="shrink-0 font-semibold tabular-nums text-gray-900">
              {formatNumber(item.count, 0)}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

function EmptyState() {
  return (
    <div className="flex min-h-28 flex-col items-center justify-center rounded-xl border border-dashed border-gray-200 bg-gray-50/60 px-4 text-center">
      <Activity size={19} className="mb-2 text-gray-400" />

      <p className="text-sm font-medium text-gray-600">
        No data yet
      </p>

      <p className="mt-1 text-xs text-gray-400">
        Graphs will appear when your SDK sends timestamped events.
      </p>
    </div>
  );
}

function buildTimeSeries(events, rangeHours, metrics) {
  const now = Date.now();
  const start = now - rangeHours * 60 * 60 * 1000;
  const bucketCount = rangeHours <= 6 ? 12 : 24;
  const bucketDuration =
    (rangeHours * 60 * 60 * 1000) / bucketCount;

  const buckets = Array.from(
    { length: bucketCount },
    (_, index) => ({
      timestamp: start + index * bucketDuration,
      values: Object.fromEntries(
        metrics.map((metric) => [
          metric.key,
          { sum: 0, count: 0 },
        ])
      ),
    })
  );

  events.forEach((event) => {
    const timestamp = new Date(event.occurred_at).getTime();

    if (!Number.isFinite(timestamp)) return;
    if (timestamp < start || timestamp > now) return;

    const index = Math.min(
      bucketCount - 1,
      Math.floor((timestamp - start) / bucketDuration)
    );

    metrics.forEach((metric) => {
      const value = metric.getValue(event);

      if (
        value === null ||
        value === undefined ||
        !Number.isFinite(Number(value))
      ) {
        return;
      }

      const bucketValue = buckets[index].values[metric.key];

      bucketValue.sum += Number(value);
      bucketValue.count += 1;
    });
  });

  return buckets.map((bucket) => ({
    timestamp: bucket.timestamp,
    values: Object.fromEntries(
      metrics.map((metric) => {
        const item = bucket.values[metric.key];

        if (metric.operation === "count") {
          return [metric.key, item.count];
        }

        return [
          metric.key,
          item.count ? item.sum / item.count : null,
        ];
      })
    ),
  }));
}

function formatChartTime(timestamp, rangeHours) {
  const date = new Date(timestamp);

  if (rangeHours <= 24) {
    return date.toLocaleTimeString("en-IN", {
      hour: "2-digit",
      minute: "2-digit",
      timeZone: TIMEZONE,
    });
  }

  return date.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    timeZone: TIMEZONE,
  });
}

function LineChart({
  events,
  rangeHours,
  metrics,
  emptyMessage = "No chart data available for this period.",
}) {
  const [hoveredIndex, setHoveredIndex] = useState(null);

  const points = useMemo(
    () => buildTimeSeries(events, rangeHours, metrics),
    [events, rangeHours, metrics]
  );

  const width = 700;
  const height = 220;
  const left = 42;
  const right = 12;
  const top = 16;
  const bottom = 35;
  const chartWidth = width - left - right;
  const chartHeight = height - top - bottom;

  const allValues = points.flatMap((point) =>
    metrics
      .map((metric) => point.values[metric.key])
      .filter((value) => value !== null && Number.isFinite(value))
  );

  const maxValue = Math.max(1, ...allValues);
  const minValue = Math.min(0, ...allValues);
  const valueRange = Math.max(1, maxValue - minValue);

  const getX = (index) =>
    left + (index / Math.max(1, points.length - 1)) * chartWidth;

  const getY = (value) =>
    top +
    chartHeight -
    ((value - minValue) / valueRange) * chartHeight;

  const chartHasData = allValues.length > 0;

  const makePath = (metric) => {
    let path = "";
    let drawing = false;

    points.forEach((point, index) => {
      const value = point.values[metric.key];

      if (value === null || !Number.isFinite(value)) {
        drawing = false;
        return;
      }

      const command = drawing ? "L" : "M";

      path += `${command} ${getX(index)} ${getY(value)} `;
      drawing = true;
    });

    return path;
  };

  const formatTooltip = (point) => {
    const date = new Date(point.timestamp);

    return date.toLocaleString("en-IN", {
      dateStyle: "medium",
      timeStyle: "short",
      timeZone: TIMEZONE,
    });
  };

  if (!chartHasData) {
    return (
      <div className="flex h-48 items-center justify-center rounded-xl bg-gray-50 text-center text-xs text-gray-400">
        {emptyMessage}
      </div>
    );
  }

  const activePoint =
    hoveredIndex !== null ? points[hoveredIndex] : null;

  return (
    <div className="mt-5">
      <div className="mb-3 flex flex-wrap items-center gap-x-4 gap-y-2">
        {metrics.map((metric) => (
          <div
            key={metric.key}
            className="flex items-center gap-2 text-xs text-gray-600"
          >
            <span
              className="h-2 w-2 rounded-full"
              style={{ backgroundColor: metric.color }}
            />
            {metric.label}
          </div>
        ))}
      </div>

      {activePoint && (
        <div className="mb-2 rounded-lg border border-gray-100 bg-gray-50 px-3 py-2">
          <p className="text-xs text-gray-500">
            {formatTooltip(activePoint)}
          </p>

          <div className="mt-1 flex flex-wrap gap-x-4 gap-y-1">
            {metrics.map((metric) => {
              const value = activePoint.values[metric.key];

              return (
                <p
                  key={metric.key}
                  className="text-xs font-semibold text-gray-800"
                >
                  {metric.label}:{" "}
                  {value === null ? "No sample" : formatNumber(value)}
                  {metric.suffix || ""}
                </p>
              );
            })}
          </div>
        </div>
      )}

      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="h-auto w-full overflow-visible"
        role="img"
        aria-label="Telemetry time series chart"
        onMouseLeave={() => setHoveredIndex(null)}
      >
        {[0, 1, 2, 3].map((line) => {
          const y = top + (chartHeight / 3) * line;

          return (
            <g key={line}>
              <line
                x1={left}
                x2={width - right}
                y1={y}
                y2={y}
                stroke="#e5e7eb"
                strokeDasharray="4 5"
              />

              <text
                x={left - 9}
                y={y + 4}
                textAnchor="end"
                fontSize="10"
                fill="#9ca3af"
              >
                {formatNumber(
                  maxValue - (maxValue / 3) * line,
                  0
                )}
              </text>
            </g>
          );
        })}

        {metrics.map((metric) => (
          <path
            key={metric.key}
            d={makePath(metric)}
            fill="none"
            stroke={metric.color}
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        ))}

        {metrics.map((metric) =>
          points.map((point, index) => {
            const value = point.values[metric.key];

            if (value === null || !Number.isFinite(value)) {
              return null;
            }

            return (
              <circle
                key={`${metric.key}-${index}`}
                cx={getX(index)}
                cy={getY(value)}
                r={hoveredIndex === index ? 5 : 2.5}
                fill={metric.color}
                stroke="white"
                strokeWidth="1.5"
                onMouseEnter={() => setHoveredIndex(index)}
              />
            );
          })
        )}

        {points.map((point, index) => {
          if (index % Math.ceil(points.length / 5) !== 0) {
            return null;
          }

          return (
            <text
              key={index}
              x={getX(index)}
              y={height - 8}
              textAnchor="middle"
              fontSize="10"
              fill="#9ca3af"
            >
              {formatChartTime(point.timestamp, rangeHours)}
            </text>
          );
        })}

        {points.map((point, index) => (
          <rect
            key={`hit-${index}`}
            x={getX(index) - chartWidth / points.length / 2}
            y={top}
            width={chartWidth / points.length}
            height={chartHeight}
            fill="transparent"
            onMouseEnter={() => setHoveredIndex(index)}
          />
        ))}
      </svg>
    </div>
  );
}

function SectionCard({ config, result, rangeHours }) {
  const Icon = config.icon;
  const total = result?.metadata?.total_events ?? 0;
  const hasData = total > 0;
  const groups = result?.groups || {};
  const events = result?.events || [];

  const cpu = getAggregation(result, "data.cpu_percent", "avg");
  const memory = getAggregation(result, "data.memory.percent", "avg");
  const disk = getAggregation(result, "data.disk.percent", "avg");
  const sent = getAggregation(
    result,
    "data.network.bytes_sent",
    "sum"
  );
  const received = getAggregation(
    result,
    "data.network.bytes_received",
    "sum"
  );

  const apiDuration = getAggregation(
    result,
    "data.duration_ms",
    "avg"
  );

  const databaseDuration = getAggregation(
    result,
    "data.duration_ms",
    "avg"
  );

  const chartMetrics = useMemo(() => {
    if (config.key === "infrastructure") {
      return [
        {
          key: "cpu",
          label: "CPU",
          color: COLORS.blue,
          suffix: "%",
          operation: "avg",
          getValue: (event) => getNestedValue(event.data, "cpu_percent"),
        },
        {
          key: "memory",
          label: "Memory",
          color: COLORS.green,
          suffix: "%",
          operation: "avg",
          getValue: (event) => getNestedValue(event.data, "memory.percent"),
        },
        {
          key: "disk",
          label: "Disk",
          color: COLORS.purple,
          suffix: "%",
          operation: "avg",
          getValue: (event) => getNestedValue(event.data, "disk.percent"),
        },
      ];
    }

    if (config.key === "api") {
      return [
        {
          key: "requests",
          label: "Requests",
          color: COLORS.blue,
          operation: "count",
          getValue: () => 1,
        },
        {
          key: "duration",
          label: "Avg response",
          color: COLORS.purple,
          suffix: " ms",
          operation: "avg",
          getValue: (event) => getNestedValue(event.data, "duration_ms"),
        },
      ];
    }

    if (config.key === "database") {
      return [
        {
          key: "operations",
          label: "Operations",
          color: COLORS.blue,
          operation: "count",
          getValue: () => 1,
        },
        {
          key: "duration",
          label: "Avg duration",
          color: COLORS.purple,
          suffix: " ms",
          operation: "avg",
          getValue: (event) => getNestedValue(event.data, "duration_ms"),
        },
      ];
    }
    if (config.key === "business") {
  return [
    {
      key: "events",
      label: "Business events",
      color: COLORS.blue,
      operation: "count",
      getValue: () => 1,
    },
  ];
    }
    return [
      {
        key: "errors",
        label: "Errors",
        color: COLORS.red,
        operation: "count",
        getValue: () => 1,
      },
    ];
  }, [config.key]);

  return (
    <section className={`min-w-0 rounded-2xl border border-gray-200/80 bg-white p-5 shadow-sm ${config.key === "business" ? "md:col-span-2" : ""}`}>
      <div className="mb-4 flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gray-100 text-gray-700">
            <Icon size={19} />
          </div>

          <div className="min-w-0">
            <h3 className="truncate text-sm font-semibold text-gray-900">
              {config.title}
            </h3>

            <p className="mt-1 text-xs text-gray-500">
              {config.description}
            </p>
          </div>
        </div>

        <span className="shrink-0 rounded-full bg-gray-100 px-2.5 py-1 text-xs font-medium text-gray-600">
          {formatNumber(total, 0)} events
        </span>
      </div>

      {result?.error ? (
        <div className="rounded-xl border border-red-100 bg-red-50 p-3 text-sm text-red-700">
          <div className="flex items-center gap-2 font-medium">
            <CircleAlert size={16} />
            Could not load this section
          </div>

          <p className="mt-1 text-xs">{result.error}</p>
        </div>
      ) : !hasData ? (
        <EmptyState />
      ) : (
        <>
          <LineChart
            events={events}
            rangeHours={rangeHours}
            metrics={chartMetrics}
          />

          <div className="mt-5 grid grid-cols-2 gap-3">
            {config.key === "infrastructure" && (
              <>
                <Metric
                  label="Average CPU"
                  value={formatNumber(cpu)}
                  suffix="%"
                />
                <Metric
                  label="Average memory"
                  value={formatNumber(memory)}
                  suffix="%"
                />
                <Metric
                  label="Average disk"
                  value={formatNumber(disk)}
                  suffix="%"
                />
                <Metric
                  label="Network sent"
                  value={formatBytes(sent)}
                />
                <Metric
                  label="Network received"
                  value={formatBytes(received)}
                />
              </>
            )}

            {config.key === "api" && (
              <>
                <Metric
                  label="Total requests"
                  value={formatNumber(total, 0)}
                />
                <Metric
                  label="Average response"
                  value={formatNumber(apiDuration)}
                  suffix="ms"
                />
              </>
            )}

            {config.key === "database" && (
              <>
                <Metric
                  label="Total operations"
                  value={formatNumber(total, 0)}
                />
                <Metric
                  label="Average duration"
                  value={formatNumber(databaseDuration)}
                  suffix="ms"
                />
              </>
            )}

            {config.key === "errors" && (
              <Metric
                label="Reported application errors"
                value={formatNumber(total, 0)}
              />
            )}
            {config.key === "business" && (
  <Metric
    label="Total business events"
    value={formatNumber(total, 0)}
  />
)}
          </div>

          {config.key === "api" && (
            <>
              <GroupList
                title="HTTP methods"
                items={groups["data.method"]}
              />
              <GroupList
                title="Status codes"
                items={groups["data.status_code"]}
              />
            </>
          )}

          {config.key === "database" && (
            <>
              <GroupList
                title="Operations"
                items={groups["data.operation"]}
              />
              <GroupList
                title="Database types"
                items={groups["data.database_type"]}
              />
              <GroupList
                title="Success / failure"
                items={groups["data.success"]}
              />
            </>
          )}

          {config.key === "errors" && (
  <>
    <GroupList
      title="Error types"
      items={groups["data.error_type"]}
    />

    <GroupList
      title="Exception types"
      items={groups["data.exception_type"]}
    />
  </>
)}
          {config.key === "business" && (
  <>
    <GroupList
      title="Event types"
      items={groups["data.event_name"]}
    />
    <GroupList
      title="Plans"
      items={groups["data.properties.plan"]}
    />
    <GroupList
      title="Sources"
      items={groups["data.properties.source"]}
    />
  </>
)}
          
          </>
        )}
      </section>
    );
}

export default function TelemetryDashboard() {
  const { user } = useAuth();

  const [results, setResults] = useState({});
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [lastUpdated, setLastUpdated] = useState(null);
  const [pageError, setPageError] = useState("");
  const [selectedRange, setSelectedRange] = useState("24h");

  const activeRange = RANGES.find(
    (range) => range.value === selectedRange
  ) || RANGES[2];

  const loadTelemetry = useCallback(
    async (isRefresh = false) => {
      if (!user) {
        setLoading(false);
        return;
      }

      if (!API_BASE_URL) {
        setPageError("Backend API URL is not configured.");
        setLoading(false);
        return;
      }

      if (isRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      setPageError("");

      try {
        const idToken = await user.getIdToken();
        const now = new Date();
        const start = new Date(
          now.getTime() - activeRange.hours * 60 * 60 * 1000
        );

        const timeRequest =
          selectedRange === "24h"
            ? { time_range: "last_24_hours" }
            : {
                time_range: "custom",
                start_at: start.toISOString(),
                end_at: now.toISOString(),
              };

        const requests = QUERY_CONFIG.map(async (config) => {
          const response = await fetch(
            `${API_BASE_URL}/api/v1/telemetry/query`,
            {
              method: "POST",
              headers: {
                Authorization: `Bearer ${idToken}`,
                "Content-Type": "application/json",
              },
              cache: "no-store",
              body: JSON.stringify({
                ...timeRequest,
                timezone: TIMEZONE,
                event_types: [config.eventType],
                aggregations: config.aggregations,
                group_by: config.groupBy,
                limit: 1000,
                include_events: true,
              }),
            }
          );

          const data = await response.json().catch(() => ({}));

          if (!response.ok) {
            throw new Error(
              typeof data.detail === "string"
                ? data.detail
                : "The backend could not load this telemetry data."
            );
          }

          return {
            key: config.key,
            data,
          };
        });

        const settled = await Promise.allSettled(requests);
        const nextResults = {};

        settled.forEach((item, index) => {
          const config = QUERY_CONFIG[index];

          if (item.status === "fulfilled") {
            nextResults[config.key] = item.value.data;
          } else {
            nextResults[config.key] = {
              error:
                item.reason?.message ||
                "An unexpected error occurred.",
            };
          }
        });

        setResults(nextResults);

        const failedCount = Object.values(nextResults).filter(
          (item) => item.error
        ).length;

        if (failedCount === QUERY_CONFIG.length) {
          setPageError(
            "The dashboard could not retrieve telemetry from the backend."
          );
        }

        setLastUpdated(new Date());
      } catch (error) {
        setPageError(
          error.message || "Could not connect to the backend."
        );
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [user, activeRange.hours, selectedRange]
  );

  useEffect(() => {
  const timer = setTimeout(() => {
    loadTelemetry();
  }, 0);

  return () => clearTimeout(timer);
}, [loadTelemetry]);

  const totalEvents = QUERY_CONFIG.reduce((sum, config) => {
    return sum + (results[config.key]?.metadata?.total_events || 0);
  }, 0);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold tracking-tight text-gray-900">
            Monitoring overview
          </h2>

          <p className="mt-1 text-sm text-gray-500">
            Explore your infrastructure and application activity
          </p>
        </div>

        <button
          type="button"
          onClick={() => loadTelemetry(true)}
          disabled={loading || refreshing}
          className="inline-flex items-center gap-2 rounded-xl border border-gray-200 bg-white px-3.5 py-2 text-sm font-medium text-gray-700 transition hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <RefreshCw
            size={15}
            className={refreshing ? "animate-spin" : ""}
          />
          Refresh
        </button>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-gray-200 bg-white px-4 py-3">
        <div className="flex items-center gap-2 text-sm text-gray-600">
          <Activity size={16} className="text-gray-500" />
          Total events

          <span className="font-semibold text-gray-900">
            {loading ? "Loading..." : formatNumber(totalEvents, 0)}
          </span>
        </div>

        <div className="flex items-center gap-2 text-xs text-gray-500">
          <Clock3 size={14} />

          {lastUpdated
            ? `Updated ${lastUpdated.toLocaleTimeString("en-IN")}`
            : "Waiting for data"}
        </div>
      </div>

      <div className="rounded-2xl border border-gray-200 bg-white p-4">
        <div className="mb-3 flex items-center gap-2">
          <TrendingUp size={17} className="text-gray-500" />

          <p className="text-sm font-semibold text-gray-800">
            Time period
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {RANGES.map((range) => (
            <button
              key={range.value}
              type="button"
              onClick={() => setSelectedRange(range.value)}
              disabled={loading || refreshing}
              className={`rounded-lg px-4 py-2 text-xs font-semibold transition ${
                selectedRange === range.value
                  ? "bg-[#17191f] text-white"
                  : "border border-gray-200 bg-white text-gray-600 hover:bg-gray-50"
              } disabled:cursor-not-allowed disabled:opacity-60`}
            >
              {range.label}
            </button>
          ))}
        </div>
      </div>

      {pageError && (
        <div className="flex items-start gap-2 rounded-xl border border-red-100 bg-red-50 p-3 text-sm text-red-700">
          <CircleAlert size={17} className="mt-0.5 shrink-0" />
          <p>{pageError}</p>
        </div>
      )}

      {loading ? (
        <div className="grid gap-4 md:grid-cols-2">
          {DISPLAY_CONFIG.map((config) => (
            <div
              key={config.key}
              className="animate-pulse rounded-2xl border border-gray-200 bg-white p-5"
            >
              <div className="mb-5 h-5 w-40 rounded bg-gray-100" />
              <div className="h-48 rounded-xl bg-gray-100" />
              <div className="mt-4 grid grid-cols-2 gap-3">
                <div className="h-16 rounded-xl bg-gray-100" />
                <div className="h-16 rounded-xl bg-gray-100" />
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="grid min-w-0 gap-4 md:grid-cols-2">
          {DISPLAY_CONFIG.map((config) => (
            <SectionCard
              key={config.key}
              config={config}
              result={results[config.key]}
              rangeHours={activeRange.hours}
            />
          ))}
        </div>
      )}

      <p className="text-center text-xs text-gray-400">
        Charts use timestamped events returned by your backend.
        Each query currently retrieves up to 1,000 events.
      </p>
    </div>
  );
}