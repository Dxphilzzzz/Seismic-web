"use client";

import dynamic from "next/dynamic";
import { useMemo, useState } from "react";
import {
  ClipboardList,
  MapPin,
  Megaphone,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  SunMedium,
} from "lucide-react";
import type { User } from "firebase/auth";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { useSeismicData } from "@/hooks/useSeismicData";
import { useLiveStatus } from "@/hooks/useLiveStatus";
import { useAnnouncements } from "@/hooks/useAnnouncements";
import { useEvents } from "@/hooks/useEvents";
import { useLocations } from "@/hooks/useLocations";
import { useNodeReport } from "@/hooks/useNodeReport";
import { placeLabel } from "@/lib/locations";
import { QuakeAlert } from "@/components/dashboard/QuakeAlert";
import { StatusHero } from "@/components/dashboard/StatusHero";
import { InfoButton } from "@/components/help/InfoButton";
import { Header } from "@/components/dashboard/Header";
import { KPICards } from "@/components/dashboard/KPICards";
import { Seismograph } from "@/components/charts/Seismograph";
import { XYZChart } from "@/components/charts/XYZChart";
import { MagnitudeHistory } from "@/components/charts/MagnitudeHistory";
import { EventTable } from "@/components/dashboard/EventTable";
import { AnalyticsPanel } from "@/components/dashboard/AnalyticsPanel";
import { LoadingScreen } from "@/components/dashboard/LoadingScreen";
import { ErrorBanner } from "@/components/dashboard/ErrorBanner";
import { OfflineBanner, OfflineScreen } from "@/components/dashboard/OfflineScreen";
import { NodeStatusPanel } from "@/components/dashboard/NodeStatusPanel";
import { LocationPanel } from "@/components/dashboard/LocationPanel";
import { SpecsPanel } from "@/components/dashboard/SpecsPanel";
import { PeriodPanel } from "@/components/dashboard/PeriodPanel";
import { OutlookPanel } from "@/components/dashboard/OutlookPanel";
import { AdminToasts } from "@/components/dashboard/AdminToasts";
import { AnnouncementBanner } from "@/components/dashboard/AnnouncementBanner";
import { AdminAnnouncements } from "@/components/dashboard/AdminAnnouncements";
import type { AdminToast, AlertEvent, SensorWithState } from "@/types";
import { cn, exportCSV } from "@/utils";

// Admin only: public visitors do not download the model and its towns.
const EstimatorPanel = dynamic(() =>
  import("@/components/dashboard/EstimatorPanel").then((m) => m.EstimatorPanel),
);

interface DashboardProps {
  role?: "public" | "admin";
  user?: User | null;
  sensors?: SensorWithState[];
  sensorNow?: number;
  alerts?: AlertEvent[];
  toasts?: AdminToast[];
  onDismissToast?: (id: string) => void;
  onLogout?: () => void;
}

export default function Dashboard({
  role = "public",
  user,
  sensors = [],
  sensorNow = Date.now(),
  alerts = [],
  toasts = [],
  onDismissToast,
  onLogout,
}: DashboardProps) {
  const [isDarkMode, setIsDarkMode] = useState(false);
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [trendPeriod, setTrendPeriod] = useState<"day" | "week" | "monthly">(
    "monthly",
  );
  const [adminModal, setAdminModal] = useState<
    "announcements" | "activities" | null
  >(null);

  const {
    liveData,
    history,
    chartData,
    isConnected,
    isLoading,
    error,
    lastUpdate,
    serverOffset,
  } = useSeismicData();
  const { events } = useEvents();
  const locations = useLocations();
  const report = useNodeReport(role === "admin");
  const { status, checking, retry } = useLiveStatus({
    isConnected,
    isLoading,
    error,
    newest: liveData?.timestamp ?? null,
    serverOffset,
  });
  const isLive = status === "live";
  const problem = status === "live" || status === "connecting" ? null : status;
  // An old reading is not "now": the live values show "-" while offline.
  const current = isLive ? liveData : null;
  // Public page: the offline screen replaces the dashboard, unless the person
  // asks for the past records. It comes back for the next outage.
  const [showPast, setShowPast] = useState(false);
  if (isLive && showPast) setShowPast(false);
  const showScreen = problem !== null && role === "public" && !showPast;
  const {
    announcements,
    activities,
    saveAnnouncement,
    removeAnnouncement,
  } = useAnnouncements();
  const actor = { uid: user?.uid ?? "", email: user?.email ?? "" };

  const trendData = useMemo(() => {
    const now = new Date();
    const buckets: Date[] = [];

    if (trendPeriod === "day") {
      const start = new Date(now);
      start.setMinutes(0, 0, 0);
      start.setHours(start.getHours() - 23);
      for (let hour = 0; hour < 24; hour += 1) {
        const bucket = new Date(start);
        bucket.setHours(start.getHours() + hour);
        buckets.push(bucket);
      }
    } else if (trendPeriod === "week") {
      const start = new Date(now);
      start.setHours(0, 0, 0, 0);
      start.setDate(start.getDate() - 6);
      for (let day = 0; day < 7; day += 1) {
        const bucket = new Date(start);
        bucket.setDate(start.getDate() + day);
        buckets.push(bucket);
      }
    } else {
      const start = new Date(now.getFullYear(), now.getMonth() - 11, 1);
      for (let month = 0; month < 12; month += 1) {
        buckets.push(new Date(start.getFullYear(), start.getMonth() + month, 1));
      }
    }

    const getBucketKey = (timestamp: number) => {
      const date = new Date(timestamp);
      if (trendPeriod === "day") date.setMinutes(0, 0, 0);
      else if (trendPeriod === "week") date.setHours(0, 0, 0, 0);
      else {
        date.setDate(1);
        date.setHours(0, 0, 0, 0);
      }
      return date.getTime();
    };
    const totals = new Map(buckets.map((bucket) => [bucket.getTime(), 0]));

    // Count the node's detected EVENTS by when they began, not the 2-s readings.
    events.forEach((event) => {
      const key = getBucketKey(event.start);
      if (totals.has(key)) totals.set(key, (totals.get(key) ?? 0) + 1);
    });

    return buckets.map((bucket) => ({
      label:
        trendPeriod === "day"
          ? bucket.toLocaleTimeString([], { hour: "numeric" })
          : trendPeriod === "week"
            ? bucket.toLocaleDateString([], { weekday: "short" })
            : bucket.toLocaleDateString([], { month: "short" }),
      count: totals.get(bucket.getTime()) ?? 0,
    }));
  }, [events, trendPeriod]);

  const navItems = [
    { label: "Announcements", icon: Megaphone, view: "announcements" as const },
    { label: "Activities", icon: ClipboardList, view: "activities" as const },
  ];

  const themeClasses = isDarkMode
    ? "bg-slate-950 text-slate-100"
    : "bg-[#f5f2fb] text-[#2b2d42]";

  const cardClasses = isDarkMode
    ? "border border-white/10 bg-slate-900/80 text-slate-100 shadow-sm shadow-black/20"
    : "border border-[#ece6f7] bg-white text-[#2b2d42] shadow-sm";

  // Readings download (admin header): same columns as the node's export.
  const downloadHistory = () => {
    if (typeof window === "undefined") return;
    exportCSV(history, { isoTime: true });
  };

  if (status === "connecting") return <LoadingScreen />;

  return (
    <main
      className={cn(
        "min-h-screen transition-colors duration-300",
        themeClasses,
      )}
    >
      <div className="mx-auto flex min-h-screen max-w-[1600px]">
        {role === "admin" && (
          <aside
            className={cn(
              "hidden shrink-0 border-r p-5 transition-[width] duration-200 lg:flex lg:flex-col",
              isSidebarCollapsed ? "w-[76px]" : "w-[220px]",
              isDarkMode
                ? "border-white/10 bg-slate-900/60"
                : "border-slate-200 bg-white/90",
            )}
          >
            <div className="mb-10 flex items-center justify-between">
              <button
                type="button"
                onClick={() => setIsSidebarCollapsed((current) => !current)}
                className={cn(
                  "rounded-lg p-1.5 transition-colors",
                  isDarkMode
                    ? "bg-slate-800 text-slate-300 hover:bg-slate-700"
                    : "bg-slate-100 text-slate-500 hover:bg-slate-200",
                )}
                aria-label="Collapse sidebar"
                title={isSidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"}
              >
                {isSidebarCollapsed ? (
                  <PanelLeftOpen className="h-4 w-4" />
                ) : (
                  <PanelLeftClose className="h-4 w-4" />
                )}
              </button>
            </div>

            <nav className="space-y-1.5">
              {navItems.map(({ label, icon: Icon, view }) => (
                <button
                  key={label}
                  type="button"
                  onClick={() => setAdminModal(view)}
                  title={isSidebarCollapsed ? label : undefined}
                  className={cn(
                    "flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-medium transition-colors",
                    isSidebarCollapsed && "justify-center",
                    isDarkMode
                      ? "text-slate-300 hover:bg-sky-500/10 hover:text-sky-300"
                      : "text-slate-600 hover:bg-sky-50 hover:text-sky-700",
                  )}
                >
                  <Icon className="h-4 w-4" />
                  {!isSidebarCollapsed && label}
                </button>
              ))}
            </nav>

            <div className="mt-auto space-y-3 pt-6">
              <button
                type="button"
                onClick={() => setIsDarkMode((current) => !current)}
                className={cn(
                  "flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-sm font-medium transition-colors",
                  isDarkMode
                    ? "bg-slate-800 text-slate-200 hover:bg-slate-700"
                    : "bg-slate-100 text-slate-700 hover:bg-slate-200",
                )}
              >
                {!isSidebarCollapsed && <span>Theme</span>}
                <span className="inline-flex items-center gap-2">
                  {isDarkMode ? (
                    <Moon className="h-4 w-4" />
                  ) : (
                    <SunMedium className="h-4 w-4" />
                  )}
                  {isDarkMode ? "Dark" : "Light"}
                </span>
              </button>
            </div>
          </aside>
        )}

        <div className="flex-1">
          {error && role === "admin" && <ErrorBanner error={error} />}

          {/* Always mounted: an open alarm must survive a lost connection. */}
          <QuakeAlert history={history} serverOffset={serverOffset} offline={problem !== null} />

          <Header
            isConnected={isLive}
            lastUpdate={lastUpdate}
            role={role}
            user={user}
            sensors={sensors}
            alerts={alerts}
            onLogout={onLogout}
            onDownload={role === "admin" ? downloadHistory : undefined}
            isDarkMode={isDarkMode}
            onToggleTheme={() => setIsDarkMode((current) => !current)}
          />

          {role === "public" && (
            <AnnouncementBanner
              announcements={announcements}
              isDarkMode={isDarkMode}
            />
          )}

          {role === "admin" && adminModal && (
            <AdminAnnouncements
              view={adminModal}
              onClose={() => setAdminModal(null)}
              announcements={announcements}
              activities={activities}
              isDarkMode={isDarkMode}
              onSave={(input, existing) =>
                saveAnnouncement(input, existing, actor)
              }
              onRemove={(announcement) =>
                removeAnnouncement(announcement, actor)
              }
            />
          )}

          {showScreen && (
            <div className="p-4 md:p-6 lg:p-8">
              <OfflineScreen
                problem={problem}
                lastReading={lastUpdate}
                checking={checking}
                onRetry={retry}
                isDarkMode={isDarkMode}
                onShowPast={
                  history.length || events.length
                    ? () => setShowPast(true)
                    : undefined
                }
              />
            </div>
          )}

          {!showScreen && (
          <div className="mx-auto max-w-[1440px] space-y-4 p-4 md:p-6 lg:p-8">
            {problem && (
              <OfflineBanner
                problem={problem}
                lastReading={lastUpdate}
                checking={checking}
                onRetry={retry}
                isDarkMode={isDarkMode}
                onBack={
                  role === "public" ? () => setShowPast(false) : undefined
                }
              />
            )}

            {locations.shown && (
              <div className="flex justify-end">
                <p
                  title="Node location"
                  className={cn(
                    "flex items-center gap-2 rounded-xl border px-3 py-2 text-sm",
                    isDarkMode
                      ? "border-white/10 bg-slate-900/80 text-slate-300"
                      : "border-slate-200 bg-white/90 text-slate-600",
                  )}
                >
                  <MapPin className="h-4 w-4 shrink-0 text-sky-500" />
                  {placeLabel(locations.shown)}
                </p>
              </div>
            )}

            <StatusHero
              liveData={current}
              history={history}
              isConnected={isLive}
              isLoading={isLoading}
            />

            <KPICards
              role={role}
              liveData={current}
              history={history}
              events={events}
              isConnected={isLive}
              isLoading={isLoading}
              isDarkMode={isDarkMode}
            />

            {role === "admin" && (
              <>
                <NodeStatusPanel
                  report={report}
                  sensors={sensors}
                  now={sensorNow}
                  isDarkMode={isDarkMode}
                />
                <LocationPanel
                  locations={locations}
                  actor={actor}
                  isDarkMode={isDarkMode}
                />
                <SpecsPanel
                  report={report}
                  now={sensorNow}
                  isDarkMode={isDarkMode}
                />
                <EstimatorPanel isDarkMode={isDarkMode} />
              </>
            )}

            <div className="grid gap-4 lg:grid-cols-3">
              <section
                className={cn(
                  "rounded-[1.375rem] p-4 shadow-sm sm:p-5 lg:col-span-2",
                  cardClasses,
                )}
              >
                <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">
                      Activity trend
                    </p>
                    <h2 className="mt-1 flex items-center text-xl font-semibold">
                      Activity overview
                      <InfoButton term="trend" label="the activity trend" />
                    </h2>
                  </div>
                  <div
                    className={cn(
                      "flex items-center gap-1 rounded-lg border p-1",
                      isDarkMode
                        ? "border-slate-700 bg-slate-800/50"
                        : "border-slate-200/60 bg-slate-100/70",
                    )}
                    role="group"
                    aria-label="Activity trend period"
                  >
                    {(["day", "week", "monthly"] as const).map((period) => (
                      <button
                        key={period}
                        type="button"
                        onClick={() => setTrendPeriod(period)}
                        aria-pressed={trendPeriod === period}
                        className={cn(
                          "rounded-md px-2.5 py-1 text-xs font-medium capitalize transition-colors",
                          trendPeriod === period
                            ? isDarkMode
                              ? "bg-slate-700 text-sky-300"
                              : "bg-white text-[#5b48d6] shadow-sm"
                            : isDarkMode
                              ? "text-slate-300 hover:text-white"
                              : "text-slate-600 hover:text-slate-900",
                        )}
                      >
                        {period}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="h-56 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={trendData} barGap={8}>
                      <CartesianGrid
                        strokeDasharray="3 3"
                        vertical={false}
                        stroke={
                          isDarkMode
                            ? "rgba(148,163,184,0.12)"
                            : "rgba(15,23,42,0.08)"
                        }
                      />
                      <XAxis
                        dataKey="label"
                        tickLine={false}
                        axisLine={false}
                        tick={{
                          fill: isDarkMode ? "#94a3b8" : "#475569",
                          fontSize: 12,
                        }}
                      />
                      <YAxis
                        tickLine={false}
                        axisLine={false}
                        tick={{
                          fill: isDarkMode ? "#94a3b8" : "#475569",
                          fontSize: 12,
                        }}
                      />
                      <Tooltip
                        cursor={{
                          fill: isDarkMode
                            ? "rgba(148,163,184,0.06)"
                            : "rgba(15,23,42,0.05)",
                        }}
                        contentStyle={{
                          background: isDarkMode ? "#0f172a" : "#fff",
                          border: isDarkMode
                            ? "1px solid rgba(148,163,184,0.2)"
                            : "1px solid rgba(148,163,184,0.5)",
                          borderRadius: 12,
                          color: isDarkMode ? "#e2e8f0" : "#0f172a",
                        }}
                      />
                      <Bar
                        dataKey="count"
                        name="Events"
                        radius={[6, 6, 0, 0]}
                        fill="#4f9cf7"
                      />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </section>

              <div
                className={cn("rounded-[1.375rem] p-4 shadow-sm sm:p-5", cardClasses)}
              >
                <p className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">
                  Overview
                </p>
                <div className="mt-4 grid gap-4 sm:grid-cols-3 lg:grid-cols-1">
                  <div>
                    <p
                      className="text-sm text-slate-500"
                      title="Total acceleration including gravity (about 9.78 at rest), the value the mobile app uses. Not the Richter magnitude."
                    >
                      Total acceleration (m/s², incl. gravity)
                      <InfoButton term="total" label="total acceleration" />
                    </p>
                    <p className="mt-1 font-mono text-2xl font-bold">
                      {current ? current.magnitude.toFixed(3) : "-"}
                    </p>
                  </div>
                  <div>
                    <p className="text-sm text-slate-500">Connection</p>
                    <p
                      className={cn(
                        "mt-1 text-lg font-semibold",
                        isLive ? "text-emerald-500" : "text-red-500",
                      )}
                    >
                      {isLive ? "Live" : "Offline"}
                    </p>
                  </div>
                  <div>
                    <p className="text-sm text-slate-500">Last update</p>
                    <p className="mt-1 font-mono text-sm">
                      {lastUpdate?.toLocaleTimeString() ??
                        "Waiting for readings"}
                    </p>
                  </div>
                </div>
              </div>
            </div>

            <Seismograph
              history={history}
              live={current}
              isDarkMode={isDarkMode}
            />

            <div className="mb-4 grid gap-4 xl:grid-cols-2">
              <XYZChart chartData={chartData} isDarkMode={isDarkMode} />
              <MagnitudeHistory history={history} isDarkMode={isDarkMode} />
            </div>

            <AnalyticsPanel
              history={history}
              events={events}
              isDarkMode={isDarkMode}
            />

            {role === "admin" ? (
              <PeriodPanel report={report} isDarkMode={isDarkMode} />
            ) : (
              <OutlookPanel isDarkMode={isDarkMode} />
            )}

            <EventTable events={events} isDarkMode={isDarkMode} />

            {role === "admin" && onDismissToast && (
              <AdminToasts toasts={toasts} onDismiss={onDismissToast} />
            )}

            <footer
              className={cn(
                "border-t py-6 text-center font-mono text-xs",
                isDarkMode
                  ? "border-white/5 text-gray-700"
                  : "border-slate-200 text-slate-500",
              )}
            >
              Solar-Powered IoT Seismic Intensity Monitoring and Early Warning
              System
              {" - "}
              Capstone Research Project
            </footer>
          </div>
          )}
        </div>
      </div>
    </main>
  );
}
