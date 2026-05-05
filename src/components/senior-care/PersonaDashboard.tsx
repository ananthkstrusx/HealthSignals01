import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { User, Heart, Users, Stethoscope, UserCircle } from 'lucide-react';

type Persona = 'senior' | 'caregiver' | 'nurse' | 'family';

export function PersonaDashboard() {
  const [selectedPersona, setSelectedPersona] = useState<Persona>('senior');

  const personas = [
    {
      id: 'senior' as Persona,
      name: 'Senior View',
      icon: UserCircle,
      description: 'Simple, accessible interface for seniors',
      features: ['Large text', 'Voice assistance', 'One-click actions', 'Wellness tracking'],
      color: 'text-blue-500',
    },
    {
      id: 'caregiver' as Persona,
      name: 'Caregiver View',
      icon: Heart,
      description: 'Comprehensive care coordination tools',
      features: ['Multi-senior monitoring', 'Task management', 'Quick alerts', 'Care notes'],
      color: 'text-green-500',
    },
    {
      id: 'nurse' as Persona,
      name: 'Nurse View',
      icon: Stethoscope,
      description: 'Clinical insights and medical data',
      features: ['Vital trends', 'Medication tracking', 'Clinical notes', 'Risk assessments'],
      color: 'text-purple-500',
    },
    {
      id: 'family' as Persona,
      name: 'Family View',
      icon: Users,
      description: 'Stay connected with loved ones',
      features: ['Health updates', 'Video calls', 'Messaging', 'Activity tracking'],
      color: 'text-orange-500',
    },
  ];

  const seniorDashboard = (
    <div className="space-y-6">
      <Card className="bg-gradient-to-br from-primary/10 to-primary/5">
        <CardContent className="pt-6">
          <h2 className="text-3xl font-bold mb-2">Good Morning, John!</h2>
          <p className="text-xl text-muted-foreground">How are you feeling today?</p>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card className="cursor-pointer hover:shadow-lg transition-shadow">
          <CardContent className="pt-6 text-center space-y-4">
            <div className="mx-auto w-16 h-16 rounded-full bg-primary/20 flex items-center justify-center">
              <Heart className="h-8 w-8 text-primary" />
            </div>
            <h3 className="text-2xl font-bold">Check My Health</h3>
            <Button size="lg" className="w-full text-lg">Start Scan</Button>
          </CardContent>
        </Card>

        <Card className="cursor-pointer hover:shadow-lg transition-shadow">
          <CardContent className="pt-6 text-center space-y-4">
            <div className="mx-auto w-16 h-16 rounded-full bg-green-500/20 flex items-center justify-center">
              <Users className="h-8 w-8 text-green-500" />
            </div>
            <h3 className="text-2xl font-bold">Call Family</h3>
            <Button size="lg" variant="outline" className="w-full text-lg">Start Call</Button>
          </CardContent>
        </Card>
      </div>
    </div>
  );

  const caregiverDashboard = (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Under Care</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-4xl font-bold text-primary">12</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Active Alerts</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-4xl font-bold text-red-500">3</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Tasks Today</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-4xl font-bold text-yellow-500">8</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Completed</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-4xl font-bold text-green-500">15</div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Priority Residents</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {['John D. - Room 101', 'Mary S. - Room 205', 'Robert K. - Room 303'].map((resident, idx) => (
              <div key={idx} className="flex items-center justify-between p-3 border rounded-lg">
                <span className="font-semibold">{resident}</span>
                <Badge variant="destructive">Alert</Badge>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );

  const nurseDashboard = (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Clinical Overview</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="p-4 border rounded-lg">
              <h4 className="font-semibold mb-2">Critical Vitals</h4>
              <div className="text-3xl font-bold text-red-500">2</div>
              <p className="text-sm text-muted-foreground">Require immediate attention</p>
            </div>
            <div className="p-4 border rounded-lg">
              <h4 className="font-semibold mb-2">Medication Due</h4>
              <div className="text-3xl font-bold text-yellow-500">5</div>
              <p className="text-sm text-muted-foreground">Within next hour</p>
            </div>
            <div className="p-4 border rounded-lg">
              <h4 className="font-semibold mb-2">Follow-ups</h4>
              <div className="text-3xl font-bold text-blue-500">8</div>
              <p className="text-sm text-muted-foreground">Scheduled today</p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );

  const familyDashboard = (
    <div className="space-y-6">
      <Card className="bg-gradient-to-br from-orange-500/10 to-orange-500/5">
        <CardContent className="pt-6">
          <h2 className="text-2xl font-bold mb-2">Mom's Health Summary</h2>
          <p className="text-muted-foreground">Last updated: 10 minutes ago</p>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle>Today's Status</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span>Overall Health</span>
                <Badge>Good</Badge>
              </div>
              <div className="flex items-center justify-between">
                <span>Activity Level</span>
                <Badge variant="secondary">Moderate</Badge>
              </div>
              <div className="flex items-center justify-between">
                <span>Mood</span>
                <Badge>Positive</Badge>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Quick Actions</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            <Button className="w-full">Start Video Call</Button>
            <Button variant="outline" className="w-full">Send Message</Button>
            <Button variant="outline" className="w-full">View Full Health Report</Button>
          </CardContent>
        </Card>
      </div>
    </div>
  );

  const renderDashboard = () => {
    switch (selectedPersona) {
      case 'senior': return seniorDashboard;
      case 'caregiver': return caregiverDashboard;
      case 'nurse': return nurseDashboard;
      case 'family': return familyDashboard;
      default: return seniorDashboard;
    }
  };

  return (
    <div className="space-y-6">
      {/* Persona Selector */}
      <Card>
        <CardHeader>
          <CardTitle>Select Persona View</CardTitle>
          <CardDescription>
            Choose your role to see a customized interface designed for your needs
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            {personas.map((persona) => {
              const Icon = persona.icon;
              return (
                <Card
                  key={persona.id}
                  className={`cursor-pointer transition-all ${
                    selectedPersona === persona.id
                      ? 'ring-2 ring-primary shadow-lg'
                      : 'hover:shadow-md'
                  }`}
                  onClick={() => setSelectedPersona(persona.id)}
                >
                  <CardContent className="pt-6 text-center space-y-3">
                    <div className={`mx-auto w-12 h-12 rounded-full bg-muted flex items-center justify-center ${persona.color}`}>
                      <Icon className="h-6 w-6" />
                    </div>
                    <h3 className="font-semibold">{persona.name}</h3>
                    <p className="text-xs text-muted-foreground">{persona.description}</p>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {/* Selected Persona Dashboard */}
      <div>
        <h2 className="text-2xl font-bold mb-4">
          {personas.find(p => p.id === selectedPersona)?.name} Dashboard
        </h2>
        {renderDashboard()}
      </div>
    </div>
  );
}
