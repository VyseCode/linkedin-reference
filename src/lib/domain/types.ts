export type ReactionType = "like" | "celebrate" | "support" | "love" | "insightful";

export interface PublicUser {
  id: string;
  name: string;
  email: string;
  headline: string;
  location: string;
  avatarHue: number;
  bannerHue: number;
  openToWork: boolean;
  createdAt: string | null;
}

export interface ExperienceItem {
  id: string;
  title: string;
  company: string;
  location: string;
  startDate: string | null;
  endDate: string | null;
  current: boolean;
  description: string;
}

export interface EducationItem {
  id: string;
  school: string;
  degree: string;
  field: string;
  startDate: string | null;
  endDate: string | null;
  description: string;
}

export interface SkillItem {
  name: string;
  endorsements: number;
}

export interface ProfileStrength {
  score: number;
  level: "Beginner" | "Intermediate" | "Advanced" | "All-star";
  missing: string[];
}

export interface ProfileDTO extends PublicUser {
  about: string;
  experience: ExperienceItem[];
  education: EducationItem[];
  skills: SkillItem[];
  connectionCount: number;
  followerCount: number;
  profileStrength: ProfileStrength;
  isSelf: boolean;
  connectionStatus: "self" | "connected" | "pending_outgoing" | "pending_incoming" | "none";
  endorsedByMe: string[];
}

export interface PostDTO {
  id: string;
  authorId: string;
  authorName: string;
  authorHeadline: string;
  authorAvatarHue: number;
  authorOpenToWork: boolean;
  content: string;
  mediaKind: "none" | "gradient" | "poll" | "article";
  mediaHue: number;
  mediaTitle: string;
  mediaSubtitle: string;
  visibility: "public" | "connections";
  likeCount: number;
  celebrateCount: number;
  supportCount: number;
  loveCount: number;
  insightfulCount: number;
  commentCount: number;
  repostCount: number;
  viewCount: number;
  myReaction: ReactionType | null;
  repostedByMe: boolean;
  repostOf: string | null;
  repostByName: string | null;
  createdAt: string | null;
}

export interface CommentDTO {
  id: string;
  postId: string;
  authorId: string;
  authorName: string;
  authorHeadline: string;
  authorAvatarHue: number;
  content: string;
  parentId: string | null;
  likeCount: number;
  likedByMe: boolean;
  createdAt: string | null;
}

export interface CompanyDTO {
  id: string;
  name: string;
  slug: string;
  tagline: string;
  industry: string;
  size: string;
  location: string;
  website: string;
  description: string;
  hue: number;
  followerCount: number;
  following: boolean;
  jobCount: number;
}

export interface JobDTO {
  id: string;
  title: string;
  companyId: string;
  companyName: string;
  companyHue: number;
  location: string;
  workplace: "Remote" | "Hybrid" | "On-site";
  type: "Full-time" | "Part-time" | "Contract" | "Internship";
  level: string;
  salaryMin: number | null;
  salaryMax: number | null;
  description: string;
  skills: string[];
  postedAt: string | null;
  applicants: number;
  saved: boolean;
  applied: boolean;
  matchScore: number | null;
}

export interface ConversationDTO {
  id: string;
  otherId: string;
  otherName: string;
  otherHeadline: string;
  otherAvatarHue: number;
  lastMessage: string;
  lastMessageAt: string | null;
  unreadCount: number;
}

export interface MessageDTO {
  id: string;
  conversationId: string;
  senderId: string;
  senderName: string;
  content: string;
  read: boolean;
  createdAt: string | null;
}

export type NotificationKind =
  | "connection_request"
  | "connection_accepted"
  | "post_reaction"
  | "post_comment"
  | "post_repost"
  | "endorsement"
  | "job_match"
  | "message"
  | "company_follow";

export interface NotificationDTO {
  id: string;
  kind: NotificationKind;
  actorId: string | null;
  actorName: string;
  actorAvatarHue: number;
  title: string;
  body: string;
  link: string;
  read: boolean;
  createdAt: string | null;
}

export interface CreatorAnalyticsDTO {
  totalViews: number;
  totalReactions: number;
  totalComments: number;
  totalReposts: number;
  followers: number;
  viewsByDay: { date: string; views: number }[];
  topPosts: { id: string; snippet: string; views: number; reactions: number }[];
}
