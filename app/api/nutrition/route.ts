import { NextRequest, NextResponse } from "next/server"
import { searchNutriments } from "@/lib/openfoodfacts"

export async function GET(request: NextRequest) {
  const query = request.nextUrl.searchParams.get("q")
  if (!query) return NextResponse.json(null)
  const result = await searchNutriments(query)
  return NextResponse.json(result)
}
