
"use client";

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Folder,
  Activity,
  Server,
  Database,
  LoaderCircle,
  ArrowUpRight,
  Terminal,
  Copy,
  Check,
  Code2,
  ShieldCheck,
  RefreshCw,
  Wifi,
  WifiOff,
  Clock,
} from "lucide-react";

import { useAuth } from "@/lib/auth-context";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL;
const REFRESH_INTERVAL = 15000;
const CONNECTION_TIMEOUT = 120000;

function CodePanel({ title, code }) {
  const [copied, setCopied] = useState(false);

  async function copyCode() {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  }

  return (
    <div className="min-w-0 max-w-full overflow-hidden rounded-xl border border-gray-200 bg-[#111318]">
      <div className="flex items-center justify-between border-b border-white/10 px-4 py-3">
        <span className="text-xs font-medium text-gray-300">
          {title}
        </span>

        <button
          type="button"
          onClick={copyCode}
          className="flex shrink-0 items-center gap-2 rounded-lg px-2 py-1.5 text-xs text-gray-300 transition hover:bg-white/10 hover:text-white"
        >
          {copied ? <Check size={14} /> : <Copy size={14} />}
          {copied ? "Copied" : "Copy"}
        </button>
      </div>

      <pre className="max-w-full overflow-x-auto whitespace-pre-wrap break-words p-4 text-[13px] leading-7 text-gray-200 sm:whitespace-pre sm:break-normal">
        <code>{code}</code>
      </pre>
    </div>
  );
}

function getConnectionStatus(lastUsedAt, isActive) {
  if (!isActive) {
    return "inactive";
  }

  if (!lastUsedAt) {
    return "waiting";
  }

  const timestamp = new Date(lastUsedAt).getTime();

  if (Number.isNaN(timestamp)) {
    return "waiting";
  }

  const age = Date.now() - timestamp;

  if (age >= 0 && age <= CONNECTION_TIMEOUT) {
    return "connected";
  }

  return "inactive";
}

function ConnectionStatus({ project, refreshing, onRefresh, refreshError }) {
  const status = getConnectionStatus(
    project.last_used_at,
    project.is_active
  );

  const statusConfig = {
    connected: {
      title: "Connected",
      description:
        "Your application has successfully communicated with InfraIntelligence recently.",
      icon: Wifi,
      color: "text-emerald-700",
      dot: "bg-emerald-500",
      background: "bg-emerald-50",
      border: "border-emerald-200",
    },
    waiting: {
      title: "Waiting for data",
      description:
        "Your project is ready. Start your Python application to send its first telemetry batch.",
      icon: Clock,
      color: "text-amber-700",
      dot: "bg-amber-500",
      background: "bg-amber-50",
      border: "border-amber-200",
    },
    inactive: {
      title: "Inactive",
      description:
        "No successful SDK contact has been recorded in the last two minutes. Check that your application is running.",
      icon: WifiOff,
      color: "text-gray-700",
      dot: "bg-gray-400",
      background: "bg-gray-50",
      border: "border-gray-200",
    },
  };

  const config = statusConfig[status];
  const StatusIcon = config.icon;

  const lastContact = project.last_used_at
    ? new Date(project.last_used_at)
    : null;

  const validLastContact =
    lastContact && !Number.isNaN(lastContact.getTime());

  return (
    <div className="rounded-xl border border-gray-200 bg-[#fafafa] p-5">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
        <div className="flex min-w-0 items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white">
            <Activity size={19} className="text-gray-600" />
          </div>

          <div className="min-w-0">
            <h4 className="font-semibold">
              SDK connection
            </h4>
            <p className="mt-1 text-xs text-gray-500">
              Automatic telemetry verification
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onRefresh}
          disabled={refreshing}
          className="flex w-fit items-center gap-2 rounded-lg border border-gray-200 bg-white px-3 py-2 text-xs font-medium text-gray-600 transition hover:bg-gray-50 disabled:opacity-50"
        >
          <RefreshCw
            size={14}
            className={refreshing ? "animate-spin" : ""}
          />
          Refresh
        </button>
      </div>

      <div className={`mt-5 rounded-xl border ${config.border} ${config.background} p-4`}>
        <div className="flex items-center gap-2">
          <span className={`h-2.5 w-2.5 rounded-full ${config.dot}`} />

          <span className={`text-sm font-semibold ${config.color}`}>
            {config.title}
          </span>

          <StatusIcon
            size={16}
            className={`ml-auto ${config.color}`}
          />
        </div>

        <p className="mt-2 text-sm leading-6 text-gray-600">
          {config.description}
        </p>
      </div>

      <div className="mt-4 border-t border-gray-200 pt-4">
        <p className="text-xs text-gray-400">
          Last successful SDK contact
        </p>

        <p className="mt-1 text-sm font-medium text-gray-700">
          {validLastContact
            ? lastContact.toLocaleString()
            : "No telemetry received yet"}
        </p>
      </div>

      {refreshError && (
        <p className="mt-3 text-xs text-amber-700">
          Could not refresh connection information. Showing the last available result.
        </p>
      )}

      <p className="mt-3 text-xs text-gray-400">
        Automatically checks for updates every 15 seconds.
      </p>
    </div>
  );
}

export default function ProjectsPage() {
  const { user, loading: authLoading } = useAuth();

  const [project, setProject] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [refreshError, setRefreshError] = useState(false);

  const loadProject = useCallback(async (manual = false) => {
    if (authLoading || !user) return;

    if (!API_BASE_URL) {
      setError("Backend API URL is not configured.");
      setLoading(false);
      return;
    }

    if (manual) {
      setRefreshing(true);
    }

    try {
      const token = await user.getIdToken();

      const response = await fetch(
        `${API_BASE_URL}/api/v1/projects/`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
          cache: "no-store",
        }
      );

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(
          data.detail || "Could not load project information."
        );
      }

      setProject(data.project || null);
      setError("");
      setRefreshError(false);
    } catch (err) {
      if (!project) {
        setError(
          err.message || "Could not connect to the backend."
        );
      } else {
        setRefreshError(true);
      }
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [user, authLoading, project]);

  useEffect(() => {
    if (authLoading) return;

    if (!user) {
      setLoading(false);
      return;
    }

    loadProject();

    const interval = setInterval(() => {
      loadProject();
    }, REFRESH_INTERVAL);

    return () => clearInterval(interval);
  }, [user, authLoading, loadProject]);

  if (authLoading || loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#f7f8fa]">
        <div className="flex items-center gap-3 text-sm text-gray-500">
          <LoaderCircle size={19} className="animate-spin" />
          Loading project overview...
        </div>
      </main>
    );
  }

  const installCommand = "pip install infraintelligence";

  const environmentCommand =
    'export INFRAINTELLIGENCE_API_KEY="your_project_api_key"';

  const pythonCode = `from infraintelligence import InfraIntelligence

# Reads your API key from the environment
infra = InfraIntelligence()

# The SDK starts automatically when enabled`;

  return (
    <main className="min-h-screen bg-[#f7f8fa] text-[#17191f]">
      <header className="sticky top-0 z-30 flex h-[68px] items-center justify-between border-b border-gray-200/80 bg-white/90 px-5 backdrop-blur-xl md:px-8">
        <div className="flex items-center gap-3">
          <Link
            href="/"
            className="rounded-xl p-2 transition hover:bg-gray-100"
            aria-label="Back to home"
          >
            <ArrowLeft size={20} />
          </Link>

          <div>
            <h1 className="text-lg font-semibold tracking-tight">
              Project overview
            </h1>
            <p className="text-xs text-gray-500">
              InfraIntelligence workspace
            </p>
          </div>
        </div>

        <Link
          href="/"
          className="hidden items-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm font-medium transition hover:bg-gray-50 sm:flex"
        >
          Workspace
          <ArrowUpRight size={15} />
        </Link>
      </header>

      <section className="mx-auto max-w-6xl px-5 py-8 md:px-8 md:py-12">
        {error ? (
          <div className="rounded-2xl border border-red-200 bg-white p-6">
            <p className="font-semibold text-red-700">
              Could not load project
            </p>
            <p className="mt-2 text-sm text-gray-600">
              {error}
            </p>

            <button
              type="button"
              onClick={() => loadProject(true)}
              className="mt-4 rounded-xl bg-[#17191f] px-4 py-2 text-sm text-white"
            >
              Try again
            </button>
          </div>
        ) : !project ? (
          <div className="rounded-2xl border border-gray-200 bg-white p-8 text-center">
            <Folder size={30} className="mx-auto text-gray-400" />

            <h2 className="mt-4 text-lg font-semibold">
              No project found
            </h2>

            <p className="mt-2 text-sm text-gray-500">
              Create a project from your workspace to get started.
            </p>

            <Link
              href="/"
              className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#17191f] px-5 py-3 text-sm font-medium text-white transition hover:bg-black"
            >
              Go to workspace
              <ArrowUpRight size={16} />
            </Link>
          </div>
        ) : (
          <>
            {/* Project heading */}
            <div className="mb-8">
              <p className="mb-2 text-sm text-gray-500">
                Your project
              </p>

              <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
                <div className="flex items-center gap-4">
                  <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-gray-200 bg-white shadow-sm">
                    <Folder size={25} className="text-gray-700" />
                  </div>

                  <div>
                    <h2 className="text-2xl font-semibold tracking-tight md:text-3xl">
                      {project.name}
                    </h2>

                    <div className="mt-2 flex items-center gap-2">
                      <span
                        className={`h-2 w-2 rounded-full ${
                          project.is_active
                            ? "bg-emerald-500"
                            : "bg-gray-400"
                        }`}
                      />

                      <span className="text-sm text-gray-500">
                        {project.is_active ? "Active" : "Inactive"}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="rounded-xl border border-gray-200 bg-white px-4 py-3">
                  <p className="text-xs text-gray-400">
                    Project ID
                  </p>
                  <p className="mt-1 text-sm font-medium break-all">
                    {project.id}
                  </p>
                </div>
              </div>
            </div>

            {/* Monitoring categories */}
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <div className="rounded-2xl border border-gray-200 bg-white p-5">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                  <Activity size={20} />
                </div>

                <h3 className="mt-4 font-semibold">API activity</h3>

                <p className="mt-2 text-sm leading-6 text-gray-500">
                  View request activity, response times and application errors.
                </p>
              </div>

              <div className="rounded-2xl border border-gray-200 bg-white p-5">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-violet-50 text-violet-600">
                  <Server size={20} />
                </div>

                <h3 className="mt-4 font-semibold">Infrastructure</h3>

                <p className="mt-2 text-sm leading-6 text-gray-500">
                  Monitor CPU, memory, disk and network metrics.
                </p>
              </div>

              <div className="rounded-2xl border border-gray-200 bg-white p-5 sm:col-span-2 lg:col-span-1">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
                  <Database size={20} />
                </div>

                <h3 className="mt-4 font-semibold">
                  Database activity
                </h3>

                <p className="mt-2 text-sm leading-6 text-gray-500">
                  Explore database operations, durations and failures.
                </p>
              </div>
            </div>

            {/* SDK connection */}
            <div className="mt-8 overflow-hidden rounded-2xl border border-gray-200 bg-white">
              <div className="border-b border-gray-100 p-6 md:p-8">
                <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                  <div className="flex items-center gap-3">
                    <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gray-100">
                      <Terminal size={21} className="text-gray-700" />
                    </div>

                    <div>
                      <h3 className="text-lg font-semibold">
                        Connect your application
                      </h3>
                      <p className="mt-1 text-sm text-gray-500">
                        Install the SDK and start monitoring your Python application.
                      </p>
                    </div>
                  </div>

                  <span className="flex w-fit items-center gap-2 rounded-full border border-gray-200 bg-gray-50 px-3 py-1.5 text-xs font-medium text-gray-600">
                    <Code2 size={14} />
                    Python
                  </span>
                </div>
              </div>

              <div className="space-y-7 p-6 md:p-8">
                {/* Step 1 */}
                <div>
                  <div className="mb-3 flex items-center gap-3">
                    <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#17191f] text-xs font-semibold text-white">
                      1
                    </span>

                    <h4 className="font-semibold">
                      Install the SDK
                    </h4>
                  </div>

                  <p className="mb-3 text-sm text-gray-500">
                    Install the InfraIntelligence Python package.
                  </p>

                  <CodePanel
                    title="Terminal"
                    code={installCommand}
                  />
                </div>

                {/* Step 2 */}
                <div>
                  <div className="mb-3 flex items-center gap-3">
                    <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#17191f] text-xs font-semibold text-white">
                      2
                    </span>

                    <h4 className="font-semibold">
                      Configure your API key
                    </h4>
                  </div>

                  <p className="mb-3 text-sm leading-6 text-gray-500">
                    Set your project API key as an environment variable
                    on the machine running your Python application.
                  </p>

                  <CodePanel
                    title="Linux / macOS terminal"
                    code={environmentCommand}
                  />

                  <div className="mt-3 rounded-xl border border-amber-200 bg-amber-50 p-3">
                    <div className="flex items-start gap-2">
                      <ShieldCheck
                        size={17}
                        className="mt-0.5 shrink-0 text-amber-700"
                      />

                      <p className="text-xs leading-5 text-amber-800">
                        Replace the placeholder with your saved project
                        API key. Keep it private. Never commit it to
                        GitHub or expose it in frontend code. For
                        deployment, configure this variable in your
                        hosting provider's environment settings.
                      </p>
                    </div>
                  </div>
                </div>

                {/* Step 3 */}
                <div>
                  <div className="mb-3 flex items-center gap-3">
                    <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#17191f] text-xs font-semibold text-white">
                      3
                    </span>

                    <h4 className="font-semibold">
                      Initialize InfraIntelligence
                    </h4>
                  </div>

                  <p className="mb-3 text-sm text-gray-500">
                    Add this to your Python application's startup code.
                  </p>

                  <CodePanel
                    title="Python"
                    code={pythonCode}
                  />

                  <p className="mt-3 text-xs leading-5 text-gray-400">
                    The SDK reads the environment variable automatically
                    and starts when enabled.
                  </p>
                </div>

                {/* Step 4 */}
                <ConnectionStatus
                  project={project}
                  refreshing={refreshing}
                  onRefresh={() => loadProject(true)}
                  refreshError={refreshError}
                />
              </div>
            </div>
          </>
        )}
      </section>
    </main>
  );
}