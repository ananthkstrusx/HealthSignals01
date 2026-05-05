import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { ChevronDown, ChevronUp } from 'lucide-react';
import { LucideIcon } from 'lucide-react';

interface NodeItem {
  id: string;
  label: string;
  icon: LucideIcon;
  content: React.ReactNode;
  index: number;
}

interface MobileAIBVMWorkflowProps {
  nodes: NodeItem[];
  activeNode: string;
  onNodeChange: (nodeId: string) => void;
  className?: string;
}

export const MobileAIBVMWorkflow: React.FC<MobileAIBVMWorkflowProps> = ({
  nodes,
  activeNode,
  onNodeChange,
  className = ""
}) => {
  const [isNodesExpanded, setIsNodesExpanded] = useState(false);

  const activeNodeData = nodes.find(node => node.id === activeNode);

  // Mobile accordion-style workflow for small screens
  const MobileAccordionWorkflow = () => (
    <div className="sm:hidden space-y-2">
      <Button
        variant="outline"
        onClick={() => setIsNodesExpanded(!isNodesExpanded)}
        className="w-full justify-between"
      >
        <div className="flex items-center gap-2">
          {activeNodeData?.icon && <activeNodeData.icon className="h-4 w-4" />}
          <span>{activeNodeData?.label}</span>
          <span className="text-xs bg-primary text-primary-foreground px-2 py-0.5 rounded-full">
            Node {(activeNodeData?.index || 0) + 1}
          </span>
        </div>
        {isNodesExpanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
      </Button>

      {isNodesExpanded && (
        <div className="space-y-1 border rounded-lg p-2">
          {nodes.map((node) => (
            <div key={node.id}>
              <Button
                variant={activeNode === node.id ? 'default' : 'ghost'}
                onClick={() => {
                  onNodeChange(node.id);
                  setIsNodesExpanded(false);
                }}
                className="w-full justify-start"
              >
                <div className="flex items-center gap-2 w-full">
                  <node.icon className="h-4 w-4" />
                  <span className="flex-1 text-left">{node.label}</span>
                  <span className="bg-muted text-muted-foreground text-xs px-2 py-0.5 rounded-full">
                    {node.index + 1}
                  </span>
                </div>
              </Button>
              {node.index < nodes.length - 1 && (
                <div className="flex justify-center py-1">
                  <div className="text-muted-foreground text-xs">↓</div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      <div className="mt-4">
        {activeNodeData?.content}
      </div>
    </div>
  );

  // Responsive workflow with wrapping buttons
  const ResponsiveWorkflow = () => (
    <div className={className}>
      <div className="flex flex-wrap gap-2 mb-6">
        {nodes.map((node) => (
          <button
            key={node.id}
            onClick={() => onNodeChange(node.id)}
            className={`flex items-center gap-2 px-3 py-2 border rounded-lg transition-all duration-200 ${
              activeNode === node.id 
                ? 'ring-2 ring-primary bg-primary/5 text-primary' 
                : 'hover:shadow-md hover:bg-accent'
            }`}
          >
            <node.icon className="h-4 w-4" />
            <span className="text-sm font-medium">{node.label}</span>
            <span className="text-xs bg-muted text-muted-foreground px-1.5 py-0.5 rounded-full">
              {node.index + 1}
            </span>
          </button>
        ))}
      </div>
      
      <div>
        {activeNodeData?.content}
      </div>
    </div>
  );

  return <ResponsiveWorkflow />;
};