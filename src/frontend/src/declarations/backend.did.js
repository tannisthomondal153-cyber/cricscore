/* eslint-disable */
// @ts-nocheck
import { IDL } from '@icp-sdk/core/candid';

const WicketInfo = IDL.Record({
  dismissalType: IDL.Text,
  fielder: IDL.Opt(IDL.Text),
});

const BallEventKind = IDL.Variant({
  run: IDL.Nat,
  wide: IDL.Null,
  noBall: IDL.Null,
  bye: IDL.Nat,
  legBye: IDL.Nat,
  wicket: WicketInfo,
});

const BallEvent = IDL.Record({
  over: IDL.Nat,
  ball: IDL.Nat,
  batsmanName: IDL.Text,
  bowlerName: IDL.Text,
  kind: BallEventKind,
  runsScored: IDL.Nat,
  isLegal: IDL.Bool,
});

const PlayerBat = IDL.Record({
  name: IDL.Text,
  runs: IDL.Nat,
  balls: IDL.Nat,
  fours: IDL.Nat,
  sixes: IDL.Nat,
  isOut: IDL.Bool,
  dismissalInfo: IDL.Text,
  didBat: IDL.Bool,
});

const PlayerBowl = IDL.Record({
  name: IDL.Text,
  legalBalls: IDL.Nat,
  runsConceded: IDL.Nat,
  wickets: IDL.Nat,
  wides: IDL.Nat,
  noBalls: IDL.Nat,
});

const Extras = IDL.Record({
  wides: IDL.Nat,
  noBalls: IDL.Nat,
  byes: IDL.Nat,
  legByes: IDL.Nat,
});

const Innings = IDL.Record({
  battingTeam: IDL.Text,
  bowlingTeam: IDL.Text,
  totalRuns: IDL.Nat,
  wickets: IDL.Nat,
  legalBalls: IDL.Nat,
  extras: Extras,
  batsmen: IDL.Vec(PlayerBat),
  bowlers: IDL.Vec(PlayerBowl),
  currentStriker: IDL.Text,
  currentNonStriker: IDL.Text,
  currentBowler: IDL.Text,
  events: IDL.Vec(BallEvent),
  isComplete: IDL.Bool,
  target: IDL.Opt(IDL.Nat),
  needNewBowler: IDL.Bool,
  needNewBatsman: IDL.Bool,
});

const Match = IDL.Record({
  id: IDL.Text,
  team1: IDL.Text,
  team2: IDL.Text,
  team1Players: IDL.Vec(IDL.Text),
  team2Players: IDL.Vec(IDL.Text),
  totalOvers: IDL.Nat,
  ballType: IDL.Text,
  tossWinner: IDL.Text,
  tossDecision: IDL.Text,
  scorerToken: IDL.Text,
  innings: IDL.Vec(Innings),
  currentInnings: IDL.Nat,
  status: IDL.Text,
  result: IDL.Text,
  createdAt: IDL.Int,
  aiSummary: IDL.Text,
  maxOversPerBowler: IDL.Nat,
  lastManStand: IDL.Bool,
  wicketMode: IDL.Bool,
  customWickets: IDL.Nat,
});

const MatchSummary = IDL.Record({
  id: IDL.Text,
  team1: IDL.Text,
  team2: IDL.Text,
  status: IDL.Text,
  result: IDL.Text,
  score1: IDL.Text,
  score2: IDL.Text,
  createdAt: IDL.Int,
});

const OkMsg = IDL.Record({ ok: IDL.Bool, message: IDL.Text });
const OkMsgMatch = IDL.Record({ ok: IDL.Bool, message: IDL.Text, match: IDL.Opt(Match) });
const CreateMatchResult = IDL.Record({ matchId: IDL.Text, scorerToken: IDL.Text });

const serviceDefinition = {
  createMatch: IDL.Func(
    [IDL.Text, IDL.Text, IDL.Vec(IDL.Text), IDL.Vec(IDL.Text), IDL.Nat, IDL.Text, IDL.Text, IDL.Text, IDL.Nat, IDL.Bool, IDL.Bool, IDL.Nat],
    [CreateMatchResult],
    []
  ),
  getMatch: IDL.Func([IDL.Text], [IDL.Opt(Match)], ['query']),
  getAllMatches: IDL.Func([], [IDL.Vec(MatchSummary)], ['query']),
  startInnings: IDL.Func([IDL.Text, IDL.Text, IDL.Text, IDL.Text, IDL.Text], [OkMsg], []),
  addBallEvent: IDL.Func([IDL.Text, IDL.Text, BallEventKind, IDL.Text, IDL.Text], [OkMsgMatch], []),
  undoLastBall: IDL.Func([IDL.Text, IDL.Text], [OkMsgMatch], []),
  selectNewBowler: IDL.Func([IDL.Text, IDL.Text, IDL.Text], [OkMsg], []),
  selectNewBatsman: IDL.Func([IDL.Text, IDL.Text, IDL.Text, IDL.Text], [OkMsg], []),
  endMatch: IDL.Func([IDL.Text, IDL.Text], [OkMsg], []),
  generateSummary: IDL.Func([IDL.Text], [IDL.Text], []),
};

export const idlService = IDL.Service(serviceDefinition);
export const idlInitArgs = [];
export const idlFactory = ({ IDL }) => {
  const WicketInfo = IDL.Record({
    dismissalType: IDL.Text,
    fielder: IDL.Opt(IDL.Text),
  });
  const BallEventKind = IDL.Variant({
    run: IDL.Nat,
    wide: IDL.Null,
    noBall: IDL.Null,
    bye: IDL.Nat,
    legBye: IDL.Nat,
    wicket: WicketInfo,
  });
  const BallEvent = IDL.Record({
    over: IDL.Nat,
    ball: IDL.Nat,
    batsmanName: IDL.Text,
    bowlerName: IDL.Text,
    kind: BallEventKind,
    runsScored: IDL.Nat,
    isLegal: IDL.Bool,
  });
  const PlayerBat = IDL.Record({
    name: IDL.Text,
    runs: IDL.Nat,
    balls: IDL.Nat,
    fours: IDL.Nat,
    sixes: IDL.Nat,
    isOut: IDL.Bool,
    dismissalInfo: IDL.Text,
    didBat: IDL.Bool,
  });
  const PlayerBowl = IDL.Record({
    name: IDL.Text,
    legalBalls: IDL.Nat,
    runsConceded: IDL.Nat,
    wickets: IDL.Nat,
    wides: IDL.Nat,
    noBalls: IDL.Nat,
  });
  const Extras = IDL.Record({
    wides: IDL.Nat,
    noBalls: IDL.Nat,
    byes: IDL.Nat,
    legByes: IDL.Nat,
  });
  const Innings = IDL.Record({
    battingTeam: IDL.Text,
    bowlingTeam: IDL.Text,
    totalRuns: IDL.Nat,
    wickets: IDL.Nat,
    legalBalls: IDL.Nat,
    extras: Extras,
    batsmen: IDL.Vec(PlayerBat),
    bowlers: IDL.Vec(PlayerBowl),
    currentStriker: IDL.Text,
    currentNonStriker: IDL.Text,
    currentBowler: IDL.Text,
    events: IDL.Vec(BallEvent),
    isComplete: IDL.Bool,
    target: IDL.Opt(IDL.Nat),
    needNewBowler: IDL.Bool,
    needNewBatsman: IDL.Bool,
  });
  const Match = IDL.Record({
    id: IDL.Text,
    team1: IDL.Text,
    team2: IDL.Text,
    team1Players: IDL.Vec(IDL.Text),
    team2Players: IDL.Vec(IDL.Text),
    totalOvers: IDL.Nat,
    ballType: IDL.Text,
    tossWinner: IDL.Text,
    tossDecision: IDL.Text,
    scorerToken: IDL.Text,
    innings: IDL.Vec(Innings),
    currentInnings: IDL.Nat,
    status: IDL.Text,
    result: IDL.Text,
    createdAt: IDL.Int,
    aiSummary: IDL.Text,
    maxOversPerBowler: IDL.Nat,
    lastManStand: IDL.Bool,
    wicketMode: IDL.Bool,
    customWickets: IDL.Nat,
  });
  const MatchSummary = IDL.Record({
    id: IDL.Text,
    team1: IDL.Text,
    team2: IDL.Text,
    status: IDL.Text,
    result: IDL.Text,
    score1: IDL.Text,
    score2: IDL.Text,
    createdAt: IDL.Int,
  });
  const OkMsg = IDL.Record({ ok: IDL.Bool, message: IDL.Text });
  const OkMsgMatch = IDL.Record({ ok: IDL.Bool, message: IDL.Text, match: IDL.Opt(Match) });
  const CreateMatchResult = IDL.Record({ matchId: IDL.Text, scorerToken: IDL.Text });
  return IDL.Service({
    createMatch: IDL.Func(
      [IDL.Text, IDL.Text, IDL.Vec(IDL.Text), IDL.Vec(IDL.Text), IDL.Nat, IDL.Text, IDL.Text, IDL.Text, IDL.Nat, IDL.Bool, IDL.Bool, IDL.Nat],
      [CreateMatchResult],
      []
    ),
    getMatch: IDL.Func([IDL.Text], [IDL.Opt(Match)], ['query']),
    getAllMatches: IDL.Func([], [IDL.Vec(MatchSummary)], ['query']),
    startInnings: IDL.Func([IDL.Text, IDL.Text, IDL.Text, IDL.Text, IDL.Text], [OkMsg], []),
    addBallEvent: IDL.Func([IDL.Text, IDL.Text, BallEventKind, IDL.Text, IDL.Text], [OkMsgMatch], []),
    undoLastBall: IDL.Func([IDL.Text, IDL.Text], [OkMsgMatch], []),
    selectNewBowler: IDL.Func([IDL.Text, IDL.Text, IDL.Text], [OkMsg], []),
    selectNewBatsman: IDL.Func([IDL.Text, IDL.Text, IDL.Text, IDL.Text], [OkMsg], []),
    endMatch: IDL.Func([IDL.Text, IDL.Text], [OkMsg], []),
    generateSummary: IDL.Func([IDL.Text], [IDL.Text], []),
  });
};
export const init = ({ IDL }) => { return []; };
