# ClinicalEHR - Electronic Health Records System

Detailed, functional, and minimal EHR system built for primary healthcare workers.

## Features
- **Patient Registration:** Comprehensive biodata capture.
- **Medical Records:** Log symptoms, diagnosis, and treatments.
- **Prescription Management:** Prescribe drugs with dosage and duration.
- **Lab Results:** Record diagnostic test results and clinical remarks.
- **Role-Based Access:** 
  - `admin`: Full access to everything including staff roles.
  - `doctor`: Can add medical records and prescriptions.
  - `nurse`: Can log lab results and view patient data.
  - `records_officer`: Can register new patients.
- **Auth:** Secure email/password login via Supabase Auth.

## Setup Instructions

### 1. Supabase Project Setup
1. Create a new project at [Supabase Console](https://app.supabase.com/).
2. Navigate to the **SQL Editor** in your Supabase dashboard.
3. Copy the content of `/supabase/schema.sql` from this project and run it. This will:
   - Create all necessary tables (`profiles`, `patients`, `medical_records`, etc.).
   - Set up Row Level Security (RLS) policies.
   - Create the trigger to automatically create a profile for new users.

### 2. Environment Variables
1. Get your **Project URL** and **Anon Key** from the Supabase Project Settings (API tab).
2. Create or update your `.env` file (based on `.env.example`):
   ```env
   VITE_SUPABASE_URL=your_project_url
   VITE_SUPABASE_ANON_KEY=your_anon_key
   ```

### 3. Staff Role Management
- By default, all new signups are assigned the `nurse` role.
- To promote a user to `admin` or `doctor`, manually edit the `role` field in the `public.profiles` table within the Supabase Dashboard.

### 4. Run Locally
```bash
npm install
npm run dev
```

## Security Note
This system uses **Supabase Row Level Security (RLS)**. Access is strictly enforced at the database level. For example, a `nurse` cannot insert a medical record even if they bypass the frontend UI, as the database policy will reject the write operation.
# Clinical_EHR
