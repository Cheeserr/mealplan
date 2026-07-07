"use server"

import { createClient } from "@/lib/supabase/server"
import { revalidatePath } from "next/cache"

export async function signOut() {
  const supabase = await createClient()
  await supabase.auth.signOut()
  revalidatePath("/", "layout")
}

export async function getHousehold(): Promise<{ id: string; name: string } | null> {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return null

  const { data: member } = await supabase
    .from("household_members")
    .select("household_id")
    .eq("user_id", user.id)
    .single()

  if (!member) return null

  const { data: household } = await supabase
    .from("households")
    .select("id, name")
    .eq("id", member.household_id)
    .single()

  return household ?? null
}

export async function createHousehold(name: string) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error("Not authenticated")

  const { data: household, error: hError } = await supabase
    .from("households")
    .insert({ name })
    .select()
    .single()
  if (hError) throw hError

  const { error: mError } = await supabase
    .from("household_members")
    .insert({ household_id: household.id, user_id: user.id })
  if (mError) throw mError

  revalidatePath("/", "layout")
  return household
}

export async function inviteMember(email: string) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error("Not authenticated")

  const household = await getHousehold()
  if (!household) throw new Error("No household found")

  // Look up the other user by email via the profiles view
  const { data: profile, error } = await supabase
    .from("profiles")
    .select("id")
    .eq("email", email)
    .single()

  if (error || !profile) throw new Error("No user found with that email")

  const { error: mError } = await supabase
    .from("household_members")
    .insert({ household_id: household.id, user_id: profile.id })
  if (mError) throw mError

  revalidatePath("/settings")
}
