import { Monitor } from "lucide-react";
import { MenuItem } from "../types";

export const monitoringMenuItem: MenuItem = {
  id: 'forecura-monitoring',
  title: 'Forecura Monitoring',
  label: 'Forecura Monitoring',
  path: '/monitoring',
  icon: Monitor,
  roles: ['super_user'],
};
