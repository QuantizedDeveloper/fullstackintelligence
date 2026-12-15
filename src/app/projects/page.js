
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
  KeyRound,
  AlertTriangle,
  RotateCw,
  X,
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

function ConnectionStatus({
  project,
  refreshing,
  onRefresh,
  refreshError,
}) {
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

      <div
        className={`mt-5 rounded-xl border ${config.border} ${config.background} p-4`}
      >
        <div className="flex items-center gap-2">
          <span
            className={`h-2.5 w-2.5 rounded-full ${config.dot}`}
          />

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

  const [confirmRotation, setConfirmRotation] = useState(false);
  const [rotating, setRotating] = useState(false);
  const [rotationError, setRotationError] = useState("");
  const [newApiKey, setNewApiKey] = useState("");
  const [keyCopied, setKeyCopied] = useState(false);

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

  async function rotateApiKey() {
    if (!user || !API_BASE_URL || rotating) return;

    setRotating(true);
    setRotationError("");

    try {
      const token = await user.getIdToken();

      const response = await fetch(
        `${API_BASE_URL}/api/v1/projects/rotate-key`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(
          data.detail || "Could not regenerate your API key."
        );
      }

      const generatedKey = data.project?.api_key;

      if (!generatedKey) {
        throw new Error(
          "The server did not return the new API key. Please contact support before retrying."
        );
      }

      setNewApiKey(generatedKey);
      setKeyCopied(false);
      setConfirmRotation(false);

      setProject((previous) =>
        previous
          ? {
              ...previous,
              api_key_prefix: data.project.api_key_prefix,
            }
          : previous
      );
    } catch (err) {
      setRotationError(
        err.message || "Something went wrong while regenerating the key."
      );
    } finally {
      setRotating(false);
    }
  }

  async function copyNewApiKey() {
    try {
      await navigator.clipboard.writeText(newApiKey);
      setKeyCopied(true);
      setTimeout(() => setKeyCopied(false), 2000);
    } catch {
      setRotationError(
        "Clipboard access failed. Please copy the key manually."
      );
    }
  }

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
  'export FULLSTACKINTELLIGENCE_API_KEY="your_project_api_key"';

const pythonCode = `from fullstackintelligence import FullstackIntelligence

# Reads FULLSTACKINTELLIGENCE_API_KEY from your environment
client = FullstackIntelligence()

# Monitoring starts automatically when enabled
# Track custom business events:
client.track("signup", {"plan": "pro"})`;

  return (
    <main className="min-h-screen bg-[#f7f8fa] px-4 py-6 text-[#17191f] sm:px-6 lg:px-8">
      <div className="mx-auto max-w-5xl">

        {/* Header */}
        <header className="mb-8">
          <Link
            href="/"
            className="mb-5 inline-flex items-center gap-2 text-sm text-gray-500 transition hover:text-gray-900"
          >
            <ArrowLeft size={16} />
            Back to dashboard
          </Link>

          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div>
              <div className="flex items-center gap-2 text-sm text-gray-400">
                <Folder size={15} />
                Project settings
              </div>

              <h1 className="mt-2 text-2xl font-semibold tracking-tight sm:text-3xl">
                Project overview
              </h1>

              <p className="mt-2 text-sm text-gray-500">
                Manage your project, API key and SDK connection.
              </p>
            </div>

            <div className="flex h-11 w-11 items-center justify-center rounded-2xl border border-gray-200 bg-white">
              <Code2 size={21} className="text-gray-700" />
            </div>
          </div>
        </header>

        {/* Error */}
        {error && (
          <div className="mb-5 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            {error}
          </div>
        )}

        {!project ? (
          <div className="rounded-2xl border border-gray-200 bg-white p-8 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-gray-100">
              <Folder size={22} className="text-gray-600" />
            </div>

            <h2 className="mt-4 text-lg font-semibold">
              No project found
            </h2>

            <p className="mt-2 text-sm text-gray-500">
              Create a project from your dashboard to start monitoring your application.
            </p>

            <Link
              href="/home"
              className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#17191f] px-5 py-3 text-sm font-medium text-white transition hover:bg-black"
            >
              Go to dashboard
              <ArrowUpRight size={16} />
            </Link>
          </div>
        ) : (
          <>
            {/* Project information */}
            <section className="mb-5 rounded-2xl border border-gray-200 bg-white p-5 sm:p-6">
              <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
                <div className="flex min-w-0 items-center gap-3">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-gray-100">
                    <Folder size={22} className="text-gray-700" />
                  </div>

                  <div className="min-w-0">
                    <h2 className="truncate text-lg font-semibold">
                      {project.name}
                    </h2>

                    <p className="mt-1 text-xs text-gray-400">
                      Your InfraIntelligence project
                    </p>
                  </div>
                </div>

                <span className={`w-fit rounded-full px-3 py-1.5 text-xs font-medium ${
                  project.is_active
                    ? "bg-emerald-50 text-emerald-700"
                    : "bg-gray-100 text-gray-600"
                }`}>
                  {project.is_active ? "Active project" : "Inactive"}
                </span>
              </div>

              <div className="mt-6 grid gap-4 border-t border-gray-100 pt-5 sm:grid-cols-2">
                <div>
                  <p className="text-xs text-gray-400">
                    Project ID
                  </p>
                  <p className="mt-1 break-all text-sm font-medium text-gray-700">
                    {project.id}
                  </p>
                </div>

                <div>
                  <p className="text-xs text-gray-400">
                    Created
                  </p>
                  <p className="mt-1 text-sm font-medium text-gray-700">
                    {project.created_at
                      ? new Date(project.created_at).toLocaleDateString()
                      : "Not available"}
                  </p>
                </div>
              </div>
            </section>

            {/* API key management */}
            <section className="mb-5 rounded-2xl border border-gray-200 bg-white p-5 sm:p-6">
              <div className="flex items-start gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gray-100">
                  <KeyRound size={19} className="text-gray-700" />
                </div>

                <div className="min-w-0 flex-1">
                  <h3 className="font-semibold">
                    API key management
                  </h3>
                  <p className="mt-1 text-sm leading-6 text-gray-500">
                    Your API key securely connects your application to InfraIntelligence.
                  </p>
                </div>
              </div>

              <div className="mt-5 rounded-xl border border-gray-200 bg-[#fafafa] p-4">
                <p className="text-xs font-medium text-gray-400">
                  Current API key
                </p>

                <div className="mt-2 flex flex-wrap items-center justify-between gap-3">
                  <code className="break-all text-sm font-medium text-gray-700">
                    {project.api_key_prefix || "ii_live_"}••••••••••••••••
                  </code>

                  <span className="flex items-center gap-1.5 text-xs text-emerald-700">
                    <ShieldCheck size={14} />
                    Protected
                  </span>
                </div>
              </div>

              <div className="mt-4 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                <p className="text-xs leading-5 text-gray-400">
                  Regenerating your key immediately invalidates the previous key.
                </p>

                {!confirmRotation && (
                  <button
                    type="button"
                    onClick={() => {
                      setRotationError("");
                      setConfirmRotation(true);
                    }}
                    disabled={!project.is_active || rotating}
                    className="flex shrink-0 items-center justify-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm font-medium text-gray-700 transition hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <RotateCw size={15} />
                    Regenerate key
                  </button>
                )}
              </div>

              {confirmRotation && (
                <div className="mt-5 rounded-xl border border-amber-200 bg-amber-50 p-4">
                  <div className="flex items-start gap-3">
                    <AlertTriangle
                      size={20}
                      className="mt-0.5 shrink-0 text-amber-700"
                    />

                    <div className="min-w-0 flex-1">
                      <h4 className="text-sm font-semibold text-amber-900">
                        Regenerate API key?
                      </h4>

                      <p className="mt-1 text-xs leading-5 text-amber-800">
                        Your current API key will stop working immediately. You will need to update the key in your application.
                      </p>

                      <div className="mt-4 flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={rotateApiKey}
                          disabled={rotating}
                          className="flex items-center gap-2 rounded-lg bg-amber-700 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-amber-800 disabled:opacity-50"
                        >
                          {rotating ? (
                            <LoaderCircle size={15} className="animate-spin" />
                          ) : (
                            <RotateCw size={15} />
                          )}
                          {rotating ? "Regenerating..." : "Confirm regeneration"}
                        </button>

                        <button
                          type="button"
                          onClick={() => setConfirmRotation(false)}
                          disabled={rotating}
                          className="rounded-lg border border-amber-200 bg-white px-4 py-2.5 text-sm font-medium text-gray-700 transition hover:bg-amber-50 disabled:opacity-50"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {rotationError && (
                <p className="mt-3 rounded-lg bg-red-50 p-3 text-xs text-red-700">
                  {rotationError}
                </p>
              )}

              {newApiKey && (
                <div className="mt-5 rounded-xl border border-emerald-200 bg-emerald-50 p-4">
                  <div className="flex items-start gap-3">
                    <Check
                      size={20}
                      className="mt-0.5 shrink-0 text-emerald-700"
                    />

                    <div className="min-w-0 flex-1">
                      <h4 className="text-sm font-semibold text-emerald-900">
                        New API key generated
                      </h4>

                      <p className="mt-1 text-xs text-emerald-800">
                        Copy and save this key now. It will not be shown again.
                      </p>

                      <div className="mt-3 flex items-center gap-2">
                        <code className="min-w-0 flex-1 break-all rounded-lg bg-white p-3 text-xs text-gray-800">
                          {newApiKey}
                        </code>

                        <button
                          type="button"
                          onClick={copyNewApiKey}
                          className="flex shrink-0 items-center gap-2 rounded-lg bg-emerald-700 px-3 py-2 text-sm font-medium text-white transition hover:bg-emerald-800"
                        >
                          {keyCopied ? (
                            <Check size={16} />
                          ) : (
                            <Copy size={16} />
                          )}
                          {keyCopied ? "Copied" : "Copy"}
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </section>

            {/* Monitoring categories */}
            <section className="mb-5 rounded-2xl border border-gray-200 bg-white p-5 sm:p-6">
              <h3 className="font-semibold">
                Monitoring capabilities
              </h3>

              <p className="mt-1 text-sm text-gray-500">
                Your SDK collects application and infrastructure telemetry.
              </p>

              <div className="mt-5 grid gap-3 sm:grid-cols-2">
                <div className="rounded-xl border border-gray-200 p-4">
                  <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-50">
                    <Activity size={18} className="text-blue-700" />
                  </div>
                  <h4 className="mt-3 text-sm font-semibold">
                    API monitoring
                  </h4>
                  <p className="mt-1 text-xs leading-5 text-gray-500">
                    Request activity, response times and failures.
                  </p>
                </div>

                <div className="rounded-xl border border-gray-200 p-4">
                  <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-violet-50">
                    <Server size={18} className="text-violet-700" />
                  </div>
                  <h4 className="mt-3 text-sm font-semibold">
                    Infrastructure health
                  </h4>
                  <p className="mt-1 text-xs leading-5 text-gray-500">
                    CPU, memory, disk and network metrics.
                  </p>
                </div>

                <div className="rounded-xl border border-gray-200 p-4">
                  <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-amber-50">
                    <Database size={18} className="text-amber-700" />
                  </div>
                  <h4 className="mt-3 text-sm font-semibold">
                    Database monitoring
                  </h4>
                  <p className="mt-1 text-xs leading-5 text-gray-500">
                    Database operations, durations and failures.
                  </p>
                </div>

                <div className="rounded-xl border border-gray-200 p-4">
                  <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-red-50">
                    <AlertTriangle size={18} className="text-red-700" />
                  </div>
                  <h4 className="mt-3 text-sm font-semibold">
                    Application errors
                  </h4>
                  <p className="mt-1 text-xs leading-5 text-gray-500">
                    Captured application exceptions and error events.
                  </p>
                </div>
              </div>
            </section>

            {/* SDK setup */}
            <section className="mb-5 rounded-2xl border border-gray-200 bg-white p-5 sm:p-6">
              <div className="flex items-start gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gray-100">
                  <Terminal size={19} className="text-gray-700" />
                </div>

                <div>
                  <h3 className="font-semibold">
                    Connect your application
                  </h3>
                  <p className="mt-1 text-sm text-gray-500">
                    Follow these steps to install and start the Python SDK.
                  </p>
                </div>
              </div>

              <div className="mt-6 space-y-6">
                <div>
                  <div className="mb-3 flex items-center gap-3">
                    <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-gray-100 text-xs font-semibold">
                      1
                    </span>
                    <h4 className="text-sm font-semibold">
                      Install the SDK
                    </h4>
                  </div>

                  <CodePanel
                    title="Terminal"
                    code={installCommand}
                  />
                </div>

                <div>
                  <div className="mb-3 flex items-center gap-3">
                    <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-gray-100 text-xs font-semibold">
                      2
                    </span>
                    <h4 className="text-sm font-semibold">
                      Configure your API key
                    </h4>
                  </div>

                  <p className="mb-3 text-xs leading-5 text-gray-500">
                    Set your project API key as an environment variable. Keep it private and never commit it to Git.
                  </p>

                  <CodePanel
                    title="Environment variable"
                    code={environmentCommand}
                  />
                </div>

                <div>
                  <div className="mb-3 flex items-center gap-3">
                    <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-gray-100 text-xs font-semibold">
                      3
                    </span>
                    <h4 className="text-sm font-semibold">
                      Initialize InfraIntelligence
                    </h4>
                  </div>

                  <CodePanel
                    title="Python"
                    code={pythonCode}
                  />
                </div>
              </div>
            </section>

            {/* SDK connection status */}
            <ConnectionStatus
              project={project}
              refreshing={refreshing}
              onRefresh={() => loadProject(true)}
              refreshError={refreshError}
            />

            <div className="mt-5 flex items-center justify-between gap-3">
              <p className="text-xs text-gray-400">
                Project information refreshes automatically.
              </p>

              <button
                type="button"
                onClick={() => loadProject(true)}
                disabled={refreshing}
                className="flex shrink-0 items-center gap-2 text-xs font-medium text-gray-600 transition hover:text-gray-900 disabled:opacity-50"
              >
                <RefreshCw
                  size={13}
                  className={refreshing ? "animate-spin" : ""}
                />
                Refresh project
              </button>
            </div>
          </>
        )}
      </div>
    </main>
  );
}
              