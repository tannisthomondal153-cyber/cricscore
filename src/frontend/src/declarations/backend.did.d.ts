/* eslint-disable */
// @ts-nocheck
import type { ActorMethod } from '@icp-sdk/core/agent';
import type { IDL } from '@icp-sdk/core/candid';

export type WicketInfo = { dismissalType: string; fielder: [] | [string] };
export type BallEventKind =
  | { run: bigint }
  | { wide: null }
  | { noBall: null }
  | { bye: bigint }
  | { legBye: bigint }
  | { wicket: WicketInfo };
export type BallEvent = {
  over: bigint; ball: bigint; batsmanName: string; bowlerName: string;
  kind: BallEventKind; runsScored: bigint; isLegal: boolean;
};
export type PlayerBat = {
  name: string; runs: bigint; balls: bigint; fours: bigint; sixes: bigint;
  isOut: boolean; dismissalInfo: string; didBat: boolean;
};
export type PlayerBowl = {
  name: string; legalBalls: bigint; runsConceded: bigint;
  wickets: bigint; wides: bigint; noBalls: bigint;
};
export type Extras = { wides: bigint; noBalls: bigint; byes: bigint; legByes: bigint };
export type Innings = {
  battingTeam: string; bowlingTeam: string; totalRuns: bigint;
  wickets: bigint; legalBalls: bigint; extras: Extras;
  batsmen: PlayerBat[]; bowlers: PlayerBowl[];
  currentStriker: string; currentNonStriker: string; currentBowler: string;
  events: BallEvent[]; isComplete: boolean; target: [] | [bigint];
  needNewBowler: boolean; needNewBatsman: boolean;
};
export type Match = {
  id: string; team1: string; team2: string;
  team1Players: string[]; team2Players: string[];
  totalOvers: bigint; ballType: string;
  tossWinner: string; tossDecision: string; scorerToken: string;
  innings: Innings[]; currentInnings: bigint;
  status: string; result: string; createdAt: bigint; aiSummary: string;
  maxOversPerBowler: bigint; lastManStand: boolean;
  wicketMode: boolean; customWickets: bigint;
};
export type MatchSummary = {
  id: string; team1: string; team2: string;
  status: string; result: string; score1: string; score2: string; createdAt: bigint;
};
export interface _SERVICE {
  createMatch: ActorMethod<[string, string, string[], string[], bigint, string, string, string, bigint, boolean, boolean, bigint], { matchId: string; scorerToken: string }>;
  getMatch: ActorMethod<[string], [] | [Match]>;
  getAllMatches: ActorMethod<[], MatchSummary[]>;
  startInnings: ActorMethod<[string, string, string, string, string], { ok: boolean; message: string }>;
  addBallEvent: ActorMethod<[string, string, BallEventKind, string, string], { ok: boolean; message: string; match: [] | [Match] }>;
  undoLastBall: ActorMethod<[string, string], { ok: boolean; message: string; match: [] | [Match] }>;
  selectNewBowler: ActorMethod<[string, string, string], { ok: boolean; message: string }>;
  selectNewBatsman: ActorMethod<[string, string, string, string], { ok: boolean; message: string }>;
  endMatch: ActorMethod<[string, string], { ok: boolean; message: string }>;
  generateSummary: ActorMethod<[string], string>;
}
export declare const idlService: IDL.ServiceClass;
export declare const idlInitArgs: IDL.Type[];
export declare const idlFactory: IDL.InterfaceFactory;
export declare const init: (args: { IDL: typeof IDL }) => IDL.Type[];
