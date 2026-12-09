export enum FeedbackCategory {
  BUG = 'BUG',
  IMPROVEMENT = 'IMPROVEMENT',
  QUESTION = 'QUESTION',
}

export interface FeedbackPayload {
  category: FeedbackCategory;
  subject: string;
  message: string;
}

export interface FeedbackEntry extends FeedbackPayload {
  id: string;
  submittedById: string;
  createdAt: string;
}

export interface TeamBoardOverviewStats {
  totalEmployees: number;
  activeEmployees: number;
  totalDepartments: number;
  totalAnnouncements: number;
  pinnedAnnouncements: number;
  totalDocuments: number;
  totalStorageBytes: number;
}
