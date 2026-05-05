
import React from "react";
import { Button } from "@/components/ui/button";
import { Loader2, UploadCloud } from "lucide-react";

interface SubmitButtonProps {
  isLoading: boolean;
  disabled: boolean;
}

export function SubmitButton({ isLoading, disabled }: SubmitButtonProps) {
  return (
    <Button 
      type="submit" 
      disabled={isLoading || disabled}
      className="w-full"
    >
      {isLoading ? (
        <>
          <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Processing...
        </>
      ) : (
        <>
          <UploadCloud className="mr-2 h-4 w-4" /> Upload & Analyze
        </>
      )}
    </Button>
  );
}
