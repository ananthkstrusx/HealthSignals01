import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Plus, Building2, Globe, CheckCircle, XCircle, AlertCircle } from 'lucide-react';
import { useAIBVM } from '@/hooks/aibvm/useAIBVM';

export const RegionLabPartnerManager: React.FC = () => {
  const { fetchRegions, fetchLabPartners, createLabPartner, isLoading } = useAIBVM();
  const [regions, setRegions] = useState([]);
  const [labPartners, setLabPartners] = useState([]);
  const [selectedRegion, setSelectedRegion] = useState('all');
  const [showAddForm, setShowAddForm] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    organization: '',
    region: '',
    country: '',
    contact_info: {
      email: '',
      phone: '',
      address: '',
      contact_person: ''
    },
    certification_info: {
      certifications: '',
      accreditations: '',
      iso_standards: ''
    },
    regulatory_approvals: {
      fda_approved: false,
      ce_marked: false,
      clia_certified: false,
      cap_accredited: false
    }
  });

  useEffect(() => {
    loadRegions();
    loadLabPartners();
  }, []);

  useEffect(() => {
    if (selectedRegion && selectedRegion !== 'all') {
      loadLabPartners(selectedRegion);
    } else {
      loadLabPartners();
    }
  }, [selectedRegion]);

  const loadRegions = async () => {
    const data = await fetchRegions();
    setRegions(data);
  };

  const loadLabPartners = async (region?: string) => {
    const data = await fetchLabPartners(region);
    setLabPartners(data);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await createLabPartner(formData);
      setShowAddForm(false);
      setFormData({
        name: '',
        organization: '',
        region: '',
        country: '',
        contact_info: {
          email: '',
          phone: '',
          address: '',
          contact_person: ''
        },
        certification_info: {
          certifications: '',
          accreditations: '',
          iso_standards: ''
        },
        regulatory_approvals: {
          fda_approved: false,
          ce_marked: false,
          clia_certified: false,
          cap_accredited: false
        }
      });
      loadLabPartners(selectedRegion);
    } catch (error) {
      console.error('Error creating lab partner:', error);
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'active':
        return <Badge variant="default" className="text-xs"><CheckCircle className="h-3 w-3 mr-1" />Active</Badge>;
      case 'inactive':
        return <Badge variant="secondary" className="text-xs"><XCircle className="h-3 w-3 mr-1" />Inactive</Badge>;
      case 'pending':
        return <Badge variant="outline" className="text-xs"><AlertCircle className="h-3 w-3 mr-1" />Pending</Badge>;
      default:
        return <Badge variant="outline" className="text-xs">{status}</Badge>;
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Globe className="h-5 w-5 text-primary" />
            Region & Lab Partner Management
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3">
              <div>
                <Label htmlFor="region-filter" className="text-sm">Filter by Region</Label>
                <Select value={selectedRegion} onValueChange={setSelectedRegion}>
                  <SelectTrigger className="w-[200px] mt-1">
                    <SelectValue placeholder="All regions" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All regions</SelectItem>
                    {regions.map((region: any) => (
                      <SelectItem key={region.id} value={region.region_code}>
                        {region.region_name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <Button 
              onClick={() => setShowAddForm(!showAddForm)}
              className="flex items-center gap-2"
            >
              <Plus className="h-4 w-4" />
              Add Lab Partner
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Add Lab Partner Form */}
      {showAddForm && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Building2 className="h-5 w-5" />
              Add New Lab Partner
            </CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-6">
              {/* Basic Information */}
              <div className="space-y-3">
                <h4 className="text-sm font-medium text-muted-foreground border-b pb-1">Basic Information</h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <Label htmlFor="partner-name" className="text-sm">Lab Name *</Label>
                    <Input
                      id="partner-name"
                      value={formData.name}
                      onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
                      placeholder="Lab name"
                      required
                      className="mt-1"
                    />
                  </div>
                  
                  <div>
                    <Label htmlFor="organization" className="text-sm">Organization *</Label>
                    <Input
                      id="organization"
                      value={formData.organization}
                      onChange={(e) => setFormData(prev => ({ ...prev, organization: e.target.value }))}
                      placeholder="Parent organization"
                      required
                      className="mt-1"
                    />
                  </div>

                  <div>
                    <Label htmlFor="partner-region" className="text-sm">Region *</Label>
                    <Select
                      value={formData.region}
                      onValueChange={(value) => setFormData(prev => ({ ...prev, region: value }))}
                    >
                      <SelectTrigger className="mt-1">
                        <SelectValue placeholder="Select region" />
                      </SelectTrigger>
                      <SelectContent>
                        {regions.map((region: any) => (
                          <SelectItem key={region.id} value={region.region_code}>
                            {region.region_name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div>
                    <Label htmlFor="partner-country" className="text-sm">Country *</Label>
                    <Input
                      id="partner-country"
                      value={formData.country}
                      onChange={(e) => setFormData(prev => ({ ...prev, country: e.target.value }))}
                      placeholder="Country"
                      required
                      className="mt-1"
                    />
                  </div>
                </div>
              </div>

              {/* Contact Information */}
              <div className="space-y-3">
                <h4 className="text-sm font-medium text-muted-foreground border-b pb-1">Contact Information</h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <Label htmlFor="contact-email" className="text-sm">Email</Label>
                    <Input
                      id="contact-email"
                      type="email"
                      value={formData.contact_info.email}
                      onChange={(e) => setFormData(prev => ({ 
                        ...prev, 
                        contact_info: { ...prev.contact_info, email: e.target.value }
                      }))}
                      placeholder="contact@lab.com"
                      className="mt-1"
                    />
                  </div>

                  <div>
                    <Label htmlFor="contact-phone" className="text-sm">Phone</Label>
                    <Input
                      id="contact-phone"
                      value={formData.contact_info.phone}
                      onChange={(e) => setFormData(prev => ({ 
                        ...prev, 
                        contact_info: { ...prev.contact_info, phone: e.target.value }
                      }))}
                      placeholder="+1-234-567-8900"
                      className="mt-1"
                    />
                  </div>

                  <div>
                    <Label htmlFor="contact-person" className="text-sm">Contact Person</Label>
                    <Input
                      id="contact-person"
                      value={formData.contact_info.contact_person}
                      onChange={(e) => setFormData(prev => ({ 
                        ...prev, 
                        contact_info: { ...prev.contact_info, contact_person: e.target.value }
                      }))}
                      placeholder="Dr. John Smith"
                      className="mt-1"
                    />
                  </div>

                  <div>
                    <Label htmlFor="contact-address" className="text-sm">Address</Label>
                    <Textarea
                      id="contact-address"
                      value={formData.contact_info.address}
                      onChange={(e) => setFormData(prev => ({ 
                        ...prev, 
                        contact_info: { ...prev.contact_info, address: e.target.value }
                      }))}
                      placeholder="Lab address"
                      rows={2}
                      className="mt-1"
                    />
                  </div>
                </div>
              </div>

              {/* Certifications */}
              <div className="space-y-3">
                <h4 className="text-sm font-medium text-muted-foreground border-b pb-1">Certifications & Approvals</h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <Label htmlFor="certifications" className="text-sm">Certifications</Label>
                    <Input
                      id="certifications"
                      value={formData.certification_info.certifications}
                      onChange={(e) => setFormData(prev => ({ 
                        ...prev, 
                        certification_info: { ...prev.certification_info, certifications: e.target.value }
                      }))}
                      placeholder="ISO 15189, CAP, etc."
                      className="mt-1"
                    />
                  </div>

                  <div>
                    <Label htmlFor="accreditations" className="text-sm">Accreditations</Label>
                    <Input
                      id="accreditations"
                      value={formData.certification_info.accreditations}
                      onChange={(e) => setFormData(prev => ({ 
                        ...prev, 
                        certification_info: { ...prev.certification_info, accreditations: e.target.value }
                      }))}
                      placeholder="CLIA, NABL, etc."
                      className="mt-1"
                    />
                  </div>
                </div>
              </div>

              <div className="flex justify-end gap-3">
                <Button 
                  type="button" 
                  variant="outline" 
                  onClick={() => setShowAddForm(false)}
                >
                  Cancel
                </Button>
                <Button type="submit" disabled={isLoading}>
                  {isLoading ? 'Adding...' : 'Add Lab Partner'}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      {/* Lab Partners List */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Building2 className="h-5 w-5" />
            Lab Partners {selectedRegion && `(${regions.find((r: any) => r.region_code === selectedRegion)?.region_name})`}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {labPartners.map((partner: any) => (
              <Card key={partner.id} className="p-4">
                <div className="space-y-3">
                  <div className="flex items-start justify-between">
                    <div>
                      <h4 className="font-medium text-sm">{partner.name}</h4>
                      <p className="text-xs text-muted-foreground">{partner.organization}</p>
                    </div>
                    {getStatusBadge(partner.status)}
                  </div>
                  
                  <div className="grid grid-cols-2 gap-2 text-xs text-muted-foreground">
                    <div>Region: {partner.region}</div>
                    <div>Country: {partner.country}</div>
                  </div>

                  {partner.contact_info?.email && (
                    <div className="text-xs text-muted-foreground">
                      Contact: {partner.contact_info.email}
                    </div>
                  )}

                  {partner.certification_info?.certifications && (
                    <div className="text-xs">
                      <span className="text-muted-foreground">Certs: </span>
                      {partner.certification_info.certifications}
                    </div>
                  )}
                </div>
              </Card>
            ))}
            
            {labPartners.length === 0 && (
              <div className="col-span-full text-center text-muted-foreground py-8">
                No lab partners found {selectedRegion && 'for this region'}
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
};