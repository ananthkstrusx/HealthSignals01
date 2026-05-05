import { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Search, User, UserCheck, X, UserCircle } from "lucide-react";

interface PatientSelectorProps {
  selectedPatientId: string | null;
  onSelectPatient: (patientId: string | null) => void;
}

export function PatientSelector({ selectedPatientId, onSelectPatient }: PatientSelectorProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [isExpanded, setIsExpanded] = useState(false);
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);

  // Get current user ID
  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => {
      setCurrentUserId(data.user?.id || null);
    });
  }, []);

  // Fetch current user's profile
  const { data: currentUserProfile } = useQuery({
    queryKey: ["twinsphere-current-user", currentUserId],
    queryFn: async () => {
      if (!currentUserId) return null;
      const { data, error } = await supabase
        .from("profiles")
        .select("id, first_name, last_name, contact_email, avatar_url")
        .eq("id", currentUserId)
        .single();
      if (error) throw error;
      return data;
    },
    enabled: !!currentUserId,
  });

  const { data: patients, isLoading } = useQuery({
    queryKey: ["twinsphere-patients", searchQuery],
    queryFn: async () => {
      let query = supabase
        .from("profiles")
        .select("id, first_name, last_name, contact_email, avatar_url")
        .limit(20);

      if (searchQuery) {
        query = query.or(`first_name.ilike.%${searchQuery}%,last_name.ilike.%${searchQuery}%,contact_email.ilike.%${searchQuery}%`);
      }

      const { data, error } = await query;
      if (error) throw error;
      return data;
    },
  });

  const { data: selectedPatient } = useQuery({
    queryKey: ["twinsphere-selected-patient", selectedPatientId],
    queryFn: async () => {
      if (!selectedPatientId) return null;
      const { data, error } = await supabase
        .from("profiles")
        .select("id, first_name, last_name, contact_email, avatar_url")
        .eq("id", selectedPatientId)
        .single();
      if (error) throw error;
      return data;
    },
    enabled: !!selectedPatientId,
  });

  const getInitials = (firstName?: string | null, lastName?: string | null) => {
    return `${firstName?.[0] || ''}${lastName?.[0] || ''}`.toUpperCase() || 'P';
  };

  return (
    <Card>
      <CardContent className="p-4">
        {selectedPatient ? (
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Avatar>
                <AvatarImage src={selectedPatient.avatar_url || undefined} />
                <AvatarFallback>{getInitials(selectedPatient.first_name, selectedPatient.last_name)}</AvatarFallback>
              </Avatar>
              <div>
                <div className="font-semibold flex items-center gap-2">
                  <UserCheck className="h-4 w-4 text-green-500" />
                  {selectedPatient.first_name} {selectedPatient.last_name}
                </div>
                <div className="text-sm text-muted-foreground">{selectedPatient.contact_email}</div>
              </div>
            </div>
            <Button variant="ghost" size="sm" onClick={() => { onSelectPatient(null); setIsExpanded(true); }}>
              <X className="h-4 w-4" />
            </Button>
          </div>
        ) : (
          <div className="space-y-3">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search patients by name or email..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onFocus={() => setIsExpanded(true)}
                className="pl-10"
              />
            </div>

            {isExpanded && (
              <ScrollArea className="h-[250px] border rounded-lg">
                <div className="p-2 space-y-1">
                  {/* View My TwinSphere option at top */}
                  {currentUserProfile && (
                    <>
                      <button
                        onClick={() => { onSelectPatient(currentUserProfile.id); setIsExpanded(false); setSearchQuery(""); }}
                        className="w-full flex items-center gap-3 p-2 rounded-lg bg-primary/10 hover:bg-primary/20 transition-colors text-left border border-primary/20"
                      >
                        <Avatar className="h-8 w-8 ring-2 ring-primary/50">
                          <AvatarImage src={currentUserProfile.avatar_url || undefined} />
                          <AvatarFallback className="text-xs bg-primary text-primary-foreground">{getInitials(currentUserProfile.first_name, currentUserProfile.last_name)}</AvatarFallback>
                        </Avatar>
                        <div className="flex-1 min-w-0">
                          <div className="font-medium text-sm truncate flex items-center gap-2">
                            <UserCircle className="h-3 w-3 text-primary" />
                            View My TwinSphere
                          </div>
                          <div className="text-xs text-muted-foreground truncate">{currentUserProfile.first_name} {currentUserProfile.last_name}</div>
                        </div>
                        <Badge variant="secondary" className="text-xs">You</Badge>
                      </button>
                      <div className="border-b my-2" />
                    </>
                  )}
                  
                  {isLoading ? (
                    <div className="p-4 text-center text-muted-foreground">Loading users...</div>
                  ) : patients && patients.length > 0 ? (
                    patients.filter(p => p.id !== currentUserId).map((patient) => (
                      <button
                        key={patient.id}
                        onClick={() => { onSelectPatient(patient.id); setIsExpanded(false); setSearchQuery(""); }}
                        className="w-full flex items-center gap-3 p-2 rounded-lg hover:bg-muted transition-colors text-left"
                      >
                        <Avatar className="h-8 w-8">
                          <AvatarImage src={patient.avatar_url || undefined} />
                          <AvatarFallback className="text-xs">{getInitials(patient.first_name, patient.last_name)}</AvatarFallback>
                        </Avatar>
                        <div className="flex-1 min-w-0">
                          <div className="font-medium text-sm truncate">{patient.first_name} {patient.last_name}</div>
                          <div className="text-xs text-muted-foreground truncate">{patient.contact_email}</div>
                        </div>
                      </button>
                    ))
                  ) : (
                    <div className="p-4 text-center text-muted-foreground">
                      <User className="h-8 w-8 mx-auto mb-2 opacity-50" />
                      <p className="text-sm">No users found</p>
                    </div>
                  )}
                </div>
              </ScrollArea>
            )}

            {!isExpanded && (
              <Button variant="outline" className="w-full" onClick={() => setIsExpanded(true)}>
                <User className="h-4 w-4 mr-2" />
                Select a Patient
              </Button>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
