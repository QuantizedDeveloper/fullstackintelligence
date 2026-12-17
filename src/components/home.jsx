
"use client";

import { useState, useEffect } from "react";
import Link from "next/link";

import TelemetryDashboard from "@/components/telemetry-dashboard";
import SEODashboard from "@/components/seo-dashboard";
import ProjectManager from "@/components/project-manager";
import Image from "next/image";
import {
  Menu,
  Bell,
  ArrowUpRight,
  Sparkles,
  X,
  Settings,
  ChevronDown,
  CreditCard,
  Search,
  ExternalLink,
  LogOut,
  HardDrive,
} from "lucide-react";

import { useAuth } from "@/lib/auth-context";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL;

export default function Home() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [projectOpen, setProjectOpen] = useState(true);
  const [photoFailed, setPhotoFailed] = useState(false);
  const [activeOverview, setActiveOverview] = useState("infrastructure");

  const [driveConnected, setDriveConnected] = useState(false);
  const [driveEmail, setDriveEmail] = useState("");
  const [driveLoading, setDriveLoading] = useState(true);
  const [driveConnecting, setDriveConnecting] = useState(false);
  const [driveError, setDriveError] = useState("");

  const {
    user,
    backendUser,
    logout,
    isAuthenticated,
    loading: authLoading,
  } = useAuth();

  const userName =
    backendUser?.full_name ||
    user?.displayName ||
    user?.email?.split("@")[0] ||
    "User";

  const userEmail =
    backendUser?.email ||
    user?.email ||
    "";

  const photoURL = user?.photoURL;

  const userInitial =
    userName.trim().charAt(0).toUpperCase() || "U";

  const showPhoto = photoURL && !photoFailed;

  // Check Google Drive connection status
  useEffect(() => {
    let active = true;

    async function loadDriveStatus() {
      if (!user) {
        setDriveLoading(false);
        return;
      }

      setDriveLoading(true);

      try {
        if (!API_BASE_URL) {
          throw new Error("Backend API URL is not configured.");
        }

        const token = await user.getIdToken();

        const response = await fetch(
          `${API_BASE_URL}/api/v1/drive/status`,
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
            cache: "no-store",
          }
        );

        if (!response.ok) {
          throw new Error(
            "Could not check Google Drive connection."
          );
        }

        const data = await response.json();

        if (active) {
          setDriveConnected(Boolean(data.connected));
          setDriveEmail(data.connected_email || "");
          setDriveError("");
        }
      } catch (error) {
        if (active) {
          setDriveError(error.message);
        }
      } finally {
        if (active) {
          setDriveLoading(false);
        }
      }
    }

    loadDriveStatus();

    return () => {
      active = false;
    };
  }, [user]);

  // Handle Google OAuth callback parameters
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);

    const driveStatus = params.get("drive");
    const reason = params.get("reason");

    if (driveStatus === "error") {
      setDriveError(
        reason === "authorization_cancelled"
          ? "Google Drive connection was cancelled."
          : "Google Drive connection failed. Please try again."
      );
    }

    if (driveStatus) {
      params.delete("drive");
      params.delete("reason");

      const query = params.toString();

      const cleanUrl =
        window.location.pathname +
        (query ? `?${query}` : "") +
        window.location.hash;

      window.history.replaceState({}, "", cleanUrl);
    }
  }, []);

  // Start Google Drive OAuth connection
  async function connectGoogleDrive() {
    if (!user || !API_BASE_URL) {
      setDriveError("Please sign in and try again.");
      return;
    }

    try {
      setDriveConnecting(true);
      setDriveError("");

      const token = await user.getIdToken();

      const response = await fetch(
        `${API_BASE_URL}/api/v1/drive/connect`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
          cache: "no-store",
        }
      );

      const data = await response.json();

      if (!response.ok || !data.authorization_url) {
        throw new Error(
          data.detail ||
          "Could not start Google Drive connection."
        );
      }

      window.location.href = data.authorization_url;
    } catch (error) {
      setDriveError(error.message);
      setDriveConnecting(false);
    }
  }

  return (
    <main className="min-h-screen bg-[#f7f8fa] text-[#17191f]">

      {/* Header */}
      <header className="sticky top-0 z-30 flex h-[68px] items-center justify-between border-b border-gray-200/80 bg-white/90 px-5 backdrop-blur-xl md:px-8">

        <div className="flex items-center gap-4">
          <button
            onClick={() => setSidebarOpen(true)}
            className="rounded-xl p-2 transition hover:bg-gray-100"
            aria-label="Open sidebar"
          >
            <Menu size={22} />
          </button>
          <img src="/fullstackintelligence.jpg" alt="Logo" className="h-10 w-10 rounded-xl object-cover" />

          <div>
            <h1 className="text-lg font-semibold tracking-tight">
              FullstackIntelligence 
            </h1>

            <p className="hidden text-xs text-gray-500 sm:block">
              Backend overview
            </p>
          </div>
        </div>

        {/*<Link
          href="/notifications"
          className="relative rounded-xl p-2.5 transition hover:bg-gray-100"
          aria-label="Notifications"
        >
          <Bell size={21} />

          <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-blue-500 ring-2 ring-white" />
        </Link>*/}
                {!authLoading && !isAuthenticated && (
            <Link
              href="/auth"
              className="rounded-xl border border-gray-200 bg-white px-4 py-2 text-sm font-medium text-gray-700 transition hover:bg-gray-50"
            >
              Sign in
            </Link>
          )}
        </header>

      {/* Sidebar backdrop */}
      {sidebarOpen && (
        <button
          className="fixed inset-0 z-40 bg-black/30 backdrop-blur-[2px]"
          onClick={() => setSidebarOpen(false)}
          aria-label="Close sidebar"
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-[340px] max-w-[88vw] flex-col border-r border-gray-200 bg-white shadow-2xl transition-transform duration-300 ease-out ${
          sidebarOpen
            ? "translate-x-0"
            : "-translate-x-full"
        }`}
      >

        {/* Sidebar heading */}
        <div className="flex items-center justify-between px-5 py-5">
          <span className="text-lg font-semibold tracking-tight">
            Workspace
          </span>

          <button
            onClick={() => setSidebarOpen(false)}
            className="rounded-xl p-2 text-gray-500 transition hover:bg-gray-100"
            aria-label="Close sidebar"
          >
            <X size={21} />
          </button>
        </div>

        {/* Dynamic Profile */}
        <div className="mx-4 rounded-2xl border border-gray-200 bg-[#fafafa] p-4">

          <div className="flex items-center gap-3">
            <div className="flex h-[66px] w-[66px] shrink-0 items-center justify-center overflow-hidden rounded-full border border-gray-200 bg-white text-xl font-semibold text-gray-600">

              {showPhoto ? (
                <img
                  src={photoURL}
                  alt={`${userName}'s profile`}
                  referrerPolicy="no-referrer"
                  onError={() => setPhotoFailed(true)}
                  className="h-full w-full object-cover"
                />
              ) : (
                userInitial
              )}
            </div>

            <div className="min-w-0">
              <h2 className="truncate text-base font-semibold">
                {userName}
              </h2>

              <p className="mt-1 truncate text-xs text-gray-500">
                {userEmail}
              </p>

              <div className="mt-2 flex items-center gap-2">
                <span className="h-1.5 w-1.5 rounded-full bg-gray-400" />

                <p className="text-xs text-gray-500">
                  Free Access 
                </p>
              </div>
            </div>
          </div>

          <button
            type="button"
            className="mt-4 flex w-full items-center justify-between rounded-xl border border-gray-200 bg-white px-3 py-2.5 text-sm transition hover:bg-gray-50"
          >
            <span className="flex items-center gap-2 text-gray-700">
              <CreditCard size={16} />
              Free forever
            </span>

            <ArrowUpRight
              size={16}
              className="text-gray-400"
            />
          </button>
        </div>

        {/* Projects */}
        <div className="px-4 pt-6">

          <button
            onClick={() => setProjectOpen(!projectOpen)}
            className="flex w-full items-center justify-between px-1 py-2"
          >
            <span className="text-sm font-semibold">
              Projects
            </span>

            <ChevronDown
              size={17}
              className={`text-gray-400 transition-transform ${
                projectOpen ? "" : "-rotate-90"
              }`}
            />
          </button>

          {projectOpen && (
            <div className="mt-2">
              <ProjectManager />
            </div>
          )}

          {/* Google Drive Connection */}
          <div className="mt-4 border-t border-gray-100 pt-4">

            <div className="mb-2 flex items-center justify-between px-1">
              <span className="text-sm font-semibold text-gray-700">
                Data storage
              </span>

              {driveConnected && (
                <span className="text-xs font-medium text-green-600">
                  Connected
                </span>
              )}
            </div>

            
<button
  type="button"
  onClick={connectGoogleDrive}
  disabled={driveLoading || driveConnecting}
  className="flex w-full items-center gap-3 rounded-xl border border-gray-200 bg-white px-3 py-3 text-left transition hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-70"
>
  <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-gray-100 text-gray-600">
    <HardDrive size={19} />
  </div>

  <div className="min-w-0 flex-1">
    <p className="text-sm font-medium text-gray-800">
      {driveLoading
        ? "Checking Google Drive..."
        : driveConnecting
        ? "Connecting..."
        : driveConnected
        ? "Change Google Account"
        : "Connect Google Drive"}
    </p>

    <p className="mt-1 truncate text-xs text-gray-500">
      {driveConnected
        ? driveEmail
        : "Store your monitoring data in your Drive"}
    </p>
  </div>

  {!driveLoading && !driveConnecting && (
    <ArrowUpRight
      size={16}
      className="shrink-0 text-gray-400"
    />
  )}
</button>


            {driveError && (
              <p className="mt-2 px-1 text-xs text-red-600">
                {driveError}
              </p>
            )}
          </div>
        </div>

        {/* SEO & Google Search Console */}
        <div className="mt-7 px-4">

          <h3 className="mb-3 px-1 text-sm font-semibold">
            Website monitoring
          </h3>

          <Link
            href="/seo"
            onClick={() => setSidebarOpen(false)}
            className="group flex items-center gap-3 rounded-xl border border-transparent px-3 py-3 transition hover:border-gray-200 hover:bg-gray-50"
          >
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-gray-100 text-gray-600 transition group-hover:bg-white">
              <Search size={19} />
            </div>

            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium text-gray-800">
                SEO & Search Console
              </p>

              <p className="mt-1 text-xs text-gray-500">
                Connect and monitor websites
              </p>
            </div>

            <ExternalLink
              size={16}
              className="text-gray-400"
            />
          </Link>
        </div>

        {/* Settings */}
        <div className="mt-auto border-t border-gray-200 p-4">

          <button
            type="button"
            className="flex w-full items-center gap-3 rounded-xl px-3 py-3 text-sm text-gray-600 transition hover:bg-gray-100"
          >
            <Settings size={19} />
            Settings
          </button>

          <button
            type="button"
            onClick={async () => {
              await logout();
              setSidebarOpen(false);
            }}
            className="mt-1 flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-gray-500 transition hover:bg-red-50 hover:text-red-600"
          >
            <LogOut size={18} />
            Sign out
          </button>
        </div>
      </aside>

      {/* Dashboard */}
      <section className="mx-auto max-w-6xl px-5 py-8 md:px-8 md:py-12">

        <div className="mb-7">
          <p className="mb-2 text-sm text-gray-500">
            Your workspace
          </p>

          <h2 className="text-2xl font-semibold tracking-tight md:text-3xl">
            {activeOverview === "infrastructure"
              ? "Infrastructure overview"
              : "SEO overview"}
          </h2>

          <p className="mt-2 text-sm text-gray-500">
            {activeOverview === "infrastructure"
              ? "Understand what is happening inside your application."
              : "Monitor your website's search performance and technical SEO health."}
          </p>
        </div>

        {/* Overview selector */}
        <div className="mb-7 inline-flex w-full rounded-xl border border-gray-200 bg-white p-1.5 shadow-sm sm:w-auto">

          <button
            type="button"
            onClick={() => setActiveOverview("infrastructure")}
            className={`flex-1 rounded-lg px-5 py-2.5 text-sm font-medium transition sm:flex-none ${
              activeOverview === "infrastructure"
                ? "bg-gray-900 text-white shadow-sm"
                : "text-gray-500 hover:bg-gray-50 hover:text-gray-900"
            }`}
          >
            Backend
   
          </button>

          <button
            type="button"
            onClick={() => setActiveOverview("seo")}
            className={`flex-1 rounded-lg px-5 py-2.5 text-sm font-medium transition sm:flex-none ${
              activeOverview === "seo"
                ? "bg-gray-900 text-white shadow-sm"
                : "text-gray-500 hover:bg-gray-50 hover:text-gray-900"
            }`}
          >
            Frontend           </button>
        </div>

        {/* Selected dashboard */}
        {activeOverview === "infrastructure" ? (
          <TelemetryDashboard />
        ) : (
          <SEODashboard />
        )}
      </section>

      {/* Floating chat button */}
      <Link
        href="/chat"
        className="fixed bottom-6 right-6 z-30 flex h-14 w-14 items-center justify-center rounded-full bg-[#17191f] text-white shadow-xl transition duration-200 hover:scale-105 hover:bg-black active:scale-95"
        aria-label="Open AI chat"
      >
        <Image
  src="/AI.jpg"
  alt="AI Assistant"
  width={56}
  height={56}
  className="h-14 w-14 rounded-full object-cover"
/>
      </Link>

    </main>
  );
}