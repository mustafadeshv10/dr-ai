
export type AppState = 'LANDING' | 'QUESTIONS' | 'ANALYSIS' | 'RESULTS';

export type Symptom = 'غثيان' | 'سعال' | 'حمى' | 'إرهاق' | 'ألم في الحلق' | 'ضيق في التنفس';

export interface UserData {
  age: string;
  chronicConditions: string;
  medications: string;
  duration: string;
  painLevel: number;
  otherSymptoms: Symptom[];
}

export interface AnalysisResult {
  greeting: string;
  possibleCauses: {
    name: string;
    description: string;
  }[];
  safeAdvice: string[];
  whenToSeeDoctor: string[];
  medicationCategories: {
    category: string;
    description: string;
  }[];
  disclaimer: string;
}
