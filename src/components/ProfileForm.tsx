"use client";

import { useState } from "react";
import { AlertCircle, CheckCircle2, Plus, Save, X } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/Card";
import { OPPORTUNITY_TYPES, type ProfileInput } from "@/lib/schemas/notice";
import type { GradeScale, OpportunityType, UserProfile } from "@/types/notice2action";

interface ProfileFormProps {
  initialProfile: UserProfile;
  onSave: (input: ProfileInput) => Promise<void>;
  submitLabel?: string;
  isDemo?: boolean;
}

const EDUCATION_LEVELS = [
  "High School",
  "Undergraduate (B.Tech / B.E.)",
  "Undergraduate (B.Sc. / B.A. / B.Com)",
  "Postgraduate (M.Tech / M.S. / MBA)",
  "PhD / Doctoral",
  "Recent Graduate",
];

export function ProfileForm({
  initialProfile,
  onSave,
  submitLabel = "Save Applicant Profile",
  isDemo = false,
}: ProfileFormProps) {
  const [fullName, setFullName] = useState(initialProfile.fullName || "");
  const [educationLevel, setEducationLevel] = useState(
    initialProfile.educationLevel || "Undergraduate (B.Tech / B.E.)"
  );
  const [college, setCollege] = useState(initialProfile.college || "");
  const [courseBranch, setCourseBranch] = useState(initialProfile.courseBranch || "");
  const [graduationYear, setGraduationYear] = useState(
    initialProfile.graduationYear ? String(initialProfile.graduationYear) : ""
  );
  const [cgpaOrPercentage, setCgpaOrPercentage] = useState(
    initialProfile.cgpaOrPercentage || ""
  );
  const [gradeScale, setGradeScale] = useState<GradeScale>(
    initialProfile.gradeScale || "cgpa_10"
  );
  const [location, setLocation] = useState(initialProfile.location || "");
  const [skills, setSkills] = useState<string[]>(initialProfile.skills || []);
  const [skillDraft, setSkillDraft] = useState("");
  const [preferredOpportunities, setPreferredOpportunities] = useState<OpportunityType[]>(
    initialProfile.preferredOpportunities?.length
      ? initialProfile.preferredOpportunities
      : ["scholarship", "internship"]
  );

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [savedNotice, setSavedNotice] = useState(false);

  function addSkill() {
    const clean = skillDraft.trim();
    if (!clean) return;
    if (!skills.some((s) => s.toLowerCase() === clean.toLowerCase())) {
      setSkills((prev) => [...prev, clean]);
    }
    setSkillDraft("");
  }

  function removeSkill(target: string) {
    setSkills((prev) => prev.filter((s) => s !== target));
  }

  function toggleOpportunityType(type: OpportunityType) {
    setPreferredOpportunities((prev) =>
      prev.includes(type) ? prev.filter((item) => item !== type) : [...prev, type]
    );
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSavedNotice(false);

    const parsedYear = graduationYear.trim() ? Number(graduationYear.trim()) : null;
    if (parsedYear !== null && (Number.isNaN(parsedYear) || parsedYear < 1950 || parsedYear > 2045)) {
      setError("Enter a valid graduation year between 1950 and 2045.");
      return;
    }

    const payload: ProfileInput = {
      fullName: fullName.trim(),
      educationLevel: educationLevel.trim(),
      college: college.trim(),
      courseBranch: courseBranch.trim(),
      graduationYear: parsedYear,
      skills,
      cgpaOrPercentage: cgpaOrPercentage.trim() || null,
      gradeScale: cgpaOrPercentage.trim() ? gradeScale : null,
      preferredOpportunities,
      location: location.trim(),
    };

    if (payload.fullName.length < 2 || payload.college.length < 2 || payload.courseBranch.length < 2 || payload.location.length < 2) {
      setError("Please fill out Full Name, College/University, Course/Branch, and Location.");
      return;
    }

    setSaving(true);
    try {
      await onSave(payload);
      setSavedNotice(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save profile.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Applicant Profile</CardTitle>
        <CardDescription>
          {isDemo
            ? "Demo profile changes apply only to this browser session and never modify real user records."
            : "Only facts you save here are used during eligibility checks. Blank fields remain marked missing."}
        </CardDescription>
      </CardHeader>
      <CardContent>
        {error && (
          <div className="mb-5 flex items-start gap-2.5 rounded-lg border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
            <span>{error}</span>
          </div>
        )}

        {savedNotice && (
          <div className="mb-5 flex items-start gap-2.5 rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-800">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
            <span>Profile saved. Future eligibility assessments will reflect these details.</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                Full Name *
              </label>
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="e.g., Aarav Sharma"
                className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-[#0B192C] focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                Education Level *
              </label>
              <select
                value={educationLevel}
                onChange={(e) => setEducationLevel(e.target.value)}
                className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-[#0B192C] focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 focus:outline-none"
              >
                {EDUCATION_LEVELS.map((lvl) => (
                  <option key={lvl} value={lvl}>
                    {lvl}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                College / University *
              </label>
              <input
                type="text"
                required
                value={college}
                onChange={(e) => setCollege(e.target.value)}
                placeholder="e.g., NIT Karnataka"
                className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-[#0B192C] focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                Course / Branch *
              </label>
              <input
                type="text"
                required
                value={courseBranch}
                onChange={(e) => setCourseBranch(e.target.value)}
                placeholder="e.g., Computer Science & Engineering"
                className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-[#0B192C] focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                Expected Graduation Year
              </label>
              <input
                type="number"
                min={1950}
                max={2045}
                value={graduationYear}
                onChange={(e) => setGraduationYear(e.target.value)}
                placeholder="e.g., 2027"
                className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-[#0B192C] focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                Location (City, Country) *
              </label>
              <input
                type="text"
                required
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="e.g., Bengaluru, India"
                className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-[#0B192C] focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                CGPA or Percentage <span className="font-normal text-slate-400">(Optional)</span>
              </label>
              <input
                type="text"
                value={cgpaOrPercentage}
                onChange={(e) => setCgpaOrPercentage(e.target.value)}
                placeholder="e.g., 8.6 or 88%"
                className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-[#0B192C] focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                Grading Scale
              </label>
              <select
                value={gradeScale}
                onChange={(e) => setGradeScale(e.target.value as GradeScale)}
                className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-[#0B192C] focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 focus:outline-none"
              >
                <option value="cgpa_10">CGPA (10-point scale)</option>
                <option value="cgpa_4">GPA (4-point scale)</option>
                <option value="percentage">Percentage (%)</option>
                <option value="other">Other</option>
              </select>
            </div>
          </div>

          {/* Skills */}
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700">
              Skills & Domains
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                value={skillDraft}
                onChange={(e) => setSkillDraft(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    addSkill();
                  }
                }}
                placeholder="Type a skill (e.g., Python, TypeScript, Research) and press Add"
                className="h-10 flex-1 rounded-lg border border-slate-200 bg-white px-3 text-sm text-[#0B192C] focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 focus:outline-none"
              />
              <Button type="button" variant="secondary" onClick={addSkill}>
                <Plus className="h-4 w-4" />
                Add
              </Button>
            </div>
            <div className="mt-2.5 flex flex-wrap gap-2">
              {skills.length === 0 ? (
                <span className="text-xs text-slate-400">
                  No skills added yet. Add skills to help match technical requirements.
                </span>
              ) : (
                skills.map((skill) => (
                  <span
                    key={skill}
                    className="inline-flex items-center gap-1.5 rounded-full border border-blue-200 bg-blue-50 px-3 py-1 text-xs font-medium text-blue-800"
                  >
                    {skill}
                    <button
                      type="button"
                      onClick={() => removeSkill(skill)}
                      className="rounded-full p-0.5 hover:bg-blue-200/70"
                      aria-label={`Remove ${skill}`}
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </span>
                ))
              )}
            </div>
          </div>

          {/* Preferred Opportunities */}
          <div>
            <label className="mb-2 block text-xs font-semibold text-slate-700">
              Preferred Opportunity Types
            </label>
            <div className="flex flex-wrap gap-2">
              {OPPORTUNITY_TYPES.map((type) => {
                const selected = preferredOpportunities.includes(type);
                return (
                  <button
                    key={type}
                    type="button"
                    onClick={() => toggleOpportunityType(type)}
                    className={`rounded-lg border px-3 py-1.5 text-xs font-medium capitalize transition-colors cursor-pointer ${
                      selected
                        ? "border-blue-600 bg-blue-600 text-white"
                        : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                    }`}
                  >
                    {type}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex items-center justify-end border-t border-slate-100 pt-4">
            <Button type="submit" variant="navy" size="lg" loading={saving}>
              <Save className="h-4 w-4" />
              {submitLabel}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
