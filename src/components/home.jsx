
"use client";

import { useState } from "react";
import Link from "next/link";
import TelemetryDashboard from "@/components/telemetry-dashboard";
import {
  Menu,
  Bell,
  Plus,
  MessageSquare,
  Activity,
  Server,
  Database,
  ArrowUpRight,
  Sparkles,
  X,
  Settings,
  ChevronDown,
  CreditCard,
  AlertTriangle,
} from "lucide-react";

import { useAuth } from "@/lib/auth-context";
import ProjectManager from "@/components/project-manager";

const conversations = [
  "API performance analysis",
  "Database connection issues",
  "Infrastructure health",
  "Recent application errors",
  "CPU usage analysis",
];

export default function Home() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [projectOpen, setProjectOpen] = useState(true);
  const [photoFailed, setPhotoFailed] = useState(false);

  const { user, backendUser } = useAuth();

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

        <div>
          <h1 className="text-lg font-semibold tracking-tight">
            InfraIntelligence
          </h1>

          <p className="hidden text-xs text-gray-500 sm:block">
            Infrastructure overview
          </p>
        </div>
      </div>

      <Link
        href="/notifications"
        className="relative rounded-xl p-2.5 transition hover:bg-gray-100"
        aria-label="Notifications"
      >
        <Bell size={21} />
        <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-blue-500 ring-2 ring-white" />
      </Link>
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
        sidebarOpen ? "translate-x-0" : "-translate-x-full"
      }`}
    >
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
                Subscription: Not active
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
            Subscription
          </span>

          <ArrowUpRight size={16} className="text-gray-400" />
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
      </div>

      {/* Conversations */}
      <div className="mt-7 flex min-h-0 flex-1 flex-col px-4">
        <div className="mb-3 flex items-center justify-between px-1">
          <h3 className="text-sm font-semibold">
            Conversations
          </h3>

          <span className="text-xs text-gray-400">
            {conversations.length}
          </span>
        </div>

        <Link
          href="/chat"
          onClick={() => setSidebarOpen(false)}
          className="mb-3 flex items-center gap-2 rounded-xl bg-[#17191f] px-3 py-3 text-sm font-medium text-white transition hover:bg-black"
        >
          <Plus size={17} />
          New conversation
        </Link>

        <div className="flex-1 space-y-2 overflow-y-auto pb-4">
          {conversations.map((conversation, index) => (
            <Link
              href="/chat"
              key={index}
              onClick={() => setSidebarOpen(false)}
              className="group flex w-full items-center gap-3 rounded-xl border border-transparent px-3 py-3 text-left transition hover:border-gray-200 hover:bg-gray-50"
            >
              <MessageSquare
                size={17}
                className="shrink-0 text-gray-400"
              />

              <span className="min-w-0 flex-1 truncate text-sm text-gray-600 group-hover:text-gray-900">
                {conversation}
              </span>
            </Link>
          ))}
        </div>
      </div>

      {/* Settings */}
      <div className="border-t border-gray-200 p-4">
        <button
          type="button"
          className="flex w-full items-center gap-3 rounded-xl px-3 py-3 text-sm text-gray-600 transition hover:bg-gray-100"
        >
          <Settings size={19} />
          Settings
        </button>
      </div>
    </aside>

    {/* Dashboard */}
    <section className="mx-auto max-w-6xl px-5 py-8 md:px-8 md:py-12">

      <div className="mb-8">
        <p className="mb-2 text-sm text-gray-500">
          Your workspace
        </p>

        <h2 className="text-2xl font-semibold tracking-tight md:text-3xl">
          Infrastructure overview
        </h2>

        <p className="mt-2 text-sm text-gray-500">
          Understand what is happening inside your application.
        </p>
      </div>

      {/* Live telemetry dashboard */}
      <TelemetryDashboard />

    </section>

    {/* Floating chat button */}
    <Link
      href="/chat"
      className="fixed bottom-6 right-6 z-30 flex h-14 w-14 items-center justify-center rounded-full bg-[#17191f] text-white shadow-xl transition duration-200 hover:scale-105 hover:bg-black active:scale-95"
      aria-label="Open AI chat"
    >
      <Sparkles size={23} />
    </Link>

  </main>
);
}