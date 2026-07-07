import { createClient } from "@/lib/supabase/server"
import { getHousehold } from "@/app/actions"
import { redirect, notFound } from "next/navigation"
import { MealForm } from "@/components/meal-form"
import type { MealWithIngredients } from "@/types"

export default async function EditMealPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect("/login")

  const household = await getHousehold()
  if (!household) redirect("/settings")

  const { data: meal } = await supabase
    .from("meals")
    .select("*, ingredients(*)")
    .eq("id", id)
    .eq("household_id", household.id)
    .single()

  if (!meal) notFound()

  return <MealForm householdId={household.id} meal={meal as unknown as MealWithIngredients} />
}
