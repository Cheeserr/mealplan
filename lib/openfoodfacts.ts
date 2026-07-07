export interface OFFNutriments {
  calories: number
  protein_g: number
  carbs_g: number
  fat_g: number
}

export async function searchNutriments(query: string): Promise<OFFNutriments | null> {
  try {
    const url = `https://world.openfoodfacts.org/cgi/search.pl?search_terms=${encodeURIComponent(query)}&json=1&page_size=1&fields=nutriments`
    const res = await fetch(url, { next: { revalidate: 3600 } })
    if (!res.ok) return null
    const data = await res.json()
    const product = data?.products?.[0]
    if (!product) return null
    const n = product.nutriments
    return {
      calories: Math.round(n["energy-kcal_100g"] ?? 0),
      protein_g: Math.round((n["proteins_100g"] ?? 0) * 10) / 10,
      carbs_g: Math.round((n["carbohydrates_100g"] ?? 0) * 10) / 10,
      fat_g: Math.round((n["fat_100g"] ?? 0) * 10) / 10,
    }
  } catch {
    return null
  }
}
