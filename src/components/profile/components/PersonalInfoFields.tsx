
import React from 'react';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

interface PersonalInfoFieldsProps {
  formData: {
    first_name: string;
    middle_name: string;
    last_name: string;
    date_of_birth: string;
    gender: string;
    nationality: string;
    blood_type: string;
    marital_status: string;
    custom_nationality: string;
  };
  showCustomNationality: boolean;
  handleChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  handleSelectChange: (name: string, value: string) => void;
  calculateAge: (dob: string) => string;
  commonNationalities: string[];
  isLoading: boolean;
  submitting: boolean;
}

const PersonalInfoFields: React.FC<PersonalInfoFieldsProps> = ({
  formData,
  showCustomNationality,
  handleChange,
  handleSelectChange,
  calculateAge,
  commonNationalities,
  isLoading,
  submitting
}) => {
  return (
    <>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div>
          <Label htmlFor="first_name">First Name</Label>
          <Input
            id="first_name"
            name="first_name"
            value={formData.first_name}
            onChange={handleChange}
            disabled={isLoading || submitting}
            required
          />
        </div>
        <div>
          <Label htmlFor="middle_name">Middle Name</Label>
          <Input
            id="middle_name"
            name="middle_name"
            value={formData.middle_name}
            onChange={handleChange}
            disabled={isLoading || submitting}
          />
        </div>
        <div>
          <Label htmlFor="last_name">Last Name</Label>
          <Input
            id="last_name"
            name="last_name"
            value={formData.last_name}
            onChange={handleChange}
            disabled={isLoading || submitting}
            required
          />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div>
          <Label htmlFor="date_of_birth">Date of Birth</Label>
          <Input
            id="date_of_birth"
            name="date_of_birth"
            type="date"
            value={formData.date_of_birth}
            onChange={handleChange}
            disabled={isLoading || submitting}
            required
          />
        </div>
        <div>
          <Label htmlFor="age">Age</Label>
          <Input
            id="age"
            value={calculateAge(formData.date_of_birth)}
            disabled
          />
        </div>
        <div>
          <Label htmlFor="gender">Gender</Label>
          <Select 
            value={formData.gender} 
            onValueChange={(value) => handleSelectChange('gender', value)}
            disabled={isLoading || submitting}
          >
            <SelectTrigger>
              <SelectValue placeholder="Select gender" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="male">Male</SelectItem>
              <SelectItem value="female">Female</SelectItem>
              <SelectItem value="non-binary">Non-binary</SelectItem>
              <SelectItem value="other">Other</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div>
          <Label htmlFor="marital_status">Marital Status</Label>
          <Select 
            value={formData.marital_status} 
            onValueChange={(value) => handleSelectChange('marital_status', value)}
            disabled={isLoading || submitting}
          >
            <SelectTrigger>
              <SelectValue placeholder="Select marital status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="single">Single</SelectItem>
              <SelectItem value="married">Married</SelectItem>
              <SelectItem value="widowed">Widowed</SelectItem>
              <SelectItem value="divorced">Divorced</SelectItem>
              <SelectItem value="separated">Separated</SelectItem>
              <SelectItem value="domestic_partnership">Domestic Partnership</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="relative">
          <Label htmlFor="nationality">Nationality</Label>
          <Select 
            value={formData.nationality} 
            onValueChange={(value) => handleSelectChange('nationality', value)}
            disabled={isLoading || submitting}
          >
            <SelectTrigger>
              <SelectValue placeholder="Select nationality" />
            </SelectTrigger>
            <SelectContent className="max-h-[200px] overflow-y-auto">
              {commonNationalities.map(nationality => (
                <SelectItem key={nationality} value={nationality}>{nationality}</SelectItem>
              ))}
              <SelectItem value="other">Other</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div>
          <Label htmlFor="blood_type">Blood Group</Label>
          <Select 
            value={formData.blood_type} 
            onValueChange={(value) => handleSelectChange('blood_type', value)}
            disabled={isLoading || submitting}
          >
            <SelectTrigger>
              <SelectValue placeholder="Select blood group" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="A+">A+</SelectItem>
              <SelectItem value="A-">A-</SelectItem>
              <SelectItem value="B+">B+</SelectItem>
              <SelectItem value="B-">B-</SelectItem>
              <SelectItem value="AB+">AB+</SelectItem>
              <SelectItem value="AB-">AB-</SelectItem>
              <SelectItem value="O+">O+</SelectItem>
              <SelectItem value="O-">O-</SelectItem>
              <SelectItem value="unknown">Unknown</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {showCustomNationality && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <Label htmlFor="custom_nationality">Specify Nationality</Label>
            <Input
              id="custom_nationality"
              name="custom_nationality"
              value={formData.custom_nationality}
              onChange={handleChange}
              disabled={isLoading || submitting}
              placeholder="Enter your nationality"
              className="mt-1"
            />
          </div>
        </div>
      )}
    </>
  );
};

export default PersonalInfoFields;
