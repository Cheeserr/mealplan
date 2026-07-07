-- Run this entire file in the Supabase SQL editor to set up the schema.

-- Profiles view so we can look up users by email for household invites
CREATE OR REPLACE VIEW profiles AS
  SELECT id, email, raw_user_meta_data->>'display_name' AS display_name
  FROM auth.users;

-- Households
CREATE TABLE IF NOT EXISTS households (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name       text NOT NULL DEFAULT 'Our Household',
  created_at timestamptz DEFAULT now()
);

CREATE TABLE IF NOT EXISTS household_members (
  household_id uuid REFERENCES households(id) ON DELETE CASCADE,
  user_id      uuid REFERENCES auth.users(id) ON DELETE CASCADE,
  PRIMARY KEY (household_id, user_id)
);

-- Meals
CREATE TABLE IF NOT EXISTS meals (
  id           uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  household_id uuid REFERENCES households(id) ON DELETE CASCADE NOT NULL,
  name         text NOT NULL,
  category     text CHECK (category IN ('breakfast','lunch','dinner')) NOT NULL,
  description  text,
  prep_minutes int,
  calories     numeric(8,2) DEFAULT 0,
  protein_g    numeric(8,2) DEFAULT 0,
  carbs_g      numeric(8,2) DEFAULT 0,
  fat_g        numeric(8,2) DEFAULT 0,
  created_by   uuid REFERENCES auth.users(id),
  created_at   timestamptz DEFAULT now()
);

-- Ingredients
CREATE TABLE IF NOT EXISTS ingredients (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  meal_id    uuid REFERENCES meals(id) ON DELETE CASCADE NOT NULL,
  name       text NOT NULL,
  amount     numeric(10,3) NOT NULL,
  unit       text NOT NULL,
  calories   numeric(8,2) DEFAULT 0,
  protein_g  numeric(8,2) DEFAULT 0,
  carbs_g    numeric(8,2) DEFAULT 0,
  fat_g      numeric(8,2) DEFAULT 0,
  created_at timestamptz DEFAULT now()
);

-- Weekly meal plans
CREATE TABLE IF NOT EXISTS meal_plans (
  id           uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  household_id uuid REFERENCES households(id) ON DELETE CASCADE NOT NULL,
  week_start   date NOT NULL,
  created_by   uuid REFERENCES auth.users(id),
  created_at   timestamptz DEFAULT now(),
  UNIQUE (household_id, week_start)
);

-- Plan slots
CREATE TABLE IF NOT EXISTS plan_slots (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  plan_id     uuid REFERENCES meal_plans(id) ON DELETE CASCADE NOT NULL,
  day_of_week int CHECK (day_of_week BETWEEN 0 AND 6) NOT NULL,
  meal_type   text CHECK (meal_type IN ('breakfast','lunch','dinner')) NOT NULL,
  meal_id     uuid REFERENCES meals(id) ON DELETE SET NULL,
  UNIQUE (plan_id, day_of_week, meal_type)
);

-- Row Level Security
ALTER TABLE households        ENABLE ROW LEVEL SECURITY;
ALTER TABLE household_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE meals              ENABLE ROW LEVEL SECURITY;
ALTER TABLE ingredients        ENABLE ROW LEVEL SECURITY;
ALTER TABLE meal_plans         ENABLE ROW LEVEL SECURITY;
ALTER TABLE plan_slots         ENABLE ROW LEVEL SECURITY;

-- Helper function: is the current user in a given household?
CREATE OR REPLACE FUNCTION in_household(hid uuid)
RETURNS boolean LANGUAGE sql SECURITY DEFINER AS $$
  SELECT EXISTS (
    SELECT 1 FROM household_members
    WHERE household_id = hid AND user_id = auth.uid()
  );
$$;

-- households: members can read; anyone can insert (to create their own)
CREATE POLICY "members read household"
  ON households FOR SELECT USING (in_household(id));
CREATE POLICY "create household"
  ON households FOR INSERT WITH CHECK (true);

-- household_members: members can read & insert; only owner can delete
CREATE POLICY "members read"
  ON household_members FOR SELECT USING (in_household(household_id));
CREATE POLICY "members insert"
  ON household_members FOR INSERT WITH CHECK (true);

-- meals
CREATE POLICY "household meals select"
  ON meals FOR SELECT USING (in_household(household_id));
CREATE POLICY "household meals insert"
  ON meals FOR INSERT WITH CHECK (in_household(household_id));
CREATE POLICY "household meals update"
  ON meals FOR UPDATE USING (in_household(household_id));
CREATE POLICY "household meals delete"
  ON meals FOR DELETE USING (in_household(household_id));

-- ingredients (access controlled via meal's household)
CREATE POLICY "ingredients select"
  ON ingredients FOR SELECT
  USING (EXISTS (SELECT 1 FROM meals m WHERE m.id = meal_id AND in_household(m.household_id)));
CREATE POLICY "ingredients insert"
  ON ingredients FOR INSERT
  WITH CHECK (EXISTS (SELECT 1 FROM meals m WHERE m.id = meal_id AND in_household(m.household_id)));
CREATE POLICY "ingredients update"
  ON ingredients FOR UPDATE
  USING (EXISTS (SELECT 1 FROM meals m WHERE m.id = meal_id AND in_household(m.household_id)));
CREATE POLICY "ingredients delete"
  ON ingredients FOR DELETE
  USING (EXISTS (SELECT 1 FROM meals m WHERE m.id = meal_id AND in_household(m.household_id)));

-- meal_plans
CREATE POLICY "household plans select"
  ON meal_plans FOR SELECT USING (in_household(household_id));
CREATE POLICY "household plans insert"
  ON meal_plans FOR INSERT WITH CHECK (in_household(household_id));
CREATE POLICY "household plans update"
  ON meal_plans FOR UPDATE USING (in_household(household_id));
CREATE POLICY "household plans delete"
  ON meal_plans FOR DELETE USING (in_household(household_id));

-- plan_slots
CREATE POLICY "slots select"
  ON plan_slots FOR SELECT
  USING (EXISTS (SELECT 1 FROM meal_plans p WHERE p.id = plan_id AND in_household(p.household_id)));
CREATE POLICY "slots insert"
  ON plan_slots FOR INSERT
  WITH CHECK (EXISTS (SELECT 1 FROM meal_plans p WHERE p.id = plan_id AND in_household(p.household_id)));
CREATE POLICY "slots update"
  ON plan_slots FOR UPDATE
  USING (EXISTS (SELECT 1 FROM meal_plans p WHERE p.id = plan_id AND in_household(p.household_id)));
CREATE POLICY "slots delete"
  ON plan_slots FOR DELETE
  USING (EXISTS (SELECT 1 FROM meal_plans p WHERE p.id = plan_id AND in_household(p.household_id)));

-- Allow authenticated users to read profiles (for invite by email lookup)
GRANT SELECT ON profiles TO authenticated;
