import { useGetStats } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from "recharts";
import { BrainCircuit, Target, Award, CheckCircle } from "lucide-react";

export default function Stats() {
  const { data: stats, isLoading } = useGetStats();

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="h-8 w-48 bg-muted rounded animate-pulse"></div>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map(i => <Card key={i} className="h-32 animate-pulse" />)}
        </div>
      </div>
    );
  }

  const scoreColorStr = (score: number | null) => {
    if (score === null) return "var(--muted-foreground)";
    if (score >= 75) return "hsl(var(--success))";
    if (score >= 50) return "hsl(var(--warning))";
    return "hsl(var(--destructive))";
  };

  const scoreColorClass = (score: number | null) => {
    if (score === null) return "text-muted-foreground";
    if (score >= 75) return "text-success";
    if (score >= 50) return "text-warning";
    return "text-destructive";
  };

  const chartData = stats?.categoryBreakdown.map(cat => ({
    name: cat.category,
    score: cat.averageScore ? Math.round(cat.averageScore) : 0,
    count: cat.count
  })) || [];

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Your Progress</h1>
        <p className="text-muted-foreground mt-1">Detailed performance metrics across all practice sessions.</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between mb-4">
              <Target className="h-5 w-5 text-muted-foreground" />
              <span className="text-sm font-medium text-muted-foreground uppercase tracking-wider">Sessions</span>
            </div>
            <div className="text-3xl font-bold">{stats?.totalSessions}</div>
            <p className="text-sm text-muted-foreground mt-1">{stats?.completedSessions} fully completed</p>
          </CardContent>
        </Card>
        
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between mb-4">
              <CheckCircle className="h-5 w-5 text-muted-foreground" />
              <span className="text-sm font-medium text-muted-foreground uppercase tracking-wider">Answers</span>
            </div>
            <div className="text-3xl font-bold">{stats?.totalAttempts}</div>
            <p className="text-sm text-muted-foreground mt-1">Total questions answered</p>
          </CardContent>
        </Card>

        <Card className="sm:col-span-2 md:col-span-2 bg-primary text-primary-foreground">
          <CardContent className="p-6 flex items-center justify-between h-full">
            <div>
              <div className="flex items-center gap-2 mb-2">
                <Award className="h-5 w-5 text-primary-foreground/80" />
                <span className="text-sm font-medium text-primary-foreground/80 uppercase tracking-wider">Overall Average</span>
              </div>
              <div className="text-5xl font-bold tracking-tighter">
                {stats?.averageScore ? Math.round(stats?.averageScore) : "--"}
              </div>
            </div>
            <BrainCircuit className="h-20 w-20 text-primary-foreground/20" />
          </CardContent>
        </Card>
      </div>

      <Card className="border-2 shadow-sm">
        <CardHeader>
          <CardTitle>Performance by Category</CardTitle>
          <CardDescription>Average scores across different interview topics</CardDescription>
        </CardHeader>
        <CardContent className="pt-4 h-[400px]">
          {chartData.length > 0 ? (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 20, right: 30, left: 0, bottom: 5 }}>
                <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 12 }} dy={10} />
                <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 12 }} domain={[0, 100]} />
                <Tooltip 
                  cursor={{ fill: 'rgba(0,0,0,0.05)' }}
                  content={({ active, payload }) => {
                    if (active && payload && payload.length) {
                      return (
                        <div className="bg-popover border text-popover-foreground p-3 rounded-lg shadow-lg">
                          <p className="font-semibold mb-1">{payload[0].payload.name}</p>
                          <div className="flex flex-col gap-1 text-sm">
                            <span className="flex justify-between gap-4">
                              <span className="text-muted-foreground">Score:</span> 
                              <span className={`font-bold ${scoreColorClass(payload[0].value as number)}`}>{payload[0].value}</span>
                            </span>
                            <span className="flex justify-between gap-4">
                              <span className="text-muted-foreground">Answers:</span> 
                              <span className="font-medium">{payload[0].payload.count}</span>
                            </span>
                          </div>
                        </div>
                      );
                    }
                    return null;
                  }}
                />
                <Bar dataKey="score" radius={[4, 4, 0, 0]} maxBarSize={60}>
                  {chartData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={scoreColorStr(entry.score)} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-full flex items-center justify-center text-muted-foreground">
              No data available. Complete some sessions first.
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
