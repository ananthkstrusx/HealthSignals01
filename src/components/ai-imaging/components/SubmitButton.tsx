
import React from "react";
import { Button } from "@/components/ui/button";
import { Loader2, Brain } from "lucide-react";

interface SubmitButtonProps {
  isLoading: boolean;
}

export function SubmitButton({ isLoading }: SubmitButtonProps) {
  return (
    <Button 
      type="submit" 
      disabled={isLoading}
      className="w-full bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700"
    >
      {isLoading ? (
        <>
          <Loader2 className="mr-2 h-4 w-4 animate-spin" /> 
          Analyzing with AI...
        </>
      ) : (
        <>
          <Brain className="mr-2 h-4 w-4" /> 
          Analyze with AI
        </>
      )}
    </Button>
  );
}
