import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { CurrentView } from "@/lab pages/Index";
import PageHeader from "@/components/shared/PageHeader";
import StatCard from "@/components/shared/StatCard";
import {
  Filter,
  FlaskConical,
  TestTube2,
  CheckCircle2,
  Clock,
  Layers,
  Inbox,
  CalendarCheck,
  FileText,
  Microscope,
} from "lucide-react";
import { api } from "@/lib/api";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip as RTooltip,
} from "recharts";

interface LabTechnicianDashboardProps {
  onViewChange: (view: CurrentView) => void;
}

const LabTechnicianDashboard = ({ onViewChange }: LabTechnicianDashboardProps) => {
  const todayIso = new Date().toISOString().split("T")[0];
  const firstOfMonth = new Date();
  firstOfMonth.setDate(1);
  const monthStartIso = new Date(
    firstOfMonth.getTime() - firstOfMonth.getTimezoneOffset() * 60000
  )
    .toISOString()
    .split("T")[0];

  const [range, setRange] = useState<{ from: string; to: string }>({
    from: monthStartIso,
    to: todayIso,
  });
  const [dashSamples, setDashSamples] = useState<any[]>([]);
  const [loadingDash, setLoadingDash] = useState(false);
  const [recentSamples, setRecentSamples] = useState<any[]>([]);
  const [kpis, setKpis] = useState({
    pending: 0,
    inProgress: 0,
    completedToday: 0,
    urgent: 0,
  });

  useEffect(() => {
    api
      .get(`/labtech/samples`)
      .then(({ data }) => {
        const samples = Array.isArray(data) ? data : [];
        const mapped = samples
          .sort((a, b) => {
            const dateA = new Date(a.createdAt);
            const dateB = new Date(b.createdAt);
            if (isNaN(dateA.getTime()) || isNaN(dateB.getTime())) return 0;
            return dateB.getTime() - dateA.getTime();
          })
          .slice(0, 10)
          .map((s: any) => ({
            id: s._id,
            patient: s.patientName || "Unknown",
            test:
              Array.isArray(s.tests) && s.tests.length
                ? typeof s.tests[0] === "string"
                  ? s.tests[0]
                  : s.tests[0].name || "Test"
                : "Test",
            status: s.status || "received",
            priority: s.priority || "normal",
            receivedTime: s.createdAt
              ? new Date(s.createdAt).toLocaleTimeString([], {
                  hour: "2-digit",
                  minute: "2-digit",
                })
              : "-",
            expectedTime: s.expectedCompletion
              ? new Date(s.expectedCompletion).toLocaleTimeString([], {
                  hour: "2-digit",
                  minute: "2-digit",
                })
              : "-",
            technician: s.processedBy || "You",
          }));
        setRecentSamples(mapped);
      })
      .catch((error) => {
        console.error("Failed to fetch samples:", error);
        setRecentSamples([]);
      });
  }, []);

  useEffect(() => {
    const fetchDash = async () => {
      try {
        setLoadingDash(true);
        const params = new URLSearchParams();
        params.set("limit", "500");
        params.set("from", range.from);
        params.set("to", range.to);
        const res = await fetch(`/api/labtech/samples?${params.toString()}`, {
          headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
        });
        const json = await res.json();
        const rows = Array.isArray(json) ? json : json?.data || [];
        setDashSamples(rows);
      } catch {
        setDashSamples([]);
      } finally {
        setLoadingDash(false);
      }
    };
    fetchDash();
  }, [range.from, range.to]);

  useEffect(() => {
    api
      .get(`/lab/dashboard/kpis`)
      .then(({ data }) => {
        if (data && typeof data === "object") {
          setKpis(data);
        }
      })
      .catch((error) => {
        console.error("Failed to fetch KPIs:", error);
      });
  }, []);

  const fallbackPending = recentSamples.filter(
    (s: any) => s.status === "pending" || s.status === "received"
  ).length;
  const fallbackCompletedToday = recentSamples.filter(
    (s: any) => s.status === "completed"
  ).length;

  const pendingFallback = kpis.pending || fallbackPending;
  const completedTodayFallback = kpis.completedToday || fallbackCompletedToday;

  const source = (dashSamples && dashSamples.length ? dashSamples : recentSamples) as any[];
  const toDayStr = todayIso;
  const statusOf = (s: any) => (s?.status || "").toLowerCase();
  const priorityOf = (s: any) => (s?.priority || "").toLowerCase();
  const getDate = (s: any) => {
    const dateValue = s.createdAt || s.receivedAt || s.updatedAt;
    const date = dateValue ? new Date(dateValue) : new Date();
    return isNaN(date.getTime()) ? new Date() : date;
  };

  const counts = {
    total: source.length,
    received: source.filter((s) => ["received", "pending"].includes(statusOf(s))).length,
    inProgress: source.filter((s) => ["in-progress", "processing"].includes(statusOf(s))).length,
    completed: source.filter((s) => statusOf(s) === "completed").length,
    pending: source.filter((s) => ["received", "pending"].includes(statusOf(s))).length,
    urgent: source.filter((s) => priorityOf(s) === "urgent").length,
    completedToday: source.filter((s) => {
      if (statusOf(s) !== "completed") return false;
      const dateValue = s.completedAt || s.updatedAt || s.createdAt;
      if (!dateValue) return false;
      const date = new Date(dateValue);
      if (isNaN(date.getTime())) return false;
      return date.toISOString().slice(0, 10) === toDayStr;
    }).length,
  };

  const testsTotal = source.reduce(
    (sum, s: any) => sum + (s.tests && s.tests.length ? s.tests.length : 0),
    0
  );

  const perDayMap = new Map<string, number>();
  for (const s of source) {
    const d = getDate(s);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(
      d.getDate()
    ).padStart(2, "0")}`;
    perDayMap.set(key, (perDayMap.get(key) || 0) + 1);
  }
  const samplesPerDay = Array.from(perDayMap.entries())
    .sort((a, b) => new Date(a[0]).getTime() - new Date(b[0]).getTime())
    .map(([date, value]) => ({ date, value }));

  const statusComparison = [
    { name: "Received", amount: counts.received },
    { name: "Processing", amount: counts.inProgress },
    { name: "Completed", amount: counts.completed },
  ];

  return (
    <div className="p-4 md:p-6 w-full max-w-full mx-0 space-y-6 bg-background text-foreground min-h-screen">
      <PageHeader
        title="Lab Technician Dashboard"
        description="Manage samples, tests, and laboratory operations"
        icon={<FlaskConical className="h-5 w-5" />}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Button variant="outline" size="sm" onClick={() => onViewChange("sample-intake")}>
              <TestTube2 className="h-4 w-4 mr-1.5" />
              Sample Intake
            </Button>
            <Button size="sm" onClick={() => onViewChange("result-entry")}>
              <Microscope className="h-4 w-4 mr-1.5" />
              Result Entry
            </Button>
          </div>
        }
      />

      <Card>
        <CardContent className="p-4 flex flex-wrap items-center gap-3">
          <Filter className="h-4 w-4 text-muted-foreground" />
          <Input
            type="date"
            value={range.from}
            onChange={(e) => setRange({ ...range, from: e.target.value })}
            className="w-40"
          />
          <span className="text-muted-foreground">—</span>
          <Input
            type="date"
            value={range.to}
            onChange={(e) => setRange({ ...range, to: e.target.value })}
            className="w-40"
          />
          <Button
            variant="outline"
            onClick={() => setRange((r) => ({ ...r }))}
            disabled={loadingDash}
          >
            Apply
          </Button>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        <StatCard
          label="Total Samples"
          value={counts.total.toLocaleString()}
          icon={<Layers className="h-5 w-5" />}
          tone="primary"
        />
        <StatCard
          label="Completed"
          value={counts.completed.toLocaleString()}
          icon={<CheckCircle2 className="h-5 w-5" />}
          tone="success"
        />
        <StatCard
          label="Pending"
          value={(counts.pending || pendingFallback).toLocaleString()}
          icon={<Clock className="h-5 w-5" />}
          tone="warning"
        />
        <StatCard
          label="Tests in Range"
          value={testsTotal.toLocaleString()}
          icon={<FlaskConical className="h-5 w-5" />}
          tone="secondary"
        />
        <StatCard
          label="Received"
          value={counts.received.toLocaleString()}
          icon={<Inbox className="h-5 w-5" />}
          tone="primary"
        />
        <StatCard
          label="Completed Today"
          value={(counts.completedToday || completedTodayFallback).toLocaleString()}
          icon={<CalendarCheck className="h-5 w-5" />}
          tone="success"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base font-semibold">Samples Per Day</CardTitle>
          </CardHeader>
          <CardContent className="p-4 pt-0">
            <div className="w-full h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={samplesPerDay} margin={{ top: 12, right: 20, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                  <XAxis dataKey="date" tick={{ fontSize: 12, fill: "hsl(var(--muted-foreground))" }} />
                  <YAxis tick={{ fontSize: 12, fill: "hsl(var(--muted-foreground))" }} />
                  <RTooltip
                    contentStyle={{
                      backgroundColor: "hsl(var(--card))",
                      borderColor: "hsl(var(--border))",
                      color: "hsl(var(--foreground))",
                    }}
                    formatter={(v: any) => [Number(v).toLocaleString(), "Samples"]}
                  />
                  <Bar dataKey="value" fill="#0369A1" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base font-semibold">Status Distribution</CardTitle>
          </CardHeader>
          <CardContent className="p-4 pt-0">
            <div className="w-full h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={statusComparison} margin={{ top: 12, right: 20, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                  <XAxis dataKey="name" tick={{ fontSize: 12, fill: "hsl(var(--muted-foreground))" }} />
                  <YAxis tick={{ fontSize: 12, fill: "hsl(var(--muted-foreground))" }} />
                  <RTooltip
                    contentStyle={{
                      backgroundColor: "hsl(var(--card))",
                      borderColor: "hsl(var(--border))",
                      color: "hsl(var(--foreground))",
                    }}
                    formatter={(v: any, _n: any, item: any) => [
                      Number(v).toLocaleString(),
                      item?.payload?.name || "Count",
                    ]}
                  />
                  <Bar dataKey="amount" fill="#0EA5E9" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base font-semibold">Quick Actions</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-2">
          <Button variant="outline" size="sm" onClick={() => onViewChange("sample-intake")}>
            <TestTube2 className="h-4 w-4 mr-1.5" />
            New Sample Intake
          </Button>
          <Button variant="outline" size="sm" onClick={() => onViewChange("sample-tracking")}>
            <Clock className="h-4 w-4 mr-1.5" />
            Sample Tracking
          </Button>
          <Button variant="outline" size="sm" onClick={() => onViewChange("result-entry")}>
            <Microscope className="h-4 w-4 mr-1.5" />
            Enter Results
          </Button>
          <Button variant="outline" size="sm" onClick={() => onViewChange("report-generator")}>
            <FileText className="h-4 w-4 mr-1.5" />
            Generate Reports
          </Button>
        </CardContent>
      </Card>
    </div>
  );
};

export default LabTechnicianDashboard;
