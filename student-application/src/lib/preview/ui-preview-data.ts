import type { Profile, MissionRecord } from "@/types/database";

export const PREVIEW_STUDENT_PROFILE: Profile = {
  id: "preview-student-001",
  role: "student",
  full_name: "Aarav Karthik",
  display_name: "Aarav",
  email: "aarav@valavan.academy",
  student_mode: "hybrid",
  avatar_url: null,
  bio: "Exploring visual storytelling, lateral thinking & design craft.",
  status: "active",
  created_at: "2026-10-01T09:00:00Z",
  updated_at: "2026-12-03T09:00:00Z",
};

export const PREVIEW_TRAINER_PROFILE: Profile = {
  id: "preview-trainer-001",
  role: "trainer",
  full_name: "Meera Sundaram",
  display_name: "Coach Meera",
  email: "meera@valavan.academy",
  student_mode: "hybrid",
  avatar_url: null,
  bio: "Lead Creative Thinking Mentor — Valavan Academy",
  status: "active",
  created_at: "2026-09-01T09:00:00Z",
  updated_at: "2026-12-03T09:00:00Z",
};

export const PREVIEW_ADMIN_PROFILE: Profile = {
  id: "preview-admin-001",
  role: "admin",
  full_name: "Valavan Academy Director",
  display_name: "Super Admin",
  email: "admin@valavan.academy",
  student_mode: "hybrid",
  avatar_url: null,
  bio: "Ecosystem Administrator",
  status: "active",
  created_at: "2026-08-01T09:00:00Z",
  updated_at: "2026-12-03T09:00:00Z",
};

export const PREVIEW_MISSIONS: (MissionRecord & {
  existingStatus?: string | null;
  existingFeedback?: string | null;
})[] = [
  {
    id: "m-1",
    activity_id: null,
    title: "30 Uses Challenge",
    description: "How many different uses can you imagine for an ordinary paper cup?",
    instructions:
      "Brainstorm as many original, unexpected, and practical uses for a plain paper cup across utility, art, engineering, and play.",
    category: "imagination",
    difficulty: "beginner",
    estimated_minutes: 15,
    xp_reward: 100,
    submission_format: "text",
    evaluation_method: "trainer",
    deadline: null,
    world_number: 2,
    is_daily: true,
    is_published: true,
    created_at: "2026-12-03T08:00:00Z",
    existingStatus: null,
    existingFeedback: null,
  },
  {
    id: "m-2",
    activity_id: null,
    title: "Monday – Observation Day",
    description: "Photograph five interesting visual designs around you and explain why they work.",
    instructions:
      "Capture 5 real-world designs (signage, packaging, posters, everyday objects). Explain what caught your attention, why it's interesting, and one improvement.",
    category: "observation",
    difficulty: "beginner",
    estimated_minutes: 20,
    xp_reward: 100,
    submission_format: "mixed",
    evaluation_method: "trainer",
    deadline: null,
    world_number: 1,
    is_daily: true,
    is_published: true,
    created_at: "2026-12-02T08:00:00Z",
    existingStatus: "approved",
    existingFeedback: "Sharp eye for street typography contrast and packaging hierarchy!",
  },
  {
    id: "m-3",
    activity_id: null,
    title: "Weekly Challenge: Reimagine the Classroom Desk",
    description: "Redesign an everyday learning desk for maximum focus and playful collaboration.",
    instructions:
      "Sketch or prototype a smarter creative desk and explain 3 student pain points your redesign solves.",
    category: "weekly_challenge",
    difficulty: "intermediate",
    estimated_minutes: 35,
    xp_reward: 250,
    submission_format: "mixed",
    evaluation_method: "trainer",
    deadline: null,
    world_number: 6,
    is_daily: false,
    is_published: true,
    created_at: "2026-12-01T08:00:00Z",
    existingStatus: "submitted",
    existingFeedback: null,
  },
];

export const PREVIEW_SKILLS = [
  { id: "sk-1", skill_name: "observation", score: 86 },
  { id: "sk-2", skill_name: "imagination", score: 91 },
  { id: "sk-3", skill_name: "visual_thinking", score: 78 },
  { id: "sk-4", skill_name: "problem_solving", score: 74 },
  { id: "sk-5", skill_name: "originality", score: 88 },
  { id: "sk-6", skill_name: "creative_confidence", score: 82 },
];

export const PREVIEW_LEADERBOARD = [
  {
    rank_position: 1,
    student_id: "s-top-1",
    display_name: "Diya Nair",
    level_number: 4,
    level_name: "Creator",
    period_xp: 640,
    total_xp: 3420,
    current_week_xp: 640,
    previous_week_xp: 410,
    improvement_delta: 230,
  },
  {
    rank_position: 2,
    student_id: "preview-student-001",
    display_name: "Aarav",
    level_number: 3,
    level_name: "Explorer",
    period_xp: 520,
    total_xp: 1850,
    current_week_xp: 520,
    previous_week_xp: 280,
    improvement_delta: 240,
  },
  {
    rank_position: 3,
    student_id: "s-top-3",
    display_name: "Rohan Verma",
    level_number: 3,
    level_name: "Explorer",
    period_xp: 470,
    total_xp: 1710,
    current_week_xp: 470,
    previous_week_xp: 390,
    improvement_delta: 80,
  },
  {
    rank_position: 4,
    student_id: "s-top-4",
    display_name: "Ananya S",
    level_number: 2,
    level_name: "Thinker",
    period_xp: 390,
    total_xp: 1290,
    current_week_xp: 390,
    previous_week_xp: 310,
    improvement_delta: 80,
  },
  {
    rank_position: 5,
    student_id: "s-top-5",
    display_name: "Kabir M",
    level_number: 2,
    level_name: "Thinker",
    period_xp: 310,
    total_xp: 980,
    current_week_xp: 310,
    previous_week_xp: 260,
    improvement_delta: 50,
  },
];

export const PREVIEW_ACHIEVEMENTS = [
  {
    id: "a-1",
    code: "first-mission",
    title: "First Mission Completed",
    description: "Complete and earn approval on your very first creative mission.",
    xp_bonus: 25,
    unlocked: true,
    unlock_condition: { type: "missions_approved", threshold: 1 },
  },
  {
    id: "a-2",
    code: "observation-expert",
    title: "Observation Expert",
    description: "Complete 3 observation challenges with strong detail recall.",
    xp_bonus: 50,
    unlocked: true,
    unlock_condition: { type: "category_games", category: "observation", threshold: 3 },
  },
  {
    id: "a-3",
    code: "seven-day-streak",
    title: "Seven-Day Streak",
    description: "Practice your creative thinking 7 days in a row.",
    xp_bonus: 100,
    unlocked: true,
    unlock_condition: { type: "streak_days", threshold: 7 },
  },
  {
    id: "a-4",
    code: "idea-machine",
    title: "Idea Machine",
    description: "Complete 5 imagination and lateral-thinking games.",
    xp_bonus: 50,
    unlocked: false,
    unlock_condition: { type: "games_completed", threshold: 5 },
  },
  {
    id: "a-5",
    code: "colour-explorer",
    title: "Colour Explorer",
    description: "Master Colour Quest challenges.",
    xp_bonus: 40,
    unlocked: false,
    unlock_condition: { type: "category_games", category: "colour", threshold: 2 },
  },
  {
    id: "a-6",
    code: "creative-master",
    title: "Creative Master",
    description: "Earn 8,000+ XP and reach the highest Creative Lab rank.",
    xp_bonus: 250,
    unlocked: false,
    unlock_condition: { type: "total_xp", threshold: 8000 },
  },
];

export const PREVIEW_WORLDS = [
  { id: "w-1", world_number: 1, world_title: "Observation Universe", title: "Learning to Notice Details", description: "Train your eyes to spot visual hierarchy, lighting, texture, and hidden patterns around you.", required_xp: 0 },
  { id: "w-2", world_number: 2, world_title: "Imagination Galaxy", title: "Divergent Thinking Sprint", description: "Break mental autopilot and generate 10x more original concepts before judging them.", required_xp: 500 },
  { id: "w-3", world_number: 3, world_title: "Thinking Dimension", title: "Lateral Connections Lab", description: "Combine unrelated domains to invent fresh products, metaphors, and stories.", required_xp: 1500 },
  { id: "w-4", world_number: 4, world_title: "Visual Intelligence", title: "Colour, Type & Composition", description: "Understand how visual contrast, colour psychology, and typography carry emotion.", required_xp: 3000 },
  { id: "w-5", world_number: 5, world_title: "Creative Experimentation", title: "Rapid Concept Prototyping", description: "Test bold visual hypotheses through sketches, storyboards, and critiques.", required_xp: 5000 },
  { id: "w-6", world_number: 6, world_title: "Innovation Arena", title: "Final Boss: Real-World Brief", description: "Apply observation, imagination, and visual craft to solve an authentic creative brief.", required_xp: 8000 },
];

export const PREVIEW_BATCHES = [
  { id: "b-1", name: "Creative Mastery Cohort A", code: "VA-2026-A", mode: "hybrid", description: "Mon/Wed/Fri Studio + Online Challenges" },
  { id: "b-2", name: "Weekend Visual Thinkers", code: "VA-2026-WK", mode: "offline", description: "Saturday Physical Studio Lab" },
  { id: "b-3", name: "Global Online Explorers", code: "VA-2026-ON", mode: "online", description: "Remote Interactive Creative Lab" },
];

export const PREVIEW_SUBMISSIONS = [
  {
    id: "sub-1",
    studentName: "Aarav Karthik",
    missionTitle: "30 Uses Challenge",
    missionXp: 100,
    submissionType: "online",
    textResponse:
      "1. Acoustic phone amplifier\n2. Pinhole solar eclipse viewer\n3. Seedling starter pot\n4. Shadow puppet projector\n5. Desk cable organizer...",
    status: "submitted",
    submittedAt: "2026-12-03T09:15:00Z",
  },
  {
    id: "sub-2",
    studentName: "Diya Nair",
    missionTitle: "Physical Paper Tower (QR Lab)",
    missionXp: 150,
    submissionType: "offline_qr",
    textResponse:
      "Built a 94cm triangular truss tower using only 6 folded sheets and masking tape in 12 minutes with Team Orion.",
    status: "submitted",
    submittedAt: "2026-12-03T08:45:00Z",
  },
];

export const PREVIEW_XP_LEDGER = [
  { id: "tx-1", studentName: "Aarav Karthik", amount: 100, source_type: "daily_mission", description: "Approved: Monday – Observation Day (Rubric 90/100)", created_at: "2026-12-02T14:20:00Z" },
  { id: "tx-2", studentName: "Aarav Karthik", amount: 25, source_type: "game_completion", description: "Completed Word Connect (intermediate)", created_at: "2026-12-02T11:05:00Z" },
  { id: "tx-3", studentName: "Diya Nair", amount: 250, source_type: "weekly_challenge", description: "Approved: Weekly Redesign Challenge (Rubric 95/100)", created_at: "2026-12-01T16:40:00Z" },
];
