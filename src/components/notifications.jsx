
"use client";

import Link from "next/link";
import {
  ArrowLeft,
  Bell,
  CheckCircle2,
  ChevronRight,
  Clock3,
  ShieldCheck,
  Settings2,
  Sparkles,
} from "lucide-react";

export default function Notifications() {
  return (
    <main className="min-h-screen bg-[#f7f8fa] text-[#17191f]">

      {/* Header */}
      <header className="sticky top-0 z-30 flex h-[72px] items-center gap-4 border-b border-gray-200 bg-white/90 px-5 backdrop-blur-xl md:px-9">
        <Link
          href="/"
          className="flex h-10 w-10 items-center justify-center rounded-xl transition hover:bg-gray-100"
          aria-label="Go back"
        >
          <ArrowLeft size={21} />
        </Link>

        <div className="flex-1">
          <h1 className="text-lg font-semibold tracking-tight">
            Notifications
          </h1>
          <p className="text-xs text-gray-500">
            Stay informed about your infrastructure
          </p>
        </div>

        <button
          className="flex h-10 w-10 items-center justify-center rounded-xl text-gray-500 transition hover:bg-gray-100 hover:text-gray-900"
          aria-label="Notification settings"
        >
          <Settings2 size={20} />
        </button>
      </header>

      {/* Content */}
      <section className="mx-auto max-w-5xl px-5 py-8 md:px-9 md:py-10">

        {/* Featured */}
        <div className="mb-10">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-base font-semibold">Featured</h2>
              <p className="mt-1 text-sm text-gray-500">
                Important updates that deserve your attention.
              </p>
            </div>

            <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-medium text-blue-600">
              Highlights
            </span>
          </div>

          <div className="relative min-h-[240px] overflow-hidden rounded-2xl border border-blue-100 bg-[#eaf6fd] p-6 md:min-h-[270px] md:p-8">
            <div className="absolute -right-12 -top-16 h-64 w-64 rounded-full bg-white/40 blur-3xl" />

            <div className="relative flex h-full min-h-[190px] flex-col justify-between">
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl border border-white/80 bg-white/80 text-blue-600 shadow-sm">
                <Sparkles size={21} />
              </div>

              <div className="mt-8">
                <p className="text-sm font-medium text-blue-700">
                  Your important updates
                </p>

                <h3 className="mt-2 max-w-md text-xl font-semibold tracking-tight text-gray-900 md:text-2xl">
                  Featured notifications will appear here.
                </h3>

                <p className="mt-2 max-w-md text-sm leading-6 text-gray-600">
                  Critical incidents, unusual activity and noteworthy
                  infrastructure events will be highlighted in this section.
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* All caught up */}
        <div className="mb-10 flex flex-col gap-5 rounded-2xl border border-gray-200 bg-white p-6 sm:flex-row sm:items-center">
          <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-gray-50 text-gray-800">
            <CheckCircle2 size={29} strokeWidth={1.8} />
          </div>

          <div className="flex-1">
            <h3 className="text-base font-semibold">
              You're all caught up
            </h3>
            <p className="mt-1 text-sm text-gray-500">
              There are no new notifications waiting for you.
            </p>
            <button className="mt-2 text-sm font-medium text-blue-600 transition hover:text-blue-800">
              See new activity
            </button>
          </div>

          <div className="hidden h-10 w-10 items-center justify-center rounded-full bg-gray-50 text-gray-400 sm:flex">
            <Bell size={19} />
          </div>
        </div>

        {/* Last 30 days */}
        <div>
          <div className="mb-5 flex items-center justify-between">
            <div>
              <h2 className="text-base font-semibold">Last 30 days</h2>
              <p className="mt-1 text-sm text-gray-500">
                Your recent notification history.
              </p>
            </div>

            <span className="text-xs text-gray-400">
              30 days
            </span>
          </div>

          <div className="flex min-h-[220px] flex-col items-center justify-center rounded-2xl border border-dashed border-gray-200 bg-white px-5 py-10 text-center">
            <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-gray-50 text-gray-400">
              <Clock3 size={22} />
            </div>

            <h3 className="text-sm font-semibold">
              No recent activity
            </h3>

            <p className="mt-2 max-w-sm text-sm leading-6 text-gray-500">
              When your application generates noteworthy events,
              they'll appear here, organized by date.
            </p>
          </div>
        </div>

        {/* Notification explanation */}
        <div className="mt-8 flex items-start gap-3 rounded-xl bg-gray-100/70 p-4">
          <ShieldCheck size={19} className="mt-0.5 shrink-0 text-gray-500" />
          <p className="text-xs leading-5 text-gray-500">
            InfraIntelligence keeps important infrastructure events
            organized so you can focus on what needs attention.
          </p>
        </div>
      </section>
    </main>
  );
}