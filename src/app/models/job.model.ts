export interface Job {
  id: string;
  job_id?: string;
  team: string;
  gpus: number;
  priority: string;
  status: string;
  estimated_minutes?: number;
  created_at?: string;
}