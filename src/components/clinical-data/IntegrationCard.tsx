
import React, { memo } from 'react';
import { 
  Card, 
  CardContent, 
  CardHeader, 
  CardTitle} from "@/components/ui/card";

const IntegrationCard = () => {
  return (
    <Card className="mt-8">
      <CardHeader>
        <CardTitle>Metadata & Integration</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <h3 className="text-lg font-medium mb-2">Record Metadata</h3>
            <ul className="list-disc pl-5 space-y-1">
              <li><span className="font-medium">Created By:</span> User ID</li>
              <li><span className="font-medium">Timestamp Created:</span> Creation date/time</li>
              <li><span className="font-medium">Last Modified By:</span> User who made changes</li>
              <li><span className="font-medium">Version Number:</span> Revision tracking</li>
              <li><span className="font-medium">Source System:</span> EMR, manual entry, imported</li>
            </ul>
          </div>
          <div>
            <h3 className="text-lg font-medium mb-2">FHIR Resources</h3>
            <ul className="list-disc pl-5 space-y-1">
              <li>Condition</li>
              <li>AllergyIntolerance</li>
              <li>Procedure</li>
              <li>Immunization</li>
              <li>Encounter</li>
              <li>ClinicalImpression</li>
            </ul>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

export default IntegrationCard;
