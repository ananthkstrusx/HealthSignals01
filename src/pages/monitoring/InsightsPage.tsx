import { Sparkles } from "lucide-react";
import { InsightMomentsPanel } from "./components/InsightMomentsPanel";

const InsightsPage = () => {
  return (
    <div className="container mx-auto py-6 space-y-6">
      <div className="flex items-center gap-3">
        <Sparkles className="h-8 w-8 text-primary" />
        <div>
          <h1 className="text-3xl font-bold">AI Insights</h1>
          <p className="text-muted-foreground">
            AI-generated clinical summaries and actionable insights
          </p>
        </div>
      </div>
      <InsightMomentsPanel />
    </div>
  );
};

export default InsightsPage;
