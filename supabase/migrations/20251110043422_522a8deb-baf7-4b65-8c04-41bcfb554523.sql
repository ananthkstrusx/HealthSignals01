-- Update medical_teams to use the consolidated organization
UPDATE medical_teams 
SET organization_id = '48496081-47af-474e-915c-4d8ca973eadb'
WHERE organization_id = 'be2ae4b5-caee-42b2-b185-160931a03d85';

-- Move all users from the second organization to the first one
UPDATE profiles 
SET organization_id = '48496081-47af-474e-915c-4d8ca973eadb'
WHERE organization_id = 'be2ae4b5-caee-42b2-b185-160931a03d85';

-- Delete the duplicate organization
DELETE FROM organizations 
WHERE id = 'be2ae4b5-caee-42b2-b185-160931a03d85';