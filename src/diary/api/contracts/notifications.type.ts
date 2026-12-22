// Contract of the upstream news response.

export interface NotificationsResponse {
  id: number;
  attachments: [];
  date: Date;
  title: string;
  text: string;
  isForEmployees: boolean;
  isForStudents: boolean;
  isForParents: boolean;
  shouldDeleteNews: boolean;
  deleteInDays: number;
}
