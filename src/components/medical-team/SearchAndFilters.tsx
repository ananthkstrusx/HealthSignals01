
import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Search, Filter } from 'lucide-react';

interface SearchAndFiltersProps {
  searchTerm: string;
  setSearchTerm: (term: string) => void;
  specialtyFilter: string;
  setSpecialtyFilter: (specialty: string) => void;
  regionFilter: string;
  setRegionFilter: (region: string) => void;
  uniqueSpecialties: string[];
  uniqueRegions: string[];
}

export const SearchAndFilters: React.FC<SearchAndFiltersProps> = ({
  searchTerm,
  setSearchTerm,
  specialtyFilter,
  setSpecialtyFilter,
  regionFilter,
  setRegionFilter,
  uniqueSpecialties,
  uniqueRegions,
}) => {
  const handleClearFilters = () => {
    setSearchTerm('');
    setSpecialtyFilter('all');
    setRegionFilter('all');
  };

  return (
    <Card className="border-united-blue-light bg-gradient-to-br from-background to-united-blue-muted/10">
      <CardHeader className="bg-united-blue-muted/10 border-b border-united-blue-light/30">
        <CardTitle className="flex items-center gap-2 text-united-navy">
          <Filter className="h-5 w-5 text-united-gold" />
          Search & Filter
        </CardTitle>
      </CardHeader>
      <CardContent className="pt-4">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="relative">
            <Search className="absolute left-3 top-3 h-4 w-4 text-united-navy/60" />
            <Input
              placeholder="Search team members..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10 border-united-blue-light focus:border-united-gold"
            />
          </div>
          
          <Select value={specialtyFilter} onValueChange={setSpecialtyFilter}>
            <SelectTrigger className="border-united-blue-light">
              <SelectValue placeholder="Filter by specialty" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Specialties</SelectItem>
              {uniqueSpecialties.map(specialty => (
                <SelectItem key={specialty} value={specialty}>{specialty}</SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select value={regionFilter} onValueChange={setRegionFilter}>
            <SelectTrigger className="border-united-blue-light">
              <SelectValue placeholder="Filter by region" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Regions</SelectItem>
              {uniqueRegions.map(region => (
                <SelectItem key={region} value={region}>{region}</SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Button variant="outline" onClick={handleClearFilters} className="border-united-navy text-united-navy hover:bg-united-navy hover:text-white">
            Clear Filters
          </Button>
        </div>
      </CardContent>
    </Card>
  );
};
