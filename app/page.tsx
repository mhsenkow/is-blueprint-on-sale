"use client";

import { useEffect, useMemo, useState } from "react";
import { Card, CardHeader, CardContent, CardTitle, CardFooter } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Info,
  Moon,
  Sun,
  Contrast,
  Share2,
  Download,
  FileText,
  Copy,
  CheckCircle2,
  RotateCcw,
  Eye,
  EyeOff,
  BarChart3,
} from "lucide-react";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import { getTheme, setTheme, applyTheme, type Theme } from "@/lib/theme";
import { calculateStats, formatDuration } from "@/lib/stats";
import { exportToCSV, exportToJSON, shareStatus, copyToClipboard } from "@/lib/export";

type SaleResp = {
  onSale: boolean;
  reasons: string[];
  checkedAt: string;
  source: string;
  error?: string;
};

type HistPt = { t: number; v: 0 | 1 };

const KEY = "bp-sale-history";

export default function Home() {
  const [data, setData] = useState<SaleResp | null>(null);
  const [loading, setLoading] = useState(true);
  const [showReasons, setShowReasons] = useState(false);
  const [showStats, setShowStats] = useState(false);
  const [history, setHistory] = useState<HistPt[]>([]);
  const [theme, setThemeState] = useState<Theme>("light");
  const [copied, setCopied] = useState(false);

  const isHighContrast = theme === "high-contrast";

  const load = (): HistPt[] => {
    if (typeof window === "undefined") return [];
    try {
      return JSON.parse(localStorage.getItem(KEY) || "[]") as HistPt[];
    } catch {
      return [];
    }
  };

  const save = (h: HistPt[]) => {
    if (typeof window === "undefined") return;
    try {
      localStorage.setItem(KEY, JSON.stringify(h));
    } catch {
      // Ignore storage errors
    }
  };

  // Theme management
  useEffect(() => {
    const currentTheme = getTheme();
    setThemeState(currentTheme);
    applyTheme(currentTheme);
  }, []);

  const handleThemeChange = (newTheme: Theme) => {
    setThemeState(newTheme);
    setTheme(newTheme);
  };

  async function check(retries = 2) {
    setLoading(true);
    try {
      const res = await fetch("/api/check-sale", {
        cache: "no-store",
        headers: {
          "Content-Type": "application/json",
        },
      });

      if (!res.ok) {
        if (retries > 0 && (res.status === 404 || res.status >= 500)) {
          await new Promise((resolve) => setTimeout(resolve, 1000));
          return check(retries - 1);
        }
        throw new Error(`API returned ${res.status}: ${res.statusText}`);
      }

      const json = (await res.json()) as SaleResp;
      setData(json);
      setLoading(false);

      if (!json.error) {
        setHistory((prev) => {
          const value: 0 | 1 = json.onSale ? 1 : 0;
          const next = [
            ...prev,
            { t: Date.now(), v: value },
          ].slice(-1440) as HistPt[];
          save(next);
          return next;
        });
      } else {
        setLoading(false);
      }
    } catch (error) {
      setLoading(false);
      const errorMessage =
        error instanceof Error ? error.message : "Failed to check sale status";
      setData({
        onSale: false,
        reasons: [],
        checkedAt: new Date().toISOString(),
        source: "",
        error: errorMessage,
      });
    }
  }

  useEffect(() => {
    const initialHistory = load();
    setHistory(initialHistory);

    const timeoutId = setTimeout(() => {
      check();
    }, 100);

    const id = setInterval(() => check(), 60_000);
    return () => {
      clearTimeout(timeoutId);
      clearInterval(id);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const status = useMemo(() => {
    if (loading) return "Checking…";
    if (data?.error) return "Error";
    return data?.onSale
      ? "YES — Promo Active"
      : "NO — No Promo Detected";
  }, [loading, data]);

  const stats = useMemo(() => {
    return calculateStats(history, data?.onSale || false);
  }, [history, data?.onSale]);

  const chartData = useMemo(() => {
    return history.map((h) => ({
      time: new Date(h.t).toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit",
      }),
      val: h.v,
    }));
  }, [history]);

  const handleShare = () => {
    if (data) {
      shareStatus(data.onSale, data.checkedAt, data.reasons);
    }
  };

  const handleExportCSV = () => {
    const csv = exportToCSV(history);
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `blueprint-sale-history-${new Date().toISOString().split("T")[0]}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleExportJSON = () => {
    const json = exportToJSON(history, data);
    const blob = new Blob([json], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `blueprint-sale-history-${new Date().toISOString().split("T")[0]}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleCopyLink = async () => {
    await copyToClipboard(window.location.href);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const themeIcon = {
    light: <Sun className="h-4 w-4" />,
    dark: <Moon className="h-4 w-4" />,
    "high-contrast": <Contrast className="h-4 w-4" />,
  };
  const iconButtonClasses = "h-8 w-8 p-0 rounded-md border border-blue-100 bg-white/90 text-blue-600 shadow-sm transition hover:-translate-y-px hover:border-blue-200 hover:text-blue-700 disabled:opacity-40 focus-visible:outline-none focus-visible:ring-0 dark:border-slate-600 dark:bg-slate-900/70 dark:text-slate-100 dark:hover:border-slate-500 dark:hover:text-slate-50 high-contrast:border-white high-contrast:bg-black high-contrast:text-white";
  const themeButtonClasses = "h-8 w-8 rounded-lg border border-blue-100 bg-white/80 text-blue-600 shadow-sm transition hover:-translate-y-px hover:border-blue-200 hover:text-blue-700 focus-visible:outline-none focus-visible:ring-0 dark:border-slate-600 dark:bg-slate-900/80 dark:text-slate-100 dark:hover:border-slate-500 dark:hover:text-slate-50 high-contrast:border-white high-contrast:bg-black high-contrast:text-white high-contrast:hover:bg-white high-contrast:hover:text-black";
  const shareButtonClasses = `${iconButtonClasses} h-9 w-9 bg-blue-600/10 text-blue-700 hover:bg-blue-600/20 dark:bg-blue-500/20 dark:text-blue-100 dark:hover:bg-blue-500/30 high-contrast:bg-white high-contrast:text-black high-contrast:hover:bg-black high-contrast:hover:text-white`;
  const toggleButtonClasses = "flex items-center gap-1.5 rounded-full border border-[var(--theme-border)] bg-[var(--theme-card-bg)]/70 px-3 py-1 text-xs font-medium text-[var(--theme-text-secondary)] shadow-sm transition focus-visible:outline-none focus-visible:ring-0 hover:border-blue-200 hover:text-blue-700 hover:bg-white dark:hover:border-blue-400 dark:hover:text-blue-200 high-contrast:hover:border-white high-contrast:hover:text-white";
  const toggleButtonActiveClasses = "border-blue-400 bg-blue-50/80 text-blue-700 dark:border-blue-500 dark:bg-blue-500/25 dark:text-blue-100 high-contrast:border-white high-contrast:bg-white high-contrast:text-black";

  return (
    <div className="min-h-dvh flex items-center justify-center bg-[var(--theme-bg)] p-4 transition-colors">
      <Card className="relative w-full max-w-2xl border border-[var(--theme-border)] bg-[var(--theme-card-bg)] text-[var(--theme-text-primary)] shadow-sm">
        <div className="absolute -top-6 right-6 flex">
          <div className="flex items-center gap-1 rounded-full border border-[var(--theme-border)] bg-[var(--theme-card-bg)]/80 px-2.5 py-1 shadow-sm backdrop-blur-sm">
            <Button
              variant="outline"
              size="icon"
              className={iconButtonClasses}
              onClick={() => check()}
              disabled={loading}
            >
              <RotateCcw className="h-4 w-4" />
              <span className="sr-only">Refresh</span>
            </Button>
            <Button
              variant="outline"
              size="icon"
              className={`${iconButtonClasses} ${copied ? "bg-green-100 text-green-700 dark:bg-green-800/60 dark:text-green-200 high-contrast:bg-black high-contrast:text-white" : ""}`}
              onClick={handleCopyLink}
              disabled={loading}
            >
              {copied ? (
                <CheckCircle2 className="h-4 w-4" />
              ) : (
                <Copy className="h-4 w-4" />
              )}
              <span className="sr-only">{copied ? "Link copied" : "Copy link"}</span>
            </Button>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  variant="outline"
                  size="icon"
                  className={iconButtonClasses}
                  disabled={history.length === 0}
                >
                  <Download className="h-4 w-4" />
                  <span className="sr-only">Export history</span>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem onClick={handleExportCSV}>
                  <FileText className="mr-2 h-4 w-4" />
                  Export as CSV
                </DropdownMenuItem>
                <DropdownMenuItem onClick={handleExportJSON}>
                  <FileText className="mr-2 h-4 w-4" />
                  Export as JSON
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
            <Button
              variant="outline"
              size="icon"
              className={shareButtonClasses}
              onClick={handleShare}
              disabled={!data || loading}
            >
              <Share2 className="h-4 w-4" />
              <span className="sr-only">Share status</span>
            </Button>
          </div>
        </div>
        <CardHeader className="text-center space-y-2">
          <div className="flex items-center justify-between">
            <div className="w-10" /> {/* Spacer */}
            <div className="flex-1 text-center">
              <CardTitle className="text-3xl font-semibold tracking-tight text-blue-700 dark:text-blue-400 high-contrast:text-black">
                Is Blueprint On Sale?
              </CardTitle>
              <p className="text-sm text-gray-500 dark:text-gray-400 high-contrast:text-black mt-2">
                Source: blueprint.bryanjohnson.com
              </p>
            </div>
            <div className="w-10 flex justify-end">
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="outline" size="icon" className={themeButtonClasses}>
                    {themeIcon[theme]}
                    <span className="sr-only">Change theme</span>
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuItem onClick={() => handleThemeChange("light")}>
                    <Sun className="mr-2 h-4 w-4" />
                    Light
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => handleThemeChange("dark")}>
                    <Moon className="mr-2 h-4 w-4" />
                    Dark
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    onClick={() => handleThemeChange("high-contrast")}
                  >
                    <Contrast className="mr-2 h-4 w-4" />
                    High Contrast
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-5 pb-4">
          <div className="flex items-center justify-center">
            <Badge
              className={`text-base px-4 py-2 ${
                loading
                  ? "bg-blue-100 text-blue-700 dark:bg-blue-900 dark:text-blue-200 high-contrast:bg-white high-contrast:text-black"
                  : data?.error
                    ? "bg-red-100 text-red-700 dark:bg-red-900 dark:text-red-200 high-contrast:bg-white high-contrast:text-black"
                    : data?.onSale
                      ? "bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-200 high-contrast:bg-white high-contrast:text-black"
                      : "bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-200 high-contrast:bg-white high-contrast:text-black"
              }`}
            >
              {status}
            </Badge>
          </div>

          {/* Sale Duration */}
          {stats.currentDuration !== null && data?.onSale && (
            <div className="text-center text-sm text-gray-600 dark:text-gray-300 high-contrast:text-black">
              Sale active for: <strong>{formatDuration(stats.currentDuration)}</strong>
            </div>
          )}

          {/* Statistics */}
          {showStats && history.length > 0 && (
            <div className="space-y-2 text-sm border-t dark:border-gray-700 high-contrast:border-black pt-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <div className="text-gray-500 dark:text-gray-400 high-contrast:text-black">
                    Sale Frequency
                  </div>
                  <div className="font-semibold text-gray-900 dark:text-gray-100 high-contrast:text-black">
                    {stats.saleFrequency.toFixed(1)}%
                  </div>
                </div>
                <div>
                  <div className="text-gray-500 dark:text-gray-400 high-contrast:text-black">
                    Longest Sale
                  </div>
                  <div className="font-semibold text-gray-900 dark:text-gray-100 high-contrast:text-black">
                    {stats.longestSale > 0
                      ? formatDuration(stats.longestSale)
                      : "N/A"}
                  </div>
                </div>
                {stats.typicalHours && (
                  <div>
                    <div className="text-gray-500 dark:text-gray-400 high-contrast:text-black">
                      Typical Time
                    </div>
                    <div className="font-semibold text-gray-900 dark:text-gray-100 high-contrast:text-black">
                      {stats.typicalHours}
                    </div>
                  </div>
                )}
                {stats.typicalDays && (
                  <div>
                    <div className="text-gray-500 dark:text-gray-400 high-contrast:text-black">
                      Typical Day
                    </div>
                    <div className="font-semibold text-gray-900 dark:text-gray-100 high-contrast:text-black">
                      {stats.typicalDays}
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {data?.error && (
            <Alert variant="destructive">
              <Info className="h-4 w-4" />
              <AlertTitle>Fetch error</AlertTitle>
              <AlertDescription>
                Could not check the store right now. Try again later.
              </AlertDescription>
            </Alert>
          )}

          {history.length > 0 && (
            <div className="h-28 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart
                  data={chartData}
                  margin={{ top: 8, right: 12, bottom: 0, left: 0 }}
                >
                  <XAxis dataKey="time" hide />
                  <YAxis domain={[0, 1]} ticks={[0, 1]} hide />
                  <Tooltip
                    formatter={(v: number | string) =>
                      v === 1 ? "On Sale" : "No Sale"
                    }
                  />
                  <Line
                    type="monotone"
                    dataKey="val"
                    dot={false}
                    strokeWidth={2}
                    stroke={
                      isHighContrast
                        ? "#ffffff"
                        : data?.onSale
                          ? "rgb(34, 197, 94)"
                          : "rgb(156, 163, 175)"
                    }
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}

          <div className="space-y-2">
            <div className="flex items-center justify-center gap-2">
              <Button
                variant="outline"
                size="sm"
                className={`${toggleButtonClasses} ${showReasons ? toggleButtonActiveClasses : ""}`}
                onClick={() => setShowReasons((prev) => !prev)}
              >
                {showReasons ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
                Reasons
              </Button>
              <Button
                variant="outline"
                size="sm"
                className={`${toggleButtonClasses} ${showStats ? toggleButtonActiveClasses : ""}`}
                onClick={() => setShowStats((prev) => !prev)}
                disabled={history.length === 0}
              >
                <BarChart3 className={`h-3.5 w-3.5 ${showStats ? "" : "opacity-40"}`} />
                Stats
              </Button>
            </div>

            <div className="space-y-2">
              <div
                className={`overflow-hidden transition-all duration-300 ease-in-out ${
                  showReasons && !loading && !data?.error
                    ? "max-h-48 opacity-100"
                    : "max-h-0 opacity-0"
                }`}
              >
                {showReasons && !loading && !data?.error && (
                  <ul className="rounded-lg border border-[var(--theme-border)] bg-[var(--theme-card-bg)]/80 p-3 text-sm text-[var(--theme-text-primary)] shadow-sm">
                    {data?.reasons?.length ? (
                      data.reasons.map((r, i) => (
                        <li key={i} className="truncate">
                          • {r}
                        </li>
                      ))
                    ) : (
                      <li>No obvious promo strings found.</li>
                    )}
                  </ul>
                )}
              </div>

              <div
                className={`overflow-hidden transition-all duration-300 ease-in-out ${
                  showStats && history.length > 0
                    ? "max-h-64 opacity-100"
                    : "max-h-0 opacity-0"
                }`}
              >
                {showStats && history.length > 0 && (
                  <div className="rounded-lg border border-[var(--theme-border)] bg-[var(--theme-card-bg)]/80 p-3 text-sm text-[var(--theme-text-primary)] shadow-sm">
                    <div className="grid grid-cols-2 gap-x-4 gap-y-3">
                      <div>
                        <div className="text-[var(--theme-text-secondary)]">
                          Sale Frequency
                        </div>
                        <div className="font-semibold text-[var(--theme-text-primary)]">
                          {stats.saleFrequency.toFixed(1)}%
                        </div>
                      </div>
                      <div>
                        <div className="text-[var(--theme-text-secondary)]">
                          Longest Sale
                        </div>
                        <div className="font-semibold text-[var(--theme-text-primary)]">
                          {stats.longestSale > 0
                            ? formatDuration(stats.longestSale)
                            : "N/A"}
                        </div>
                      </div>
                      {stats.typicalHours && (
                        <div>
                          <div className="text-[var(--theme-text-secondary)]">
                            Typical Time
                          </div>
                          <div className="font-semibold text-[var(--theme-text-primary)]">
                            {stats.typicalHours}
                          </div>
                        </div>
                      )}
                      {stats.typicalDays && (
                        <div>
                          <div className="text-[var(--theme-text-secondary)]">
                            Typical Day
                          </div>
                          <div className="font-semibold text-[var(--theme-text-primary)]">
                            {stats.typicalDays}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </div>
        </div>
        </CardContent>
        <CardFooter className="px-6 pb-5 pt-3 text-[11px] text-gray-400 dark:text-gray-500 high-contrast:text-black/70">
          {data?.checkedAt ? (
            <span>
              Last checked <span className="font-medium text-gray-500 dark:text-gray-300 high-contrast:text-black">{new Date(data.checkedAt).toLocaleTimeString()}</span>
            </span>
          ) : (
            <span>Checking for updates…</span>
          )}
        </CardFooter>
      </Card>
    </div>
  );
}
