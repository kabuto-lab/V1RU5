export type VirusParams = {
  mutation: number;      // 0.0–1.0
  aggression: number;    // 0.0–1.0
  defense: number;       // 0.0–1.0
  energy: number;        // 0.0–1.0
  stealth: number;       // 0.0–1.0
  burstSize: number;     // 0.0–1.0
  hostRange: number;     // 0.0–1.0
  latency: number;       // 0.0–1.0
  hijackEfficiency: number; // 0.0–1.0
  toxinPayload: number;  // 0.0–1.0
};

export interface CellState {
  owner: number;        // 0 = empty, 1–4 = players
  growth: number;       // 0–255 (Uint8)
  burstCooldown: number; // 0–255
  isLatent: boolean;
};