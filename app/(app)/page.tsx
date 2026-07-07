import { createClient } from "@/lib/supabase/server"
import { getHousehold } from "@/app/actions"
import { redirect } from "next/navigation"
import Link from "next/link"
import { buttonVariants } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { cn } from "@/lib/utils"

export default async function DashboardPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect("/login")

  const household = await getHousehold()

  if (!household) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4">
        <h1 className="text-2xl font-semibold">Welcome to MealPlan</h1>
        <p className="text-muted-foreground text-center max-w-sm">
          You don&apos;t have a household yet. Set one up to start adding meals and planning your week.
        </p>
        <Link href="/settings" className={buttonVariants()}>Set up household</Link>
      </div>
    )
  }

  const monday = getMonday(new Date())
  const weekStart = monday.toISOString().split("T")[0]

  const { data: plan } = await supabase
    .from("meal_plans")
    .select("id")
    .eq("household_id", household.id)
    .eq("week_start", weekStart)
    .single()

  const { count: mealCount } = await supabase
    .from("meals")
    .select("id", { count: "exact", head: true })
    .eq("household_id", household.id)

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">{household.name}</h1>
        <p className="text-muted-foreground">Week of {formatDate(monday)}</p>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Meals in library</CardDescription>
            <CardTitle className="text-3xl">{mealCount ?? 0}</CardTitle>
          </CardHeader>
          <CardContent>
            <Link href="/meals" className={cn(buttonVariants({ variant: "outline", size: "sm" }))}>
              View meals
            </Link>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>This week</CardDescription>
            <CardTitle className="text-3xl">{plan ? "Active" : "Not planned"}</CardTitle>
          </CardHeader>
          <CardContent>
            <Link href="/planner" className={cn(buttonVariants({ variant: "outline", size: "sm" }))}>
              {plan ? "View plan" : "Plan week"}
            </Link>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Grocery list</CardDescription>
            <CardTitle className="text-3xl">{plan ? "Ready" : "—"}</CardTitle>
          </CardHeader>
          <CardContent>
            {plan ? (
              <Link href={`/grocery/${plan.id}`} className={cn(buttonVariants({ variant: "outline", size: "sm" }))}>
                View list
              </Link>
            ) : (
              <p className="text-sm text-muted-foreground">Plan a week first</p>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}

function getMonday(date: Date): Date {
  const d = new Date(date)
  const day = d.getDay()
  const diff = (day === 0 ? -6 : 1 - day)
  d.setDate(d.getDate() + diff)
  d.setHours(0, 0, 0, 0)
  return d
}

function formatDate(date: Date): string {
  return date.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" })
}
