export type UserRole = 'admin' | 'doctor' | 'nurse' | 'records_officer';

export interface Profile {
  id: string;
  full_name: string;
  role: UserRole;
  created_at: string;
}

export interface Patient {
  id: string;
  full_name: string;
  gender: string;
  date_of_birth: string;
  phone_number: string;
  address: string;
  next_of_kin: string;
  created_at: string;
}

export interface MedicalRecord {
  id: string;
  patient_id: string;
  symptoms: string;
  diagnosis: string;
  treatment: string;
  doctor_id: string;
  consultation_date: string;
  created_at: string;
  doctor?: Profile;
  patient?: Patient;
}

export interface Prescription {
  id: string;
  patient_id: string;
  drug_name: string;
  dosage: string;
  duration: string;
  prescribed_by: string;
  created_at: string;
  doctor?: Profile;
}

export interface LabResult {
  id: string;
  patient_id: string;
  test_type: string;
  test_result: string;
  remarks: string;
  date_conducted: string;
  created_at: string;
  created_by?: string;
}
