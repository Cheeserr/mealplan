export type MealCategory = "breakfast" | "lunch" | "dinner"
export type DayOfWeek = 0 | 1 | 2 | 3 | 4 | 5 | 6

export interface Household {
  id: string
  name: string
  created_at: string
}

export interface Meal {
  id: string
  household_id: string
  name: string
  category: MealCategory
  description: string | null
  prep_minutes: number | null
  calories: number
  protein_g: number
  carbs_g: number
  fat_g: number
  created_by: string
  created_at: string
}

export interface Ingredient {
  id: string
  meal_id: string
  name: string
  amount: number
  unit: string
  calories: number
  protein_g: number
  carbs_g: number
  fat_g: number
}

export interface MealPlan {
  id: string
  household_id: string
  week_start: string
  created_by: string
  created_at: string
}

export interface PlanSlot {
  id: string
  plan_id: string
  day_of_week: DayOfWeek
  meal_type: MealCategory
  meal_id: string | null
  meal?: Meal
}

export interface MealWithIngredients extends Meal {
  ingredients: Ingredient[]
}

export interface GroceryItem {
  name: string
  unit: string
  total_amount: number
}

export const DAY_LABELS: Record<DayOfWeek, string> = {
  0: "Monday",
  1: "Tuesday",
  2: "Wednesday",
  3: "Thursday",
  4: "Friday",
  5: "Saturday",
  6: "Sunday",
}

export const CATEGORY_LABELS: Record<MealCategory, string> = {
  breakfast: "Breakfast",
  lunch: "Lunch",
  dinner: "Dinner",
}
