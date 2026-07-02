import { useListSessions } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Play, History, ArrowRight } from "lucide-react";
import { Link } from "wouter";

export default function Sessions() {
  const { data: sessions, isLoading } = useListSessions();

  const scoreColor = (score: number | null) => {
    if (score === null) return "text-muted-foreground";
    if (score >= 75) return "text-success";
    if (score >= 50) return "text-warning";
    return "text-destructive";
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Practice Sessions</h1>
          <p className="text-muted-foreground mt-1">Review your past interviews and track improvement over time.</p>
        </div>
        <Button asChild size="lg">
          <Link href="/sessions/new">
            <Play className="mr-2 h-4 w-4" />
            New Session
          </Link>
        </Button>
      </div>

      {isLoading ? (
        <div className="space-y-4">
          {[1, 2, 3].map(i => (
            <Card key={i} className="animate-pulse">
              <CardHeader className="h-20" />
            </Card>
          ))}
        </div>
      ) : sessions?.length === 0 ? (
        <div className="text-center py-16 border rounded-lg bg-muted/20">
          <History className="mx-auto h-12 w-12 text-muted-foreground mb-4 opacity-50" />
          <h3 className="text-xl font-medium mb-2">No sessions yet</h3>
          <p className="text-muted-foreground mb-6">Start your first practice session to get AI feedback.</p>
          <Button asChild>
            <Link href="/sessions/new">Start Practice</Link>
          </Button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4">
          {sessions?.map(session => (
            <Link key={session.id} href={`/sessions/${session.id}`}>
              <Card className="hover:border-primary/50 transition-colors cursor-pointer group">
                <CardContent className="p-6 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <h3 className="text-lg font-semibold group-hover:text-primary transition-colors">{session.title}</h3>
                      {session.status === 'in_progress' ? (
                        <Badge variant="secondary" className="bg-primary/10 text-primary hover:bg-primary/20">In Progress</Badge>
                      ) : (
                        <Badge variant="outline">Completed</Badge>
                      )}
                      {session.category && <Badge variant="outline">{session.category}</Badge>}
                    </div>
                    <p className="text-sm text-muted-foreground">
                      Started {new Date(session.createdAt).toLocaleDateString()} &middot; {session.answeredQuestions} of {session.totalQuestions} questions answered
                    </p>
                  </div>
                  <div className="flex items-center gap-6">
                    {session.status === 'completed' && (
                      <div className="text-right">
                        <div className="text-xs text-muted-foreground mb-1 uppercase tracking-wider font-medium">Avg Score</div>
                        <div className={`text-2xl font-bold ${scoreColor(session.averageScore)}`}>
                          {session.averageScore ? `${Math.round(session.averageScore)}` : "--"}
                        </div>
                      </div>
                    )}
                    <Button variant="ghost" size="icon" className="group-hover:translate-x-1 transition-transform">
                      <ArrowRight className="h-5 w-5" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
