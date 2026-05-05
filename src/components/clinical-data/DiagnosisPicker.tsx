
import React, { useState, useEffect } from 'react';
import { 
  Dialog, 
  DialogContent, 
  DialogHeader, 
  DialogTitle, 
  DialogDescription,
  DialogFooter
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Search, PlusCircle } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

interface StandardDiagnosis {
  id: string;
  name: string;
  icd_code: string;
  category: string;
  description?: string;
}

interface DiagnosisPickerProps {
  onSelectDiagnosis: (diagnosis: StandardDiagnosis) => void;
}

const DiagnosisPicker: React.FC<DiagnosisPickerProps> = ({ onSelectDiagnosis }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState<string>('all');
  const [diagnoses, setDiagnoses] = useState<StandardDiagnosis[]>([]);
  const [filteredDiagnoses, setFilteredDiagnoses] = useState<StandardDiagnosis[]>([]);
  const [categories, setCategories] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    if (isOpen) {
      fetchDiagnoses();
    }
  }, [isOpen]);

  useEffect(() => {
    filterDiagnoses();
  }, [searchQuery, activeCategory, diagnoses]);

  const fetchDiagnoses = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('standard_diagnoses')
        .select('*')
        .order('name');
      
      if (error) {
        throw error;
      }

      setDiagnoses(data);
      
      // Extract unique categories
      const uniqueCategories = Array.from(new Set(data.map(diag => diag.category)));
      setCategories(uniqueCategories.sort());
      
    } catch (error: any) {
      toast({
        title: "Error loading diagnoses",
        description: error.message,
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const filterDiagnoses = () => {
    let filtered = [...diagnoses];
    
    // Filter by category
    if (activeCategory !== 'all') {
      filtered = filtered.filter(diag => diag.category === activeCategory);
    }
    
    // Filter by search query
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter(diag => 
        diag.name.toLowerCase().includes(query) || 
        diag.icd_code.toLowerCase().includes(query)
      );
    }
    
    setFilteredDiagnoses(filtered);
  };

  const handleSelectDiagnosis = (diagnosis: StandardDiagnosis) => {
    onSelectDiagnosis(diagnosis);
    setIsOpen(false);
  };

  return (
    <>
       <Button 
        variant="outline" 
        onClick={() => setIsOpen(true)}
        className="w-full flex items-center justify-center gap-2 border-united-navy text-united-navy hover:bg-united-navy/5"
      >
        <PlusCircle className="h-4 w-4" />
        Select from Standard Diagnoses
      </Button>

      <Dialog open={isOpen} onOpenChange={setIsOpen}>
        <DialogContent className="sm:max-w-[700px] max-h-[80vh] overflow-hidden flex flex-col">
          <DialogHeader>
            <DialogTitle>Select a Diagnosis</DialogTitle>
            <DialogDescription>
              Browse or search for standard diagnoses with ICD-10 codes
            </DialogDescription>
          </DialogHeader>

          <div className="relative mb-4">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search by name or ICD-10 code"
              className="pl-10"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>

          <Tabs defaultValue="all" value={activeCategory} onValueChange={setActiveCategory} className="flex-1 overflow-hidden flex flex-col">
            <div className="mb-2 overflow-x-auto flex flex-nowrap gap-1">
              <button
                onClick={() => setActiveCategory('all')}
                className={`px-3 py-1.5 rounded-full text-xs font-medium whitespace-nowrap transition-colors ${activeCategory === 'all' ? 'bg-united-navy text-white' : 'bg-white text-united-navy border border-gray-200 hover:bg-united-navy/5'}`}
              >
                All
              </button>
              {categories.map(category => (
                <button
                  key={category}
                  onClick={() => setActiveCategory(category)}
                  className={`px-3 py-1.5 rounded-full text-xs font-medium whitespace-nowrap transition-colors ${activeCategory === category ? 'bg-united-navy text-white' : 'bg-white text-united-navy border border-gray-200 hover:bg-united-navy/5'}`}
                >
                  {category}
                </button>
              ))}
            </div>

            <ScrollArea className="flex-1 border rounded-md p-4 h-[300px]">
              {loading ? (
                <div className="flex justify-center items-center h-full">
                  <p>Loading diagnoses...</p>
                </div>
              ) : filteredDiagnoses.length > 0 ? (
                <div className="space-y-2">
                  {filteredDiagnoses.map(diagnosis => (
                    <div 
                      key={diagnosis.id} 
                      className="p-3 border rounded-md hover:bg-accent cursor-pointer"
                      onClick={() => handleSelectDiagnosis(diagnosis)}
                    >
                      <div className="font-medium">{diagnosis.name}</div>
                      <div className="text-sm text-muted-foreground flex justify-between">
                        <span>ICD-10: {diagnosis.icd_code}</span>
                        <span>{diagnosis.category}</span>
                      </div>
                      {diagnosis.description && (
                        <p className="text-sm mt-1">{diagnosis.description}</p>
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                <div className="flex justify-center items-center h-full">
                  <p>No matching diagnoses found.</p>
                </div>
              )}
            </ScrollArea>
          </Tabs>

          <DialogFooter>
            <Button variant="outline" onClick={() => setIsOpen(false)}>Cancel</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
};

export default DiagnosisPicker;
