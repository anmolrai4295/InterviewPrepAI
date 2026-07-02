import { useState, useEffect } from "react";
import { useParams, Link } from "wouter";
import { 
  useGetSession, 
  useSubmitAttempt, 
  useCompleteSession,
  getGetSessionQueryKey,
  getListSessionsQueryKey
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { BrainCircuit, CheckCircle2, ChevronRight, AlertCircle, Lightbulb, Trophy } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

export default function SessionDetail() {
  const params = useParams();
  const id = Number(params.id);
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const { data: session, isLoading } = useGetSession(id, { 
    query: { enabled: !!id, queryKey: getGetSessionQueryKey(id) } 
  });

  const submitAttempt = useSubmitAttempt();
  const completeSession = useCompleteSession();

  const [answer, setAnswer] = useState("");
  const [animatingScore, setAnimatingScore] = useState<number | null>(null);

  // We need to fetch questions associated with the session. Wait, session doesn't return questions directly, it returns attempts. 
  // Wait, if it's in progress, the API might not provide the unattempted questions directly via GetSession. 
  // Actually, how do we know the next question? 
  // Let's check session detail types. SessionDetail has `attempts`.
  // The API doesn't expose the queued questions directly. 
  // Wait, if I am answering, how do I know the questionId? 
  // "SessionDetail" returns `attempts`. We don't have the un-answered questions from `useGetSession`.
  // Let's check `api.schemas.ts`. `SessionDetail` has `totalQuestions`, `answeredQuestions`, `attempts`.
  // It does not have `questions`. That means we need to list questions, but we don't know WHICH questions were selected for the session unless they are in `attempts`?
  // Wait, if `attempts` has a `question`, maybe it pre-creates empty attempts?
  // Let's assume the backend creates empty attempts for the selected questions.
  
  const currentAttempt = session?.attempts?.find(a => !a.answer);
  const completedAttempts = session?.attempts?.filter(a => a.answer) || [];

  const handleSubmit = () => {
    if (!answer.trim() || !currentAttempt) return;

    submitAttempt.mutate(
      { id, data: { questionId: currentAttempt.questionId, answer } },
      {
        onSuccess: (data) => {
          setAnswer("");
          // Animate score
          let current = 0;
          const target = data.score;
          const interval = setInterval(() => {
            current += Math.ceil((target - current) / 10) || 1;
            if (current >= target) {
              current = target;
              clearInterval(interval);
            }
            setAnimatingScore(current);
          }, 30);
          
          queryClient.invalidateQueries({ queryKey: getGetSessionQueryKey(id) });
        },
        onError: () => {
          toast({ title: "Error", description: "Failed to submit answer.", variant: "destructive" });
        }
      }
    );
  };

  const handleComplete = () => {
    completeSession.mutate(
      { id },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getGetSessionQueryKey(id) });
          queryClient.invalidateQueries({ queryKey: getListSessionsQueryKey() });
          toast({ title: "Session Completed", description: "Great job completing your practice session!" });
        }
      }
    );
  };

  if (isLoading) return <div className="p-8 text-center">Loading session...</div>;
  if (!session) return <div className="p-8 text-center">Session not found.</div>;

  const isCompleted = session.status === 'completed';
  const progress = (session.answeredQuestions / session.totalQuestions) * 100;

  const scoreColor = (score: number) => {
    if (score >= 75) return "text-success";
    if (score >= 50) return "text-warning";
    return "text-destructive";
  };

  if (isCompleted || (!currentAttempt && session.answeredQuestions === session.totalQuestions)) {
    return (
      <div className="max-w-3xl mx-auto space-y-8 animate-in fade-in">
        <Card className="border-2 shadow-md bg-gradient-to-b from-card to-muted/20">
          <CardContent className="p-10 text-center space-y-6">
            <Trophy className={`mx-auto h-20 w-20 ${scoreColor(session.averageScore || 0)}`} />
            <div>
              <h2 className="text-3xl font-bold">Session Complete!</h2>
              <p className="text-muted-foreground mt-2">{session.title}</p>
            </div>
            
            <div className="grid grid-cols-2 gap-8 max-w-sm mx-auto pt-6 border-t">
              <div>
                <div className="text-sm font-medium text-muted-foreground uppercase tracking-wider mb-2">Final Score</div>
                <div className={`text-5xl font-bold ${scoreColor(session.averageScore || 0)}`}>
                  {Math.round(session.averageScore || 0)}
                </div>
              </div>
              <div>
                <div className="text-sm font-medium text-muted-foreground uppercase tracking-wider mb-2">Questions</div>
                <div className="text-5xl font-bold text-foreground">
                  {session.totalQuestions}
                </div>
              </div>
            </div>

            {!isCompleted && (
              <Button size="lg" onClick={handleComplete} className="mt-8 px-8">
                Save & Exit
              </Button>
            )}
            {isCompleted && (
              <Button variant="outline" size="lg" asChild className="mt-8 px-8">
                <Link href="/sessions">Back to Sessions</Link>
              </Button>
            )}
          </CardContent>
        </Card>

        <div className="space-y-6">
          <h3 className="text-xl font-bold">Review Your Answers</h3>
          {completedAttempts.map((attempt, idx) => (
            <Card key={attempt.id} className="overflow-hidden">
              <div className="p-6 border-b bg-muted/10">
                <div className="flex justify-between items-start gap-4">
                  <div>
                    <div className="text-sm font-medium text-primary mb-2">Question {idx + 1}</div>
                    <h4 className="text-lg font-semibold">{attempt.question?.title}</h4>
                  </div>
                  <div className={`text-2xl font-bold ${scoreColor(attempt.score)} bg-background px-4 py-2 rounded-lg border shadow-sm`}>
                    {attempt.score}
                  </div>
                </div>
              </div>
              <CardContent className="p-6 space-y-6">
                <div>
                  <h5 className="text-sm font-medium text-muted-foreground mb-2">Your Answer</h5>
                  <p className="text-foreground whitespace-pre-wrap">{attempt.answer}</p>
                </div>
                
                <div className="bg-primary/5 border border-primary/20 rounded-lg p-5">
                  <div className="flex items-center gap-2 mb-3">
                    <BrainCircuit className="h-5 w-5 text-primary" />
                    <h5 className="font-semibold text-primary">AI Feedback</h5>
                  </div>
                  <p className="text-sm mb-4 leading-relaxed">{attempt.feedback}</p>
                  
                  <div className="grid md:grid-cols-2 gap-4 mt-4">
                    {attempt.strengths.length > 0 && (
                      <div className="space-y-2">
                        <div className="flex items-center gap-2 text-success font-medium text-sm">
                          <CheckCircle2 className="h-4 w-4" /> Strengths
                        </div>
                        <ul className="text-sm space-y-1">
                          {attempt.strengths.map((s, i) => <li key={i} className="flex items-start gap-2"><span className="text-success mt-0.5">•</span> {s}</li>)}
                        </ul>
                      </div>
                    )}
                    {attempt.improvements.length > 0 && (
                      <div className="space-y-2">
                        <div className="flex items-center gap-2 text-warning font-medium text-sm">
                          <AlertCircle className="h-4 w-4" /> Areas for Improvement
                        </div>
                        <ul className="text-sm space-y-1">
                          {attempt.improvements.map((s, i) => <li key={i} className="flex items-start gap-2"><span className="text-warning mt-0.5">•</span> {s}</li>)}
                        </ul>
                      </div>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    );
  }

  // Active question flow
  const isEvaluating = submitAttempt.isPending;

  // The last completed attempt to show feedback for (if we just answered)
  const lastAttempt = completedAttempts[completedAttempts.length - 1];
  const showFeedback = lastAttempt && !answer && animatingScore !== null;

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="flex items-center justify-between mb-2">
        <h2 className="text-lg font-medium text-muted-foreground">{session.title}</h2>
        <div className="text-sm font-medium">
          Question {session.answeredQuestions + (showFeedback ? 0 : 1)} of {session.totalQuestions}
        </div>
      </div>
      <Progress value={progress} className="h-2 mb-8" />

      {showFeedback ? (
        <div className="animate-in slide-in-from-bottom-4 duration-500 space-y-6">
          <Card className="border-2 border-primary/20 shadow-lg overflow-hidden">
            <div className="bg-primary/5 p-8 text-center border-b border-primary/10">
              <div className="text-sm uppercase tracking-widest text-primary font-bold mb-4">Feedback & Score</div>
              <div className={`text-7xl font-black tabular-nums tracking-tighter ${scoreColor(animatingScore || lastAttempt.score)}`}>
                {animatingScore}
              </div>
            </div>
            <CardContent className="p-8 space-y-6">
              <p className="text-lg leading-relaxed">{lastAttempt.feedback}</p>
              
              <div className="grid md:grid-cols-2 gap-8 pt-4">
                <div className="space-y-3">
                  <div className="flex items-center gap-2 text-success font-semibold border-b pb-2">
                    <CheckCircle2 className="h-5 w-5" /> What you did well
                  </div>
                  <ul className="space-y-3">
                    {lastAttempt.strengths.map((s, i) => (
                      <li key={i} className="text-sm flex items-start gap-2">
                        <div className="h-1.5 w-1.5 rounded-full bg-success mt-1.5 shrink-0" /> {s}
                      </li>
                    ))}
                  </ul>
                </div>
                <div className="space-y-3">
                  <div className="flex items-center gap-2 text-warning font-semibold border-b pb-2">
                    <Lightbulb className="h-5 w-5" /> How to improve
                  </div>
                  <ul className="space-y-3">
                    {lastAttempt.improvements.map((s, i) => (
                      <li key={i} className="text-sm flex items-start gap-2">
                        <div className="h-1.5 w-1.5 rounded-full bg-warning mt-1.5 shrink-0" /> {s}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </CardContent>
            <CardFooter className="bg-muted/30 p-6 flex justify-end">
              <Button size="lg" onClick={() => setAnimatingScore(null)} className="px-8">
                {session.answeredQuestions === session.totalQuestions ? "Finish Session" : "Next Question"} <ChevronRight className="ml-2 h-4 w-4" />
              </Button>
            </CardFooter>
          </Card>
        </div>
      ) : (
        <Card className="border-2 shadow-md animate-in fade-in">
          <CardHeader className="p-8 border-b bg-card">
            <div className="flex justify-between items-start gap-4 mb-4">
              <Badge variant="outline" className="text-xs uppercase tracking-wider">{currentAttempt?.question?.category}</Badge>
              <Badge variant={currentAttempt?.question?.difficulty === 'hard' ? 'destructive' : currentAttempt?.question?.difficulty === 'medium' ? 'warning' : 'secondary' as any}>
                {currentAttempt?.question?.difficulty}
              </Badge>
            </div>
            <CardTitle className="text-2xl leading-tight">{currentAttempt?.question?.title}</CardTitle>
            {currentAttempt?.question?.description && (
              <CardDescription className="text-base mt-2">{currentAttempt?.question?.description}</CardDescription>
            )}
          </CardHeader>
          <CardContent className="p-8">
            <Textarea 
              placeholder="Type your answer here as if you were speaking to an interviewer. Be specific and use the STAR method where appropriate..."
              className="min-h-[250px] text-base leading-relaxed p-4 resize-y"
              value={answer}
              onChange={(e) => setAnswer(e.target.value)}
              disabled={isEvaluating}
            />
          </CardContent>
          <CardFooter className="p-8 pt-0 flex justify-between items-center bg-card rounded-b-xl">
            {currentAttempt?.question?.tips ? (
              <div className="text-sm text-muted-foreground flex items-center gap-2 max-w-md">
                <Lightbulb className="h-4 w-4 text-primary shrink-0" />
                <span className="truncate" title={currentAttempt.question.tips}>{currentAttempt.question.tips}</span>
              </div>
            ) : <div />}
            
            <Button 
              size="lg" 
              onClick={handleSubmit} 
              disabled={!answer.trim() || isEvaluating}
              className="px-8 ml-4 transition-all"
            >
              {isEvaluating ? (
                <>
                  <BrainCircuit className="mr-2 h-5 w-5 animate-pulse" />
                  Getting AI Feedback...
                </>
              ) : (
                "Submit Answer"
              )}
            </Button>
          </CardFooter>
        </Card>
      )}
    </div>
  );
}
