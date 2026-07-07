"use client"

import { useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { createClient } from "@/lib/supabase/client"
import { Button, buttonVariants } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import { Badge } from "@/components/ui/badge"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { MacroBar } from "@/components/macro-bar"
import { toast } from "sonner"
import type { Meal, MealCategory, DayOfWeek } from "@/types"

const DAYS: { key: DayOfWeek; label: string }[] = [
  { key: 0, label: "Mon" },
  { key: 1, label: "Tue" },
  { key: 2, label: "Wed" },
  { key: 3, label: "Thu" },
  { key: 4, label: "Fri" },
  { key: 5, label: "Sat" },
  { key: 6, label: "Sun" },
]

const MEAL_TYPES: MealCategory[] = ["breakfast", "lunch", "dinner"]

interface SlotData { slotId: string; meal: Meal | null }
type SlotMap = Record<DayOfWeek, Partial<Record<MealCategory, SlotData>>>

interface Props {
  planId: string
  weekStart: string
  slotMap: SlotMap
  allMeals: Meal[]
}

export function WeekPlanner({ planId, weekStart, slotMap: initial, allMeals }: Props) {
  const router = useRouter()
  const [slots, setSlots] = useState<SlotMap>(initial)
  const [picking, setPicking] = useState<{ day: DayOfWeek; type: MealCategory } | null>(null)
  const [saving, setSaving] = useState(false)

  const pickerMeals = picking
    ? allMeals.filter((m) => m.category === picking.type)
    : []

  async function assignMeal(meal: Meal | null) {
    if (!picking) return
    const { day, type } = picking
    setPicking(null)
    setSaving(true)
    const supabase = createClient()
    const existing = slots[day][type]

    try {
      if (existing?.slotId) {
        if (meal) {
          await supabase.from("plan_slots").update({ meal_id: meal.id }).eq("id", existing.slotId)
        } else {
          await supabase.from("plan_slots").delete().eq("id", existing.slotId)
        }
      } else if (meal) {
        await supabase.from("plan_slots").insert({
          plan_id: planId,
          day_of_week: day,
          meal_type: type,
          meal_id: meal.id,
        })
      }

      setSlots((prev) => {
        const next = { ...prev, [day]: { ...prev[day] } }
        if (meal) {
          next[day][type] = { slotId: existing?.slotId ?? "pending", meal }
        } else {
          delete next[day][type]
        }
        return next
      })

      router.refresh()
    } catch (err) {
      toast.error((err as Error).message)
    } finally {
      setSaving(false)
    }
  }

  async function autoGenerate() {
    if (!confirm("This will replace all current slots with random meals. Continue?")) return
    setSaving(true)
    const supabase = createClient()

    try {
      await supabase.from("plan_slots").delete().eq("plan_id", planId)

      const newSlots: typeof slots = { 0: {}, 1: {}, 2: {}, 3: {}, 4: {}, 5: {}, 6: {} }
      const inserts: object[] = []

      for (const type of MEAL_TYPES) {
        const pool = allMeals.filter((m) => m.category === type)
        const shuffled = [...pool].sort(() => Math.random() - 0.5)
        for (let d = 0; d < 7; d++) {
          const meal = shuffled[d % shuffled.length]
          if (!meal) continue
          newSlots[d as DayOfWeek][type] = { slotId: "pending", meal }
          inserts.push({ plan_id: planId, day_of_week: d, meal_type: type, meal_id: meal.id })
        }
      }

      if (inserts.length > 0) {
        const { data, error } = await supabase.from("plan_slots").insert(inserts).select("id, day_of_week, meal_type")
        if (error) throw error
        for (const row of (data ?? [])) {
          const d = row.day_of_week as DayOfWeek
          const t = row.meal_type as MealCategory
          if (newSlots[d][t]) newSlots[d][t]!.slotId = row.id
        }
      }

      setSlots(newSlots)
      toast.success("Week generated!")
      router.refresh()
    } catch (err) {
      toast.error((err as Error).message)
    } finally {
      setSaving(false)
    }
  }

  const dayTotals = DAYS.map(({ key }) => {
    const daySlots = Object.values(slots[key]).filter(Boolean)
    return daySlots.reduce(
      (acc, s) => ({
        calories: acc.calories + (s!.meal?.calories ?? 0),
        protein_g: acc.protein_g + (s!.meal?.protein_g ?? 0),
        carbs_g: acc.carbs_g + (s!.meal?.carbs_g ?? 0),
        fat_g: acc.fat_g + (s!.meal?.fat_g ?? 0),
      }),
      { calories: 0, protein_g: 0, carbs_g: 0, fat_g: 0 }
    )
  })

  const formattedWeekStart = new Date(weekStart + "T00:00:00").toLocaleDateString("en-GB", {
    day: "numeric", month: "long", year: "numeric",
  })

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-semibold">Weekly Planner</h1>
          <p className="text-muted-foreground text-sm">Week of {formattedWeekStart}</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={autoGenerate} disabled={saving}>
            Auto-generate week
          </Button>
          <Link href={`/grocery/${planId}`} className={cn(buttonVariants({ variant: "outline" }))}>
            Grocery list
          </Link>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-sm">
          <thead>
            <tr>
              <th className="text-left p-2 w-24 text-muted-foreground font-normal"></th>
              {DAYS.map(({ key, label }, i) => (
                <th key={key} className="p-2 text-center min-w-[120px]">
                  <div className="font-medium">{label}</div>
                  {dayTotals[i].calories > 0 && (
                    <div className="text-xs text-muted-foreground">{Math.round(dayTotals[i].calories)} kcal</div>
                  )}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {MEAL_TYPES.map((type) => (
              <tr key={type} className="border-t">
                <td className="p-2 text-muted-foreground capitalize font-medium text-xs">{type}</td>
                {DAYS.map(({ key }) => {
                  const slot = slots[key][type]
                  return (
                    <td key={key} className="p-1.5 align-top">
                      <button
                        onClick={() => setPicking({ day: key, type })}
                        disabled={saving}
                        className="w-full min-h-[72px] rounded-lg border-2 border-dashed border-muted hover:border-primary/40 transition-colors text-left p-2 group"
                      >
                        {slot?.meal ? (
                          <div className="space-y-1">
                            <p className="text-xs font-medium leading-tight line-clamp-2">{slot.meal.name}</p>
                            <p className="text-xs text-muted-foreground">{slot.meal.calories} kcal</p>
                          </div>
                        ) : (
                          <span className="text-muted-foreground/50 text-xs group-hover:text-muted-foreground">+ Add</span>
                        )}
                      </button>
                    </td>
                  )
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <Dialog open={!!picking} onOpenChange={(open) => !open && setPicking(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="capitalize">
              Choose {picking?.type} for {DAYS.find((d) => d.key === picking?.day)?.label}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-2 max-h-[60vh] overflow-y-auto pr-1">
            {picking && slots[picking.day][picking.type]?.meal && (
              <button
                onClick={() => assignMeal(null)}
                className="w-full text-left px-3 py-2 rounded-md text-sm text-destructive hover:bg-destructive/10"
              >
                Clear slot
              </button>
            )}
            {pickerMeals.length === 0 ? (
              <p className="text-sm text-muted-foreground py-4 text-center">
                No {picking?.type} meals in library.{" "}
                <Link href="/meals/new" className="underline underline-offset-2">Add one</Link>
              </p>
            ) : (
              pickerMeals.map((meal) => (
                <button
                  key={meal.id}
                  onClick={() => assignMeal(meal)}
                  className="w-full text-left px-3 py-2 rounded-md hover:bg-muted space-y-1 border"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-medium text-sm">{meal.name}</span>
                    <Badge variant="secondary" className="text-xs">{meal.calories} kcal</Badge>
                  </div>
                  <MacroBar
                    calories={meal.calories}
                    protein_g={meal.protein_g}
                    carbs_g={meal.carbs_g}
                    fat_g={meal.fat_g}
                    compact
                  />
                </button>
              ))
            )}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}
