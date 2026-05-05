import { useState } from "react";
import { ChevronDown, ChevronUp, Info } from "lucide-react";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";

interface TwinSphereSectionPreambleProps {
  title: string;
  description: string;
  details?: string;
  icon?: React.ReactNode;
}

export function TwinSphereSectionPreamble({ 
  title, 
  description, 
  details,
  icon 
}: TwinSphereSectionPreambleProps) {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <div className="p-3 sm:p-4 rounded-lg bg-primary/5 border border-primary/20 mb-4 sm:mb-6">
      <div className="flex items-start gap-2 sm:gap-3">
        <div className="p-1.5 sm:p-2 rounded-lg bg-primary/10 shrink-0">
          {icon || <Info className="h-4 w-4 sm:h-5 sm:w-5 text-primary" />}
        </div>
        <div className="flex-1 min-w-0">
          <h3 className="font-semibold text-sm sm:text-base text-foreground mb-1">{title}</h3>
          <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">{description}</p>
          
          {details && (
            <Collapsible open={isOpen} onOpenChange={setIsOpen}>
              <CollapsibleTrigger className="flex items-center gap-1 text-xs text-primary mt-2 hover:underline">
                {isOpen ? (
                  <>
                    <ChevronUp className="h-3 w-3" />
                    Hide details
                  </>
                ) : (
                  <>
                    <ChevronDown className="h-3 w-3" />
                    Learn more about interpretation
                  </>
                )}
              </CollapsibleTrigger>
              <CollapsibleContent className="mt-2">
                <div className="text-xs sm:text-sm text-muted-foreground bg-background/50 p-2 sm:p-3 rounded border leading-relaxed">
                  {details}
                </div>
              </CollapsibleContent>
            </Collapsible>
          )}
        </div>
      </div>
    </div>
  );
}
