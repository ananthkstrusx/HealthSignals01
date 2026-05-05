import React, { useEffect, useState, useMemo } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { ArrowLeft, BookOpen, Search } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { fetchStandardDevices, getDeviceIcon, type StandardDevice } from '@/services/monitoring/deviceCatalogService';
import { cn } from '@/lib/utils';

const categoryLabels: Record<string, string> = {
  vital_monitor: 'Patient Monitors',
  ventilator: 'Ventilators',
  infusion_pump: 'Infusion Pumps',
  ecg: 'ECG Systems',
  pulse_ox: 'Pulse Oximeters',
  smart_bed: 'Smart Beds',
  lab_system: 'Lab Systems',
  imaging: 'Imaging',
  wearable: 'Wearables',
  ems_system: 'EMS',
  scale: 'Scales',
  thermometer: 'Thermometers',
  bp_monitor: 'BP Monitors',
  glucose_meter: 'Glucose Meters',
  cgm: 'CGM',
};

const DeviceCatalogPage: React.FC = () => {
  const navigate = useNavigate();
  const [devices, setDevices] = useState<StandardDevice[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [activeCategory, setActiveCategory] = useState<string | null>(null);

  useEffect(() => {
    fetchStandardDevices().then(d => { setDevices(d); setLoading(false); });
  }, []);

  const categories = useMemo(() => {
    const cats = [...new Set(devices.map(d => d.device_category).filter(Boolean))].sort();
    return cats as string[];
  }, [devices]);

  const filtered = useMemo(() => {
    let list = devices;
    if (activeCategory) list = list.filter(d => d.device_category === activeCategory);
    if (search.trim()) {
      const q = search.toLowerCase();
      list = list.filter(d =>
        d.manufacturer.toLowerCase().includes(q) ||
        d.model.toLowerCase().includes(q) ||
        d.device_type.toLowerCase().includes(q)
      );
    }
    return list;
  }, [devices, activeCategory, search]);

  const groupedByCategory = useMemo(() => {
    const groups: Record<string, StandardDevice[]> = {};
    filtered.forEach(d => {
      const cat = d.device_category || 'other';
      if (!groups[cat]) groups[cat] = [];
      groups[cat].push(d);
    });
    return groups;
  }, [filtered]);

  return (
    <div className="container mx-auto py-6 space-y-6">
      {/* Header */}
      <div className="flex items-center gap-3">
        <Button variant="ghost" size="icon" onClick={() => navigate('/monitoring')} className="touch-manipulation">
          <ArrowLeft className="h-5 w-5" />
        </Button>
        <BookOpen className="h-7 w-7 text-primary" />
        <div>
          <h1 className="text-2xl font-bold text-foreground">Device Integration Catalog</h1>
          <p className="text-sm text-muted-foreground">
            {loading ? 'Loading...' : `${devices.length} Supported Devices`}
          </p>
        </div>
      </div>

      {/* Search */}
      <div className="relative max-w-md">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input
          placeholder="Search by manufacturer or model..."
          value={search}
          onChange={e => setSearch(e.target.value)}
          className="pl-10"
        />
      </div>

      {/* Category chips */}
      <div className="flex flex-wrap gap-2">
        <button
          onClick={() => setActiveCategory(null)}
          className={cn(
            'px-3 py-1.5 rounded-full text-xs font-medium border transition-colors touch-manipulation',
            !activeCategory
              ? 'bg-primary text-primary-foreground border-primary'
              : 'bg-muted text-muted-foreground border-border hover:border-primary/50'
          )}
        >
          All
        </button>
        {categories.map(cat => (
          <button
            key={cat}
            onClick={() => setActiveCategory(activeCategory === cat ? null : cat)}
            className={cn(
              'px-3 py-1.5 rounded-full text-xs font-medium border transition-colors touch-manipulation',
              activeCategory === cat
                ? 'bg-primary text-primary-foreground border-primary'
                : 'bg-muted text-muted-foreground border-border hover:border-primary/50'
            )}
          >
            {getDeviceIcon(cat)} {categoryLabels[cat] || cat}
          </button>
        ))}
      </div>

      {/* Device cards grouped by category */}
      {loading ? (
        <div className="text-center py-12 text-muted-foreground">Loading device catalog...</div>
      ) : filtered.length === 0 ? (
        <div className="text-center py-12 text-muted-foreground">No devices found</div>
      ) : (
        Object.entries(groupedByCategory).map(([cat, devs]) => (
          <div key={cat} className="space-y-3">
            <h2 className="text-lg font-semibold text-foreground">
              {getDeviceIcon(cat)} {categoryLabels[cat] || cat}
              <Badge variant="secondary" className="ml-2 text-xs">{devs.length}</Badge>
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {devs.map(device => (
                <Card key={device.id} className="border-border hover:border-primary/40 transition-colors">
                  <CardContent className="p-4 space-y-3">
                    <div className="flex items-start justify-between">
                      <div>
                        <p className="font-semibold text-foreground text-sm">{device.manufacturer}</p>
                        <p className="text-xs text-muted-foreground">{device.model}</p>
                      </div>
                      <span className="text-2xl">{getDeviceIcon(device.device_category)}</span>
                    </div>

                    {/* Signals */}
                    {device.supported_parameters && (device.supported_parameters as string[]).length > 0 && (
                      <div className="flex flex-wrap gap-1">
                        {(device.supported_parameters as string[]).slice(0, 5).map(p => (
                          <Badge key={p} variant="outline" className="text-[10px] font-normal">
                            {p.replace(/_/g, ' ')}
                          </Badge>
                        ))}
                        {(device.supported_parameters as string[]).length > 5 && (
                          <Badge variant="outline" className="text-[10px] font-normal">
                            +{(device.supported_parameters as string[]).length - 5}
                          </Badge>
                        )}
                      </div>
                    )}

                    {/* Connectivity */}
                    {device.connectivity_options && (device.connectivity_options as string[]).length > 0 && (
                      <p className="text-xs text-muted-foreground">
                        Protocols: {(device.connectivity_options as string[]).join(', ')}
                      </p>
                    )}

                    {/* Meta badges */}
                    <div className="flex flex-wrap gap-1">
                      {device.fda_clearance && (
                        <Badge variant="secondary" className="text-[10px]">{device.fda_clearance}</Badge>
                      )}
                      {device.is_portable && (
                        <Badge variant="secondary" className="text-[10px]">Portable</Badge>
                      )}
                      {device.is_wearable && (
                        <Badge variant="secondary" className="text-[10px]">Wearable</Badge>
                      )}
                      {device.requires_calibration && (
                        <Badge variant="outline" className="text-[10px]">Cal. required</Badge>
                      )}
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        ))
      )}
    </div>
  );
};

export default DeviceCatalogPage;
