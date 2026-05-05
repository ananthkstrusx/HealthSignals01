/**
 * QA Twin™ Template Selector Component
 * 
 * Allows selection from 10+ default test templates.
 * NLP may select and parameterize templates.
 */

import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { 
  FileText, 
  Shield, 
  Brain, 
  Cog, 
  Link, 
  Scale,
  Search,
  ChevronRight,
  Zap
} from 'lucide-react';
import { TestTemplate } from '@/types/qaTwinTypes';
import { DEFAULT_TEMPLATES, searchTemplates, getTemplatesByCategory } from '@/data/qaTwinDefaultTemplates';

interface TemplateSelectorProps {
  onSelectTemplate: (template: TestTemplate) => void;
  selectedTemplateId?: string;
}

const CategoryIcon = ({ category }: { category: TestTemplate['category'] }) => {
  const icons = {
    security: <Shield className="h-4 w-4" />,
    ai_validation: <Brain className="h-4 w-4" />,
    functional: <Cog className="h-4 w-4" />,
    integration: <Link className="h-4 w-4" />,
    compliance: <Scale className="h-4 w-4" />
  };
  return icons[category] || <FileText className="h-4 w-4" />;
};

const CategoryBadge = ({ category }: { category: TestTemplate['category'] }) => {
  const colors: Record<TestTemplate['category'], string> = {
    security: 'bg-red-500/20 text-red-400 border-red-500/30',
    ai_validation: 'bg-purple-500/20 text-purple-400 border-purple-500/30',
    functional: 'bg-blue-500/20 text-blue-400 border-blue-500/30',
    integration: 'bg-green-500/20 text-green-400 border-green-500/30',
    compliance: 'bg-orange-500/20 text-orange-400 border-orange-500/30'
  };

  const labels: Record<TestTemplate['category'], string> = {
    security: 'Security',
    ai_validation: 'AI Validation',
    functional: 'Functional',
    integration: 'Integration',
    compliance: 'Compliance'
  };

  return (
    <Badge variant="outline" className={`${colors[category]} flex items-center gap-1`}>
      <CategoryIcon category={category} />
      {labels[category]}
    </Badge>
  );
};

const SeverityIndicator = ({ severity }: { severity: string }) => {
  const colors: Record<string, string> = {
    Critical: 'bg-red-500',
    High: 'bg-orange-500',
    Medium: 'bg-yellow-500',
    Low: 'bg-blue-500'
  };

  return (
    <div className={`w-2 h-2 rounded-full ${colors[severity] || colors.Medium}`} />
  );
};

const TemplateItem = ({ 
  template, 
  isSelected, 
  onSelect 
}: { 
  template: TestTemplate; 
  isSelected: boolean; 
  onSelect: () => void;
}) => (
  <div
    className={`p-3 rounded-lg border cursor-pointer transition-all hover:bg-accent/50 ${
      isSelected ? 'border-primary bg-primary/5' : 'border-border'
    }`}
    onClick={onSelect}
  >
    <div className="flex items-start justify-between gap-2">
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 mb-1">
          <SeverityIndicator severity={template.defaultSeverity} />
          <h4 className="font-medium text-sm truncate">{template.name}</h4>
        </div>
        <p className="text-xs text-muted-foreground line-clamp-2">
          {template.description}
        </p>
        <div className="flex items-center gap-2 mt-2 flex-wrap">
          <CategoryBadge category={template.category} />
          <Badge variant="outline" className="text-xs">
            {template.whereEnvironment}
          </Badge>
        </div>
      </div>
      <Button
        size="sm"
        variant={isSelected ? 'default' : 'ghost'}
        className="shrink-0"
      >
        {isSelected ? (
          <>
            <Zap className="h-3 w-3 mr-1" />
            Selected
          </>
        ) : (
          <>
            Use
            <ChevronRight className="h-3 w-3 ml-1" />
          </>
        )}
      </Button>
    </div>
  </div>
);

export function TemplateSelector({ onSelectTemplate, selectedTemplateId }: TemplateSelectorProps) {
  const [searchQuery, setSearchQuery] = useState('');

  const categories = [
    { id: 'security', label: 'Security', icon: Shield, templates: getTemplatesByCategory('security') },
    { id: 'ai_validation', label: 'AI Validation', icon: Brain, templates: getTemplatesByCategory('ai_validation') },
    { id: 'functional', label: 'Functional', icon: Cog, templates: getTemplatesByCategory('functional') },
    { id: 'integration', label: 'Integration', icon: Link, templates: getTemplatesByCategory('integration') },
    { id: 'compliance', label: 'Compliance', icon: Scale, templates: getTemplatesByCategory('compliance') }
  ];

  const searchResults = searchQuery.trim() ? searchTemplates(searchQuery) : null;

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-lg flex items-center gap-2">
          <FileText className="h-5 w-5 text-primary" />
          Default Test Templates
        </CardTitle>
        <CardDescription>
          Select a pre-configured test template or search for specific scenarios
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Search */}
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search templates..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-9"
          />
        </div>

        {/* Search Results or Category Accordion */}
        <ScrollArea className="h-[350px]">
          {searchResults ? (
            <div className="space-y-2">
              <p className="text-xs text-muted-foreground mb-2">
                {searchResults.length} result{searchResults.length !== 1 ? 's' : ''} for "{searchQuery}"
              </p>
              {searchResults.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  <FileText className="h-8 w-8 mx-auto mb-2 opacity-50" />
                  <p>No templates found</p>
                </div>
              ) : (
                searchResults.map(template => (
                  <TemplateItem
                    key={template.id}
                    template={template}
                    isSelected={selectedTemplateId === template.id}
                    onSelect={() => onSelectTemplate(template)}
                  />
                ))
              )}
            </div>
          ) : (
            <Accordion type="single" collapsible defaultValue="security" className="w-full">
              {categories.map(cat => (
                <AccordionItem key={cat.id} value={cat.id} className="border-b-0">
                  <AccordionTrigger className="py-2 px-3 rounded-lg hover:bg-accent/50 hover:no-underline [&[data-state=open]]:bg-accent/30">
                    <div className="flex items-center gap-2">
                      <cat.icon className="h-4 w-4 text-primary" />
                      <span className="font-medium">{cat.label}</span>
                      <Badge variant="secondary" className="ml-1 h-5 px-1.5 text-xs">
                        {cat.templates.length}
                      </Badge>
                    </div>
                  </AccordionTrigger>
                  <AccordionContent className="pt-2 pb-0">
                    <div className="space-y-2 pl-2">
                      {cat.templates.map(template => (
                        <TemplateItem
                          key={template.id}
                          template={template}
                          isSelected={selectedTemplateId === template.id}
                          onSelect={() => onSelectTemplate(template)}
                        />
                      ))}
                    </div>
                  </AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
          )}
        </ScrollArea>
      </CardContent>
    </Card>
  );
}
