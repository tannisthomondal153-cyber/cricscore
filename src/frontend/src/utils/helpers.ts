import type { Option } from "../backend.d";

export function unwrapOption<T>(opt: Option<T>): T | null {
  if (opt.__kind__ === "Some") return opt.value;
  return null;
}

export const strikeRate = (runs: bigint, balls: bigint): string =>
  balls === 0n ? "0.0" : ((Number(runs) / Number(balls)) * 100).toFixed(1);

export const bowlerOvers = (legalBalls: bigint): string =>
  `${legalBalls / 6n}.${legalBalls % 6n}`;

export const economy = (runs: bigint, legalBalls: bigint): string =>
  legalBalls === 0n
    ? "0.00"
    : ((Number(runs) / Number(legalBalls)) * 6).toFixed(2);

export const getScorerTokens = (): Record<string, string> => {
  try {
    return JSON.parse(localStorage.getItem("cricscore_tokens") || "{}");
  } catch {
    return {};
  }
};

export const saveScorerToken = (matchId: string, token: string): void => {
  const tokens = getScorerTokens();
  tokens[matchId] = token;
  localStorage.setItem("cricscore_tokens", JSON.stringify(tokens));
};

export const getScorerToken = (matchId: string): string | null => {
  return getScorerTokens()[matchId] || null;
};

export const formatDate = (ts: bigint): string => {
  const ms = Number(ts) / 1_000_000;
  return new Date(ms).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
};
