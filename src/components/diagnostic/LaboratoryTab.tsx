import React, { useState, useEffect } from 'react';
import { useDiagnosticData } from '@/hooks/useDiagnosticData';
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from '@/lib/utils';
import DiagnosticHeader from './DiagnosticHeader';
import DiagnosticDataCard from './DiagnosticDataCard';
import LaboratoryResultForm from './forms/LaboratoryResultForm';
import LaboratoryTestTable from './LaboratoryTestTable';

interface LaboratoryTabProps {
  userId?: string;
}

const LaboratoryTab: React.FC<LaboratoryTabProps> = ({ userId }) => {
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [categoryFilter, setCategoryFilter] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [viewMode, setViewMode] = useState<"cards" | "table">("cards");
  
  const {
    isLoading,
    laboratoryCategories,
    laboratoryGroups,
    laboratoryTests,
    laboratoryResults,
    addLaboratoryResult,
  } = useDiagnosticData();

  console.log('LaboratoryTab rendering with data:', {
    isLoading,
    categoriesCount: laboratoryCategories?.length || 0,
    groupsCount: laboratoryGroups?.length || 0,
    testsCount: laboratoryTests?.length || 0,
    resultsCount: laboratoryResults?.length || 0,
    userId
  });

  // Check for Lipid Panel specifically and available tests
  useEffect(() => {
    if (laboratoryGroups.length > 0 && laboratoryTests.length > 0) {
      const lipidGroup = laboratoryGroups.find(g => g.name === 'Lipid Panel');
      if (lipidGroup) {
        const lipidTests = laboratoryTests.filter(t => t.group_id === lipidGroup.id);
        console.log(`Lipid Panel found with ${lipidTests.length} tests:`, lipidTests.map(t => t.name));
        
        // Check if we have any results for lipid tests
        const lipidResults = laboratoryResults.filter(result => 
          lipidTests.some(test => test.id === result.test_id)
        );
        console.log(`Lipid Panel results: ${lipidResults.length}`);
      } else {
        console.warn('Lipid Panel group not found in current data');
      }
      
      // Log all available groups and their test counts
      laboratoryGroups.forEach(group => {
        const groupTests = laboratoryTests.filter(t => t.group_id === group.id);
        console.log(`Group "${group.name}": ${groupTests.length} tests available`);
      });
    }
  }, [laboratoryGroups, laboratoryTests, laboratoryResults]);
  
  // Filtered results based on selected category and status
  const filteredResults = laboratoryResults.filter(result => {
    // Status filter
    if (statusFilter !== "all" && result.status !== statusFilter) {
      return false;
    }
    
    // Category filter
    if (categoryFilter) {
      const test = laboratoryTests.find(t => t.id === result.test_id);
      if (!test) return false;
      
      const group = laboratoryGroups.find(g => g.id === test.group_id);
      if (!group) return false;
      
      if (group.category_id !== categoryFilter) {
        return false;
      }
    }
    
    return true;
  });
  
  // Group results by category for display
  const resultsByCategory = filteredResults.reduce((acc, result) => {
    const test = laboratoryTests.find(t => t.id === result.test_id);
    if (!test) return acc;
    
    const group = laboratoryGroups.find(g => g.id === test.group_id);
    if (!group) return acc;
    
    const category = laboratoryCategories.find(c => c.id === group.category_id);
    if (!category) return acc;
    
    const categoryName = category.name;
    
    if (!acc[categoryName]) {
      acc[categoryName] = [];
    }
    
    acc[categoryName].push({...result, test, group, category});
    return acc;
  }, {} as Record<string, any[]>);

  // Get available test groups by category for display even when no results exist
  const availableTestsByCategory = laboratoryCategories.reduce((acc, category) => {
    const categoryGroups = laboratoryGroups.filter(g => g.category_id === category.id);
    const categoryTests = laboratoryTests.filter(t => 
      categoryGroups.some(g => g.id === t.group_id)
    );
    
    if (categoryTests.length > 0) {
      acc[category.name] = {
        category,
        groups: categoryGroups,
        tests: categoryTests,
        hasResults: resultsByCategory[category.name]?.length > 0
      };
    }
    
    return acc;
  }, {} as Record<string, any>);

  console.log('Filtered results:', {
    filteredCount: filteredResults.length,
    categoriesWithResults: Object.keys(resultsByCategory).length,
    availableCategories: Object.keys(availableTestsByCategory).length
  });
  
  if (isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-8 w-48" />
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          <Skeleton className="h-40" />
          <Skeleton className="h-40" />
          <Skeleton className="h-40" />
        </div>
      </div>
    );
  }

  const handleAddResult = async (data: any) => {
    console.log('Adding laboratory result from form:', data);
    const result = await addLaboratoryResult(data);
    if (result) {
      setIsAddDialogOpen(false);
      console.log('Laboratory result added successfully, dialog closed');
    }
  };

  // Build category tiles data
  const categoryTiles = [
    { id: null, name: 'All Categories', count: laboratoryResults.length },
    ...laboratoryCategories.map(category => {
      const categoryResultsCount = filteredResults.filter(result => {
        const test = laboratoryTests.find(t => t.id === result.test_id);
        if (!test) return false;
        const group = laboratoryGroups.find(g => g.id === test.group_id);
        return group?.category_id === category.id;
      }).length;
      
      const categoryTestsCount = laboratoryTests.filter(t => {
        const group = laboratoryGroups.find(g => g.id === t.group_id);
        return group?.category_id === category.id;
      }).length;
      
      return { id: category.id, name: category.name, count: categoryResultsCount, total: categoryTestsCount };
    })
  ];

  // Render content for current category
  const renderCategoryContent = () => {
    if (categoryFilter === null) {
      // "All Categories" selected
      if (viewMode === "table") {
        return (
          <LaboratoryTestTable 
            results={filteredResults}
            tests={laboratoryTests}
            groups={laboratoryGroups}
            categories={laboratoryCategories}
          />
        );
      }
      return Object.keys(availableTestsByCategory).length === 0 ? (
        <Card className="p-6 text-center text-muted-foreground">
          <div className="space-y-2">
            <p className="text-lg font-medium">No laboratory tests available</p>
            <p className="text-sm">Please check if laboratory data has been loaded correctly.</p>
          </div>
        </Card>
      ) : (
        Object.entries(availableTestsByCategory).map(([categoryName, categoryData]) => (
          <div key={categoryName} className="mb-6">
            <h3 className="text-lg font-semibold mb-3 text-united-navy dark:text-white">
              {categoryName} ({categoryData.tests.length} tests available)
            </h3>
            
            {categoryData.hasResults ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mb-4">
                {resultsByCategory[categoryName].map((result) => (
                  <DiagnosticDataCard
                    key={result.id}
                    title={result.test.name}
                    date={result.test_date}
                    status={result.status?.toLowerCase() === 'abnormal' ? "Abnormal" : result.status?.toLowerCase() === 'normal' ? "Normal" : "Pending"}
                    details={[
                      { 
                        label: "Value", 
                        value: result.numeric_value ? 
                          `${result.numeric_value} ${result.unit || result.test.unit || ''}` : 
                          result.result_text || "N/A",
                        isAbnormal: result.status === 'abnormal'
                      },
                      { label: "Group", value: result.group?.name || "Unknown" },
                      { label: "Notes", value: result.notes || "None" }
                    ]}
                  />
                ))}
              </div>
            ) : (
              <Card className="p-4 mb-4 bg-united-navy/5 dark:bg-united-navy/20">
                <p className="text-sm text-united-navy dark:text-white">
                  No results yet for {categoryName}. Available test groups:
                </p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {categoryData.groups.map((group: any) => {
                    const groupTestCount = categoryData.tests.filter((t: any) => t.group_id === group.id).length;
                    return (
                      <span key={group.id} className="inline-block bg-united-navy/10 text-united-navy dark:bg-united-navy/30 dark:text-white text-xs px-2 py-1 rounded">
                        {group.name} ({groupTestCount} tests)
                      </span>
                    );
                  })}
                </div>
                <Button 
                  onClick={() => setIsAddDialogOpen(true)}
                  size="sm"
                  className="mt-3 bg-united-navy hover:bg-united-navy/90 text-white"
                >
                  Add {categoryName} Result
                </Button>
              </Card>
            )}
          </div>
        ))
      );
    }

    // Specific category selected
    const category = laboratoryCategories.find(c => c.id === categoryFilter);
    if (!category) return null;
    const categoryData = availableTestsByCategory[category.name];
    const categoryResults = resultsByCategory[category.name] || [];
    
    if (viewMode === "table") {
      return (
        <LaboratoryTestTable 
          results={categoryResults}
          tests={laboratoryTests}
          groups={laboratoryGroups}
          categories={[category]}
        />
      );
    }

    if (!categoryData) {
      return (
        <Card className="p-6 text-center text-muted-foreground">
          <div className="space-y-2">
            <p className="text-lg font-medium">No tests available for {category.name}</p>
            <p className="text-sm">This category doesn't have any configured tests yet.</p>
          </div>
        </Card>
      );
    }

    return (
      <div>
        <div className="mb-4 p-4 bg-united-navy/5 dark:bg-united-navy/20 rounded-lg">
          <h4 className="font-medium text-united-navy dark:text-white">Available Test Groups in {category.name}:</h4>
          <div className="mt-2 flex flex-wrap gap-2">
            {categoryData.groups.map((group: any) => {
              const groupTestCount = categoryData.tests.filter((t: any) => t.group_id === group.id).length;
              return (
                <span key={group.id} className="inline-block bg-united-navy/10 text-united-navy dark:bg-united-navy/30 dark:text-white text-xs px-2 py-1 rounded">
                  {group.name} ({groupTestCount} tests)
                </span>
              );
            })}
          </div>
        </div>

        {categoryResults.length === 0 ? (
          <Card className="p-6 text-center text-muted-foreground">
            <div className="space-y-2">
              <p className="text-lg font-medium">No laboratory results found for {category.name}</p>
              <p className="text-sm">Add a lab result for this category to get started!</p>
              <Button 
                onClick={() => setIsAddDialogOpen(true)}
                className="mt-4 bg-united-navy hover:bg-united-navy/90 text-white"
              >
                Add Lab Result
              </Button>
            </div>
          </Card>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {categoryResults.map((result) => (
              <DiagnosticDataCard
                key={result.id}
                title={result.test.name}
                date={result.test_date}
                status={result.status?.toLowerCase() === 'abnormal' ? "Abnormal" : result.status?.toLowerCase() === 'normal' ? "Normal" : "Pending"}
                details={[
                  { 
                    label: "Value", 
                    value: result.numeric_value ? 
                      `${result.numeric_value} ${result.unit || result.test.unit || ''}` : 
                      result.result_text || "N/A",
                    isAbnormal: result.status === 'abnormal'
                  },
                  { label: "Group", value: result.group?.name || "Unknown" },
                  { label: "Notes", value: result.notes || "None" }
                ]}
              />
            ))}
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="space-y-6">
      <DiagnosticHeader 
        title="Laboratory Tests Results"
        onAddNew={() => setIsAddDialogOpen(true)}
        addButtonText="Add Lab Result"
        statusFilter={statusFilter}
        onStatusFilterChange={setStatusFilter}
        statusOptions={[
          { value: "normal", label: "Normal" },
          { value: "abnormal", label: "Abnormal" },
          { value: "pending", label: "Pending" }
        ]}
        viewMode={viewMode}
        onViewModeChange={setViewMode}
      />
      
      {/* UA-themed category tile grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
        {categoryTiles.map((tile) => {
          const isSelected = categoryFilter === tile.id;
          return (
            <button
              key={tile.id ?? 'all'}
              onClick={() => setCategoryFilter(tile.id)}
              className={cn(
                "relative flex flex-col items-center justify-center gap-1 rounded-xl border-2 p-3 min-h-[80px] transition-all duration-200",
                "focus:outline-none focus-visible:ring-2 focus-visible:ring-united-gold focus-visible:ring-offset-2",
                isSelected
                  ? "bg-united-navy border-united-gold text-white shadow-lg scale-[1.02]"
                  : "bg-white dark:bg-gray-900 border-gray-200 dark:border-gray-700 text-united-navy dark:text-white hover:border-united-navy/50 hover:shadow-md"
              )}
            >
              <span className={cn(
                "text-xs sm:text-sm font-semibold text-center leading-tight",
                isSelected ? "text-white" : ""
              )}>
                {tile.name}
              </span>
              <span className={cn(
                "text-[10px] px-1.5 py-0.5 rounded-full font-medium",
                isSelected
                  ? "bg-united-gold/20 text-united-gold"
                  : "bg-united-navy/10 text-united-navy dark:bg-white/10 dark:text-white"
              )}>
                {tile.id === null ? tile.count : `${tile.count}/${'total' in tile ? tile.total : 0}`}
              </span>
              {isSelected && (
                <div className="absolute -bottom-1 left-1/2 -translate-x-1/2 w-6 h-1 bg-united-gold rounded-full" />
              )}
            </button>
          );
        })}
      </div>

      {/* Content for selected category */}
      <div className="mt-4">
        {renderCategoryContent()}
      </div>

      <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
        <DialogContent className="sm:max-w-[700px] max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Add New Laboratory Result</DialogTitle>
          </DialogHeader>
          <LaboratoryResultForm 
            onSubmit={handleAddResult}
            onCancel={() => setIsAddDialogOpen(false)}
            categories={laboratoryCategories}
            groups={laboratoryGroups}
            tests={laboratoryTests}
          />
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default LaboratoryTab;
