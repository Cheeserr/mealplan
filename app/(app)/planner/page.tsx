import { createClient } from "@/lib/supabase/server"
import { getHousehold } from "@/app/actions"
import { redirect } from "next/navigation"
import { WeekPlanner } from "@/components/week-planner"
import type { Meal, MealCategory, DayOfWeek } from "@/types"

function getMonday(date: Date): Date {
  const d = new Date(date)
  const day = d.getDay()
  d.setDate(d.getDate() + (day === 0 ? -6 : 1 - day))
  d.setHours(0, 0, 0, 0)
  return d
}

export default async function PlannerPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect("/login")

  const household = await getHousehold()
  if (!household) redirect("/settings")

  const weekStart = getMonday(new Date()).toISOString().split("T")[0]

  let { data: plan } = await supabase
    .from("meal_plans")
    .select("id")
    .eq("household_id", household.id)
    .eq("week_start", weekStart)
    .single()

  if (!plan) {
    const { data: newPlan } = await supabase
      .from("meal_plans")
      .insert({ household_id: household.id, week_start: weekStart, created_by: user.id })
      .select("id")
      .single()
    plan = newPlan
  }

  if (!plan) redirect("/")

  const { data: slots } = await supabase
    .from("plan_slots")
    .select("id, day_of_week, meal_type, meal_id, meals(id, name, calories, protein_g, carbs_g, fat_g, category)")
    .eq("plan_id", plan.id)

  const { data: allMeals } = await supabase
    .from("meals")
    .select("id, name, category, calories, protein_g, carbs_g, fat_g")
    .eq("household_id", household.id)
    .order("name")

  const slotMap: Record<DayOfWeek, Partial<Record<MealCategory, { slotId: string; meal: Meal | null }>>> = {
    0: {}, 1: {}, 2: {}, 3: {}, 4: {}, 5: {}, 6: {},
  }
  for (const slot of (slots ?? [])) {
    const day = slot.day_of_week as DayOfWeek
    const type = slot.meal_type as MealCategory
    slotMap[day][type] = {
      slotId: slot.id,
      meal: slot.meals as unknown as Meal | null,
    }
  }

  return (
    <WeekPlanner
      planId={plan.id}
      weekStart={weekStart}
      slotMap={slotMap}
      allMeals={(allMeals ?? []) as Meal[]}
    />
  )
}
