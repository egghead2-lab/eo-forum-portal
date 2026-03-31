-- ============================================================
-- EO Forum Portal — Supabase Schema
-- Run this in your Supabase project: SQL Editor > New Query
-- ============================================================

-- 1. PROFILES
-- Auto-populated when a user signs in via Google OAuth
CREATE TABLE profiles (
  id UUID REFERENCES auth.users PRIMARY KEY,
  full_name TEXT,
  email TEXT,
  avatar_url TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Trigger to create profile on new user signup
CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id, full_name, email, avatar_url)
  VALUES (
    NEW.id,
    NEW.raw_user_meta_data->>'full_name',
    NEW.email,
    NEW.raw_user_meta_data->>'avatar_url'
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION handle_new_user();


-- 2. REFLECTIONS
CREATE TABLE reflections (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
  month INT NOT NULL CHECK (month BETWEEN 1 AND 12),
  year INT NOT NULL,
  -- WORK
  work_feelings TEXT[] DEFAULT '{}',
  work_cause TEXT,
  work_significance TEXT,
  -- FAMILY
  family_feelings TEXT[] DEFAULT '{}',
  family_cause TEXT,
  family_significance TEXT,
  -- PERSONAL
  personal_feelings TEXT[] DEFAULT '{}',
  personal_cause TEXT,
  personal_significance TEXT,
  -- Additional
  future_outlook TEXT,
  parking_lot_topics TEXT,
  exploration_topics TEXT,
  submitted_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id, month, year)
);


-- 3. EVENTS
CREATE TABLE events (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  title TEXT NOT NULL,
  event_date DATE NOT NULL,
  location TEXT,
  description TEXT,
  created_by UUID REFERENCES profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);


-- 4. PARKING LOT
CREATE TABLE parking_lot (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  title TEXT NOT NULL,
  description TEXT,
  added_by UUID REFERENCES profiles(id) ON DELETE SET NULL,
  status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'discussed')),
  created_at TIMESTAMPTZ DEFAULT NOW()
);


-- 5. ACCOUNTABILITY GOALS
CREATE TABLE accountability_goals (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
  goal TEXT NOT NULL,
  target_date DATE,
  status TEXT DEFAULT 'active' CHECK (status IN ('active', 'completed', 'paused')),
  created_at TIMESTAMPTZ DEFAULT NOW()
);


-- 6. GOAL UPDATES
CREATE TABLE goal_updates (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  goal_id UUID REFERENCES accountability_goals(id) ON DELETE CASCADE,
  update_text TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);


-- 7. RETREAT INFO (single shared record)
CREATE TABLE retreat_info (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  destination TEXT,
  start_date DATE,
  end_date DATE,
  lodging_name TEXT,
  lodging_address TEXT,
  lodging_notes TEXT,
  travel_notes TEXT,
  updated_by UUID REFERENCES profiles(id) ON DELETE SET NULL,
  updated_at TIMESTAMPTZ DEFAULT NOW()
);


-- 8. RETREAT ITEMS
CREATE TABLE retreat_items (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  category TEXT NOT NULL CHECK (category IN ('activity', 'travel', 'lodging', 'note')),
  title TEXT NOT NULL,
  description TEXT,
  added_by UUID REFERENCES profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);


-- ============================================================
-- ROW LEVEL SECURITY
-- All authenticated members can read everything.
-- Users can only write their own data (except shared tables).
-- ============================================================

ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE reflections ENABLE ROW LEVEL SECURITY;
ALTER TABLE events ENABLE ROW LEVEL SECURITY;
ALTER TABLE parking_lot ENABLE ROW LEVEL SECURITY;
ALTER TABLE accountability_goals ENABLE ROW LEVEL SECURITY;
ALTER TABLE goal_updates ENABLE ROW LEVEL SECURITY;
ALTER TABLE retreat_info ENABLE ROW LEVEL SECURITY;
ALTER TABLE retreat_items ENABLE ROW LEVEL SECURITY;

-- profiles
CREATE POLICY "Members can view all profiles" ON profiles FOR SELECT TO authenticated USING (true);
CREATE POLICY "Users can update own profile" ON profiles FOR UPDATE TO authenticated USING (auth.uid() = id);

-- reflections
CREATE POLICY "Members can view all reflections" ON reflections FOR SELECT TO authenticated USING (true);
CREATE POLICY "Users can insert own reflections" ON reflections FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own reflections" ON reflections FOR UPDATE TO authenticated USING (auth.uid() = user_id);

-- events
CREATE POLICY "Members can view all events" ON events FOR SELECT TO authenticated USING (true);
CREATE POLICY "Members can insert events" ON events FOR INSERT TO authenticated WITH CHECK (auth.uid() = created_by);
CREATE POLICY "Creator can delete events" ON events FOR DELETE TO authenticated USING (auth.uid() = created_by);

-- parking_lot
CREATE POLICY "Members can view parking lot" ON parking_lot FOR SELECT TO authenticated USING (true);
CREATE POLICY "Members can add to parking lot" ON parking_lot FOR INSERT TO authenticated WITH CHECK (auth.uid() = added_by);
CREATE POLICY "Members can update parking lot status" ON parking_lot FOR UPDATE TO authenticated USING (true);
CREATE POLICY "Creator can delete parking lot items" ON parking_lot FOR DELETE TO authenticated USING (auth.uid() = added_by);

-- accountability_goals
CREATE POLICY "Members can view all goals" ON accountability_goals FOR SELECT TO authenticated USING (true);
CREATE POLICY "Users can manage own goals" ON accountability_goals FOR ALL TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- goal_updates
CREATE POLICY "Members can view all updates" ON goal_updates FOR SELECT TO authenticated USING (true);
CREATE POLICY "Members can add updates" ON goal_updates FOR INSERT TO authenticated WITH CHECK (true);

-- retreat_info
CREATE POLICY "Members can view retreat info" ON retreat_info FOR SELECT TO authenticated USING (true);
CREATE POLICY "Members can upsert retreat info" ON retreat_info FOR ALL TO authenticated USING (true) WITH CHECK (true);

-- retreat_items
CREATE POLICY "Members can view retreat items" ON retreat_items FOR SELECT TO authenticated USING (true);
CREATE POLICY "Members can add retreat items" ON retreat_items FOR INSERT TO authenticated WITH CHECK (auth.uid() = added_by);
CREATE POLICY "Creator can delete retreat items" ON retreat_items FOR DELETE TO authenticated USING (auth.uid() = added_by);


-- ============================================================
-- MEMBER MANAGEMENT (run these after the schema above)
-- ============================================================

-- Add admin flag to profiles
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS is_admin BOOLEAN DEFAULT false;

-- Allowed emails whitelist (controls who can access the app)
CREATE TABLE allowed_emails (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  email TEXT UNIQUE NOT NULL,
  invited_by UUID REFERENCES profiles(id) ON DELETE SET NULL,
  invited_at TIMESTAMPTZ DEFAULT NOW(),
  accepted_at TIMESTAMPTZ
);

ALTER TABLE allowed_emails ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admins can manage allowed emails" ON allowed_emails FOR ALL TO authenticated
  USING ((SELECT is_admin FROM profiles WHERE id = auth.uid()))
  WITH CHECK ((SELECT is_admin FROM profiles WHERE id = auth.uid()));
CREATE POLICY "Users can view their own invite" ON allowed_emails FOR SELECT TO authenticated
  USING (email = (SELECT email FROM profiles WHERE id = auth.uid()));

-- Mark accepted when user signs up
CREATE OR REPLACE FUNCTION mark_invite_accepted()
RETURNS TRIGGER AS $$
BEGIN
  UPDATE allowed_emails SET accepted_at = NOW() WHERE email = NEW.email AND accepted_at IS NULL;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER on_profile_created
  AFTER INSERT ON profiles
  FOR EACH ROW EXECUTE FUNCTION mark_invite_accepted();

-- Set yourself as admin (run this after your first login, replacing your email):
-- UPDATE profiles SET is_admin = true WHERE email = 'your@email.com';
