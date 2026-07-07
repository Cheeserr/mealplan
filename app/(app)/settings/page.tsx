"use client"

import { useState, useEffect } from "react"
import { createClient } from "@/lib/supabase/client"
import { createHousehold, inviteMember } from "@/app/actions"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Separator } from "@/components/ui/separator"
import { toast } from "sonner"

interface Household { id: string; name: string }

export default function SettingsPage() {
  const [household, setHousehold] = useState<Household | null>(null)
  const [loading, setLoading] = useState(true)
  const [householdName, setHouseholdName] = useState("")
  const [inviteEmail, setInviteEmail] = useState("")
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    const supabase = createClient()
    supabase.auth.getUser().then(async ({ data: { user } }) => {
      if (!user) return
      const { data } = await supabase
        .from("household_members")
        .select("household_id, households(id, name)")
        .eq("user_id", user.id)
        .single()
      setHousehold((data?.households as unknown as Household) ?? null)
      setLoading(false)
    })
  }, [])

  async function handleCreateHousehold(e: React.FormEvent) {
    e.preventDefault()
    setSubmitting(true)
    try {
      const h = await createHousehold(householdName || "Our Household")
      setHousehold(h as Household)
      toast.success("Household created!")
    } catch (err) {
      toast.error((err as Error).message)
    } finally {
      setSubmitting(false)
    }
  }

  async function handleInvite(e: React.FormEvent) {
    e.preventDefault()
    setSubmitting(true)
    try {
      await inviteMember(inviteEmail)
      toast.success(`${inviteEmail} added to household!`)
      setInviteEmail("")
    } catch (err) {
      toast.error((err as Error).message)
    } finally {
      setSubmitting(false)
    }
  }

  if (loading) return <p className="text-muted-foreground">Loading…</p>

  return (
    <div className="space-y-6 max-w-lg">
      <h1 className="text-2xl font-semibold">Settings</h1>

      {!household ? (
        <Card>
          <CardHeader>
            <CardTitle>Create your household</CardTitle>
            <CardDescription>Give it a name so you can share meals with your partner.</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleCreateHousehold} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="hname">Household name</Label>
                <Input
                  id="hname"
                  placeholder="Our Household"
                  value={householdName}
                  onChange={(e) => setHouseholdName(e.target.value)}
                />
              </div>
              <Button type="submit" disabled={submitting}>
                {submitting ? "Creating…" : "Create household"}
              </Button>
            </form>
          </CardContent>
        </Card>
      ) : (
        <>
          <Card>
            <CardHeader>
              <CardTitle>{household.name}</CardTitle>
              <CardDescription>Your shared household</CardDescription>
            </CardHeader>
          </Card>

          <Separator />

          <Card>
            <CardHeader>
              <CardTitle>Invite your partner</CardTitle>
              <CardDescription>
                They must already have a MealPlan account. Enter their email to add them to your household.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleInvite} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="email">Partner&apos;s email</Label>
                  <Input
                    id="email"
                    type="email"
                    value={inviteEmail}
                    onChange={(e) => setInviteEmail(e.target.value)}
                    required
                  />
                </div>
                <Button type="submit" disabled={submitting}>
                  {submitting ? "Adding…" : "Add to household"}
                </Button>
              </form>
            </CardContent>
          </Card>
        </>
      )}
    </div>
  )
}
