import { createClient } from "@/lib/supabase/server"
import { getHousehold } from "@/app/actions"
import { redirect } from "next/navigation"
import { MealForm } from "@/components/meal-form"

export default async function NewMealPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect("/login")

  const household = await getHousehold()
  if (!household) redirect("/settings")

  return <MealForm householdId={household.id} />
}
