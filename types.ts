
export type Role = 'trainer' | 'student';

export interface User {
  username: string;
  role: Role;
  company?: string;
  mobile?: string;
  password?: string;
}

export interface Activity {
  id: string;
  owner: string;
  name: string;
  description: string;
  date: string;
  theme: string;
  location: string;
  isActive: boolean;
  collaborators: string[];
}

export interface Template {
  id: string;
  name: string;
  description: string;
  projects: Partial<Project>[];
  owner: string;
}

export interface Project {
  id: string;
  activityId: string;
  name: string;
  description: string;
  difficulty: number;
  type: 'count' | 'time';
  rules: string;
}

export interface Team {
  id: string;
  activityId: string;
  name: string;
  avatarColor: string;
}

export interface Record {
  id: string;
  activityId: string;
  projectId: string;
  teamId: string;
  value: number;
  timestamp: number;
  trainer: string;
}

export interface AIData {
  overview: {
    participationRate: number;
    totalTeams: number;
    totalRecords: number;
    activeProjects: number;
  };
  charts: {
    trendData: { name: string; value: number }[];
    distributionData: { name: string; value: number }[];
    teamComparison: { name: string; score: number; color: string }[];
  };
  topPerformers: {
    projectName: string;
    gold: string;
    silver: string;
    bronze: string;
  }[];
  depthInsights: {
    title: string;
    content: string;
    level: number;
  }[];
  recommendations: string[];
  philosophicalQuotes: string[];
}
