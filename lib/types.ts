export type Status = 'submitted' | 'estimated' | 'approved' | 'declined';
export type Role = 'client' | 'studio';

export interface Project {
  id: string;
  name: string;
  client: string;
  hourlyRate: number;
}

export interface ChangeRequest {
  id: string;
  title: string;
  description: string;
  estimateHours: number | null;
  status: Status;
  crNumber: string | null;
  createdAt: string;
  seeded: boolean;
}
