
import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { Package, Truck, MapPin } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/components/ui/use-toast';

const DEVICE_VENDORS = {
  'SMARTMETER': {
    name: 'SmartMeter Inc.',
    devices: ['BP Cuff', 'Glucometer', 'Weight Scale', 'Pulse Oximeter']
  },
  'HEALTHTECH': {
    name: 'HealthTech Solutions',
    devices: ['Digital Thermometer', 'ECG Monitor', 'Activity Tracker']
  },
  'MEDDEVICE': {
    name: 'MedDevice Corp',
    devices: ['Blood Pressure Monitor', 'Glucose Monitor', 'Smart Scale']
  }
};

export const DeviceProvisioningPanel: React.FC = () => {
  const [provisions, setProvisions] = useState<any[]>([]);
  const [selectedVendor, setSelectedVendor] = useState('');
  const [selectedDevices, setSelectedDevices] = useState<string[]>([]);
  const [shippingAddress, setShippingAddress] = useState('');
  const [isCreating, setIsCreating] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    loadProvisions();
  }, []);

  const loadProvisions = async () => {
    try {
      const { data, error } = await supabase
        .from('device_provisions')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;
      setProvisions(data || []);
    } catch (error) {
      console.error('Error loading provisions:', error);
    }
  };

  const createProvision = async () => {
    if (!selectedVendor || selectedDevices.length === 0 || !shippingAddress) {
      toast({
        title: 'Error',
        description: 'Please fill all required fields',
        variant: 'destructive',
      });
      return;
    }

    setIsCreating(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('User not authenticated');

      const { data, error } = await supabase
        .from('device_provisions')
        .insert({
          patient_id: user.id,
          devices: selectedDevices,
          vendor: selectedVendor,
          shipping_address: {
            address: shippingAddress,
            requested_at: new Date().toISOString()
          },
          provision_status: 'requested',
          tracking_info: {
            vendor_name: DEVICE_VENDORS[selectedVendor as keyof typeof DEVICE_VENDORS].name,
            order_id: 'ORD_' + Date.now()
          }
        })
        .select()
        .single();

      if (error) throw error;

      toast({
        title: 'Success',
        description: 'Device provision request created successfully',
      });

      setSelectedVendor('');
      setSelectedDevices([]);
      setShippingAddress('');
      loadProvisions();
    } catch (error) {
      console.error('Error creating provision:', error);
      toast({
        title: 'Error',
        description: 'Failed to create provision request',
        variant: 'destructive',
      });
    } finally {
      setIsCreating(false);
    }
  };

  const updateProvisionStatus = async (provisionId: string, status: string) => {
    try {
      const updateData: any = { provision_status: status };
      
      if (status === 'shipped') {
        updateData.tracking_info = {
          ...provisions.find(p => p.id === provisionId)?.tracking_info,
          tracking_number: 'TRK' + Date.now(),
          shipped_at: new Date().toISOString()
        };
      } else if (status === 'delivered') {
        updateData.tracking_info = {
          ...provisions.find(p => p.id === provisionId)?.tracking_info,
          delivered_at: new Date().toISOString()
        };
      }

      await supabase
        .from('device_provisions')
        .update(updateData)
        .eq('id', provisionId);

      toast({
        title: 'Success',
        description: `Provision status updated to ${status}`,
      });

      loadProvisions();
    } catch (error) {
      console.error('Error updating provision status:', error);
      toast({
        title: 'Error',
        description: 'Failed to update provision status',
        variant: 'destructive',
      });
    }
  };

  const toggleDevice = (device: string) => {
    setSelectedDevices(prev =>
      prev.includes(device)
        ? prev.filter(d => d !== device)
        : [...prev, device]
    );
  };

  const getStatusColor = (status: string) => {
    const colors = {
      requested: 'secondary',
      approved: 'default',
      shipped: 'default',
      delivered: 'default'
    } as const;
    return colors[status as keyof typeof colors] || 'outline';
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Package className="h-5 w-5" />
            Device Provisioning - DeviceProvisionNode
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label>Select Vendor</Label>
            <Select value={selectedVendor} onValueChange={setSelectedVendor}>
              <SelectTrigger>
                <SelectValue placeholder="Choose device vendor" />
              </SelectTrigger>
              <SelectContent>
                {Object.entries(DEVICE_VENDORS).map(([key, vendor]) => (
                  <SelectItem key={key} value={key}>{vendor.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {selectedVendor && (
            <div className="space-y-2">
              <Label>Available Devices</Label>
              <div className="grid grid-cols-2 gap-2">
                {DEVICE_VENDORS[selectedVendor as keyof typeof DEVICE_VENDORS].devices.map((device) => (
                  <Button
                    key={device}
                    variant={selectedDevices.includes(device) ? 'default' : 'outline'}
                    size="sm"
                    onClick={() => toggleDevice(device)}
                    className="justify-start"
                  >
                    {device}
                  </Button>
                ))}
              </div>
            </div>
          )}

          <div className="space-y-2">
            <Label htmlFor="address">Shipping Address</Label>
            <Textarea
              id="address"
              value={shippingAddress}
              onChange={(e) => setShippingAddress(e.target.value)}
              placeholder="Enter complete shipping address..."
              rows={3}
            />
          </div>

          <Button 
            onClick={createProvision} 
            disabled={isCreating}
            className="w-full"
          >
            {isCreating ? 'Creating...' : 'Create Provision Request'}
          </Button>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Truck className="h-5 w-5" />
            Device Provisions
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {provisions.map((provision) => (
              <Card key={provision.id} className="p-4">
                <div className="flex items-center justify-between mb-3">
                  <div>
                    <h4 className="font-semibold">Order #{provision.tracking_info?.order_id}</h4>
                    <p className="text-sm text-muted-foreground">
                      {provision.tracking_info?.vendor_name}
                    </p>
                    <p className="text-sm text-muted-foreground">
                      Created: {new Date(provision.created_at).toLocaleDateString()}
                    </p>
                  </div>
                  <Badge variant={getStatusColor(provision.provision_status)}>
                    {provision.provision_status}
                  </Badge>
                </div>

                <div className="space-y-2">
                  <div>
                    <strong className="text-sm">Devices:</strong>
                    <div className="flex flex-wrap gap-1 mt-1">
                      {provision.devices.map((device: string, index: number) => (
                        <Badge key={index} variant="outline">{device}</Badge>
                      ))}
                    </div>
                  </div>

                  <div className="flex items-start gap-2">
                    <MapPin className="h-4 w-4 mt-0.5" />
                    <div>
                      <strong className="text-sm">Shipping Address:</strong>
                      <p className="text-sm text-muted-foreground">
                        {provision.shipping_address?.address}
                      </p>
                    </div>
                  </div>

                  {provision.tracking_info?.tracking_number && (
                    <div>
                      <strong className="text-sm">Tracking:</strong>
                      <p className="text-sm font-mono">{provision.tracking_info.tracking_number}</p>
                    </div>
                  )}
                </div>

                <div className="flex gap-2 mt-3">
                  {provision.provision_status === 'requested' && (
                    <Button
                      size="sm"
                      onClick={() => updateProvisionStatus(provision.id, 'approved')}
                    >
                      Approve
                    </Button>
                  )}
                  {provision.provision_status === 'approved' && (
                    <Button
                      size="sm"
                      onClick={() => updateProvisionStatus(provision.id, 'shipped')}
                    >
                      Mark Shipped
                    </Button>
                  )}
                  {provision.provision_status === 'shipped' && (
                    <Button
                      size="sm"
                      onClick={() => updateProvisionStatus(provision.id, 'delivered')}
                    >
                      Mark Delivered
                    </Button>
                  )}
                </div>
              </Card>
            ))}

            {provisions.length === 0 && (
              <div className="text-center py-8">
                <p className="text-muted-foreground">No device provisions found. Create one to get started.</p>
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
};
