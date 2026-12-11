export type Role = "participant" | "jury" | "organizer" | "admin";

export type User = {
  id: number;
  email: string;
  username: string;
  role: Role;
  is_email_verified: boolean;
  onboarding_completed: boolean;
  avatar: string | null;
  bio: string;
};

export type Page<T> = {
  count: number;
  next: string | null;
  previous: string | null;
  results: T[];
};

export type Category = { id: number; name: string; slug: string };

export type ContestSummary = {
  id: number;
  slug: string;
  title: string;
  category: Category;
  organizer: string;
  cover: string | null;
  status: "published" | "judging" | "finished";
  is_open: boolean;
  starts_at: string;
  deadline: string;
  prize_pool: string;
  currency: string;
};

export type SubmissionStatus = "draft" | "submitted" | "accepted" | "rejected";

export type Submission = {
  id: number;
  contest: string;
  contest_title: string;
  contest_deadline: string;
  title: string;
  description: string;
  link: string;
  status: SubmissionStatus;
  moderation_comment: string;
  can_edit: boolean;
  submitted_at: string | null;
  created_at: string;
  updated_at: string;
  has_file: boolean;
  file_name: string;
  file_type: string;
  file_size: number;
};

export type SubmissionResult =
  | { rated: false }
  | {
      rated: true;
      contest: { slug: string; title: string };
      score: string;
      points: number;
      place: number;
      participants: number;
      prize: string | null;
      criteria: { title: string; max_score: number; average: string | null }[];
      comments: string[];
    };

export type JuryStatus = "none" | "draft" | "final";

export type JuryContest = {
  id: number;
  slug: string;
  title: string;
  deadline: string;
  total: number;
  evaluated: number;
  drafts: number;
};

export type JuryItem = {
  id: number;
  contest: number;
  contest_title: string;
  title: string;
  my_status: JuryStatus;
};

export type JuryEvaluation = {
  status: "draft" | "final";
  comment: string;
  total: string | null;
  finalized_at: string | null;
  scores: { criterion: number; score: number }[];
};

export type JuryDetail = {
  id: number;
  contest: number;
  contest_title: string;
  title: string;
  description: string;
  link: string;
  my_status: JuryStatus;
  criteria: Criterion[];
  my_evaluation: JuryEvaluation | null;
  has_file: boolean;
  file_name: string;
  file_type: string;
  file_size: number;
};

export type ManageStatus = "draft" | "published" | "judging" | "finished" | "archived";

export type ManageContest = {
  id: number;
  slug: string;
  title: string;
  description: string;
  rules: string;
  category: number;
  category_name: string;
  status: ManageStatus;
  is_open: boolean;
  starts_at: string;
  deadline: string;
  currency: string;
  public_submissions: boolean;
  prizes: Prize[];
  criteria: Criterion[];
  cover: string | null;
  created_at: string;
  updated_at: string;
};

export type JuryMember = { judge_id: number; username: string };

export type ManageSubmission = {
  id: number;
  author: { id: number; username: string };
  title: string;
  description: string;
  link: string;
  status: SubmissionStatus;
  moderation_comment: string;
  submitted_at: string | null;
  has_file: boolean;
  file_name: string;
  file_type: string;
  file_size: number;
};

export type AppNotification = {
  id: number;
  kind:
    | "submission_accepted"
    | "submission_rejected"
    | "jury_assigned"
    | "judging_started"
    | "results_published";
  title: string;
  text: string;
  data: { contest_slug?: string; submission_id?: number };
  is_read: boolean;
  created_at: string;
};

export type Prize = { place: number; amount: string; description: string };
export type Criterion = { id: number; title: string; max_score: number; weight: string };

export type ContestDetail = ContestSummary & {
  description: string;
  rules: string;
  public_submissions: boolean;
  prizes: Prize[];
  criteria: Criterion[];
};

export type ResultRow = {
  place: number;
  username: string;
  score: string;
  points: number;
  prize: string | null;
  title?: string;
};

export type ContestResultsData = {
  contest: { id: number; slug: string; title: string };
  results: ResultRow[];
};

export type LeaderRow = {
  place: number;
  user: { id: number; username: string };
  points: number;
  contests: number;
};