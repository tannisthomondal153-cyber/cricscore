export interface Some<T> {
  __kind__: "Some";
  value: T;
}
export interface None {
  __kind__: "None";
}
export type Option<T> = Some<T> | None;

export type WicketInfo = { dismissalType: string; fielder: Option<string> };

export type BallEventKind =
  | { __kind__: "run"; value: bigint }
  | { __kind__: "wide" }
  | { __kind__: "noBall" }
  | { __kind__: "bye"; value: bigint }
  | { __kind__: "legBye"; value: bigint }
  | { __kind__: "wicket"; value: WicketInfo };

export type BallEvent = {
  over: bigint;
  ball: bigint;
  batsmanName: string;
  bowlerName: string;
  kind: BallEventKind;
  runsScored: bigint;
  isLegal: boolean;
};

export type PlayerBat = {
  name: string;
  runs: bigint;
  balls: bigint;
  fours: bigint;
  sixes: bigint;
  isOut: boolean;
  dismissalInfo: string;
  didBat: boolean;
};

export type PlayerBowl = {
  name: string;
  legalBalls: bigint;
  runsConceded: bigint;
  wickets: bigint;
  wides: bigint;
  noBalls: bigint;
};

export type Extras = { wides: bigint; noBalls: bigint; byes: bigint; legByes: bigint };

export type Innings = {
  battingTeam: string;
  bowlingTeam: string;
  totalRuns: bigint;
  wickets: bigint;
  legalBalls: bigint;
  extras: Extras;
  batsmen: PlayerBat[];
  bowlers: PlayerBowl[];
  currentStriker: string;
  currentNonStriker: string;
  currentBowler: string;
  events: BallEvent[];
  isComplete: boolean;
  target: Option<bigint>;
  needNewBowler: boolean;
  needNewBatsman: boolean;
};

export type Match = {
  id: string;
  team1: string;
  team2: string;
  team1Players: string[];
  team2Players: string[];
  totalOvers: bigint;
  ballType: string;
  tossWinner: string;
  tossDecision: string;
  scorerToken: string;
  innings: Innings[];
  currentInnings: bigint;
  status: string;
  result: string;
  createdAt: bigint;
  aiSummary: string;
  maxOversPerBowler: bigint;
  lastManStand: boolean;
  wicketMode: boolean;
  customWickets: bigint;
};

export type MatchSummary = {
  id: string;
  team1: string;
  team2: string;
  status: string;
  result: string;
  score1: string;
  score2: string;
  createdAt: bigint;
};

export interface backendInterface {
  createMatch(
    team1: string, team2: string,
    team1Players: string[], team2Players: string[],
    totalOvers: bigint, ballType: string,
    tossWinner: string, tossDecision: string,
    maxOversPerBowler: bigint, lastManStand: boolean,
    wicketMode: boolean, customWickets: bigint
  ): Promise<{ matchId: string; scorerToken: string }>;

  getMatch(matchId: string): Promise<Option<Match>>;

  getAllMatches(): Promise<MatchSummary[]>;

  startInnings(
    matchId: string, scorerToken: string,
    striker: string, nonStriker: string, bowler: string
  ): Promise<{ ok: boolean; message: string }>;

  addBallEvent(
    matchId: string, scorerToken: string,
    kind: BallEventKind, batsmanName: string, bowlerName: string
  ): Promise<{ ok: boolean; message: string; match: Option<Match> }>;

  undoLastBall(
    matchId: string, scorerToken: string
  ): Promise<{ ok: boolean; message: string; match: Option<Match> }>;

  selectNewBowler(
    matchId: string, scorerToken: string, bowlerName: string
  ): Promise<{ ok: boolean; message: string }>;

  selectNewBatsman(
    matchId: string, scorerToken: string,
    batsmanName: string, position: string
  ): Promise<{ ok: boolean; message: string }>;

  endMatch(
    matchId: string, scorerToken: string
  ): Promise<{ ok: boolean; message: string }>;

  generateSummary(matchId: string): Promise<string>;
}
