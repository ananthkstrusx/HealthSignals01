import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { format } from "date-fns";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

interface SecurityEvent {
  id: string;
  action: string;
  details: any;
  created_at: string | null;
  user_id: string | null;
  ip_address: unknown;
  resource_type: string;
}

interface RecentSecurityEventsProps {
  limit?: number;
  filterType?: string;
  filterSeverity?: string;
}

export default function RecentSecurityEvents({
  limit = 10,
  filterType,
  filterSeverity,
}: RecentSecurityEventsProps) {
  const [events, setEvents] = useState<SecurityEvent[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchEvents();
    const interval = setInterval(fetchEvents, 30000);
    return () => clearInterval(interval);
  }, [limit, filterType, filterSeverity]);

  const fetchEvents = async () => {
    setLoading(true);
    try {
      let query = supabase
        .from("security_audit_log")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(limit);

      if (filterType) {
        query = query.eq("action", filterType);
      }

      // Note: Filtering by severity requires checking the details JSON field
      const { data } = await query;
      
      let filteredData = data || [];
      if (filterSeverity) {
        filteredData = filteredData.filter(
          (event) => (event.details as any)?.severity === filterSeverity
        );
      }
      
      setEvents(filteredData);
    } catch (error) {
      console.error("Error fetching security events:", error);
    } finally {
      setLoading(false);
    }
  };

  const getSeverityVariant = (details: any) => {
    const severity = details?.severity || "medium";
    switch (severity) {
      case "high":
        return "destructive";
      case "medium":
        return "default";
      case "low":
        return "secondary";
      default:
        return "outline";
    }
  };

  if (loading) {
    return <div className="text-center py-4">Loading events...</div>;
  }

  if (events.length === 0) {
    return (
      <div className="text-center py-8 text-muted-foreground">
        No security events found
      </div>
    );
  }

  return (
    <div className="rounded-md border">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Timestamp</TableHead>
            <TableHead>Event Type</TableHead>
            <TableHead>Severity</TableHead>
            <TableHead>IP Address</TableHead>
            <TableHead>Details</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {events.map((event) => (
            <TableRow key={event.id}>
              <TableCell className="font-mono text-xs">
                {event.created_at && format(new Date(event.created_at), "MMM dd HH:mm:ss")}
              </TableCell>
              <TableCell>
                {event.action.replace(/_/g, " ").replace(/\b\w/g, (l) => l.toUpperCase())}
              </TableCell>
              <TableCell>
                <Badge variant={getSeverityVariant(event.details)}>
                  {(event.details as any)?.severity || "medium"}
                </Badge>
              </TableCell>
              <TableCell className="font-mono text-xs">
                {event.ip_address ? String(event.ip_address) : "N/A"}
              </TableCell>
              <TableCell className="max-w-xs truncate text-xs">
                {(event.details as any)?.message || JSON.stringify(event.details).substring(0, 50)}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
