import React from 'react';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { 
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Clock, Calendar } from 'lucide-react';
import { addDays, format } from 'date-fns';

interface TrialAccessFieldsProps {
  isTrialUser: boolean;
  trialDurationDays: number;
  autoExtend: boolean;
  maxExtensions: number;
  onTrialUserChange: (value: boolean) => void;
  onTrialDurationChange: (days: number) => void;
  onAutoExtendChange: (value: boolean) => void;
  onMaxExtensionsChange: (value: number) => void;
}

export const TrialAccessFields: React.FC<TrialAccessFieldsProps> = ({
  isTrialUser,
  trialDurationDays,
  autoExtend,
  maxExtensions,
  onTrialUserChange,
  onTrialDurationChange,
  onAutoExtendChange,
  onMaxExtensionsChange,
}) => {
  const estimatedEndDate = addDays(new Date(), trialDurationDays);

  return (
    <Card className="border-2 border-dashed">
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="text-base flex items-center gap-2">
              <Clock className="h-4 w-4" />
              Time-Limited Access
            </CardTitle>
            <CardDescription className="text-sm">
              Grant temporary access with automatic expiration
            </CardDescription>
          </div>
          <Switch
            checked={isTrialUser}
            onCheckedChange={onTrialUserChange}
          />
        </div>
      </CardHeader>
      
      {isTrialUser && (
        <CardContent className="space-y-4 pt-0">
          {/* Trial Duration */}
          <div className="space-y-2">
            <Label htmlFor="trial-duration">Trial Duration</Label>
            <Select
              value={trialDurationDays.toString()}
              onValueChange={(value) => onTrialDurationChange(parseInt(value))}
            >
              <SelectTrigger id="trial-duration">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="7">7 days</SelectItem>
                <SelectItem value="14">14 days</SelectItem>
                <SelectItem value="30">30 days (1 month)</SelectItem>
                <SelectItem value="60">60 days (2 months)</SelectItem>
                <SelectItem value="90">90 days (3 months)</SelectItem>
                <SelectItem value="180">180 days (6 months)</SelectItem>
                <SelectItem value="365">365 days (1 year)</SelectItem>
              </SelectContent>
            </Select>
            <p className="text-sm text-muted-foreground flex items-center gap-1">
              <Calendar className="h-3 w-3" />
              Access expires on {format(estimatedEndDate, 'MMM dd, yyyy')}
            </p>
          </div>

          {/* Custom Duration Input */}
          <div className="space-y-2">
            <Label htmlFor="custom-duration">Custom Duration (days)</Label>
            <Input
              id="custom-duration"
              type="number"
              min="1"
              value={trialDurationDays}
              onChange={(e) => onTrialDurationChange(parseInt(e.target.value) || 30)}
              placeholder="Enter custom days"
            />
          </div>

          {/* Auto Extend */}
          <div className="flex items-center justify-between space-x-2 p-3 rounded-md border">
            <div className="space-y-0.5">
              <Label htmlFor="auto-extend" className="text-sm font-medium">
                Auto-Extend
              </Label>
              <p className="text-xs text-muted-foreground">
                Automatically extend trial when it expires
              </p>
            </div>
            <Switch
              id="auto-extend"
              checked={autoExtend}
              onCheckedChange={onAutoExtendChange}
            />
          </div>

          {/* Max Extensions */}
          {autoExtend && (
            <div className="space-y-2">
              <Label htmlFor="max-extensions">Maximum Extensions</Label>
              <Select
                value={maxExtensions.toString()}
                onValueChange={(value) => onMaxExtensionsChange(parseInt(value))}
              >
                <SelectTrigger id="max-extensions">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="1">1 extension</SelectItem>
                  <SelectItem value="2">2 extensions</SelectItem>
                  <SelectItem value="3">3 extensions</SelectItem>
                  <SelectItem value="5">5 extensions</SelectItem>
                  <SelectItem value="10">10 extensions</SelectItem>
                </SelectContent>
              </Select>
              <p className="text-sm text-muted-foreground">
                Trial can be extended up to {maxExtensions} time{maxExtensions > 1 ? 's' : ''}
              </p>
            </div>
          )}
        </CardContent>
      )}
    </Card>
  );
};
