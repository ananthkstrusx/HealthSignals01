
import React from 'react';
import { Skeleton } from '@/components/ui/skeleton';
import { useUserActivities } from '@/hooks/useUserActivities';
import { getActivityIcon, getRelativeTime } from '@/services/activityService';

interface ActivityFeedProps {
  limit?: number;
}

const ActivityFeed: React.FC<ActivityFeedProps> = ({ limit = 10 }) => {
  const { activities, loading, error, refetch } = useUserActivities(limit);

  if (loading) {
    return (
      <div className="space-y-4">
        {Array.from({ length: 4 }).map((_, index) => (
          <div key={index} className="flex items-start space-x-4 py-2">
            <Skeleton className="h-9 w-9 rounded-full" />
            <div className="space-y-2 flex-1">
              <Skeleton className="h-4 w-3/4" />
              <Skeleton className="h-3 w-1/2" />
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (error) {
    return (
      <div className="space-y-4">
        <div className="text-center p-4 text-muted-foreground">
          <p>Unable to load recent activities</p>
          <button
            onClick={refetch}
            className="mt-2 text-sm text-primary hover:underline"
          >
            Try again
          </button>
        </div>
      </div>
    );
  }

  if (activities.length === 0) {
    return (
      <div className="space-y-4">
        <div className="text-center p-4 text-muted-foreground">
          <p>No recent activities to display</p>
          <p className="text-sm mt-1">Your activities will appear here as you use the app</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {activities.map((activity) => (
        <div key={activity.id} className="flex items-start space-x-4 py-2">
          <div className="h-9 w-9 rounded-full bg-primary/10 flex items-center justify-center">
            <span className="text-xs font-medium text-primary">
              {getActivityIcon(activity.activity_type as any)}
            </span>
          </div>
          <div className="space-y-1 flex-1">
            <p className="text-sm font-medium leading-none">{activity.description}</p>
            <p className="text-sm text-muted-foreground">
              {getRelativeTime(activity.created_at)}
            </p>
            {activity.metadata && Object.keys(activity.metadata).length > 0 && (
              <div className="text-xs text-muted-foreground">
                {activity.metadata.source && (
                  <span className="inline-block bg-muted px-2 py-1 rounded mr-2">
                    {activity.metadata.source}
                  </span>
                )}
                {activity.metadata.score && (
                  <span className="inline-block bg-muted px-2 py-1 rounded mr-2">
                    Score: {activity.metadata.score}
                  </span>
                )}
              </div>
            )}
          </div>
        </div>
      ))}
    </div>
  );
};

export default ActivityFeed;
