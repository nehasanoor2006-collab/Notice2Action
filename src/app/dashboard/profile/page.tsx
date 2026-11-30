"use client";

import { useEffect, useState } from "react";
import { ProfileForm } from "@/components/ProfileForm";
import type { ProfileInput } from "@/lib/schemas/notice";
import type { UserProfile } from "@/types/notice2action";

export default function DashboardProfilePage() {
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/profile")
      .then(async (res) => {
        const data = (await res.json()) as { profile?: UserProfile; error?: string };
        if (!res.ok) throw new Error(data.error || "Failed to load profile");
        setProfile(data.profile ?? null);
      })
      .catch((err) => setError(err instanceof Error ? err.message : "Failed to load profile"))
      .finally(() => setLoading(false));
  }, []);

  async function handleSave(input: ProfileInput) {
    const res = await fetch("/api/profile", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(input),
    });
    const data = (await res.json()) as { profile?: UserProfile; error?: string };
    if (!res.ok) throw new Error(data.error || "Failed to update profile");
    if (data.profile) setProfile(data.profile);
  }

  if (loading) {
    return (
      <div className="rounded-xl border border-slate-200 bg-white p-12 text-center text-sm text-slate-500">
        Loading applicant profile...
      </div>
    );
  }

  if (error || !profile) {
    return (
      <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">
        {error || "Profile unavailable."}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold tracking-tight text-[#0B192C]">
          Applicant Profile
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Keep your academic details, skills, and preferences up to date for accurate eligibility
          assessments.
        </p>
      </div>
      <ProfileForm initialProfile={profile} onSave={handleSave} />
    </div>
  );
}
