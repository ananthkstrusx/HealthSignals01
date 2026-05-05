-- Create role_approval_requests table for managing role change approvals
CREATE TABLE IF NOT EXISTS role_approval_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  requested_by UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  previous_role user_role,
  requested_role user_role NOT NULL,
  justification TEXT,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
  reviewed_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  reviewed_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE role_approval_requests ENABLE ROW LEVEL SECURITY;

-- Policy: Users can view their own requests or requests for users they manage
CREATE POLICY "Users can view relevant approval requests"
ON role_approval_requests
FOR SELECT
TO authenticated
USING (
  auth.uid() = requested_by OR 
  auth.uid() = user_id OR
  EXISTS (
    SELECT 1 FROM user_roles 
    WHERE user_id = auth.uid() 
    AND role IN ('super_user', 'org_admin', 'superuser')
  )
);

-- Policy: Users can create approval requests for role changes
CREATE POLICY "Users can create approval requests"
ON role_approval_requests
FOR INSERT
TO authenticated
WITH CHECK (
  auth.uid() = requested_by
);

-- Policy: Only super_user and org_admin can approve/reject requests
CREATE POLICY "Admins can update approval requests"
ON role_approval_requests
FOR UPDATE
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM user_roles 
    WHERE user_id = auth.uid() 
    AND role IN ('super_user', 'org_admin', 'superuser')
  )
);

-- Create index for better query performance
CREATE INDEX IF NOT EXISTS idx_role_approval_user_id ON role_approval_requests(user_id);
CREATE INDEX IF NOT EXISTS idx_role_approval_requested_by ON role_approval_requests(requested_by);
CREATE INDEX IF NOT EXISTS idx_role_approval_status ON role_approval_requests(status);

-- Create function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_role_approval_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create trigger for automatic timestamp updates
CREATE TRIGGER update_role_approval_requests_updated_at
BEFORE UPDATE ON role_approval_requests
FOR EACH ROW
EXECUTE FUNCTION update_role_approval_updated_at();

-- Create function to automatically apply approved role changes
CREATE OR REPLACE FUNCTION apply_approved_role_change()
RETURNS TRIGGER AS $$
BEGIN
  -- Only proceed if status changed to 'approved'
  IF NEW.status = 'approved' AND OLD.status = 'pending' THEN
    -- Check if user already has a role
    IF EXISTS (SELECT 1 FROM user_roles WHERE user_id = NEW.user_id) THEN
      -- Update existing role
      UPDATE user_roles 
      SET role = NEW.requested_role
      WHERE user_id = NEW.user_id;
    ELSE
      -- Insert new role
      INSERT INTO user_roles (user_id, role)
      VALUES (NEW.user_id, NEW.requested_role);
    END IF;
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create trigger to apply role changes when approved
CREATE TRIGGER apply_role_change_on_approval
AFTER UPDATE ON role_approval_requests
FOR EACH ROW
WHEN (NEW.status = 'approved' AND OLD.status = 'pending')
EXECUTE FUNCTION apply_approved_role_change();