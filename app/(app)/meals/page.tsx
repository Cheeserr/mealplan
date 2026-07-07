import { createClient } from "@/lib/supabase/server"
import { getHousehold } from "@/app/actions"
import { redirect } from "next/navigation"
import Link from "next/link"
import { buttonVariants } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { MacroBar } from "@/components/macro-bar"
import type { Meal, MealCategory } from "@/types"

const CATEGORY_COLORS: Record<MealCategory, string> = {
  breakfast: "bg-amber-100 text-amber-800",
  lunch: "bg-green-100 text-green-800",
  dinner: "bg-blue-100 text-blue-800",
}

export default async function MealsPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect("/login")

  const household = await getHousehold()
  if (!household) redirect("/settings")

  const { data: meals } = await supabase
    .from("meals")
    .select("*")
    .eq("household_id", household.id)
    .order("category")
    .order("name")

  const grouped: Record<MealCategory, Meal[]> = { breakfast: [], lunch: [], dinner: [] }
  for (const meal of (meals ?? []) as Meal[]) {
    grouped[meal.category].push(meal)
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">Meals</h1>
        <Link href="/meals/new" className={buttonVariants()}>Add meal</Link>
      </div>

      {(["breakfast", "lunch", "dinner"] as MealCategory[]).map((cat) => (
        <section key={cat}>
          <h2 className="text-lg font-medium capitalize mb-3">{cat}</h2>
          {grouped[cat].length === 0 ? (
            <p className="text-sm text-muted-foreground">No {cat} meals yet.</p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {grouped[cat].map((meal) => (
                <Link key={meal.id} href={`/meals/${meal.id}`} className="block">
                  <Card className="hover:shadow-md transition-shadow cursor-pointer h-full">
                    <CardHeader className="pb-2">
                      <div className="flex items-start justify-between gap-2">
                        <CardTitle className="text-base">{meal.name}</CardTitle>
                        <Badge className={CATEGORY_COLORS[meal.category]} variant="outline">
                          {meal.category}
                        </Badge>
                      </div>
                      {meal.prep_minutes && (
                        <p className="text-xs text-muted-foreground">{meal.prep_minutes} min prep</p>
                      )}
                    </CardHeader>
                    <CardContent>
                      <MacroBar
                        calories={meal.calories}
                        protein_g={meal.protein_g}
                        carbs_g={meal.carbs_g}
                        fat_g={meal.fat_g}
                      />
                    </CardContent>
                  </Card>
                </Link>
              ))}
            </div>
          )}
        </section>
      ))}

      {(meals ?? []).length === 0 && (
        <div className="text-center py-16">
          <p className="text-muted-foreground mb-4">You haven&apos;t added any meals yet.</p>
          <Link href="/meals/new" className={buttonVariants()}>Add your first meal</Link>
        </div>
      )}
    </div>
  )
}
