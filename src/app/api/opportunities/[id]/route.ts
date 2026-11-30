import { NextResponse } from "next/server";
import { z } from "zod";
import { TRACKER_STATUSES } from "@/lib/schemas/notice";
import { getOpportunityDetail, insertActivityLog } from "@/lib/supabase/db";
import { createSupabaseServerClient } from "@/lib/supabase/server";

const PatchOpportunitySchema = z.object({
  trackerStatus: z.enum(TRACKER_STATUSES).optional(),
  submissionConfirmed: z.boolean().optional(),
  notes: z.string().max(4000).nullable().optional(),
});

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return NextResponse.json({ error: "Supabase is not configured." }, { status: 503 });
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { id } = await context.params;
    const opportunity = await getOpportunityDetail(supabase, user.id, id);
    if (!opportunity) {
      return NextResponse.json({ error: "Opportunity not found" }, { status: 404 });
    }
    return NextResponse.json({ opportunity });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to load opportunity" },
      { status: 500 }
    );
  }
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return NextResponse.json({ error: "Supabase is not configured." }, { status: 503 });
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { id } = await context.params;
    const body = await request.json();
    const parsed = PatchOpportunitySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid request payload" }, { status: 400 });
    }

    const { trackerStatus, submissionConfirmed, notes } = parsed.data;

    // Safety guardrail: marking Submitted requires explicit human confirmation
    if (trackerStatus === "Submitted" && submissionConfirmed !== true) {
      return NextResponse.json(
        {
          error:
            "Explicit user confirmation is required before marking an opportunity as Submitted.",
        },
        { status: 400 }
      );
    }

    const updatePayload: Record<string, unknown> = {};
    if (trackerStatus !== undefined) {
      updatePayload.tracker_status = trackerStatus;
      if (trackerStatus === "Submitted") {
        updatePayload.submission_confirmed_at = new Date().toISOString();
      }
    }
    if (notes !== undefined) {
      updatePayload.notes = notes;
    }

    const { data: updated, error } = await supabase
      .from("opportunities")
      .update(updatePayload)
      .eq("id", id)
      .eq("user_id", user.id)
      .select("id, title, tracker_status, submission_confirmed_at, notes, updated_at")
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    if (trackerStatus !== undefined) {
      await insertActivityLog(supabase, {
        userId: user.id,
        opportunityId: id,
        actionType: trackerStatus === "Submitted" ? "safety_confirmation" : "status_change",
        stage: "tracker_update",
        status: trackerStatus === "Submitted" ? "confirmed" : "completed",
        message:
          trackerStatus === "Submitted"
            ? `User explicitly confirmed manual submission of "${updated.title}".`
            : `Updated tracker status of "${updated.title}" to ${trackerStatus}.`,
        metadata: { trackerStatus, submissionConfirmed: Boolean(submissionConfirmed) },
      });
    }

    return NextResponse.json({ opportunity: updated });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to update opportunity" },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return NextResponse.json({ error: "Supabase is not configured." }, { status: 503 });
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  const { error } = await supabase
    .from("opportunities")
    .delete()
    .eq("id", id)
    .eq("user_id", user.id);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ ok: true });
}
