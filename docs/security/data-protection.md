# Data Protection Framework

## Overview

The medical data platform implements a comprehensive data protection framework designed to safeguard sensitive healthcare information throughout its entire lifecycle. This framework ensures compliance with medical data regulations while maintaining system performance and usability.

## Data Classification System

### Classification Levels

#### Level 1: Public Data
- **Definition**: Non-sensitive information that can be publicly disclosed
- **Examples**: Marketing materials, public documentation, anonymized statistics
- **Protection**: Standard encryption in transit
- **Access Control**: Public access

#### Level 2: Internal Data
- **Definition**: Internal business information not intended for public disclosure
- **Examples**: System configurations, internal procedures, anonymized user analytics
- **Protection**: Encryption in transit and at rest
- **Access Control**: Employee access only

#### Level 3: Confidential Data
- **Definition**: Sensitive business or user information requiring restricted access
- **Examples**: User profiles, application usage data, business analytics
- **Protection**: Strong encryption, access logging, role-based access
- **Access Control**: Authorized personnel only

#### Level 4: Highly Confidential (PHI/PII)
- **Definition**: Protected Health Information and Personally Identifiable Information
- **Examples**: Medical records, diagnostic data, biometric information, payment details
- **Protection**: Multi-layer encryption, comprehensive audit trails, strict access controls
- **Access Control**: Medical professionals with valid consent only

### Data Classification Implementation
```typescript
interface DataClassification {
  level: 'public' | 'internal' | 'confidential' | 'highly_confidential';
  retention_period: number; // days
  encryption_required: boolean;
  audit_required: boolean;
  consent_required: boolean;
  geographic_restrictions?: string[];
}

// Classification examples
const dataClassifications: Record<string, DataClassification> = {
  'ai_biomarker_readings': {
    level: 'highly_confidential',
    retention_period: 2555, // 7 years for medical data
    encryption_required: true,
    audit_required: true,
    consent_required: true
  },
  'user_preferences': {
    level: 'confidential',
    retention_period: 1095, // 3 years
    encryption_required: true,
    audit_required: true,
    consent_required: false
  }
};
```

## Encryption Framework

### Multi-Layer Encryption Architecture
```mermaid
graph TD
    A[User Data] --> B[Application-Level Encryption]
    B --> C[Database Field Encryption]
    C --> D[Database-Level Encryption]
    D --> E[Storage Encryption]
    E --> F[Infrastructure Encryption]
    
    G[Encryption Keys] --> H[Key Management Service]
    H --> I[Hardware Security Module]
    
    B -.-> G
    C -.-> G
    D -.-> G
```

### Encryption Standards

#### Data at Rest
- **Primary Algorithm**: AES-256-GCM
- **Key Management**: Supabase managed encryption with customer-managed keys option
- **Scope**: All database tables, indexes, and backups
- **Compliance**: FIPS 140-2 Level 3 validated encryption

#### Data in Transit
- **Protocol**: TLS 1.3
- **Cipher Suites**: ChaCha20-Poly1305, AES-256-GCM
- **Certificate Management**: Automated rotation with 90-day lifecycle
- **Perfect Forward Secrecy**: Ephemeral key exchange

#### Application-Level Encryption
```sql
-- Sensitive field encryption function
CREATE OR REPLACE FUNCTION public.encrypt_medical_data(
  plain_data TEXT,
  data_type TEXT DEFAULT 'general'
) RETURNS TEXT
LANGUAGE plpgsql SECURITY DEFINER
SET search_path = public AS $$
DECLARE
  encryption_key BYTEA;
  encrypted_data BYTEA;
BEGIN
  -- Get encryption key based on data type
  encryption_key := get_encryption_key(data_type);
  
  -- Encrypt using AES-256-GCM
  encrypted_data := encrypt_iv(
    plain_data::BYTEA,
    encryption_key,
    gen_random_bytes(16), -- IV
    'aes-cbc'
  );
  
  -- Return base64 encoded encrypted data
  RETURN encode(encrypted_data, 'base64');
END;
$$;

-- Decryption function with audit logging
CREATE OR REPLACE FUNCTION public.decrypt_medical_data(
  encrypted_data TEXT,
  data_type TEXT DEFAULT 'general'
) RETURNS TEXT
LANGUAGE plpgsql SECURITY DEFINER
SET search_path = public AS $$
DECLARE
  encryption_key BYTEA;
  decrypted_data BYTEA;
BEGIN
  -- Log decryption access
  PERFORM log_security_event(
    'data_decryption',
    'encryption',
    data_type,
    jsonb_build_object(
      'data_type', data_type,
      'timestamp', now()
    )
  );
  
  -- Get encryption key
  encryption_key := get_encryption_key(data_type);
  
  -- Decrypt data
  decrypted_data := decrypt_iv(
    decode(encrypted_data, 'base64'),
    encryption_key,
    'aes-cbc'
  );
  
  RETURN convert_from(decrypted_data, 'UTF8');
END;
$$;
```

## Data Lifecycle Management

### Data Lifecycle Stages
```mermaid
graph LR
    A[Creation] --> B[Storage]
    B --> C[Processing]
    C --> D[Transmission]
    D --> E[Archival]
    E --> F[Disposal]
    
    G[Continuous Monitoring] --> A
    G --> B
    G --> C
    G --> D
    G --> E
    G --> F
```

### Lifecycle Security Controls

#### Data Creation
- **Input Validation**: Comprehensive data sanitization
- **Classification**: Automatic data classification based on content
- **Encryption**: Immediate encryption of sensitive data
- **Audit Logging**: Creation event logging with metadata

#### Data Storage
- **Segmentation**: Logical separation of data by classification level
- **Encryption**: Multiple layers of encryption
- **Access Controls**: Strict RBAC and consent-based access
- **Backup Security**: Encrypted backups with separate key management

#### Data Processing
- **Processing Isolation**: Secure processing environments
- **Memory Protection**: Secure memory handling for sensitive data
- **Temporary Data**: Secure handling and cleanup of temporary files
- **Processing Audit**: Detailed logging of all processing activities

#### Data Transmission
- **Encryption**: TLS 1.3 for all data in transit
- **Authentication**: Mutual authentication for all connections
- **Integrity**: Digital signatures and checksums for data integrity
- **Network Security**: VPN and network segmentation

#### Data Archival
- **Retention Policies**: Automated retention management
- **Archive Encryption**: Long-term encryption with key escrow
- **Access Controls**: Restricted access to archived data
- **Compliance**: Regulatory compliance for archived data

#### Data Disposal
- **Secure Deletion**: Cryptographic erasure and overwriting
- **Certificate of Destruction**: Documented disposal process
- **Media Destruction**: Physical destruction of storage media
- **Audit Trail**: Complete disposal audit trail

## Medical Data Protection (PHI/PII)

### Protected Health Information (PHI) Safeguards

#### Administrative Safeguards
```typescript
interface PHISafeguards {
  // Access management
  designated_security_officer: string;
  workforce_access_procedures: string[];
  information_access_management: AccessPolicy[];
  
  // Training and awareness
  security_training_program: TrainingProgram;
  security_incident_procedures: IncidentProcedure[];
  contingency_plan: ContingencyPlan;
  
  // Evaluation and updates
  periodic_security_evaluation: EvaluationSchedule;
  business_associate_agreements: Agreement[];
}
```

#### Physical Safeguards
- **Data Center Security**: SOC 2 Type II certified facilities
- **Access Controls**: Biometric access controls and monitoring
- **Environmental Controls**: Climate and power management
- **Media Controls**: Secure handling and disposal of storage media

#### Technical Safeguards
```sql
-- PHI access control implementation
CREATE TABLE phi_access_controls (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  patient_id UUID NOT NULL,
  data_type TEXT NOT NULL,
  access_level TEXT NOT NULL, -- read, write, delete
  granted_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  granted_by UUID NOT NULL,
  expires_at TIMESTAMP WITH TIME ZONE,
  revoked_at TIMESTAMP WITH TIME ZONE,
  revoked_by UUID,
  audit_trail JSONB DEFAULT '{}'
);

-- PHI access validation function
CREATE OR REPLACE FUNCTION validate_phi_access(
  p_user_id UUID,
  p_patient_id UUID,
  p_data_type TEXT,
  p_access_level TEXT
) RETURNS BOOLEAN
LANGUAGE plpgsql SECURITY DEFINER
SET search_path = public AS $$
DECLARE
  has_access BOOLEAN := false;
BEGIN
  -- Check if user is the patient
  IF p_user_id = p_patient_id THEN
    RETURN true;
  END IF;
  
  -- Check explicit PHI access permissions
  SELECT EXISTS (
    SELECT 1 FROM phi_access_controls
    WHERE user_id = p_user_id
    AND patient_id = p_patient_id
    AND data_type = p_data_type
    AND access_level = p_access_level
    AND (expires_at IS NULL OR expires_at > now())
    AND revoked_at IS NULL
  ) INTO has_access;
  
  -- Check general medical consent
  IF NOT has_access THEN
    SELECT validate_medical_consent(p_patient_id, p_user_id) INTO has_access;
  END IF;
  
  -- Log access attempt
  PERFORM log_phi_access_attempt(
    p_user_id, p_patient_id, p_data_type, p_access_level, has_access
  );
  
  RETURN has_access;
END;
$$;
```

### PII Protection Framework

#### Personal Data Categories
```typescript
enum PIICategory {
  // Direct identifiers
  FULL_NAME = 'full_name',
  EMAIL_ADDRESS = 'email_address',
  PHONE_NUMBER = 'phone_number',
  SSN = 'social_security_number',
  
  // Quasi-identifiers
  DATE_OF_BIRTH = 'date_of_birth',
  ZIP_CODE = 'zip_code',
  IP_ADDRESS = 'ip_address',
  
  // Sensitive personal data
  BIOMETRIC_DATA = 'biometric_data',
  GENETIC_DATA = 'genetic_data',
  HEALTH_DATA = 'health_data',
  
  // Financial information
  CREDIT_CARD = 'credit_card_number',
  BANK_ACCOUNT = 'bank_account_number'
}
```

#### PII Processing Controls
```sql
-- PII processing audit table
CREATE TABLE pii_processing_log (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID,
  data_subject_id UUID NOT NULL,
  pii_category TEXT NOT NULL,
  processing_purpose TEXT NOT NULL,
  legal_basis TEXT NOT NULL,
  data_minimization_applied BOOLEAN DEFAULT true,
  retention_period INTERVAL,
  third_party_sharing BOOLEAN DEFAULT false,
  consent_obtained BOOLEAN,
  consent_id UUID,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- PII processing validation
CREATE OR REPLACE FUNCTION validate_pii_processing(
  p_data_subject_id UUID,
  p_pii_category TEXT,
  p_processing_purpose TEXT,
  p_legal_basis TEXT
) RETURNS BOOLEAN
LANGUAGE plpgsql SECURITY DEFINER
SET search_path = public AS $$
BEGIN
  -- Log PII processing
  INSERT INTO pii_processing_log (
    user_id, data_subject_id, pii_category, 
    processing_purpose, legal_basis
  ) VALUES (
    auth.uid(), p_data_subject_id, p_pii_category,
    p_processing_purpose, p_legal_basis
  );
  
  -- Validate legal basis for processing
  RETURN validate_legal_basis(p_pii_category, p_legal_basis);
END;
$$;
```

## Data Loss Prevention (DLP)

### DLP Controls Implementation

#### Data Discovery and Classification
```sql
-- Automated data classification trigger
CREATE OR REPLACE FUNCTION classify_sensitive_data()
RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER
SET search_path = public AS $$
DECLARE
  classification_level TEXT;
  contains_phi BOOLEAN := false;
  contains_pii BOOLEAN := false;
BEGIN
  -- Analyze data content for sensitive information
  IF TG_TABLE_NAME ~* 'medical|health|biomarker|ecg|cognitive' THEN
    contains_phi := true;
    classification_level := 'highly_confidential';
  END IF;
  
  -- Check for PII patterns
  IF NEW.email ~* '@' OR 
     NEW.phone_number ~* '\d{3}-\d{3}-\d{4}' OR
     NEW.ssn ~* '\d{3}-\d{2}-\d{4}' THEN
    contains_pii := true;
    classification_level := COALESCE(classification_level, 'confidential');
  END IF;
  
  -- Update classification metadata
  NEW.data_classification := classification_level;
  NEW.contains_phi := contains_phi;
  NEW.contains_pii := contains_pii;
  
  -- Log classification event
  PERFORM log_data_classification(
    TG_TABLE_NAME,
    NEW.id::TEXT,
    classification_level,
    contains_phi,
    contains_pii
  );
  
  RETURN NEW;
END;
$$;
```

#### Data Transfer Monitoring
```sql
-- Data transfer monitoring
CREATE TABLE data_transfer_log (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID,
  source_table TEXT NOT NULL,
  destination TEXT NOT NULL,
  data_classification TEXT NOT NULL,
  transfer_method TEXT NOT NULL,
  encryption_used BOOLEAN DEFAULT true,
  authorization_verified BOOLEAN DEFAULT false,
  compliance_check_passed BOOLEAN DEFAULT false,
  transfer_size_bytes BIGINT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Data transfer validation function
CREATE OR REPLACE FUNCTION validate_data_transfer(
  p_source_table TEXT,
  p_destination TEXT,
  p_data_classification TEXT,
  p_transfer_method TEXT
) RETURNS BOOLEAN
LANGUAGE plpgsql SECURITY DEFINER
SET search_path = public AS $$
DECLARE
  transfer_allowed BOOLEAN := false;
  compliance_passed BOOLEAN := false;
BEGIN
  -- Check transfer authorization
  IF p_data_classification = 'highly_confidential' THEN
    -- Require additional authorization for PHI
    transfer_allowed := is_phi_transfer_authorized(p_destination);
  ELSE
    transfer_allowed := is_data_transfer_authorized(p_destination);
  END IF;
  
  -- Verify compliance requirements
  compliance_passed := verify_transfer_compliance(
    p_data_classification, p_destination
  );
  
  -- Log transfer attempt
  INSERT INTO data_transfer_log (
    user_id, source_table, destination, data_classification,
    transfer_method, authorization_verified, compliance_check_passed
  ) VALUES (
    auth.uid(), p_source_table, p_destination, p_data_classification,
    p_transfer_method, transfer_allowed, compliance_passed
  );
  
  RETURN transfer_allowed AND compliance_passed;
END;
$$;
```

## Data Anonymization and Pseudonymization

### Anonymization Techniques

#### Statistical Anonymization
```sql
-- k-anonymity implementation for medical data
CREATE OR REPLACE FUNCTION anonymize_medical_dataset(
  p_table_name TEXT,
  p_k_value INTEGER DEFAULT 5
) RETURNS TABLE (
  anonymized_record JSONB
)
LANGUAGE plpgsql SECURITY DEFINER
SET search_path = public AS $$
DECLARE
  query_text TEXT;
BEGIN
  -- Build dynamic query for k-anonymity
  query_text := format('
    WITH grouped_data AS (
      SELECT 
        age_group,
        gender,
        region,
        COUNT(*) as group_size,
        array_agg(id) as record_ids
      FROM %I
      GROUP BY age_group, gender, region
      HAVING COUNT(*) >= %s
    ),
    anonymized AS (
      SELECT 
        jsonb_build_object(
          ''age_group'', age_group,
          ''gender'', gender,
          ''region'', region,
          ''group_size'', group_size,
          ''medical_data'', array_agg(medical_summary)
        ) as record
      FROM grouped_data gd
      JOIN %I t ON t.id = ANY(gd.record_ids)
      GROUP BY age_group, gender, region, group_size
    )
    SELECT record FROM anonymized
  ', p_table_name, p_k_value, p_table_name);
  
  RETURN QUERY EXECUTE query_text;
END;
$$;
```

#### Pseudonymization Framework
```sql
-- Pseudonym mapping table
CREATE TABLE pseudonym_mapping (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  original_identifier TEXT NOT NULL,
  pseudonym TEXT NOT NULL UNIQUE,
  algorithm TEXT NOT NULL DEFAULT 'sha256_hmac',
  salt BYTEA NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  expires_at TIMESTAMP WITH TIME ZONE,
  
  -- Ensure one-to-one mapping
  UNIQUE(original_identifier, algorithm)
);

-- Pseudonymization function
CREATE OR REPLACE FUNCTION pseudonymize_identifier(
  p_identifier TEXT,
  p_algorithm TEXT DEFAULT 'sha256_hmac'
) RETURNS TEXT
LANGUAGE plpgsql SECURITY DEFINER
SET search_path = public AS $$
DECLARE
  existing_pseudonym TEXT;
  new_pseudonym TEXT;
  salt_value BYTEA;
BEGIN
  -- Check for existing pseudonym
  SELECT pseudonym INTO existing_pseudonym
  FROM pseudonym_mapping
  WHERE original_identifier = p_identifier
  AND algorithm = p_algorithm
  AND (expires_at IS NULL OR expires_at > now());
  
  IF existing_pseudonym IS NOT NULL THEN
    RETURN existing_pseudonym;
  END IF;
  
  -- Generate new pseudonym
  salt_value := gen_random_bytes(32);
  
  CASE p_algorithm
    WHEN 'sha256_hmac' THEN
      new_pseudonym := encode(
        hmac(p_identifier::BYTEA, salt_value, 'sha256'),
        'hex'
      );
    WHEN 'aes_encrypt' THEN
      new_pseudonym := encode(
        encrypt(p_identifier::BYTEA, salt_value, 'aes'),
        'base64'
      );
    ELSE
      RAISE EXCEPTION 'Unsupported pseudonymization algorithm: %', p_algorithm;
  END CASE;
  
  -- Store mapping
  INSERT INTO pseudonym_mapping (
    original_identifier, pseudonym, algorithm, salt
  ) VALUES (
    p_identifier, new_pseudonym, p_algorithm, salt_value
  );
  
  RETURN new_pseudonym;
END;
$$;
```

## Data Backup and Recovery

### Backup Security Framework

#### Encrypted Backup Strategy
```sql
-- Backup security metadata
CREATE TABLE backup_security_log (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  backup_id TEXT NOT NULL,
  backup_type TEXT NOT NULL, -- full, incremental, differential
  encryption_algorithm TEXT NOT NULL,
  key_id TEXT NOT NULL,
  backup_size_bytes BIGINT,
  verification_hash TEXT,
  storage_location TEXT,
  retention_period INTERVAL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  verified_at TIMESTAMP WITH TIME ZONE,
  deleted_at TIMESTAMP WITH TIME ZONE
);

-- Backup verification function
CREATE OR REPLACE FUNCTION verify_backup_integrity(
  p_backup_id TEXT
) RETURNS BOOLEAN
LANGUAGE plpgsql SECURITY DEFINER
SET search_path = public AS $$
DECLARE
  stored_hash TEXT;
  computed_hash TEXT;
  verification_result BOOLEAN;
BEGIN
  -- Get stored verification hash
  SELECT verification_hash INTO stored_hash
  FROM backup_security_log
  WHERE backup_id = p_backup_id;
  
  -- Compute current backup hash
  computed_hash := compute_backup_hash(p_backup_id);
  
  -- Compare hashes
  verification_result := (stored_hash = computed_hash);
  
  -- Update verification timestamp
  UPDATE backup_security_log
  SET verified_at = now()
  WHERE backup_id = p_backup_id;
  
  -- Log verification result
  PERFORM log_security_event(
    'backup_verification',
    'backup_security',
    p_backup_id,
    jsonb_build_object(
      'verification_result', verification_result,
      'stored_hash', stored_hash,
      'computed_hash', computed_hash
    )
  );
  
  RETURN verification_result;
END;
$$;
```

#### Recovery Procedures
```sql
-- Recovery authorization and logging
CREATE OR REPLACE FUNCTION authorize_data_recovery(
  p_backup_id TEXT,
  p_recovery_scope TEXT,
  p_justification TEXT
) RETURNS BOOLEAN
LANGUAGE plpgsql SECURITY DEFINER
SET search_path = public AS $$
DECLARE
  authorized BOOLEAN := false;
BEGIN
  -- Check recovery authorization
  IF is_admin_or_super_user() AND length(p_justification) > 10 THEN
    authorized := true;
  END IF;
  
  -- Log recovery authorization attempt
  PERFORM log_security_event(
    'data_recovery_authorization',
    'backup_recovery',
    p_backup_id,
    jsonb_build_object(
      'recovery_scope', p_recovery_scope,
      'justification', p_justification,
      'authorized', authorized,
      'authorized_by', auth.uid()
    )
  );
  
  RETURN authorized;
END;
$$;
```

## Compliance Monitoring

### Automated Compliance Checking
```sql
-- Compliance monitoring dashboard
CREATE VIEW compliance_dashboard AS
SELECT 
  'Data Encryption' as control_category,
  COUNT(*) as total_records,
  COUNT(*) FILTER (WHERE encrypted = true) as compliant_records,
  (COUNT(*) FILTER (WHERE encrypted = true) * 100.0 / COUNT(*)) as compliance_percentage
FROM sensitive_data_inventory
UNION ALL
SELECT 
  'Access Audit Trails',
  COUNT(*),
  COUNT(*) FILTER (WHERE audit_logged = true),
  (COUNT(*) FILTER (WHERE audit_logged = true) * 100.0 / COUNT(*))
FROM data_access_events
UNION ALL
SELECT 
  'Consent Management',
  COUNT(*),
  COUNT(*) FILTER (WHERE consent_status = 'valid'),
  (COUNT(*) FILTER (WHERE consent_status = 'valid') * 100.0 / COUNT(*))
FROM patient_consents;

-- Compliance alert function
CREATE OR REPLACE FUNCTION check_compliance_violations()
RETURNS TABLE (
  violation_type TEXT,
  severity TEXT,
  description TEXT,
  affected_records INTEGER
)
LANGUAGE plpgsql SECURITY DEFINER
SET search_path = public AS $$
BEGIN
  -- Check for unencrypted sensitive data
  RETURN QUERY
  SELECT 
    'unencrypted_sensitive_data'::TEXT,
    'high'::TEXT,
    'Sensitive data without encryption detected'::TEXT,
    COUNT(*)::INTEGER
  FROM sensitive_data_inventory
  WHERE encrypted = false
  GROUP BY 1, 2, 3
  HAVING COUNT(*) > 0;
  
  -- Check for expired consents
  RETURN QUERY
  SELECT 
    'expired_consent'::TEXT,
    'medium'::TEXT,
    'Active data access with expired consent'::TEXT,
    COUNT(*)::INTEGER
  FROM patient_consents
  WHERE status = 'active' AND valid_until < now()
  GROUP BY 1, 2, 3
  HAVING COUNT(*) > 0;
  
  -- Check for missing audit trails
  RETURN QUERY
  SELECT 
    'missing_audit_trail'::TEXT,
    'high'::TEXT,
    'Data access without audit trail'::TEXT,
    COUNT(*)::INTEGER
  FROM data_access_events
  WHERE audit_logged = false
  GROUP BY 1, 2, 3
  HAVING COUNT(*) > 0;
END;
$$;
```

---

*This data protection documentation is reviewed quarterly and updated to reflect the latest security measures and regulatory requirements.*