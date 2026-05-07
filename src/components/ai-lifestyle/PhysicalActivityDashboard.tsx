
import React, { memo } from 'react';
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Dumbbell, TrendingUp, Calendar, PlusCircle } from 'lucide-react';

const ActivityCard = ({ title, value, unit, icon }: { title: string; value: string; unit: string; icon: React.ReactNode }) => (
  <Card>
    <CardContent className="p-6">
      <div className="flex flex-col items-center text-center gap-2">
        <div className="rounded-full bg-primary/10 p-3">
          {icon}
        </div>
        <h3 className="text-sm font-medium">{title}</h3>
        <div className="flex items-baseline gap-1">
          <span className="text-2xl font-bold">{value}</span>
          <span className="text-sm text-muted-foreground">{unit}</span>
        </div>
      </div>
    </CardContent>
  </Card>
);

const RecentActivity = ({ 
  activity, 
  duration, 
  date, 
  calories 
}: { 
  activity: string; 
  duration: string; 
  date: string; 
  calories: string 
}) => (
  <div className="flex justify-between items-center p-3 border-b last:border-b-0">
    <div>
      <h4 className="font-medium">{activity}</h4>
      <div className="flex text-sm text-muted-foreground gap-3">
        <span>{duration}</span>
        <span>{date}</span>
      </div>
    </div>
    <div className="text-sm font-medium">
      {calories} kcal
    </div>
  </div>
);

const PhysicalActivityDashboard = () => {
  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <Dumbbell className="h-5 w-5 text-primary" />
            <CardTitle>Physical Activity</CardTitle>
          </div>
          <CardDescription>
            Track your activities and monitor your progress
          </CardDescription>
        </CardHeader>
        
        <CardContent className="space-y-6">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <ActivityCard 
              title="Daily Steps" 
              value="8,436" 
              unit="steps" 
              icon={<TrendingUp className="h-5 w-5 text-primary" />} 
            />
            <ActivityCard 
              title="Weekly Activities" 
              value="6" 
              unit="sessions" 
              icon={<Calendar className="h-5 w-5 text-primary" />} 
            />
            <ActivityCard 
              title="Active Time" 
              value="142" 
              unit="min/week" 
              icon={<Dumbbell className="h-5 w-5 text-primary" />} 
            />
            <ActivityCard 
              title="Calories Burned" 
              value="1,430" 
              unit="kcal" 
              icon={<TrendingUp className="h-5 w-5 text-primary" />} 
            />
          </div>
          
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-base">Recent Activities</CardTitle>
            </CardHeader>
            <CardContent>
              <RecentActivity 
                activity="Morning Walk" 
                duration="45 min" 
                date="Today" 
                calories="210" 
              />
              <RecentActivity 
                activity="Weight Training" 
                duration="30 min" 
                date="Yesterday" 
                calories="180" 
              />
              <RecentActivity 
                activity="Yoga" 
                duration="60 min" 
                date="2 days ago" 
                calories="240" 
              />
            </CardContent>
            <CardFooter>
              <Button variant="outline" className="w-full">
                <PlusCircle className="h-4 w-4 mr-2" />
                Log New Activity
              </Button>
            </CardFooter>
          </Card>
          
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-base">Activity Trends</CardTitle>
            </CardHeader>
            <CardContent className="h-64 flex items-center justify-center text-muted-foreground">
              Chart showing activity trends will appear here
            </CardContent>
          </Card>
        </CardContent>
      </Card>
    </div>
  );
};

export default PhysicalActivityDashboard;
