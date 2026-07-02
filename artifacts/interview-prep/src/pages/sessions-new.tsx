import { useState } from "react";
import { useLocation } from "wouter";
import { useCreateSession, useListCategories, useListQuestions, getListSessionsQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Play } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

export default function SessionsNew() {
  const [, setLocation] = useLocation();
  const queryClient = useQueryClient();
  const { toast } = useToast();
  
  const { data: categories } = useListCategories();
  
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState<string>("general");
  const [difficulty, setDifficulty] = useState<string>("all");
  
  const { data: questions } = useListQuestions(
    { 
      category: category !== "general" ? category : undefined,
      difficulty: difficulty !== "all" ? difficulty as any : undefined
    }
  );

  const createSession = useCreateSession();

  const handleStart = () => {
    if (!title.trim()) {
      toast({ title: "Title required", description: "Please enter a session title.", variant: "destructive" });
      return;
    }

    // Pick up to 5 random questions
    const availableQuestions = questions || [];
    if (availableQuestions.length === 0) {
      toast({ title: "No questions", description: "No questions match these filters. Try another category.", variant: "destructive" });
      return;
    }

    const shuffled = [...availableQuestions].sort(() => 0.5 - Math.random());
    const selected = shuffled.slice(0, 5).map(q => q.id);

    createSession.mutate(
      { data: { title, category: category !== "general" ? category : undefined, questionIds: selected } },
      {
        onSuccess: (session) => {
          queryClient.invalidateQueries({ queryKey: getListSessionsQueryKey() });
          setLocation(`/sessions/${session.id}`);
        },
        onError: () => {
          toast({ title: "Error", description: "Failed to create session.", variant: "destructive" });
        }
      }
    );
  };

  return (
    <div className="max-w-2xl mx-auto py-8 animate-in fade-in duration-500">
      <Card className="border-2 shadow-lg">
        <CardHeader className="space-y-1 bg-muted/30 border-b pb-6">
          <CardTitle className="text-2xl">New Practice Session</CardTitle>
          <CardDescription className="text-base">Configure your interview environment</CardDescription>
        </CardHeader>
        <CardContent className="p-6 space-y-6">
          <div className="space-y-2">
            <Label htmlFor="title" className="text-base">Session Title</Label>
            <Input 
              id="title" 
              placeholder="e.g. Frontend Engineering Prep" 
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="text-lg py-6"
            />
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-2">
              <Label className="text-base">Focus Category</Label>
              <Select value={category} onValueChange={setCategory}>
                <SelectTrigger className="py-6">
                  <SelectValue placeholder="Select Category" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="general">Mixed (All Categories)</SelectItem>
                  {categories?.map(c => (
                    <SelectItem key={c.slug} value={c.slug}>{c.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            
            <div className="space-y-2">
              <Label className="text-base">Difficulty Level</Label>
              <Select value={difficulty} onValueChange={setDifficulty}>
                <SelectTrigger className="py-6">
                  <SelectValue placeholder="Mixed Difficulty" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Mixed (All Levels)</SelectItem>
                  <SelectItem value="easy">Easy</SelectItem>
                  <SelectItem value="medium">Medium</SelectItem>
                  <SelectItem value="hard">Hard</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          
          <div className="bg-primary/5 border border-primary/20 rounded-lg p-4 mt-6">
            <h4 className="font-medium text-primary mb-1">Session Format</h4>
            <p className="text-sm text-muted-foreground">
              You will be asked 5 random questions matching your filters. You'll receive real-time AI feedback and scoring after each answer.
            </p>
          </div>
        </CardContent>
        <CardFooter className="px-6 py-4 bg-muted/10 border-t flex justify-end">
          <Button 
            size="lg" 
            onClick={handleStart} 
            disabled={createSession.isPending}
            className="w-full sm:w-auto text-lg px-8"
          >
            {createSession.isPending ? "Preparing..." : (
              <>
                <Play className="mr-2 h-5 w-5" />
                Start Interview
              </>
            )}
          </Button>
        </CardFooter>
      </Card>
    </div>
  );
}
