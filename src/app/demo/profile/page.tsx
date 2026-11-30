"use client";

import { ProfileForm } from "@/components/ProfileForm";
import { useDemoWorkspace } from "@/components/demo/DemoContext";

export default function DemoProfilePage() {
  const { profile, saveProfile } = useDemoWorkspace();
  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold tracking-tight text-[#0B192C]">
          Demo Applicant Profile
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Edit the sample profile below and run a notice analysis to see eligibility adapt live.
        </p>
      </div>
      <ProfileForm initialProfile={profile} onSave={saveProfile} isDemo />
    </div>
  );
}
