
export interface StandardAllergen {
  category: string;
  name: string;
  reactionType: string;
  severity: 'Mild' | 'Mild to Moderate' | 'Moderate' | 'Moderate to Severe' | 'Severe';
}

export const standardAllergens: StandardAllergen[] = [
  { category: 'Food', name: 'Peanuts', reactionType: 'Anaphylaxis, Hives', severity: 'Severe' },
  { category: 'Food', name: 'Tree Nuts (e.g., Almonds, Walnuts)', reactionType: 'Swelling, Difficulty Breathing', severity: 'Severe' },
  { category: 'Food', name: 'Milk (Cow\'s Milk)', reactionType: 'Hives, GI Upset', severity: 'Moderate' },
  { category: 'Food', name: 'Eggs', reactionType: 'Rash, Anaphylaxis', severity: 'Moderate to Severe' },
  { category: 'Food', name: 'Fish (e.g., Salmon)', reactionType: 'Itching, Swelling', severity: 'Moderate' },
  { category: 'Food', name: 'Shellfish (e.g., Shrimp)', reactionType: 'Anaphylaxis, Hives', severity: 'Severe' },
  { category: 'Food', name: 'Wheat', reactionType: 'GI Upset, Rash', severity: 'Mild to Moderate' },
  { category: 'Food', name: 'Soy', reactionType: 'Rash, Nausea', severity: 'Mild to Moderate' },
  { category: 'Food', name: 'Sesame', reactionType: 'Anaphylaxis, Itching', severity: 'Severe' },
  { category: 'Drug', name: 'Penicillin', reactionType: 'Rash, Anaphylaxis', severity: 'Severe' },
  { category: 'Drug', name: 'Sulfa Drugs', reactionType: 'Rash, Fever, Anaphylaxis', severity: 'Moderate to Severe' },
  { category: 'Drug', name: 'Aspirin (ASA)', reactionType: 'Hives, Bronchospasm', severity: 'Moderate' },
  { category: 'Drug', name: 'NSAIDs (e.g., Ibuprofen)', reactionType: 'Hives, Swelling', severity: 'Moderate' },
  { category: 'Drug', name: 'Anticonvulsants (e.g., Phenytoin)', reactionType: 'Rash, SJS', severity: 'Severe' },
  { category: 'Drug', name: 'Chemotherapy (e.g., Paclitaxel)', reactionType: 'Hypersensitivity, Nausea', severity: 'Moderate to Severe' },
  { category: 'Drug', name: 'Anesthetics (e.g., Lidocaine)', reactionType: 'Swelling, Rash', severity: 'Mild to Moderate' },
  { category: 'Drug', name: 'Contrast Dye (Iodine-Based)', reactionType: 'Anaphylaxis, Flushing', severity: 'Severe' },
  { category: 'Environmental', name: 'Pollen', reactionType: 'Sneezing, Rhinitis', severity: 'Mild to Moderate' },
  { category: 'Environmental', name: 'Dust Mites', reactionType: 'Cough, Asthma', severity: 'Mild to Moderate' },
  { category: 'Environmental', name: 'Mold Spores', reactionType: 'Nasal Congestion, Asthma', severity: 'Moderate' },
  { category: 'Environmental', name: 'Animal Dander (Cats/Dogs)', reactionType: 'Sneezing, Wheezing', severity: 'Mild to Moderate' },
  { category: 'Environmental', name: 'Cockroach Allergens', reactionType: 'Wheezing, Rash', severity: 'Moderate' },
  { category: 'Environmental', name: 'Latex', reactionType: 'Rash, Anaphylaxis', severity: 'Severe' },
  { category: 'Insect', name: 'Bee Stings', reactionType: 'Anaphylaxis, Swelling', severity: 'Severe' },
  { category: 'Insect', name: 'Wasp Stings', reactionType: 'Rash, Anaphylaxis', severity: 'Severe' },
  { category: 'Insect', name: 'Fire Ant Bites', reactionType: 'Swelling, Anaphylaxis', severity: 'Severe' },
  { category: 'Other', name: 'Nickel', reactionType: 'Contact Dermatitis', severity: 'Mild' },
  { category: 'Other', name: 'Fragrance', reactionType: 'Rash, Sneezing', severity: 'Mild to Moderate' },
  { category: 'Other', name: 'Preservatives', reactionType: 'Rash, Irritation', severity: 'Mild to Moderate' },
  { category: 'Other', name: 'Dyes (e.g., Food Coloring)', reactionType: 'Hives, Itching', severity: 'Mild' },
];

export const allergenCategories = [...new Set(standardAllergens.map(allergen => allergen.category))];

export type AllergySeverity = 'Mild' | 'Mild to Moderate' | 'Moderate' | 'Moderate to Severe' | 'Severe';

export type AllergyStatus = 'Active' | 'Resolved' | 'Inactive' | 'Unknown';
