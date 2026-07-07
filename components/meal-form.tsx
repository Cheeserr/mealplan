"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { createClient } from "@/lib/supabase/client"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Separator } from "@/components/ui/separator"
import { toast } from "sonner"
import type { MealCategory, Ingredient, MealWithIngredients } from "@/types"

interface IngredientDraft extends Omit<Ingredient, "id" | "meal_id"> {
  id?: string
  _key: string
}

interface Props {
  householdId: string
  meal?: MealWithIngredients
}

const emptyIngredient = (): IngredientDraft => ({
  _key: crypto.randomUUID(),
  name: "",
  amount: 100,
  unit: "g",
  calories: 0,
  protein_g: 0,
  carbs_g: 0,
  fat_g: 0,
})

export function MealForm({ householdId, meal }: Props) {
  const router = useRouter()
  const [name, setName] = useState(meal?.name ?? "")
  const [category, setCategory] = useState<MealCategory>(meal?.category ?? "breakfast")
  const [description, setDescription] = useState(meal?.description ?? "")
  const [prepMinutes, setPrepMinutes] = useState(String(meal?.prep_minutes ?? ""))
  const [ingredients, setIngredients] = useState<IngredientDraft[]>(
    meal?.ingredients.length
      ? meal.ingredients.map((i) => ({ ...i, _key: i.id }))
      : [emptyIngredient()]
  )
  const [saving, setSaving] = useState(false)
  const [lookingUp, setLookingUp] = useState<string | null>(null)

  const totals = ingredients.reduce(
    (acc, i) => ({
      calories: acc.calories + (i.calories || 0),
      protein_g: acc.protein_g + (i.protein_g || 0),
      carbs_g: acc.carbs_g + (i.carbs_g || 0),
      fat_g: acc.fat_g + (i.fat_g || 0),
    }),
    { calories: 0, protein_g: 0, carbs_g: 0, fat_g: 0 }
  )

  function updateIngredient(key: string, field: keyof IngredientDraft, value: string | number) {
    setIngredients((prev) =>
      prev.map((i) => (i._key === key ? { ...i, [field]: value } : i))
    )
  }

  function removeIngredient(key: string) {
    setIngredients((prev) => prev.filter((i) => i._key !== key))
  }

  async function lookupNutrition(key: string, ingredientName: string) {
    if (!ingredientName.trim()) return
    setLookingUp(key)
    try {
      const res = await fetch(`/api/nutrition?q=${encodeURIComponent(ingredientName)}`)
      const data = await res.json()
      if (!data) { toast.error("No nutrition data found"); return }

      const ing = ingredients.find((i) => i._key === key)
      if (!ing) return
      const factor = (ing.amount || 100) / 100
      setIngredients((prev) =>
        prev.map((i) =>
          i._key === key
            ? {
                ...i,
                calories: Math.round(data.calories * factor),
                protein_g: Math.round(data.protein_g * factor * 10) / 10,
                carbs_g: Math.round(data.carbs_g * factor * 10) / 10,
                fat_g: Math.round(data.fat_g * factor * 10) / 10,
              }
            : i
        )
      )
      toast.success("Nutrition loaded")
    } catch {
      toast.error("Lookup failed")
    } finally {
      setLookingUp(null)
    }
  }

  async function handleSave() {
    if (!name.trim()) { toast.error("Meal name is required"); return }
    setSaving(true)
    const supabase = createClient()

    const mealPayload = {
      household_id: householdId,
      name: name.trim(),
      category,
      description: description.trim() || null,
      prep_minutes: prepMinutes ? Number(prepMinutes) : null,
      calories: Math.round(totals.calories),
      protein_g: Math.round(totals.protein_g * 10) / 10,
      carbs_g: Math.round(totals.carbs_g * 10) / 10,
      fat_g: Math.round(totals.fat_g * 10) / 10,
    }

    try {
      let mealId: string
      if (meal) {
        const { error } = await supabase.from("meals").update(mealPayload).eq("id", meal.id)
        if (error) throw error
        mealId = meal.id
        await supabase.from("ingredients").delete().eq("meal_id", mealId)
      } else {
        const { data, error } = await supabase.from("meals").insert(mealPayload).select().single()
        if (error) throw error
        mealId = data.id
      }

      const ingPayload = ingredients
        .filter((i) => i.name.trim())
        .map(({ _key, id, ...rest }) => ({ ...rest, meal_id: mealId }))

      if (ingPayload.length > 0) {
        const { error } = await supabase.from("ingredients").insert(ingPayload)
        if (error) throw error
      }

      toast.success(meal ? "Meal updated!" : "Meal added!")
      router.push("/meals")
      router.refresh()
    } catch (err) {
      toast.error((err as Error).message)
    } finally {
      setSaving(false)
    }
  }

  async function handleDelete() {
    if (!meal || !confirm("Delete this meal?")) return
    setSaving(true)
    const supabase = createClient()
    const { error } = await supabase.from("meals").delete().eq("id", meal.id)
    if (error) { toast.error(error.message); setSaving(false); return }
    toast.success("Meal deleted")
    router.push("/meals")
    router.refresh()
  }

  return (
    <div className="space-y-6 max-w-2xl">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">{meal ? "Edit meal" : "Add meal"}</h1>
        {meal && (
          <Button variant="destructive" size="sm" onClick={handleDelete} disabled={saving}>
            Delete
          </Button>
        )}
      </div>

      <Card>
        <CardHeader><CardTitle>Details</CardTitle></CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="mname">Name</Label>
            <Input id="mname" value={name} onChange={(e) => setName(e.target.value)} required />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Category</Label>
              <Select value={category} onValueChange={(v) => setCategory(v as MealCategory)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="breakfast">Breakfast</SelectItem>
                  <SelectItem value="lunch">Lunch</SelectItem>
                  <SelectItem value="dinner">Dinner</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="prep">Prep time (min)</Label>
              <Input
                id="prep"
                type="number"
                min={0}
                value={prepMinutes}
                onChange={(e) => setPrepMinutes(e.target.value)}
                placeholder="optional"
              />
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="desc">Description</Label>
            <Textarea
              id="desc"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="optional"
              rows={2}
            />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle>Ingredients</CardTitle>
            <div className="text-sm text-muted-foreground">
              {Math.round(totals.calories)} kcal · P {Math.round(totals.protein_g * 10) / 10}g · C {Math.round(totals.carbs_g * 10) / 10}g · F {Math.round(totals.fat_g * 10) / 10}g
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          {ingredients.map((ing) => (
            <div key={ing._key} className="space-y-2 p-3 border rounded-lg">
              <div className="grid grid-cols-[1fr_auto_auto_auto] gap-2 items-end">
                <div className="space-y-1">
                  <Label className="text-xs">Ingredient</Label>
                  <Input
                    value={ing.name}
                    onChange={(e) => updateIngredient(ing._key, "name", e.target.value)}
                    placeholder="e.g. Rolled oats"
                  />
                </div>
                <div className="space-y-1 w-20">
                  <Label className="text-xs">Amount</Label>
                  <Input
                    type="number"
                    min={0}
                    value={ing.amount}
                    onChange={(e) => updateIngredient(ing._key, "amount", Number(e.target.value))}
                  />
                </div>
                <div className="space-y-1 w-20">
                  <Label className="text-xs">Unit</Label>
                  <Input
                    value={ing.unit}
                    onChange={(e) => updateIngredient(ing._key, "unit", e.target.value)}
                    placeholder="g"
                  />
                </div>
                <div className="flex gap-1 pb-0.5">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => lookupNutrition(ing._key, ing.name)}
                    disabled={lookingUp === ing._key}
                    title="Auto-fill nutrition from Open Food Facts"
                  >
                    {lookingUp === ing._key ? "…" : "Lookup"}
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => removeIngredient(ing._key)}
                    className="text-destructive hover:text-destructive"
                  >
                    ×
                  </Button>
                </div>
              </div>
              <div className="grid grid-cols-4 gap-2">
                {(["calories", "protein_g", "carbs_g", "fat_g"] as const).map((field) => (
                  <div key={field} className="space-y-1">
                    <Label className="text-xs text-muted-foreground">
                      {field === "calories" ? "kcal" : field === "protein_g" ? "Protein g" : field === "carbs_g" ? "Carbs g" : "Fat g"}
                    </Label>
                    <Input
                      type="number"
                      min={0}
                      step={0.1}
                      value={ing[field]}
                      onChange={(e) => updateIngredient(ing._key, field, Number(e.target.value))}
                    />
                  </div>
                ))}
              </div>
            </div>
          ))}

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setIngredients((prev) => [...prev, emptyIngredient()])}
          >
            + Add ingredient
          </Button>
        </CardContent>
      </Card>

      <Separator />

      <div className="flex gap-3">
        <Button onClick={handleSave} disabled={saving}>
          {saving ? "Saving…" : "Save meal"}
        </Button>
        <Button variant="outline" onClick={() => router.back()}>Cancel</Button>
      </div>
    </div>
  )
}
