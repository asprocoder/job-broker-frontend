export interface BrokerNode {
  id: string;
  node_type: string;
  team?: string;
  total_gpus: number;
  used_gpus: number;
  available_gpus?: number;
  status: string;
}