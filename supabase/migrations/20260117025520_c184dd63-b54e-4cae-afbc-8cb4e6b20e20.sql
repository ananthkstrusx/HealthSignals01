-- Step 1: Create new "Electrolytes" laboratory group under Biochemistry / Metabolic Panel
INSERT INTO laboratory_groups (id, name, description, category_id, created_at, updated_at)
VALUES (
  gen_random_uuid(),
  'Electrolytes',
  'Serum electrolyte panel measuring sodium, potassium, chloride, magnesium, calcium, and bicarbonate levels',
  '5e0a23d5-a5cf-44f2-a7de-2787f1f62b17',
  now(),
  now()
);

-- Step 2: Insert all important electrolytes with correct reference ranges
INSERT INTO laboratory_tests (id, name, abbreviation, description, unit, reference_low, reference_high, group_id, is_pathogen_marker, created_at, updated_at)
SELECT 
  gen_random_uuid(),
  t.name,
  t.abbreviation,
  t.description,
  t.unit,
  t.reference_low,
  t.reference_high,
  (SELECT id FROM laboratory_groups WHERE name = 'Electrolytes' ORDER BY created_at DESC LIMIT 1),
  false,
  now(),
  now()
FROM (VALUES
  ('Sodium', 'Na', 'Serum sodium level - major cation in extracellular fluid', 'mEq/L', 136.0, 145.0),
  ('Potassium', 'K', 'Serum potassium level - major intracellular cation', 'mEq/L', 3.5, 5.0),
  ('Chloride', 'Cl', 'Serum chloride level - major anion in extracellular fluid', 'mEq/L', 98.0, 106.0),
  ('Bicarbonate', 'HCO3', 'Serum bicarbonate - acid-base balance indicator', 'mEq/L', 22.0, 29.0),
  ('Carbon Dioxide', 'CO2', 'Total CO2 content - includes bicarbonate and dissolved CO2', 'mEq/L', 23.0, 29.0),
  ('Magnesium', 'Mg', 'Serum magnesium level - essential for enzyme function', 'mg/dL', 1.7, 2.2),
  ('Calcium', 'Ca', 'Serum calcium level - bone health and neuromuscular function', 'mg/dL', 8.6, 10.2),
  ('Phosphorus', 'P', 'Serum phosphorus/phosphate level - bone and energy metabolism', 'mg/dL', 2.5, 4.5),
  ('Ionized Calcium', 'iCa', 'Free calcium in blood - physiologically active form', 'mmol/L', 1.12, 1.32),
  ('Anion Gap', 'AG', 'Calculated difference between cations and anions', 'mEq/L', 8.0, 12.0)
) AS t(name, abbreviation, description, unit, reference_low, reference_high);

-- Step 3: Remove the generic "Electrolytes" test from Basic Metabolic Panel (if exists)
DELETE FROM laboratory_tests 
WHERE name = 'Electrolytes' 
AND group_id IN (SELECT id FROM laboratory_groups WHERE name = 'Basic Metabolic Panel');