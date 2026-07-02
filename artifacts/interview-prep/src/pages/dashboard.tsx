import { useGetStats } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Link } from "wouter";
import { Play, TrendingUp, CheckCircle, BrainCircuit, Activity } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function Dashboard() {
  const { data: stats, isLoading } = useGetStats();

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="h-8 w-48 bg-muted rounded animate-pulse"></div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[1, 2, 3].map(i => (
            <Card key={i} className="animate-pulse">
              <CardHeader className="h-16" />
              <CardContent className="h-16" />
            </Card>
          ))}
        </div>
      </div>
    );
  }

  const scoreColor = (score: number | null) => {
    if (score === null) return "text-muted-foreground";
    if (score >= 75) return "text-success";
    if (score >= 50) return "text-warning";
    return "text-destructive";
  };

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Dashboard</h1>
          <p className="text-muted-foreground mt-1">Welcome back. Ready to sharpen your interview skills?</p>
        </div>
        <Button asChild size="lg" className="shadow-sm">
          <Link href="/sessions/new">
            <Play className="mr-2 h-4 w-4" />
            Start Practice
          </Link>
        </Button>
      </div>

      {stats && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">Total Sessions</CardTitle>
              <BrainCircuit className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.totalSessions}</div>
              <p className="text-xs text-muted-foreground mt-1">
                {stats.completedSessions} completed
              </p>
            </CardContent>
          </Card>
          
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">Average Score</CardTitle>
              <TrendingUp className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className={`text-2xl font-bold ${scoreColor(stats.averageScore)}`}>
                {stats.averageScore ? `${Math.round(stats.averageScore)}%` : "N/A"}
              </div>
              <p className="text-xs text-muted-foreground mt-1">
                Across {stats.totalAttempts} answers
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">Recent Activity</CardTitle>
              <Activity className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.recentActivity.length}</div>
              <p className="text-xs text-muted-foreground mt-1">
                Sessions in history
              </p>
            </CardContent>
          </Card>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <Card className="col-span-1">
          <CardHeader>
            <CardTitle>Recent Sessions</CardTitle>
            <CardDescription>Your most recent practice interviews</CardDescription>
          </CardHeader>
          <CardContent>
            {stats?.recentActivity.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground text-sm">
                No sessions yet. Start a practice session to see history.
              </div>
            ) : (
              <div className="space-y-4">
                {stats?.recentActivity.slice(0, 5).map((session) => (
                  <Link key={session.id} href={`/sessions/${session.id}`} className="flex items-center justify-between p-3 rounded-lg border hover:border-primary/50 hover:bg-primary/5 transition-colors group">
                    <div className="flex flex-col">
                      <span className="font-medium group-hover:text-primary transition-colors">{session.title}</span>
                      <span className="text-xs text-muted-foreground flex items-center gap-1">
                        {new Date(session.createdAt).toLocaleDateString()} &middot; {session.status.replace('_', ' ')}
                      </span>
                    </div>
                    <div className="flex items-center gap-3">
                      <div className="text-sm text-muted-foreground">{session.answeredQuestions} Qs</div>
                      {session.averageScore !== null ? (
                        <span className={`font-semibold ${scoreColor(session.averageScore)}`}>
                          {Math.round(session.averageScore)}
                        </span>
                      ) : (
                        <span className="text-muted-foreground text-sm">--</span>
                      )}
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="col-span-1">
          <CardHeader>
            <CardTitle>Category Performance</CardTitle>
            <CardDescription>Your average scores by topic</CardDescription>
          </CardHeader>
          <CardContent>
            {stats?.categoryBreakdown.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground text-sm">
                Complete questions to see category breakdown.
              </div>
            ) : (
              <div className="space-y-4">
                {stats?.categoryBreakdown.map((cat) => (
                  <div key={cat.category} className="flex items-center justify-between">
                    <div className="flex flex-col w-full gap-1">
                      <div className="flex justify-between w-full text-sm">
                        <span className="font-medium">{cat.category}</span>
                        <span className={scoreColor(cat.averageScore)}>
                          {cat.averageScore ? `${Math.round(cat.averageScore)}%` : "No attempts"}
                        </span>
                      </div>
                      <div className="w-full h-2 bg-muted rounded-full overflow-hidden">
                        <div 
                          className={`h-full ${cat.averageScore && cat.averageScore >= 75 ? 'bg-success' : cat.averageScore && cat.averageScore >= 50 ? 'bg-warning' : cat.averageScore !== null ? 'bg-destructive' : 'bg-transparent'}`}
                          style={{ width: `${cat.averageScore || 0}%` }}
                        />
                      </div>
                      <span className="text-xs text-muted-foreground">{cat.count} questions answered</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
