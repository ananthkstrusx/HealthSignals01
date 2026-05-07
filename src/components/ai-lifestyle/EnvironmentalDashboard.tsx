
import React, { memo } from 'react';
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Leaf, Thermometer, Wind, Droplets, MapPin, RefreshCw } from 'lucide-react';

const EnvironmentalDashboard = () => {
  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <Leaf className="h-5 w-5 text-primary" />
            <CardTitle>Environmental Factors</CardTitle>
          </div>
          <CardDescription>
            Monitor environmental conditions that may impact your health
          </CardDescription>
        </CardHeader>
        
        <CardContent className="space-y-6">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <MapPin className="h-4 w-4" />
              <span className="text-sm font-medium">New York, NY</span>
            </div>
            <Button variant="ghost" size="sm" className="flex items-center gap-1">
              <RefreshCw className="h-3 w-3" />
              <span>Update</span>
            </Button>
          </div>
          
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <Card>
              <CardContent className="p-4">
                <div className="flex flex-col items-center text-center">
                  <Thermometer className="h-8 w-8 mb-2 text-red-500" />
                  <h3 className="text-sm font-medium mb-1">Temperature</h3>
                  <div className="text-2xl font-bold">72°F</div>
                  <div className="text-xs text-muted-foreground">Feels like 74°F</div>
                </div>
              </CardContent>
            </Card>
            
            <Card>
              <CardContent className="p-4">
                <div className="flex flex-col items-center text-center">
                  <Wind className="h-8 w-8 mb-2 text-blue-500" />
                  <h3 className="text-sm font-medium mb-1">Air Quality</h3>
                  <div className="text-2xl font-bold">Good</div>
                  <div className="text-xs text-muted-foreground">AQI: 42</div>
                </div>
              </CardContent>
            </Card>
            
            <Card>
              <CardContent className="p-4">
                <div className="flex flex-col items-center text-center">
                  <Droplets className="h-8 w-8 mb-2 text-yellow-500" />
                  <h3 className="text-sm font-medium mb-1">Pollen</h3>
                  <div className="text-2xl font-bold">Moderate</div>
                  <div className="text-xs text-muted-foreground">Tree pollen high</div>
                </div>
              </CardContent>
            </Card>
            
            <Card>
              <CardContent className="p-4">
                <div className="flex flex-col items-center text-center">
                  <Droplets className="h-8 w-8 mb-2 text-blue-500" />
                  <h3 className="text-sm font-medium mb-1">Humidity</h3>
                  <div className="text-2xl font-bold">62%</div>
                  <div className="text-xs text-muted-foreground">Comfortable</div>
                </div>
              </CardContent>
            </Card>
          </div>
          
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-base">Health Impact Assessment</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                <div className="flex items-start gap-3">
                  <div className="bg-yellow-100 rounded-full p-1.5">
                    <Droplets className="h-4 w-4 text-yellow-600" />
                  </div>
                  <div>
                    <h4 className="text-sm font-medium">Potential Allergy Trigger</h4>
                    <p className="text-xs text-muted-foreground">
                      Elevated tree pollen levels today may trigger allergies if you're sensitive. 
                      Consider taking your allergy medication.
                    </p>
                  </div>
                </div>
                
                <div className="flex items-start gap-3">
                  <div className="bg-green-100 rounded-full p-1.5">
                    <Wind className="h-4 w-4 text-green-600" />
                  </div>
                  <div>
                    <h4 className="text-sm font-medium">Good Air Quality</h4>
                    <p className="text-xs text-muted-foreground">
                      Air quality is good today, making it an ideal day for outdoor activities.
                    </p>
                  </div>
                </div>
                
                <div className="flex items-start gap-3">
                  <div className="bg-blue-100 rounded-full p-1.5">
                    <Thermometer className="h-4 w-4 text-blue-600" />
                  </div>
                  <div>
                    <h4 className="text-sm font-medium">Comfortable Temperature</h4>
                    <p className="text-xs text-muted-foreground">
                      Current temperatures are in a comfortable range and shouldn't impact health conditions.
                    </p>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </CardContent>
      </Card>
    </div>
  );
};

export default EnvironmentalDashboard;
