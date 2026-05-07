
import React, { memo } from 'react';
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Sparkles, ThumbsUp, Pencil, PlusCircle } from 'lucide-react';
import { Progress } from '@/components/ui/progress';

const MentalWellbeingDashboard = () => {
  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-primary" />
            <CardTitle>Mental Well-being</CardTitle>
          </div>
          <CardDescription>
            Track your emotional health and build resilience
          </CardDescription>
        </CardHeader>
        
        <CardContent className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-base">Today's Mood</CardTitle>
              </CardHeader>
              <CardContent className="pt-4">
                <div className="flex flex-col items-center">
                  <div className="text-6xl mb-4">😊</div>
                  <div className="text-lg font-medium mb-1">Good</div>
                  <div className="text-sm text-muted-foreground">Feeling balanced and positive today</div>
                  <Button variant="ghost" className="mt-4" size="sm">
                    <ThumbsUp className="h-4 w-4 mr-2" />
                    Update Mood
                  </Button>
                </div>
              </CardContent>
            </Card>
            
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-base">Stress Level</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="space-y-2">
                    <div className="flex justify-between items-center">
                      <span className="text-sm font-medium">Current Stress</span>
                      <span className="text-sm font-medium">Moderate</span>
                    </div>
                    <Progress value={35} className="h-2" />
                  </div>
                  
                  <div className="space-y-2">
                    <div className="flex justify-between items-center">
                      <span className="text-sm font-medium">Weekly Average</span>
                      <span className="text-sm font-medium">Low-Moderate</span>
                    </div>
                    <Progress value={28} className="h-2" />
                  </div>
                  
                  <div className="text-sm text-muted-foreground mt-4">
                    <p>Your stress levels are 7% lower than last week.</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
          
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-base">Mood Journal</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="border rounded-md p-4">
                  <div className="flex justify-between items-start mb-2">
                    <div className="flex items-center gap-2">
                      <div className="text-lg">😌</div>
                      <span className="font-medium">Relaxed</span>
                    </div>
                    <span className="text-xs text-muted-foreground">Today, 9:30 AM</span>
                  </div>
                  <p className="text-sm text-muted-foreground">
                    Morning meditation helped me start the day with a clear mind. Going to try keeping this routine for the rest of the week.
                  </p>
                </div>
                
                <div className="border rounded-md p-4">
                  <div className="flex justify-between items-start mb-2">
                    <div className="flex items-center gap-2">
                      <div className="text-lg">😓</div>
                      <span className="font-medium">Stressed</span>
                    </div>
                    <span className="text-xs text-muted-foreground">Yesterday, 4:45 PM</span>
                  </div>
                  <p className="text-sm text-muted-foreground">
                    Work deadline causing some anxiety. Need to remember to take breaks and prioritize tasks better.
                  </p>
                </div>
              </div>
            </CardContent>
            <CardFooter>
              <Button variant="outline" className="w-full">
                <Pencil className="h-4 w-4 mr-2" />
                Add Journal Entry
              </Button>
            </CardFooter>
          </Card>
          
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-base">Recommended Activities</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                <div className="flex items-start gap-3">
                  <div className="bg-blue-100 rounded-full p-1.5">
                    <Sparkles className="h-4 w-4 text-blue-600" />
                  </div>
                  <div>
                    <h4 className="text-sm font-medium">5-Minute Breathing Exercise</h4>
                    <p className="text-xs text-muted-foreground">
                      A quick breathing technique to reduce stress and increase focus.
                    </p>
                    <Button size="sm" variant="link" className="p-0 h-auto text-primary">Try Now</Button>
                  </div>
                </div>
                
                <div className="flex items-start gap-3">
                  <div className="bg-purple-100 rounded-full p-1.5">
                    <Sparkles className="h-4 w-4 text-purple-600" />
                  </div>
                  <div>
                    <h4 className="text-sm font-medium">Guided Body Scan Meditation</h4>
                    <p className="text-xs text-muted-foreground">
                      A 10-minute meditation to help you relax before sleep.
                    </p>
                    <Button size="sm" variant="link" className="p-0 h-auto text-primary">Try Now</Button>
                  </div>
                </div>
                
                <div className="flex items-start gap-3">
                  <div className="bg-green-100 rounded-full p-1.5">
                    <Sparkles className="h-4 w-4 text-green-600" />
                  </div>
                  <div>
                    <h4 className="text-sm font-medium">Gratitude Journaling</h4>
                    <p className="text-xs text-muted-foreground">
                      Write down 3 things you're grateful for to boost positive emotions.
                    </p>
                    <Button size="sm" variant="link" className="p-0 h-auto text-primary">Try Now</Button>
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

export default MentalWellbeingDashboard;
