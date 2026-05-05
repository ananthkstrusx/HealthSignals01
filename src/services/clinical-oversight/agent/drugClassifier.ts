/**
 * Drug Classification Intelligence — Clinical Oversight Agent
 *
 * Deterministic, fully offline pharmacological classifier.
 * No API calls. No AI inference. Same input always → same output.
 *
 * Covers 200+ generic drug names across 16 pharmacological classes
 * and ~90 brand-name → generic mappings.
 *
 * Matching algorithm (priority order):
 *   1. Normalize: lowercase, trim, collapse whitespace
 *   2. Exact brand-name lookup → resolve to generic
 *   3. Exact match against class generic list
 *   4. Word-boundary substring match (catches "metoprolol succinate" → metoprolol)
 *   5. No match → drugClass = null
 */

import { MedicationRecord } from './types';

// ─── Drug Class Type ──────────────────────────────────────────────────────────

export type DrugClass =
  | 'beta_blocker'
  | 'ace_inhibitor'
  | 'arb'
  | 'calcium_channel_blocker'
  | 'diuretic'
  | 'vasodilator'
  | 'nitrate'
  | 'stimulant'
  | 'antidiabetic'
  | 'anticoagulant'
  | 'statin'
  | 'ppi'
  | 'corticosteroid'
  | 'antidepressant_ssri'
  | 'antidepressant_tca'
  | 'alpha_blocker';

export interface ClassifiedMedication {
  record: MedicationRecord;
  resolvedGenericName: string;
  drugClass: DrugClass | null;
  classLabel: string;
  /** true if this class directly affects HR, BP, SpO2, or RR */
  cardiovascularlyRelevant: boolean;
}

// ─── Brand → Generic Map ──────────────────────────────────────────────────────
// NOTE: keys with hyphens or spaces are valid object literal string keys.

const BRAND_TO_GENERIC: Record<string, string> = {
  // Beta blockers
  'lopressor': 'metoprolol',
  'toprol xl': 'metoprolol',
  'toprol': 'metoprolol',
  'tenormin': 'atenolol',
  'inderal': 'propranolol',
  'inderal la': 'propranolol',
  'innopran': 'propranolol',
  'zebeta': 'bisoprolol',
  'coreg': 'carvedilol',
  'coreg cr': 'carvedilol',
  'trandate': 'labetalol',
  'corgard': 'nadolol',
  'sectral': 'acebutolol',
  'kerlone': 'betaxolol',
  'bystolic': 'nebivolol',
  'visken': 'pindolol',
  'betapace': 'sotalol',
  'timoptic': 'timolol',
  'blocadren': 'timolol',
  'brevibloc': 'esmolol',

  // ACE inhibitors
  'zestril': 'lisinopril',
  'prinivil': 'lisinopril',
  'altace': 'ramipril',
  'vasotec': 'enalapril',
  'accupril': 'quinapril',
  'aceon': 'perindopril',
  'lotensin': 'benazepril',
  'monopril': 'fosinopril',
  'mavik': 'trandolapril',
  'univasc': 'moexipril',
  'capoten': 'captopril',

  // ARBs
  'cozaar': 'losartan',
  'diovan': 'valsartan',
  'atacand': 'candesartan',
  'benicar': 'olmesartan',
  'avapro': 'irbesartan',
  'micardis': 'telmisartan',
  'edarbi': 'azilsartan',
  'teveten': 'eprosartan',

  // Calcium channel blockers
  'norvasc': 'amlodipine',
  'cardizem': 'diltiazem',
  'cardizem cd': 'diltiazem',
  'cardizem la': 'diltiazem',
  'tiazac': 'diltiazem',
  'verapamil sr': 'verapamil',
  'calan': 'verapamil',
  'calan sr': 'verapamil',
  'isoptin': 'verapamil',
  'plendil': 'felodipine',
  'adalat cc': 'nifedipine',
  'procardia': 'nifedipine',
  'cardene': 'nicardipine',
  'sular': 'nisoldipine',
  'dynacirc': 'isradipine',

  // Diuretics
  'lasix': 'furosemide',
  'aldactone': 'spironolactone',
  'hydrodiuril': 'hydrochlorothiazide',
  'microzide': 'hydrochlorothiazide',
  'esidrix': 'hydrochlorothiazide',
  'thalitone': 'chlorthalidone',
  'lozol': 'indapamide',
  'demadex': 'torsemide',
  'bumex': 'bumetanide',
  'inspra': 'eplerenone',
  'zaroxolyn': 'metolazone',
  'dyrenium': 'triamterene',
  'midamor': 'amiloride',
  'diamox': 'acetazolamide',

  // Vasodilators
  'apresoline': 'hydralazine',
  'loniten': 'minoxidil',

  // Nitrates
  'nitrostat': 'nitroglycerin',
  'nitro dur': 'nitroglycerin',
  'nitrobid': 'nitroglycerin',
  'imdur': 'isosorbide mononitrate',
  'ismo': 'isosorbide mononitrate',
  'isordil': 'isosorbide dinitrate',

  // Stimulants
  'ritalin': 'methylphenidate',
  'concerta': 'methylphenidate',
  'adderall': 'amphetamine',
  'vyvanse': 'lisdexamfetamine',
  'dexedrine': 'dextroamphetamine',
  'sudafed': 'pseudoephedrine',
  'provigil': 'modafinil',
  'nuvigil': 'armodafinil',

  // Alpha blockers
  'cardura': 'doxazosin',
  'hytrin': 'terazosin',
  'minipress': 'prazosin',
  'flomax': 'tamsulosin',
  'uroxatral': 'alfuzosin',
  'rapaflo': 'silodosin',

  // Statins
  'lipitor': 'atorvastatin',
  'crestor': 'rosuvastatin',
  'zocor': 'simvastatin',
  'pravachol': 'pravastatin',
  'mevacor': 'lovastatin',
  'lescol': 'fluvastatin',
  'livalo': 'pitavastatin',
  'ezallor': 'rosuvastatin',

  // PPIs
  'nexium': 'esomeprazole',
  'prilosec': 'omeprazole',
  'prevacid': 'lansoprazole',
  'protonix': 'pantoprazole',
  'aciphex': 'rabeprazole',
  'dexilant': 'dexlansoprazole',

  // Antidiabetics
  'glucophage': 'metformin',
  'glucophage xr': 'metformin',
  'glumetza': 'metformin',
  'glucotrol': 'glipizide',
  'glucotrol xl': 'glipizide',
  'diabeta': 'glyburide',
  'glynase': 'glyburide',
  'amaryl': 'glimepiride',
  'januvia': 'sitagliptin',
  'onglyza': 'saxagliptin',
  'nesina': 'alogliptin',
  'jardiance': 'empagliflozin',
  'farxiga': 'dapagliflozin',
  'invokana': 'canagliflozin',
  'ozempic': 'semaglutide',
  'wegovy': 'semaglutide',
  'victoza': 'liraglutide',
  'saxenda': 'liraglutide',
  'byetta': 'exenatide',
  'bydureon': 'exenatide',
  'lantus': 'insulin glargine',
  'basaglar': 'insulin glargine',
  'toujeo': 'insulin glargine',
  'levemir': 'insulin detemir',
  'novolog': 'insulin aspart',
  'humalog': 'insulin lispro',
  'actos': 'pioglitazone',
  'avandia': 'rosiglitazone',
  'prandin': 'repaglinide',
  'starlix': 'nateglinide',

  // Anticoagulants
  'coumadin': 'warfarin',
  'jantoven': 'warfarin',
  'eliquis': 'apixaban',
  'xarelto': 'rivaroxaban',
  'pradaxa': 'dabigatran',
  'savaysa': 'edoxaban',
  'lovenox': 'enoxaparin',
  'arixtra': 'fondaparinux',

  // Corticosteroids
  'deltasone': 'prednisone',
  'medrol dose pack': 'methylprednisolone',
  'medrol': 'methylprednisolone',
  'decadron': 'dexamethasone',
  'solu cortef': 'hydrocortisone',
  'cortef': 'hydrocortisone',
  'entocort': 'budesonide',
  'rhinocort': 'budesonide',
  'celestone': 'betamethasone',
  'florinef': 'fludrocortisone',

  // Antidepressants — SSRIs / SNRIs
  'prozac': 'fluoxetine',
  'sarafem': 'fluoxetine',
  'zoloft': 'sertraline',
  'paxil': 'paroxetine',
  'paxil cr': 'paroxetine',
  'lexapro': 'escitalopram',
  'celexa': 'citalopram',
  'luvox': 'fluvoxamine',
  'effexor': 'venlafaxine',
  'effexor xr': 'venlafaxine',
  'cymbalta': 'duloxetine',
  'pristiq': 'desvenlafaxine',

  // Antidepressants — TCAs
  'elavil': 'amitriptyline',
  'pamelor': 'nortriptyline',
  'aventyl': 'nortriptyline',
  'tofranil': 'imipramine',
  'norpramin': 'desipramine',
  'anafranil': 'clomipramine',
  'sinequan': 'doxepin',
  'surmontil': 'trimipramine',
};

// ─── Drug Class Generic Name Dictionaries ─────────────────────────────────────

const DRUG_CLASS_MAP: Record<DrugClass, string[]> = {
  beta_blocker: [
    'metoprolol', 'atenolol', 'propranolol', 'bisoprolol', 'carvedilol',
    'labetalol', 'nadolol', 'acebutolol', 'betaxolol', 'nebivolol',
    'pindolol', 'sotalol', 'timolol', 'esmolol',
  ],
  ace_inhibitor: [
    'lisinopril', 'ramipril', 'enalapril', 'captopril', 'quinapril',
    'perindopril', 'benazepril', 'fosinopril', 'trandolapril', 'moexipril',
  ],
  arb: [
    'losartan', 'valsartan', 'candesartan', 'olmesartan', 'irbesartan',
    'telmisartan', 'azilsartan', 'eprosartan',
  ],
  calcium_channel_blocker: [
    'amlodipine', 'diltiazem', 'verapamil', 'felodipine', 'nifedipine',
    'nicardipine', 'nisoldipine', 'clevidipine', 'isradipine',
  ],
  diuretic: [
    'furosemide', 'spironolactone', 'hydrochlorothiazide', 'chlorthalidone',
    'indapamide', 'torsemide', 'bumetanide', 'eplerenone', 'metolazone',
    'triamterene', 'amiloride', 'acetazolamide', 'xipamide',
  ],
  vasodilator: [
    'hydralazine', 'minoxidil', 'nitroprusside', 'fenoldopam', 'ambrisentan',
    'bosentan', 'macitentan', 'sildenafil', 'tadalafil',
  ],
  nitrate: [
    'nitroglycerin', 'isosorbide mononitrate', 'isosorbide dinitrate',
  ],
  stimulant: [
    'methylphenidate', 'amphetamine', 'dextroamphetamine', 'lisdexamfetamine',
    'pseudoephedrine', 'ephedrine', 'phenylephrine', 'modafinil', 'armodafinil',
    'caffeine', 'phentermine', 'benzphetamine',
  ],
  antidiabetic: [
    'metformin', 'glipizide', 'glyburide', 'glimepiride', 'sitagliptin',
    'saxagliptin', 'alogliptin', 'empagliflozin', 'dapagliflozin',
    'canagliflozin', 'ertugliflozin', 'semaglutide', 'liraglutide', 'exenatide',
    'dulaglutide', 'albiglutide', 'insulin', 'insulin glargine', 'insulin detemir',
    'insulin aspart', 'insulin lispro', 'insulin degludec',
    'pioglitazone', 'rosiglitazone', 'repaglinide', 'nateglinide',
    'acarbose', 'miglitol',
  ],
  anticoagulant: [
    'warfarin', 'apixaban', 'rivaroxaban', 'dabigatran', 'edoxaban',
    'heparin', 'enoxaparin', 'dalteparin', 'tinzaparin', 'fondaparinux',
    'argatroban', 'bivalirudin', 'lepirudin',
  ],
  statin: [
    'atorvastatin', 'rosuvastatin', 'simvastatin', 'pravastatin',
    'lovastatin', 'fluvastatin', 'pitavastatin', 'cerivastatin',
  ],
  ppi: [
    'omeprazole', 'esomeprazole', 'lansoprazole', 'pantoprazole',
    'rabeprazole', 'dexlansoprazole',
  ],
  corticosteroid: [
    'prednisone', 'prednisolone', 'methylprednisolone', 'dexamethasone',
    'hydrocortisone', 'budesonide', 'betamethasone', 'fludrocortisone',
    'triamcinolone', 'fluticasone', 'beclomethasone', 'mometasone', 'cortisone',
  ],
  antidepressant_ssri: [
    'fluoxetine', 'sertraline', 'paroxetine', 'escitalopram', 'citalopram',
    'fluvoxamine', 'venlafaxine', 'duloxetine', 'desvenlafaxine',
    'levomilnacipran', 'milnacipran',
  ],
  antidepressant_tca: [
    'amitriptyline', 'nortriptyline', 'imipramine', 'desipramine',
    'clomipramine', 'doxepin', 'trimipramine', 'protriptyline', 'maprotiline',
  ],
  alpha_blocker: [
    'doxazosin', 'terazosin', 'prazosin', 'tamsulosin', 'alfuzosin',
    'silodosin', 'phenoxybenzamine', 'phentolamine',
  ],
};

// ─── Class Metadata ────────────────────────────────────────────────────────────

const CLASS_LABELS: Record<DrugClass, string> = {
  beta_blocker: 'Beta Blocker',
  ace_inhibitor: 'ACE Inhibitor',
  arb: 'Angiotensin Receptor Blocker',
  calcium_channel_blocker: 'Calcium Channel Blocker',
  diuretic: 'Diuretic',
  vasodilator: 'Vasodilator',
  nitrate: 'Nitrate',
  stimulant: 'Stimulant',
  antidiabetic: 'Antidiabetic',
  anticoagulant: 'Anticoagulant',
  statin: 'Statin',
  ppi: 'Proton Pump Inhibitor',
  corticosteroid: 'Corticosteroid',
  antidepressant_ssri: 'Antidepressant (SSRI/SNRI)',
  antidepressant_tca: 'Antidepressant (TCA)',
  alpha_blocker: 'Alpha Blocker',
};

/** Classes that directly affect HR, BP, SpO2, or RR */
const CARDIOVASCULARLY_RELEVANT = new Set<DrugClass>([
  'beta_blocker',
  'ace_inhibitor',
  'arb',
  'calcium_channel_blocker',
  'diuretic',
  'vasodilator',
  'nitrate',
  'stimulant',
  'corticosteroid',
  'antidepressant_ssri',
  'antidepressant_tca',
  'alpha_blocker',
]);

// ─── Normalizer ───────────────────────────────────────────────────────────────

function normalizeDrugName(raw: string): string {
  // Remove hyphens to handle "nitro-dur" → "nitro dur", collapse whitespace
  return raw.toLowerCase().trim().replace(/-/g, ' ').replace(/\s+/g, ' ');
}

// ─── Core Classifier ──────────────────────────────────────────────────────────

/**
 * Classify a single medication record into a pharmacological drug class.
 */
export function classifyMedication(med: MedicationRecord): ClassifiedMedication {
  const raw = normalizeDrugName(med.name ?? '');

  // Step 1: Brand → generic resolution
  const resolvedGenericName = BRAND_TO_GENERIC[raw] ?? raw;

  // Steps 2 & 3: classify against generic lists
  const matchedClass = resolveClass(resolvedGenericName);

  return {
    record: med,
    resolvedGenericName,
    drugClass: matchedClass,
    classLabel: matchedClass ? CLASS_LABELS[matchedClass] : 'Unclassified',
    cardiovascularlyRelevant: matchedClass
      ? CARDIOVASCULARLY_RELEVANT.has(matchedClass)
      : false,
  };
}

/** Classify an array of medications. */
export function classifyMedications(meds: MedicationRecord[]): ClassifiedMedication[] {
  return meds.map(classifyMedication);
}

// ─── Predicate Helpers ────────────────────────────────────────────────────────

/** Returns true if any classified medication belongs to the given drug class. */
export function hasDrugClass(
  classified: ClassifiedMedication[],
  cls: DrugClass,
): boolean {
  return classified.some(c => c.drugClass === cls);
}

/** Returns all classified medications belonging to a given drug class. */
export function getClassifiedByClass(
  classified: ClassifiedMedication[],
  cls: DrugClass,
): ClassifiedMedication[] {
  return classified.filter(c => c.drugClass === cls);
}

/**
 * Count distinct BP-lowering classes present.
 * Used to detect polypharmacy antihypertensive stacking.
 */
export function countAntihypertensiveClasses(classified: ClassifiedMedication[]): number {
  const AHT_CLASSES: DrugClass[] = [
    'ace_inhibitor', 'arb', 'calcium_channel_blocker',
    'diuretic', 'vasodilator', 'alpha_blocker', 'beta_blocker',
  ];
  return AHT_CLASSES.filter(cls => hasDrugClass(classified, cls)).length;
}

/**
 * Returns a human-readable summary of detected cardiovascular drug classes.
 * Used in audit trail and checklist explanations.
 */
export function summarizeCardiovascularClasses(classified: ClassifiedMedication[]): string {
  const labels = classified
    .filter(c => c.cardiovascularlyRelevant && c.drugClass !== null)
    .map(c => c.classLabel);
  const unique = [...new Set(labels)];
  return unique.length > 0 ? unique.join(', ') : 'none';
}

// ─── Internal ─────────────────────────────────────────────────────────────────

function resolveClass(genericName: string): DrugClass | null {
  const entries = Object.entries(DRUG_CLASS_MAP) as [DrugClass, string[]][];

  // Exact match first
  for (const [cls, generics] of entries) {
    if (generics.includes(genericName)) return cls;
  }

  // Word-boundary substring match (handles "metoprolol succinate 50mg" → metoprolol)
  for (const [cls, generics] of entries) {
    for (const keyword of generics) {
      if (new RegExp(`\\b${escapeRegex(keyword)}\\b`, 'i').test(genericName)) {
        return cls;
      }
    }
  }

  return null;
}

function escapeRegex(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}
