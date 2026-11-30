import { NextResponse } from "next/server";
import { ProfileInputSchema } from "@/lib/schemas/notice";
import { getProfile, insertActivityLog, upsertProfile } from "@/lib/supabase/db";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function GET() {
  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return NextResponse.json({ error: "Supabase is not configured." }, { status: 503 });
  }

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const profile = await getProfile(supabase, user.id);
    return NextResponse.json({
      profile: profile ?? {
        id: user.id,
        email: user.email ?? null,
        fullName: (user.user_metadata?.full_name as string) || "",
        educationLevel: null,
        college: null,
        courseBranch: null,
        graduationYear: null,
        skills: [],
        cgpaOrPercentage: null,
        gradeScale: null,
        preferredOpportunities: [],
        location: null,
        onboardingCompleted: false,
      },
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to load profile" },
      { status: 500 }
    );
  }
}

export async function PUT(request: Request) {
  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return NextResponse.json({ error: "Supabase is not configured." }, { status: 503 });
  }

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const parsed = ProfileInputSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Validation failed",
          issues: parsed.error.issues.map((i) => ({
            path: i.path.join("."),
            message: i.message,
          })),
        },
        { status: 400 }
      );
    }

    const profile = await upsertProfile(supabase, user.id, user.email ?? null, parsed.data);

    await insertActivityLog(supabase, {
      userId: user.id,
      actionType: "profile_update",
      stage: "checking_profile",
      status: "completed",
      message: `Updated applicant profile for ${profile.fullName}.`,
      metadata: {
        educationLevel: profile.educationLevel,
        graduationYear: profile.graduationYear,
        skillsCount: profile.skills.length,
      },
    });

    return NextResponse.json({ profile });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to save profile" },
      { status: 500 }
    );
  }
}
