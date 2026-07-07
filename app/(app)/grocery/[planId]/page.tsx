import { createClient } from "@/lib/supabase/server"
import { getHousehold } from "@/app/actions"
import { redirect, notFound } from "next/navigation"
import { GroceryList } from "@/components/grocery-list"
import type { GroceryItem } from "@/types"

export default async function GroceryPage({ params }: { params: Promise<{ planId: string }> }) {
  const { planId } = await params
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect("/login")

  const household = await getHousehold()
  if (!household) redirect("/settings")

  const { data: plan } = await supabase
    .from("meal_plans")
    .select("id, week_start")
    .eq("id", planId)
    .eq("household_id", household.id)
    .single()

  if (!plan) notFound()

  const { data: slots } = await supabase
    .from("plan_slots")
    .select("meal_id")
    .eq("plan_id", planId)
    .not("meal_id", "is", null)

  const mealIds = [...new Set((slots ?? []).map((s) => s.meal_id))]

  let items: GroceryItem[] = []

  if (mealIds.length > 0) {
    const { data: ingredients } = await supabase
      .from("ingredients")
      .select("name, amount, unit")
      .in("meal_id", mealIds)

    const map = new Map<string, GroceryItem>()
    for (const ing of (ingredients ?? [])) {
      const key = `${ing.name.toLowerCase().trim()}__${ing.unit.toLowerCase().trim()}`
      const existing = map.get(key)
      if (existing) {
        existing.total_amount += ing.amount
      } else {
        map.set(key, { name: ing.name, unit: ing.unit, total_amount: ing.amount })
      }
    }
    items = Array.from(map.values()).sort((a, b) => a.name.localeCompare(b.name))
  }

  return <GroceryList items={items} weekStart={plan.week_start} planId={planId} />
}
