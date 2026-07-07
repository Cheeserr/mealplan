"use client"

import { useState } from "react"
import Link from "next/link"
import { Button, buttonVariants } from "@/components/ui/button"
import { Separator } from "@/components/ui/separator"
import { cn } from "@/lib/utils"
import { toast } from "sonner"
import type { GroceryItem } from "@/types"

interface Props {
  items: GroceryItem[]
  weekStart: string
  planId: string
}

export function GroceryList({ items, weekStart, planId }: Props) {
  const [checked, setChecked] = useState<Set<string>>(new Set())

  function toggle(key: string) {
    setChecked((prev) => {
      const next = new Set(prev)
      next.has(key) ? next.delete(key) : next.add(key)
      return next
    })
  }

  function copyToClipboard() {
    const lines = items.map((item) => {
      const amt = Number.isInteger(item.total_amount)
        ? item.total_amount
        : Math.round(item.total_amount * 10) / 10
      return `${item.name} — ${amt} ${item.unit}`
    })
    navigator.clipboard.writeText(lines.join("\n")).then(() => toast.success("Copied to clipboard!"))
  }

  const formattedDate = new Date(weekStart + "T00:00:00").toLocaleDateString("en-GB", {
    day: "numeric", month: "long", year: "numeric",
  })

  const unchecked = items.filter((i) => !checked.has(itemKey(i)))
  const checkedItems = items.filter((i) => checked.has(itemKey(i)))

  return (
    <div className="space-y-4 max-w-lg">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold">Grocery List</h1>
          <p className="text-muted-foreground text-sm">Week of {formattedDate}</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={copyToClipboard}>Copy</Button>
          <Link href="/planner" className={cn(buttonVariants({ variant: "outline", size: "sm" }))}>
            Back to planner
          </Link>
        </div>
      </div>

      {items.length === 0 ? (
        <p className="text-muted-foreground">
          No ingredients found. Make sure your meals have ingredients added.
        </p>
      ) : (
        <>
          <div className="space-y-1">
            {unchecked.map((item) => {
              const key = itemKey(item)
              return (
                <GroceryRow key={key} item={item} checked={false} onToggle={() => toggle(key)} />
              )
            })}
          </div>

          {checkedItems.length > 0 && (
            <>
              <Separator />
              <p className="text-xs text-muted-foreground uppercase tracking-wide">In basket</p>
              <div className="space-y-1 opacity-50">
                {checkedItems.map((item) => {
                  const key = itemKey(item)
                  return (
                    <GroceryRow key={key} item={item} checked={true} onToggle={() => toggle(key)} />
                  )
                })}
              </div>
            </>
          )}

          <p className="text-xs text-muted-foreground">
            {checkedItems.length} / {items.length} items checked
          </p>
        </>
      )}
    </div>
  )
}

function GroceryRow({ item, checked, onToggle }: { item: GroceryItem; checked: boolean; onToggle: () => void }) {
  const amt = Number.isInteger(item.total_amount)
    ? item.total_amount
    : Math.round(item.total_amount * 10) / 10

  return (
    <button
      onClick={onToggle}
      className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg hover:bg-muted text-left"
    >
      <span className={`w-5 h-5 rounded border-2 flex-shrink-0 flex items-center justify-center ${checked ? "bg-primary border-primary" : "border-muted-foreground/40"}`}>
        {checked && <span className="text-primary-foreground text-xs">✓</span>}
      </span>
      <span className={`flex-1 text-sm ${checked ? "line-through text-muted-foreground" : ""}`}>
        {item.name}
      </span>
      <span className="text-sm text-muted-foreground tabular-nums">
        {amt} {item.unit}
      </span>
    </button>
  )
}

function itemKey(item: GroceryItem): string {
  return `${item.name}__${item.unit}`
}
