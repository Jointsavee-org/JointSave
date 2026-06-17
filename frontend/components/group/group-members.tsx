"use client"

import { Card } from "@/components/ui/card"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import { CheckCircle2, Clock, XCircle, Loader2, Award } from "lucide-react"
import { useState, useEffect } from "react"
import { fetchReputation, type ReputationScore } from "@/hooks/useJointSaveContracts"

interface Member {
  id: string
  member_address: string
  contribution_amount: number
  status: 'pending' | 'paid' | 'late'
  joined_at: string
}

export function GroupMembers({ groupId }: { groupId: string }) {
  const [members, setMembers] = useState<Member[]>([])
  const [reputations, setReputations] = useState<Record<string, ReputationScore>>({})
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchMembers()
  }, [groupId])

  const fetchMembers = async () => {
    try {
      const response = await fetch(`/api/pools?id=${groupId}`)
      const pool = await response.json()

      if (pool.pool_members) {
        setMembers(pool.pool_members)
        loadReputations(pool.pool_members)
      }
    } catch (err) {
      console.error('Failed to fetch members:', err)
    } finally {
      setLoading(false)
    }
  }

  const loadReputations = async (members: Member[]) => {
    const results = await Promise.allSettled(
      members.map(async (m) => [m.member_address, await fetchReputation(m.member_address)] as const)
    )
    const entries = results.flatMap((r) => (r.status === "fulfilled" ? [r.value] : []))
    setReputations(Object.fromEntries(entries))
  }

  const formatAddress = (address: string) => {
    return `${address.slice(0, 6)}...${address.slice(-4)}`
  }

  if (loading) {
    return (
      <Card className="p-6">
        <div className="flex items-center justify-center py-8">
          <Loader2 className="h-6 w-6 animate-spin text-primary" />
        </div>
      </Card>
    )
  }

  return (
    <Card className="p-6">
      <h3 className="text-lg font-semibold mb-4">Members ({members.length})</h3>
      {members.length === 0 ? (
        <p className="text-sm text-muted-foreground text-center py-4">No members yet</p>
      ) : (
        <div className="space-y-3">
          {members.map((member) => (
            <div key={member.id} className="flex items-center justify-between p-3 rounded-lg bg-muted/30">
              <div className="flex items-center gap-3">
                <Avatar className="h-10 w-10">
                  <AvatarFallback className="bg-primary/10 text-primary">
                    {member.member_address.slice(2, 4).toUpperCase()}
                  </AvatarFallback>
                </Avatar>
                <div>
                  <p className="font-medium text-sm font-mono">{formatAddress(member.member_address)}</p>
                  <p className="text-xs text-muted-foreground">{member.contribution_amount.toFixed(2)} XLM</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                {reputations[member.member_address] && (
                  <Badge variant="outline" className="text-xs font-normal gap-1">
                    <Award className="h-3 w-3" />
                    {Math.round(reputations[member.member_address].onTimeRate / 100)}% on-time
                  </Badge>
                )}
                {member.status === "paid" && <CheckCircle2 className="h-4 w-4 text-primary" />}
                {member.status === "pending" && <Clock className="h-4 w-4 text-muted-foreground" />}
                {member.status === "late" && <XCircle className="h-4 w-4 text-destructive" />}
              </div>
            </div>
          ))}
        </div>
      )}
    </Card>
  )
}