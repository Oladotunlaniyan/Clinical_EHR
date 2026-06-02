-- 1. profiles (extends auth.users)
CREATE TABLE IF NOT EXISTS public.profiles (
    id uuid PRIMARY KEY REFERENCES auth.users ON DELETE CASCADE,
    full_name text NOT NULL,
    role text NOT NULL CHECK (role IN ('admin', 'doctor', 'nurse', 'records_officer')),
    created_at timestamp WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 2. patients
CREATE TABLE IF NOT EXISTS public.patients (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    full_name text NOT NULL,
    gender text NOT NULL,
    date_of_birth date NOT NULL,
    phone_number text,
    address text,
    next_of_kin text,
    created_at timestamp WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 3. medical_records
CREATE TABLE IF NOT EXISTS public.medical_records (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    patient_id uuid NOT NULL REFERENCES public.patients(id) ON DELETE CASCADE,
    symptoms text NOT NULL,
    diagnosis text NOT NULL,
    treatment text NOT NULL,
    doctor_id uuid NOT NULL REFERENCES public.profiles(id),
    consultation_date date NOT NULL DEFAULT CURRENT_DATE,
    created_at timestamp WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 4. prescriptions
CREATE TABLE IF NOT EXISTS public.prescriptions (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    patient_id uuid NOT NULL REFERENCES public.patients(id) ON DELETE CASCADE,
    drug_name text NOT NULL,
    dosage text NOT NULL,
    duration text NOT NULL,
    prescribed_by uuid NOT NULL REFERENCES public.profiles(id),
    created_at timestamp WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 5. laboratory_results
CREATE TABLE IF NOT EXISTS public.laboratory_results (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    patient_id uuid NOT NULL REFERENCES public.patients(id) ON DELETE CASCADE,
    test_type text NOT NULL,
    test_result text NOT NULL,
    remarks text,
    date_conducted date NOT NULL DEFAULT CURRENT_DATE,
    created_at timestamp WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Safe Column Addition
DO $$ 
BEGIN 
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='laboratory_results' AND column_name='created_by') THEN
        ALTER TABLE public.laboratory_results ADD COLUMN created_by uuid REFERENCES public.profiles(id);
    END IF;
END $$;

-- Enable RLS
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.patients ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.medical_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.prescriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.laboratory_results ENABLE ROW LEVEL SECURITY;

-- Helper to drop policy if exists (Supabase/Postgres doesn't have CREATE OR REPLACE POLICY)
DO $$ 
BEGIN
    DROP POLICY IF EXISTS "Users can read their own profile" ON public.profiles;
    DROP POLICY IF EXISTS "Admins can read all profiles" ON public.profiles;
    DROP POLICY IF EXISTS "Admins can update profile roles" ON public.profiles;
    DROP POLICY IF EXISTS "Authenticated users can read patients" ON public.patients;
    DROP POLICY IF EXISTS "Admin and records officers can insert/update patients" ON public.patients;
    DROP POLICY IF EXISTS "Authenticated users can read medical records" ON public.medical_records;
    DROP POLICY IF EXISTS "Doctors and admins can insert medical records" ON public.medical_records;
    DROP POLICY IF EXISTS "Doctors can update their own records or admins" ON public.medical_records;
    DROP POLICY IF EXISTS "Authenticated users can read prescriptions" ON public.prescriptions;
    DROP POLICY IF EXISTS "Doctors and admins can insert prescriptions" ON public.prescriptions;
    DROP POLICY IF EXISTS "Prescribing doctors or admins can update" ON public.prescriptions;
    DROP POLICY IF EXISTS "Authenticated users can read lab results" ON public.laboratory_results;
    DROP POLICY IF EXISTS "Doctors, nurses, and admins can insert lab results" ON public.laboratory_results;
    DROP POLICY IF EXISTS "Creator or admin can update lab results" ON public.laboratory_results;
    DROP POLICY IF EXISTS "User who created lab result or admin can update" ON public.laboratory_results;
END $$;

-- Profiles Policies
CREATE POLICY "Users can read their own profile" ON public.profiles
    FOR SELECT USING (auth.uid() = id);

CREATE POLICY "Admins can read all profiles" ON public.profiles
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM public.profiles 
            WHERE id = auth.uid() AND role = 'admin'
        )
    );

CREATE POLICY "Admins can update profile roles" ON public.profiles
    FOR UPDATE USING (
        EXISTS (
            SELECT 1 FROM public.profiles 
            WHERE id = auth.uid() AND role = 'admin'
        )
    )
    WITH CHECK (
        EXISTS (
            SELECT 1 FROM public.profiles 
            WHERE id = auth.uid() AND role = 'admin'
        )
    );

-- Patients Policies
CREATE POLICY "Authenticated users can read patients" ON public.patients
    FOR SELECT USING (auth.role() = 'authenticated');

CREATE POLICY "Admin and records officers can insert/update patients" ON public.patients
    FOR ALL USING (
        EXISTS (
            SELECT 1 FROM public.profiles 
            WHERE id = auth.uid() AND role IN ('admin', 'records_officer')
        )
    );

-- Medical Records Policies
CREATE POLICY "Authenticated users can read medical records" ON public.medical_records
    FOR SELECT USING (auth.role() = 'authenticated');

CREATE POLICY "Doctors and admins can insert medical records" ON public.medical_records
    FOR INSERT WITH CHECK (
        EXISTS (
            SELECT 1 FROM public.profiles 
            WHERE id = auth.uid() AND role IN ('doctor', 'admin')
        )
    );

CREATE POLICY "Doctors can update their own records or admins" ON public.medical_records
    FOR UPDATE USING (
        (doctor_id = auth.uid()) OR 
        EXISTS (
            SELECT 1 FROM public.profiles 
            WHERE id = auth.uid() AND role = 'admin'
        )
    );

-- Prescriptions Policies
CREATE POLICY "Authenticated users can read prescriptions" ON public.prescriptions
    FOR SELECT USING (auth.role() = 'authenticated');

CREATE POLICY "Doctors and admins can insert prescriptions" ON public.prescriptions
    FOR INSERT WITH CHECK (
        EXISTS (
            SELECT 1 FROM public.profiles 
            WHERE id = auth.uid() AND role IN ('doctor', 'admin')
        )
    );

CREATE POLICY "Prescribing doctors or admins can update" ON public.prescriptions
    FOR UPDATE USING (
        (prescribed_by = auth.uid()) OR 
        EXISTS (
            SELECT 1 FROM public.profiles 
            WHERE id = auth.uid() AND role = 'admin'
        )
    );

-- Lab Results Policies
CREATE POLICY "Authenticated users can read lab results" ON public.laboratory_results
    FOR SELECT USING (auth.role() = 'authenticated');

CREATE POLICY "Doctors, nurses, and admins can insert lab results" ON public.laboratory_results
    FOR INSERT WITH CHECK (
        EXISTS (
            SELECT 1 FROM public.profiles 
            WHERE id = auth.uid() AND role IN ('doctor', 'nurse', 'admin')
        )
    );

CREATE POLICY "User who created lab result or admin can update" ON public.laboratory_results
    FOR UPDATE USING (
        (created_by = auth.uid()) OR 
        EXISTS (
            SELECT 1 FROM public.profiles 
            WHERE id = auth.uid() AND role = 'admin'
        )
    );

-- Function to handle new user signup
CREATE OR REPLACE FUNCTION public.handle_new_user() 
RETURNS trigger AS $$
DECLARE
    is_first_user boolean;
BEGIN
    -- Check if this is the first user in the system
    SELECT NOT EXISTS (SELECT 1 FROM public.profiles LIMIT 1) INTO is_first_user;

    INSERT INTO public.profiles (id, full_name, role)
    VALUES (
        new.id, 
        COALESCE(new.raw_user_meta_data->>'full_name', 'Healthcare Staff'), 
        CASE WHEN is_first_user THEN 'admin' ELSE 'nurse' END
    );
    RETURN new;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Trigger for new user signup (Drop first to avoid duplication)
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE PROCEDURE public.handle_new_user();
