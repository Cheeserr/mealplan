interface Props {
  calories: number
  protein_g: number
  carbs_g: number
  fat_g: number
  compact?: boolean
}

export function MacroBar({ calories, protein_g, carbs_g, fat_g, compact }: Props) {
  const total = protein_g * 4 + carbs_g * 4 + fat_g * 9
  const pPct = total > 0 ? (protein_g * 4 / total) * 100 : 0
  const cPct = total > 0 ? (carbs_g * 4 / total) * 100 : 0
  const fPct = total > 0 ? (fat_g * 9 / total) * 100 : 0

  return (
    <div className="space-y-1">
      {!compact && (
        <p className="text-sm font-medium">{calories} kcal</p>
      )}
      <div className="flex h-2 rounded-full overflow-hidden gap-px">
        <div className="bg-blue-400" style={{ width: `${pPct}%` }} title={`Protein ${protein_g}g`} />
        <div className="bg-amber-400" style={{ width: `${cPct}%` }} title={`Carbs ${carbs_g}g`} />
        <div className="bg-rose-400" style={{ width: `${fPct}%` }} title={`Fat ${fat_g}g`} />
      </div>
      <div className="flex gap-3 text-xs text-muted-foreground">
        <span><span className="inline-block w-2 h-2 rounded-full bg-blue-400 mr-1" />P {protein_g}g</span>
        <span><span className="inline-block w-2 h-2 rounded-full bg-amber-400 mr-1" />C {carbs_g}g</span>
        <span><span className="inline-block w-2 h-2 rounded-full bg-rose-400 mr-1" />F {fat_g}g</span>
      </div>
    </div>
  )
}
