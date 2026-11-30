"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { BrandLogo } from "@/components/BrandLogo";
import { ProfileForm } from "@/components/ProfileForm";
import type { ProfileInput } from "@/lib/schemas/notice";
import type { UserProfile } from "@/types/notice2action";

export default function OnboardingPage() {
  const router = useRouter();
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/profile")
      .then(async (res) => {
        if (res.status === 401) {
          router.push("/login");
          return;
        }
        const data = (await res.json()) as { profile?: UserProfile; error?: string };
        if (!res.ok) throw new Error(data.error || "Failed to load profile");
        setProfile(data.profile ?? null);
      })
      .catch((err) => setError(err instanceof Error ? err.message : "Failed to load profile"))
      .finally(() => setLoading(false));
  }, [router]);

  async function handleSave(input: ProfileInput) {
    const res = await fetch("/api/profile", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(input),
    });
    const data = (await res.json()) as { error?: string };
    if (!res.ok) {
      throw new Error(data.error || "Failed to save profile");
    }
    router.push("/dashboard");
    router.refresh();
  }

  return (
    <div className="min-h-screen bg-slate-50 px-4 py-10 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-3xl space-y-6">
        <div className="flex items-center justify-between">
          <BrandLogo href="/dashboard" />
          <span className="text-xs font-medium text-slate-500">Step 1 of 1 · Applicant Profile</span>
        </div>

        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-[#0B192C]">
            Tell NOTICE2ACTION about your academic background
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Your saved profile powers honest eligibility matching across every uploaded notice.
          </p>
        </div>

        {loading ? (
          <div className="rounded-xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
            Loading your profile...
          </div>
        ) : error ? (
          <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">
            {error}
          </div>
        ) : profile ? (
          <ProfileForm
            initialProfile={profile}
            onSave={handleSave}
            submitLabel="Save & Continue to Dashboard"
          />
        ) : null}
      </div>
    </div>
  );
}
