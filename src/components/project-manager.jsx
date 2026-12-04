
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Plus,
  Folder,
  Copy,
  Check,
  X,
  LoaderCircle,
  ArrowUpRight,
} from "lucide-react";

import { useAuth } from "@/lib/auth-context";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL;

export default function ProjectManager() {
  const { user, loading: authLoading } = useAuth();

  const [project, setProject] = useState(null);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [projectName, setProjectName] = useState("");
  const [error, setError] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [apiKey, setApiKey] = useState("");
  const [copied, setCopied] = useState(false);

  async function loadProject() {
    if (!user) return;

    if (!API_BASE_URL) {
      setError("Backend API URL is not configured.");
      setLoading(false);
      return;
    }

    setLoading(true);
    setError("");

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
          data.detail || "Could not load your project."
        );
      }

      setProject(data.project || null);
    } catch (err) {
      setError(err.message || "Could not connect to the backend.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (authLoading) return;

    if (!user) {
      setProject(null);
      setLoading(false);
      return;
    }

    loadProject();
  }, [user, authLoading]);

  async function createProject(event) {
    event.preventDefault();

    if (!projectName.trim() || !user) return;

    setCreating(true);
    setError("");

    try {
      const token = await user.getIdToken();

      const response = await fetch(
        `${API_BASE_URL}/api/v1/projects/`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            name: projectName.trim(),
          }),
        }
      );

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        if (response.status === 409) {
          await loadProject();
        }

        throw new Error(
          data.detail || "Could not create your project."
        );
      }

      setProject(data.project);
      setApiKey(data.project.api_key);
      setProjectName("");
    } catch (err) {
      setError(err.message || "Project creation failed.");
    } finally {
      setCreating(false);
    }
  }

  async function copyApiKey() {
    try {
      await navigator.clipboard.writeText(apiKey);
      setCopied(true);
    } catch {
      setError(
        "Automatic copying failed. Select and copy the API key manually."
      );
    }
  }

  function closeModal() {
    setModalOpen(false);
    setApiKey("");
    setCopied(false);
    setError("");
  }

  if (authLoading || loading) {
    return (
      <div className="flex items-center gap-2 px-3 py-4 text-sm text-gray-400">
        <LoaderCircle size={16} className="animate-spin" />
        Loading project...
      </div>
    );
  }

  return (
    <>
      <div className="space-y-2">
        {project ? (
          <Link
            href="/projects"
            className="group flex items-center gap-3 rounded-xl border border-gray-200 bg-white p-3 transition hover:border-gray-300 hover:bg-gray-50"
          >
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gray-100">
              <Folder size={18} className="text-gray-600" />
            </div>

            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium">
                {project.name}
              </p>

              <p className="mt-0.5 text-xs text-gray-400">
                {project.is_active ? "Active project" : "Inactive"}
              </p>
            </div>

            <span
              className={`h-2 w-2 rounded-full ${
                project.is_active
                  ? "bg-emerald-500"
                  : "bg-gray-400"
              }`}
            />

            <ArrowUpRight
              size={15}
              className="text-gray-300 transition group-hover:text-gray-600"
            />
          </Link>
        ) : (
          <button
            type="button"
            onClick={() => {
              setError("");
              setModalOpen(true);
            }}
            className="flex w-full items-center justify-center gap-2 rounded-xl border border-dashed border-gray-300 px-3 py-3 text-sm text-gray-500 transition hover:border-gray-500 hover:text-gray-800"
          >
            <Plus size={16} />
            Create your first project
          </button>
        )}

        {error && !modalOpen && (
          <div className="rounded-lg bg-red-50 p-3 text-xs text-red-700">
            {error}
            <button
              type="button"
              onClick={loadProject}
              className="ml-2 font-semibold underline"
            >
              Retry
            </button>
          </div>
        )}

        {project && (
          <div className="flex items-center justify-between px-1">
            <span className="text-xs text-gray-400">
              Key prefix: {project.api_key_prefix}
            </span>
            <span className="text-xs text-gray-400">
              ID: {project.id}
            </span>
          </div>
        )}
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/40 px-5 py-6 backdrop-blur-sm">
          <div className="w-full max-w-[430px] rounded-2xl border border-gray-200 bg-white p-6 shadow-2xl">
            <div className="mb-5 flex items-center justify-between">
              <h2 className="text-lg font-semibold">
                {apiKey ? "Your project is ready" : "Create a project"}
              </h2>

              <button
                type="button"
                onClick={closeModal}
                className="rounded-lg p-2 text-gray-400 transition hover:bg-gray-100 hover:text-gray-800"
                aria-label="Close modal"
              >
                <X size={19} />
              </button>
            </div>

            {!apiKey ? (
              <form onSubmit={createProject}>
                <p className="mb-5 text-sm leading-6 text-gray-500">
                  Give your application a name. You can connect
                  your infrastructure using the API key generated
                  for this project.
                </p>

                <label className="mb-2 block text-sm font-medium">
                  Project name
                </label>

                <input
                  type="text"
                  required
                  minLength={1}
                  maxLength={255}
                  value={projectName}
                  onChange={(event) =>
                    setProjectName(event.target.value)
                  }
                  placeholder="My SaaS application"
                  className="h-11 w-full rounded-xl border border-gray-200 px-3 text-sm outline-none transition focus:border-gray-500 focus:ring-2 focus:ring-black/5"
                />

                {error && (
                  <p className="mt-3 rounded-lg bg-red-50 p-3 text-sm text-red-700">
                    {error}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={creating || !projectName.trim()}
                  className="mt-5 flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#17191f] text-sm font-medium text-white transition hover:bg-black disabled:opacity-50"
                >
                  {creating ? (
                    <>
                      <LoaderCircle size={16} className="animate-spin" />
                      Creating project...
                    </>
                  ) : (
                    <>
                      Create project
                      <ArrowUpRight size={16} />
                    </>
                  )}
                </button>
              </form>
            ) : (
              <div>
                <div className="mb-4 rounded-xl bg-emerald-50 p-3 text-sm text-emerald-800">
                  Project created successfully.
                </div>

                <p className="mb-2 text-sm font-medium">
                  Your project API key
                </p>

                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    readOnly
                    value={apiKey}
                    onFocus={(event) => event.target.select()}
                    className="h-11 min-w-0 flex-1 rounded-xl border border-gray-200 bg-gray-50 px-3 text-xs outline-none"
                  />

                  <button
                    type="button"
                    onClick={copyApiKey}
                    className="flex h-11 shrink-0 items-center justify-center gap-2 rounded-xl border border-gray-200 px-3 text-sm transition hover:bg-gray-50"
                  >
                    {copied ? <Check size={17} /> : <Copy size={17} />}
                    {copied ? "Copied" : "Copy"}
                  </button>
                </div>

                <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-3">
                  <p className="text-xs leading-5 text-amber-800">
                    Important: Save this key securely. It will
                    not be displayed again. Never share it publicly
                    or put it in frontend code.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={closeModal}
                  className="mt-5 h-11 w-full rounded-xl bg-[#17191f] text-sm font-medium text-white transition hover:bg-black"
                >
                  I've saved my API key
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}