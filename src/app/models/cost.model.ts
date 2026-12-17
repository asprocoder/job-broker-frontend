export interface TeamCost {
  team: string;
  infrastructure_cost: number;
  idle_cost?: number;
  gpu_hours?: number;
}
export interface CostReport {
  teams: TeamCost[];
  total_infrastructure_cost: number;
  total_gpu_hours?: number;
  total_idle_cost?: number;
}