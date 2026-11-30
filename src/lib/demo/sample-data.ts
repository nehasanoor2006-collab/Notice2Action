import type {
  AgentActivityLogRecord,
  NoticeVersionRecord,
  OpportunityRecord,
  UserProfile,
} from "@/types/notice2action";

export const DEMO_PROFILE: UserProfile = {
  id: "demo-user-001",
  email: "aarav.demo@notice2action.local",
  fullName: "Aarav Sharma",
  educationLevel: "Undergraduate (B.Tech)",
  college: "National Institute of Technology Karnataka",
  courseBranch: "Computer Science & Engineering",
  graduationYear: 2027,
  skills: ["Python", "TypeScript", "React", "Machine Learning", "SQL"],
  cgpaOrPercentage: "8.6",
  gradeScale: "cgpa_10",
  preferredOpportunities: ["scholarship", "internship", "fellowship", "competition"],
  location: "Bengaluru, India",
  onboardingCompleted: true,
};

export const SAMPLE_NOTICE_TEXT_FOR_UPLOAD = `[Page 1]
MERIDIAN FUTURE LEADERS FELLOWSHIP 2027
Issued by: Meridian Foundation for Applied Computing

Program Overview:
The Meridian Future Leaders Fellowship is a 10-week funded summer research and engineering fellowship in Bengaluru and Singapore for outstanding undergraduate students building trustworthy AI systems.

Eligibility Requirements:
1. Currently enrolled full-time in an accredited Undergraduate (B.Tech / B.E. / B.Sc.) program in Computer Science, Data Science, or allied disciplines.
2. Expected graduation in 2027 or 2028.
3. Minimum cumulative GPA of 8.0/10.0 (or 80% equivalent).
4. Demonstrated hands-on experience in Python and Machine Learning frameworks.
5. Open to applicants residing or studying in India or Singapore.

[Page 2]
Required Documents:
- Updated Curriculum Vitae (max 2 pages, PDF format)
- Official or provisional university transcript showing grades through the latest completed semester
- Statement of Purpose (500-700 words) detailing a real-world problem you want to solve
- One faculty or industry mentor recommendation letter

Application Process & Important Conditions:
Step 1: Register on the official Meridian portal at https://meridianfoundation.example.org/fellowship-2027
Step 2: Upload all four required documents as PDFs before the deadline.
Step 3: Shortlisted candidates will complete a 45-minute technical interview in January 2027.

Application Deadline: December 22, 2026 (11:59 PM IST).
Note: Incomplete applications or missing recommendation letters will not be reviewed. Stipend: INR 65,000/month plus travel grant.`;

export const SAMPLE_REVISED_NOTICE_TEXT = `[Page 1]
APEX CLOUD & AI SUMMER INTERNSHIP 2027 — ADDENDUM v2
Issued by: Apex Cloud Systems Pvt. Ltd.

IMPORTANT REVISION NOTICE:
1. Application Deadline Extended: The final deadline has been extended from December 14, 2026 to December 28, 2026 (11:59 PM IST).
2. Updated CGPA Requirement: Minimum CGPA requirement has been revised from 7.5/10 to 8.2/10.
3. New Required Document: Candidates must now submit a GitHub / Portfolio link document (1-page PDF with 2 pinned repositories) in addition to their Resume and Academic Transcript.
4. Application Process Update: Step 2 now requires completing a mandatory 60-minute online coding assessment within 48 hours of submitting the portal form at https://careers.apexcloud.example.com/summer-2027.

All other terms remain unchanged.`;

const apexRawV1 = `[Page 1]
APEX CLOUD & AI SUMMER INTERNSHIP 2027
Issued by: Apex Cloud Systems Pvt. Ltd.

Role: Software & Applied AI Intern (12 weeks, Bengaluru Hybrid)
Eligibility:
- B.Tech / B.E. students graduating in 2027.
- Minimum CGPA 7.5/10.
- Proficiency in Python, TypeScript, or Cloud APIs.

Required Documents:
- Resume (PDF)
- Latest Academic Transcript

Application Process:
1. Submit application form on https://careers.apexcloud.example.com/summer-2027
2. Attend technical screening interview if shortlisted.

Deadline: December 14, 2026.`;

const horizonRawV1 = `[Page 1]
HORIZON STEM EXCELLENCE SCHOLARSHIP 2027
Issued by: Horizon Education Trust

Grant: INR 1,50,000 annual tuition and research stipend.
Eligibility:
- Full-time undergraduate students in Engineering or Natural Sciences.
- Must have family annual income certificate below INR 8,00,000.
- Minimum 80% or 8.0 CGPA in prior semesters.

Required Documents:
- Academic Transcript
- Income Certificate issued by competent authority
- Bonafide Student Certificate from College

Deadline: December 10, 2026.
Official Portal: Not listed in this circular (refer to institutional scholarship cell).`;

const quantumRawV1 = `[Page 1]
NATIONAL CIVIC AI HACKATHON 2026-27
Issued by: Ministry Innovation Lab & OpenGov Collective

Challenge: Build open-source public-service automation agents.
Eligibility:
- Open to all Indian college students (UG/PG) in teams of 2-4.
- Finalists must present live prototype in New Delhi.

Required Documents:
- 3-slide Architecture Deck (PDF)
- Team Registration Form

Deadline: December 19, 2026.
Official URL: https://civicai-challenge.example.in/register`;

export const DEMO_OPPORTUNITIES: OpportunityRecord[] = [
  {
    id: "demo-opp-1",
    title: "Apex Cloud & AI Summer Internship 2027",
    organization: "Apex Cloud Systems Pvt. Ltd.",
    opportunityType: "internship",
    trackerStatus: "Preparing",
    deadline: "2026-12-14",
    deadlineText: "December 14, 2026",
    officialUrl: "https://careers.apexcloud.example.com/summer-2027",
    latestVersionNumber: 1,
    submissionConfirmedAt: null,
    notes: "Demo sample opportunity — ready for Change Detection testing with Addendum v2.",
    createdAt: "2026-11-26T09:15:00Z",
    updatedAt: "2026-11-28T14:20:00Z",
    extractedSummary: {
      opportunityName: "Apex Cloud & AI Summer Internship 2027",
      organization: "Apex Cloud Systems Pvt. Ltd.",
      opportunityType: "internship",
      summary:
        "12-week hybrid Software & Applied AI summer internship in Bengaluru for 2027 engineering graduates.",
      deadline: "2026-12-14",
      deadlineText: "December 14, 2026",
      officialUrl: "https://careers.apexcloud.example.com/summer-2027",
      eligibilityCriteria: [
        {
          criterion: "B.Tech / B.E. students graduating in 2027",
          category: "education",
          isMandatory: true,
          evidenceSnippet: "B.Tech / B.E. students graduating in 2027.",
          pageReference: "Page 1",
        },
        {
          criterion: "Minimum CGPA 7.5/10",
          category: "academic",
          isMandatory: true,
          evidenceSnippet: "Minimum CGPA 7.5/10.",
          pageReference: "Page 1",
        },
        {
          criterion: "Proficiency in Python, TypeScript, or Cloud APIs",
          category: "skills",
          isMandatory: true,
          evidenceSnippet: "Proficiency in Python, TypeScript, or Cloud APIs.",
          pageReference: "Page 1",
        },
      ],
      requiredDocuments: [
        {
          name: "Resume (PDF)",
          description: "Updated technical resume in PDF format",
          isMandatory: true,
          evidenceSnippet: "Resume (PDF)",
          pageReference: "Page 1",
        },
        {
          name: "Latest Academic Transcript",
          description: "Most recent semester grade sheet",
          isMandatory: true,
          evidenceSnippet: "Latest Academic Transcript",
          pageReference: "Page 1",
        },
      ],
      applicationProcess: [
        {
          stepNumber: 1,
          instruction: "Submit application form on https://careers.apexcloud.example.com/summer-2027",
          evidenceSnippet: "Submit application form on https://careers.apexcloud.example.com/summer-2027",
          pageReference: "Page 1",
        },
        {
          stepNumber: 2,
          instruction: "Attend technical screening interview if shortlisted.",
          evidenceSnippet: "Attend technical screening interview if shortlisted.",
          pageReference: "Page 1",
        },
      ],
      importantConditions: [
        {
          condition: "12-week hybrid role based in Bengaluru",
          severity: "info",
          evidenceSnippet: "Software & Applied AI Intern (12 weeks, Bengaluru Hybrid)",
          pageReference: "Page 1",
        },
      ],
      missingOrUncertainInfo: [
        {
          field: "Stipend & exact start date",
          reason: "Notice does not specify compensation amount or exact May/June onboarding date.",
        },
      ],
    },
    latestEligibility: {
      id: "demo-elig-1",
      opportunityId: "demo-opp-1",
      noticeVersionId: "demo-ver-1",
      createdAt: "2026-11-26T09:15:30Z",
      status: "eligible",
      confidenceNote:
        "All stated mandatory criteria match your saved profile; confirm official transcript availability before submitting.",
      satisfiedRequirements: [
        {
          criterion: "B.Tech / B.E. students graduating in 2027",
          profileMatch: "Undergraduate (B.Tech), Computer Science & Engineering, Graduating 2027",
          evidenceSnippet: "B.Tech / B.Tech / B.E. students graduating in 2027.",
        },
        {
          criterion: "Minimum CGPA 7.5/10",
          profileMatch: "Saved CGPA: 8.6 (10-point scale)",
          evidenceSnippet: "Minimum CGPA 7.5/10.",
        },
        {
          criterion: "Proficiency in Python, TypeScript, or Cloud APIs",
          profileMatch: "Matched skills: Python, TypeScript",
          evidenceSnippet: "Proficiency in Python, TypeScript, or Cloud APIs.",
        },
      ],
      unsatisfiedRequirements: [],
      missingInformation: [],
      reasoning:
        "Your saved profile satisfies all three stated mandatory criteria: degree & 2027 graduation year, CGPA above 7.5/10 (8.6/10), and matching technical skills (Python, TypeScript).",
    },
    tasks: [
      {
        id: "demo-task-1",
        opportunityId: "demo-opp-1",
        title: "Tailor technical resume for Applied AI projects",
        description: "Highlight Python and TypeScript projects in a 1-page PDF resume.",
        category: "document",
        priority: "high",
        dueDate: "2026-12-08",
        status: "completed",
        completedAt: "2026-11-27T11:00:00Z",
        evidenceReference: "Page 1: Resume (PDF)",
        sortOrder: 1,
        createdAt: "2026-11-26T09:16:00Z",
      },
      {
        id: "demo-task-2",
        opportunityId: "demo-opp-1",
        title: "Download latest official or provisional academic transcript",
        description: "Obtain semester transcript showing current 8.6 CGPA.",
        category: "document",
        priority: "high",
        dueDate: "2026-12-10",
        status: "pending",
        completedAt: null,
        evidenceReference: "Page 1: Latest Academic Transcript",
        sortOrder: 2,
        createdAt: "2026-11-26T09:16:00Z",
      },
      {
        id: "demo-task-3",
        opportunityId: "demo-opp-1",
        title: "Complete & manually submit form on official Apex portal",
        description: "Review all entries and submit directly on the official portal (agent never auto-submits).",
        category: "step",
        priority: "high",
        dueDate: "2026-12-14",
        status: "pending",
        completedAt: null,
        evidenceReference: "Page 1: Step 1",
        sortOrder: 3,
        createdAt: "2026-11-26T09:16:00Z",
      },
    ],
    versions: [
      {
        id: "demo-ver-1",
        opportunityId: "demo-opp-1",
        versionNumber: 1,
        sourceType: "text",
        sourceFilename: "apex-summer-internship-2027.txt",
        rawText: apexRawV1,
        pageCount: 1,
        analysisProvider: "demo_simulation",
        diffFromPrevious: null,
        createdAt: "2026-11-26T09:15:00Z",
        extractedData: undefined as unknown as NoticeVersionRecord["extractedData"],
      },
    ],
  },
  {
    id: "demo-opp-2",
    title: "Horizon STEM Excellence Scholarship 2027",
    organization: "Horizon Education Trust",
    opportunityType: "scholarship",
    trackerStatus: "Reviewing",
    deadline: "2026-12-10",
    deadlineText: "December 10, 2026",
    officialUrl: null,
    latestVersionNumber: 1,
    submissionConfirmedAt: null,
    notes: "Need to verify family income certificate eligibility and get portal link from college scholarship cell.",
    createdAt: "2026-11-25T16:10:00Z",
    updatedAt: "2026-11-25T16:10:00Z",
    extractedSummary: {
      opportunityName: "Horizon STEM Excellence Scholarship 2027",
      organization: "Horizon Education Trust",
      opportunityType: "scholarship",
      summary:
        "Annual INR 1,50,000 tuition and research stipend for full-time Engineering or Natural Sciences undergraduates.",
      deadline: "2026-12-10",
      deadlineText: "December 10, 2026",
      officialUrl: null,
      eligibilityCriteria: [
        {
          criterion: "Full-time undergraduate students in Engineering or Natural Sciences",
          category: "education",
          isMandatory: true,
          evidenceSnippet: "Full-time undergraduate students in Engineering or Natural Sciences.",
          pageReference: "Page 1",
        },
        {
          criterion: "Family annual income below INR 8,00,000",
          category: "other",
          isMandatory: true,
          evidenceSnippet: "Must have family annual income certificate below INR 8,00,000.",
          pageReference: "Page 1",
        },
        {
          criterion: "Minimum 80% or 8.0 CGPA in prior semesters",
          category: "academic",
          isMandatory: true,
          evidenceSnippet: "Minimum 80% or 8.0 CGPA in prior semesters.",
          pageReference: "Page 1",
        },
      ],
      requiredDocuments: [
        {
          name: "Academic Transcript",
          description: "Prior semester marksheets",
          isMandatory: true,
          evidenceSnippet: "Academic Transcript",
          pageReference: "Page 1",
        },
        {
          name: "Income Certificate",
          description: "Issued by competent government authority",
          isMandatory: true,
          evidenceSnippet: "Income Certificate issued by competent authority",
          pageReference: "Page 1",
        },
        {
          name: "Bonafide Student Certificate",
          description: "Issued by the student's college",
          isMandatory: true,
          evidenceSnippet: "Bonafide Student Certificate from College",
          pageReference: "Page 1",
        },
      ],
      applicationProcess: [
        {
          stepNumber: 1,
          instruction: "Contact institutional scholarship cell for official submission portal link.",
          evidenceSnippet: "Official Portal: Not listed in this circular (refer to institutional scholarship cell).",
          pageReference: "Page 1",
        },
      ],
      importantConditions: [
        {
          condition: "Official submission URL is omitted from this notice",
          severity: "critical",
          evidenceSnippet: "Official Portal: Not listed in this circular (refer to institutional scholarship cell).",
          pageReference: "Page 1",
        },
      ],
      missingOrUncertainInfo: [
        {
          field: "Official Application URL",
          reason: "The circular explicitly omits the portal URL and directs applicants to their college scholarship cell.",
        },
      ],
    },
    latestEligibility: {
      id: "demo-elig-2",
      opportunityId: "demo-opp-2",
      noticeVersionId: "demo-ver-2",
      createdAt: "2026-11-25T16:10:30Z",
      status: "insufficient_information",
      confidenceNote:
        "Cannot confirm full eligibility yet because family income status is not stored in your profile.",
      satisfiedRequirements: [
        {
          criterion: "Full-time undergraduate students in Engineering or Natural Sciences",
          profileMatch: "Undergraduate (B.Tech) in Computer Science & Engineering",
          evidenceSnippet: "Full-time undergraduate students in Engineering or Natural Sciences.",
        },
        {
          criterion: "Minimum 80% or 8.0 CGPA in prior semesters",
          profileMatch: "Saved CGPA: 8.6/10",
          evidenceSnippet: "Minimum 80% or 8.0 CGPA in prior semesters.",
        },
      ],
      unsatisfiedRequirements: [],
      missingInformation: [
        {
          item: "Family annual income (< INR 8,00,000)",
          source: "profile",
          impact: "Mandatory scholarship requirement cannot be verified without income documentation.",
        },
        {
          item: "Official application portal URL",
          source: "notice",
          impact: "Must be obtained from institutional scholarship cell before submission.",
        },
      ],
      reasoning:
        "Academic degree and CGPA requirements are satisfied, but the mandatory family income ceiling (< INR 8,00,000) cannot be verified from your saved profile, so eligibility is marked Insufficient Information.",
    },
    tasks: [
      {
        id: "demo-task-4",
        opportunityId: "demo-opp-2",
        title: "Verify family income eligibility (< INR 8,00,000)",
        description: "Confirm household income threshold and locate valid Income Certificate if eligible.",
        category: "verification",
        priority: "high",
        dueDate: "2026-12-03",
        status: "pending",
        completedAt: null,
        evidenceReference: "Page 1: Income Certificate",
        sortOrder: 1,
        createdAt: "2026-11-25T16:11:00Z",
      },
      {
        id: "demo-task-5",
        opportunityId: "demo-opp-2",
        title: "Request official portal URL & Bonafide Certificate from college cell",
        description: "Ask NITK scholarship office for the Horizon submission link and bonafide letter.",
        category: "step",
        priority: "high",
        dueDate: "2026-12-05",
        status: "pending",
        completedAt: null,
        evidenceReference: "Page 1: Institutional scholarship cell",
        sortOrder: 2,
        createdAt: "2026-11-25T16:11:00Z",
      },
    ],
    versions: [
      {
        id: "demo-ver-2",
        opportunityId: "demo-opp-2",
        versionNumber: 1,
        sourceType: "text",
        sourceFilename: "horizon-stem-scholarship.txt",
        rawText: horizonRawV1,
        pageCount: 1,
        analysisProvider: "demo_simulation",
        diffFromPrevious: null,
        createdAt: "2026-11-25T16:10:00Z",
        extractedData: undefined as unknown as NoticeVersionRecord["extractedData"],
      },
    ],
  },
  {
    id: "demo-opp-3",
    title: "National Civic AI Hackathon 2026-27",
    organization: "Ministry Innovation Lab & OpenGov Collective",
    opportunityType: "competition",
    trackerStatus: "Saved",
    deadline: "2026-12-19",
    deadlineText: "December 19, 2026",
    officialUrl: "https://civicai-challenge.example.in/register",
    latestVersionNumber: 1,
    submissionConfirmedAt: null,
    notes: "Need to form a 2-4 member team before registering.",
    createdAt: "2026-11-24T12:00:00Z",
    updatedAt: "2026-11-24T12:00:00Z",
    extractedSummary: {
      opportunityName: "National Civic AI Hackathon 2026-27",
      organization: "Ministry Innovation Lab & OpenGov Collective",
      opportunityType: "competition",
      summary:
        "National competition inviting Indian UG/PG student teams of 2-4 members to build open-source civic automation agents.",
      deadline: "2026-12-19",
      deadlineText: "December 19, 2026",
      officialUrl: "https://civicai-challenge.example.in/register",
      eligibilityCriteria: [
        {
          criterion: "Indian college students (UG/PG)",
          category: "education",
          isMandatory: true,
          evidenceSnippet: "Open to all Indian college students (UG/PG) in teams of 2-4.",
          pageReference: "Page 1",
        },
        {
          criterion: "Team size of 2-4 members",
          category: "other",
          isMandatory: true,
          evidenceSnippet: "in teams of 2-4.",
          pageReference: "Page 1",
        },
      ],
      requiredDocuments: [
        {
          name: "3-slide Architecture Deck (PDF)",
          description: "System architecture overview",
          isMandatory: true,
          evidenceSnippet: "3-slide Architecture Deck (PDF)",
          pageReference: "Page 1",
        },
        {
          name: "Team Registration Form",
          description: "Details for 2-4 team members",
          isMandatory: true,
          evidenceSnippet: "Team Registration Form",
          pageReference: "Page 1",
        },
      ],
      applicationProcess: [
        {
          stepNumber: 1,
          instruction: "Form a team of 2-4 students and prepare a 3-slide architecture deck.",
          evidenceSnippet: "Open to all Indian college students (UG/PG) in teams of 2-4.",
          pageReference: "Page 1",
        },
        {
          stepNumber: 2,
          instruction: "Register at https://civicai-challenge.example.in/register before December 19, 2026.",
          evidenceSnippet: "Official URL: https://civicai-challenge.example.in/register",
          pageReference: "Page 1",
        },
      ],
      importantConditions: [
        {
          condition: "Finalists must present live prototype in New Delhi",
          severity: "important",
          evidenceSnippet: "Finalists must present live prototype in New Delhi.",
          pageReference: "Page 1",
        },
      ],
      missingOrUncertainInfo: [
        {
          field: "Travel reimbursement",
          reason: "Notice does not state whether travel to New Delhi for finalists is reimbursed.",
        },
      ],
    },
    latestEligibility: {
      id: "demo-elig-3",
      opportunityId: "demo-opp-3",
      noticeVersionId: "demo-ver-3",
      createdAt: "2026-11-24T12:00:30Z",
      status: "possibly_eligible",
      confidenceNote:
        "You meet the individual student requirement, pending forming a 2-4 member team.",
      satisfiedRequirements: [
        {
          criterion: "Indian college students (UG/PG)",
          profileMatch: "Undergraduate at NIT Karnataka, Bengaluru, India",
          evidenceSnippet: "Open to all Indian college students (UG/PG) in teams of 2-4.",
        },
      ],
      unsatisfiedRequirements: [],
      missingInformation: [
        {
          item: "Team formation (2-4 members)",
          source: "profile",
          impact: "Individual registration is not allowed; you need at least 1 teammate.",
        },
      ],
      reasoning:
        "You satisfy the Indian UG/PG student requirement, but team membership (2-4 students) is required and cannot be fulfilled individually.",
    },
    tasks: [
      {
        id: "demo-task-6",
        opportunityId: "demo-opp-3",
        title: "Recruit 1-3 teammates for Civic AI Hackathon",
        description: "Confirm team of 2-4 eligible UG/PG students.",
        category: "verification",
        priority: "high",
        dueDate: "2026-12-09",
        status: "pending",
        completedAt: null,
        evidenceReference: "Page 1: teams of 2-4",
        sortOrder: 1,
        createdAt: "2026-11-24T12:01:00Z",
      },
      {
        id: "demo-task-7",
        opportunityId: "demo-opp-3",
        title: "Create 3-slide Architecture Deck PDF",
        description: "Outline problem, agent pipeline, and safety guardrails.",
        category: "document",
        priority: "medium",
        dueDate: "2026-12-16",
        status: "pending",
        completedAt: null,
        evidenceReference: "Page 1: 3-slide Architecture Deck (PDF)",
        sortOrder: 2,
        createdAt: "2026-11-24T12:01:00Z",
      },
    ],
    versions: [
      {
        id: "demo-ver-3",
        opportunityId: "demo-opp-3",
        versionNumber: 1,
        sourceType: "text",
        sourceFilename: "civic-ai-hackathon.txt",
        rawText: quantumRawV1,
        pageCount: 1,
        analysisProvider: "demo_simulation",
        diffFromPrevious: null,
        createdAt: "2026-11-24T12:00:00Z",
        extractedData: undefined as unknown as NoticeVersionRecord["extractedData"],
      },
    ],
  },
];

// Populate version extractedData references cleanly
for (const opp of DEMO_OPPORTUNITIES) {
  if (opp.versions && opp.versions[0]) {
    opp.versions[0].extractedData = opp.extractedSummary;
  }
}

export const DEMO_ACTIVITY_LOGS: AgentActivityLogRecord[] = [
  {
    id: "demo-log-1",
    opportunityId: "demo-opp-1",
    workflowRunId: "demo-run-1",
    actionType: "notice_analysis",
    stage: "saving_results",
    status: "completed",
    message: "[Demo Simulation] Analysed Apex Cloud & AI Summer Internship 2027 (3 criteria, 3 action tasks).",
    metadata: { provider: "demo_simulation", version: 1 },
    createdAt: "2026-11-26T09:16:00Z",
  },
  {
    id: "demo-log-2",
    opportunityId: "demo-opp-2",
    workflowRunId: "demo-run-2",
    actionType: "eligibility_check",
    stage: "assessing_eligibility",
    status: "completed",
    message: "[Demo Simulation] Flagged missing family income & portal URL for Horizon STEM Scholarship.",
    metadata: { status: "insufficient_information" },
    createdAt: "2026-11-25T16:10:45Z",
  },
  {
    id: "demo-log-3",
    opportunityId: "demo-opp-3",
    workflowRunId: "demo-run-3",
    actionType: "action_plan_generation",
    stage: "creating_action_plan",
    status: "completed",
    message: "[Demo Simulation] Generated 2 action tasks for National Civic AI Hackathon 2026-27.",
    metadata: { taskCount: 2 },
    createdAt: "2026-11-24T12:01:00Z",
  },
];
