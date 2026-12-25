import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  Brain,
  Info,
  RefreshCw,
  Sparkles,
  TrendingUp,
} from 'lucide-react';
import {
  Area,
  CartesianGrid,
  ComposedChart,
  Legend,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useData } from '@/context/DataContext';
import { useAuth } from '@/context/AuthContext';
import { apiRequest } from '@/lib/api';
import { computeClientMLAnalysis, type MLAnalysisResult } from '@/lib/analytics';
import { PageHeader, StatCard } from '@/components/shared/SharedUI';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/inputs';

const TOOLTIP_STYLE = {
  backgroundColor: '#171717',
  borderColor: 'rgba(255,255,255,0.1)',
  borderRadius: 12,
  fontSize: 12,
  boxShadow: '0 12px 32px -12px rgba(0,0,0,0.75)',
};

export function InsightsPage() {
  const { data } = useData();
  const { session } = useAuth();
  const [backendResult, setBackendResult] = useState<MLAnalysisResult | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const clientAnalysis = useMemo(
    () => computeClientMLAnalysis(data.tasks, data.workouts, data.habits, data.habitLogs),
    [data.tasks, data.workouts, data.habits, data.habitLogs]
  );

  const runBackendML = async () => {
    setRefreshing(true);
    try {
      const res = await apiRequest<Omit<MLAnalysisResult, 'source'>>(
        '/api/insights/analyze',
        {
          method: 'POST',
          body: JSON.stringify({
            tasks: data.tasks,
            workouts: data.workouts,
            habits: data.habits,
            habit_logs: data.habitLogs,
          }),
        },
        session?.access_token
      );
      if (res && typeof res.sampleSizeDays === 'number') {
        setBackendResult({
          ...res,
          source: 'backend-sklearn',
          trendSeries: res.trendSeries.map((p) => ({ ...p, label: p.date.slice(5) })),
          forecastSeries: res.forecastSeries.map((p) => ({ ...p, label: p.date.slice(5) })),
        });
      } else {
        setBackendResult(null);
      }
    } finally {
      setRefreshing(false);
    }
  };

  useEffect(() => {
    runBackendML();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data.tasks.length, data.workouts.length, data.habitLogs.length]);

  const ml = backendResult ?? clientAnalysis;

  const combinedChartData = useMemo(() => {
    const actualRows = ml.trendSeries.map((r) => ({
      label: r.label,
      actual: r.actual,
      movingAverage: r.movingAverage,
      forecast: null as number | null,
    }));
    const forecastRows = ml.forecastSeries.map((f) => ({
      label: f.label,
      actual: null as number | null,
      movingAverage: null as number | null,
      forecast: f.predicted,
    }));
    return [...actualRows, ...forecastRows];
  }, [ml.trendSeries, ml.forecastSeries]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="AI Insights & ML Analytics"
        description="Lightweight models grounded strictly in your historical records. No medical claims, body-weight predictions, or fabricated data."
        actions={
          <div className="flex items-center gap-2">
            <Badge variant={ml.source === 'backend-sklearn' ? 'success' : 'accent'}>
              {ml.source === 'backend-sklearn' ? 'FastAPI · scikit-learn' : 'Client Analytics Engine'}
            </Badge>
            <Button variant="outline" size="sm" onClick={runBackendML} disabled={refreshing}>
              <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin' : ''}`} />
              Re-analyze
            </Button>
          </div>
        }
      />

      {/* Disclaimer */}
      <div className="flex items-start gap-2.5 rounded-xl border border-border bg-background-secondary/60 px-4 py-3 text-xs text-muted-foreground">
        <Info className="h-4 w-4 text-zinc-400 shrink-0 mt-0.5" />
        <span>{ml.note}</span>
      </div>

      {/* Overview Metrics */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label="History Span" value={`${ml.sampleSizeDays}d`} sublabel={`${ml.activeDays} active days logged`} icon={Brain} accent="primary" />
        <StatCard
          label="Forecast Readiness"
          value={ml.models.weeklyForecast.available ? 'Ready' : 'Pending'}
          sublabel={
            ml.models.weeklyForecast.available
              ? `Conf. ${Math.round((ml.models.weeklyForecast.confidence ?? 0) * 100)}%`
              : 'Need ≥ 14 days'
          }
          icon={TrendingUp}
          accent={ml.models.weeklyForecast.available ? 'emerald' : 'amber'}
        />
        <StatCard
          label="Pattern Clusters"
          value={ml.models.clustering.available ? ml.models.clustering.clusters?.length ?? 0 : '—'}
          sublabel={ml.models.clustering.available ? 'Activity groupings' : 'Need ≥ 14 days'}
          icon={Sparkles}
          accent="cyan"
        />
        <StatCard
          label="Unusual Days"
          value={ml.models.anomalyDetection.available ? ml.models.anomalyDetection.anomalies?.length ?? 0 : '—'}
          sublabel={ml.models.anomalyDetection.available ? 'Relative to baseline' : 'Need ≥ 14 days'}
          icon={AlertCircle}
          accent="rose"
        />
      </div>

      {/* Actual vs Moving Average vs Forecast */}
      <Card>
        <CardHeader>
          <CardTitle>Actual Activity vs. 7-Day Moving Average & Forecast</CardTitle>
          <CardDescription>
            Solid lines = actual recorded data · Dashed cyan line = 7-day model forecast (only shown when ≥14 days exist)
          </CardDescription>
        </CardHeader>
        <CardContent className="h-80">
          {combinedChartData.length === 0 ? (
            <div className="flex h-full items-center justify-center text-xs text-muted-foreground">
              Insufficient historical data. Log tasks, workouts, and habits to populate trends.
            </div>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={combinedChartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" vertical={false} />
                <XAxis dataKey="label" stroke="#a2a2a2" fontSize={11} axisLine={false} tickLine={false} />
                <YAxis domain={[0, 100]} stroke="#a2a2a2" fontSize={11} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={TOOLTIP_STYLE} />
                <Legend />
                <Area type="monotone" dataKey="actual" name="Actual Score" fill="#717171" fillOpacity={0.22} stroke="#999999" strokeWidth={2.2} />
                <Line type="monotone" dataKey="movingAverage" name="7-Day Moving Avg" stroke="#10B981" strokeWidth={2} dot={false} />
                <Line type="monotone" dataKey="forecast" name="Model Forecast" stroke="#afafaf" strokeWidth={2.5} strokeDasharray="5 5" dot={{ r: 3, fill: '#afafaf' }} />
              </ComposedChart>
            </ResponsiveContainer>
          )}
        </CardContent>
      </Card>

      {/* AI-Generated Grounded Insights */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
        {ml.insights.map((ins, i) => (
          <Card key={i} className="p-4 space-y-1.5">
            <Badge variant={ins.type === 'positive' ? 'success' : ins.type === 'warning' ? 'warning' : 'accent'}>
              {ins.type === 'positive' ? 'Momentum' : 'Observation'}
            </Badge>
            <h3 className="text-sm font-semibold">{ins.title}</h3>
            <p className="text-xs text-muted-foreground leading-relaxed">{ins.body}</p>
          </Card>
        ))}
      </div>

      {/* Clusters & Habit Probability Classifier */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Activity Pattern Clustering</CardTitle>
            <CardDescription>{ml.models.clustering.limitation ?? ml.models.clustering.reason}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {!ml.models.clustering.available ? (
              <p className="text-xs text-muted-foreground py-6 text-center">{ml.models.clustering.reason}</p>
            ) : (
              ml.models.clustering.clusters?.map((c) => (
                <div key={c.label} className="rounded-lg border border-border/60 p-3 flex items-center justify-between">
                  <div>
                    <div className="text-xs font-semibold">{c.label}</div>
                    <div className="text-[11px] text-muted-foreground mt-0.5">
                      Avg {c.avgTasks} tasks · {c.avgWorkouts} workouts · {c.avgHabits} habits
                    </div>
                  </div>
                  <Badge variant="muted">{c.days} day(s)</Badge>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Habit Completion Likelihood</CardTitle>
            <CardDescription>{ml.models.habitClassifier.limitation ?? ml.models.habitClassifier.reason}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {!ml.models.habitClassifier.available ? (
              <p className="text-xs text-muted-foreground py-6 text-center">{ml.models.habitClassifier.reason}</p>
            ) : (
              ml.models.habitClassifier.predictions?.map((p) => (
                <div key={p.habitId} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium">{p.name}</span>
                    <span className="text-muted-foreground">
                      {p.completionProbability}% · {p.currentStreak}d streak
                    </span>
                  </div>
                  <Progress value={p.completionProbability} indicatorClassName="bg-zinc-500" />
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>

      {/* Anomaly Detection */}
      <Card>
        <CardHeader>
          <CardTitle>Activity Change Highlights (Anomaly Check)</CardTitle>
          <CardDescription>{ml.models.anomalyDetection.limitation ?? ml.models.anomalyDetection.reason}</CardDescription>
        </CardHeader>
        <CardContent>
          {!ml.models.anomalyDetection.available ? (
            <p className="text-xs text-muted-foreground py-3">{ml.models.anomalyDetection.reason}</p>
          ) : (ml.models.anomalyDetection.anomalies?.length ?? 0) === 0 ? (
            <p className="text-xs text-muted-foreground py-3">No unusual deviations detected relative to your baseline.</p>
          ) : (
            <div className="flex flex-wrap gap-2">
              {ml.models.anomalyDetection.anomalies?.map((a) => (
                <div key={a.date} className="rounded-lg border border-border/60 bg-background-secondary/40 px-3 py-2 text-xs">
                  <div className="font-semibold">{a.date}</div>
                  <div className="text-[11px] text-muted-foreground">
                    Score {a.activityScore} · {a.tasks} tasks · {a.workouts} workouts
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
