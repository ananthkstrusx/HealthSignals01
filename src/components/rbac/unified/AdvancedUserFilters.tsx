import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Filter, X, Search, Save } from 'lucide-react';
import { Checkbox } from '@/components/ui/checkbox';

interface FilterState {
  searchTerm: string;
  roles: string[];
  status: string;
  organizations: string[];
  trialStatus: string;
}

export const AdvancedUserFilters: React.FC = () => {
  const [filters, setFilters] = useState<FilterState>({
    searchTerm: '',
    roles: [],
    status: 'all',
    organizations: [],
    trialStatus: 'all',
  });
  const [savedFilters, setSavedFilters] = useState<{name: string, filters: FilterState}[]>([]);
  const [showFilters, setShowFilters] = useState(false);

  const roles = ['patient', 'physician', 'nurse', 'pa_admin', 'org_admin', 'super_user'];
  const statuses = ['all', 'active', 'inactive', 'trial', 'expired'];
  const trialStatuses = ['all', 'active_trial', 'expiring_soon', 'expired'];

  const handleRoleToggle = (role: string) => {
    setFilters(prev => ({
      ...prev,
      roles: prev.roles.includes(role)
        ? prev.roles.filter(r => r !== role)
        : [...prev.roles, role]
    }));
  };

  const clearFilters = () => {
    setFilters({
      searchTerm: '',
      roles: [],
      status: 'all',
      organizations: [],
      trialStatus: 'all',
    });
  };

  const saveFilter = () => {
    const name = prompt('Enter a name for this filter preset:');
    if (name) {
      setSavedFilters(prev => [...prev, { name, filters: { ...filters } }]);
    }
  };

  const loadFilter = (savedFilter: {name: string, filters: FilterState}) => {
    setFilters(savedFilter.filters);
  };

  const activeFilterCount = 
    (filters.searchTerm ? 1 : 0) +
    filters.roles.length +
    (filters.status !== 'all' ? 1 : 0) +
    (filters.trialStatus !== 'all' ? 1 : 0);

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="flex items-center gap-2">
              <Filter className="h-5 w-5" />
              Advanced User Filters
              {activeFilterCount > 0 && (
                <Badge variant="secondary">{activeFilterCount} active</Badge>
              )}
            </CardTitle>
            <CardDescription>Search and filter users with advanced criteria</CardDescription>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setShowFilters(!showFilters)}
          >
            {showFilters ? 'Hide' : 'Show'} Filters
          </Button>
        </div>
      </CardHeader>

      {showFilters && (
        <CardContent className="space-y-6">
          {/* Search */}
          <div className="space-y-2">
            <Label htmlFor="search">Search Users</Label>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                id="search"
                placeholder="Search by name or email..."
                value={filters.searchTerm}
                onChange={(e) => setFilters(prev => ({ ...prev, searchTerm: e.target.value }))}
                className="pl-10"
              />
            </div>
          </div>

          {/* Role Filter */}
          <div className="space-y-2">
            <Label>Roles</Label>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
              {roles.map((role) => (
                <div key={role} className="flex items-center space-x-2">
                  <Checkbox
                    id={`role-${role}`}
                    checked={filters.roles.includes(role)}
                    onCheckedChange={() => handleRoleToggle(role)}
                  />
                  <label
                    htmlFor={`role-${role}`}
                    className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70 capitalize"
                  >
                    {role.replace('_', ' ')}
                  </label>
                </div>
              ))}
            </div>
          </div>

          {/* Status Filter */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="status">User Status</Label>
              <Select value={filters.status} onValueChange={(value) => setFilters(prev => ({ ...prev, status: value }))}>
                <SelectTrigger id="status">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {statuses.map((status) => (
                    <SelectItem key={status} value={status}>
                      {status === 'all' ? 'All Statuses' : status.charAt(0).toUpperCase() + status.slice(1)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="trial-status">Trial Status</Label>
              <Select value={filters.trialStatus} onValueChange={(value) => setFilters(prev => ({ ...prev, trialStatus: value }))}>
                <SelectTrigger id="trial-status">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {trialStatuses.map((status) => (
                    <SelectItem key={status} value={status}>
                      {status === 'all' ? 'All Trial Statuses' : status.replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase())}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Saved Filters */}
          {savedFilters.length > 0 && (
            <div className="space-y-2">
              <Label>Saved Filter Presets</Label>
              <div className="flex flex-wrap gap-2">
                {savedFilters.map((saved, index) => (
                  <Badge
                    key={index}
                    variant="outline"
                    className="cursor-pointer hover:bg-muted"
                    onClick={() => loadFilter(saved)}
                  >
                    {saved.name}
                  </Badge>
                ))}
              </div>
            </div>
          )}

          {/* Actions */}
          <div className="flex gap-2">
            <Button variant="outline" onClick={clearFilters} className="flex-1">
              <X className="h-4 w-4 mr-2" />
              Clear All
            </Button>
            <Button variant="outline" onClick={saveFilter} className="flex-1">
              <Save className="h-4 w-4 mr-2" />
              Save Preset
            </Button>
            <Button className="flex-1">
              <Search className="h-4 w-4 mr-2" />
              Apply Filters
            </Button>
          </div>
        </CardContent>
      )}
    </Card>
  );
};
