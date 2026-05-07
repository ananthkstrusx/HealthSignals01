
import React, { memo,  useState  } from 'react';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { CakeSlice, Utensils, CalendarDays, BarChart3 } from 'lucide-react';

const NutritionDashboard = () => {
  const [activeTab, setActiveTab] = useState('overview');

  return (
    <Card className="w-full">
      <CardHeader>
        <div className="flex items-center gap-2">
          <CakeSlice className="h-5 w-5 text-primary" />
          <CardTitle>Nutrition & Diet</CardTitle>
        </div>
        <CardDescription>
          Track your dietary habits and get personalized nutrition guidance
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="mb-6">
            <TabsTrigger value="overview" className="flex items-center gap-1">
              <BarChart3 className="h-4 w-4" />
              Overview
            </TabsTrigger>
            <TabsTrigger value="food-log" className="flex items-center gap-1">
              <Utensils className="h-4 w-4" />
              Food Log
            </TabsTrigger>
            <TabsTrigger value="meal-planner" className="flex items-center gap-1">
              <CalendarDays className="h-4 w-4" />
              Meal Planner
            </TabsTrigger>
          </TabsList>

          <TabsContent value="overview" className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-base">Daily Calories</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="flex flex-col items-center">
                    <div className="text-3xl font-bold text-primary">2,234</div>
                    <div className="text-sm text-muted-foreground">of 2,500 goal</div>
                  </div>
                </CardContent>
              </Card>
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-base">Macronutrient Distribution</CardTitle>
                </CardHeader>
                <CardContent className="text-center text-sm">
                  <div className="flex justify-center gap-4">
                    <div>
                      <div className="text-lg font-medium text-blue-500">45%</div>
                      <div>Carbs</div>
                    </div>
                    <div>
                      <div className="text-lg font-medium text-red-500">30%</div>
                      <div>Protein</div>
                    </div>
                    <div>
                      <div className="text-lg font-medium text-yellow-500">25%</div>
                      <div>Fat</div>
                    </div>
                  </div>
                </CardContent>
              </Card>
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-base">Nutritional Score</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="flex items-center justify-center">
                    <div className="text-3xl font-bold text-green-500">B+</div>
                  </div>
                  <div className="text-center text-sm text-muted-foreground">
                    Good balance, more fiber needed
                  </div>
                </CardContent>
              </Card>
            </div>
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-base">Weekly Nutrition Summary</CardTitle>
              </CardHeader>
              <CardContent className="h-64 flex items-center justify-center text-muted-foreground">
                Chart showing weekly nutrition trends will appear here
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="food-log" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Food Log</CardTitle>
                <CardDescription>Record your meals and snacks</CardDescription>
              </CardHeader>
              <CardContent className="text-center py-12">
                <div className="text-muted-foreground">
                  <p>Food logging feature coming soon!</p>
                  <p className="text-sm mt-2">Log your meals with text or photos</p>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="meal-planner" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Meal Planner</CardTitle>
                <CardDescription>Plan your meals in advance</CardDescription>
              </CardHeader>
              <CardContent className="text-center py-12">
                <div className="text-muted-foreground">
                  <p>AI meal planning feature coming soon!</p>
                  <p className="text-sm mt-2">Get personalized meal plans based on your preferences</p>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  );
};

export default NutritionDashboard;
