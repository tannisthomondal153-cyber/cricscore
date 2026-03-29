/* eslint-disable */
// @ts-nocheck
// Manually maintained backend bindings for CricScore

import { Actor, HttpAgent } from "@icp-sdk/core/agent";
import { idlFactory } from "./declarations/backend.did";

export interface Some<T> { __kind__: "Some"; value: T; }
export interface None { __kind__: "None"; }
export type Option<T> = Some<T> | None;

function wrapCandidOpt<T>(candid: [] | [T]): Option<T> {
  return candid.length > 0 ? { __kind__: "Some", value: candid[0] } : { __kind__: "None" };
}

function unwrapBallKind(kind: any): any {
  if ('run' in kind) return { __kind__: 'run', value: kind.run };
  if ('wide' in kind) return { __kind__: 'wide' };
  if ('noBall' in kind) return { __kind__: 'noBall' };
  if ('bye' in kind) return { __kind__: 'bye', value: kind.bye };
  if ('legBye' in kind) return { __kind__: 'legBye', value: kind.legBye };
  if ('wicket' in kind) {
    const w = kind.wicket;
    return { __kind__: 'wicket', value: { dismissalType: w.dismissalType, fielder: wrapCandidOpt(w.fielder) } };
  }
  return kind;
}

function convertInnings(inn: any): any {
  return {
    ...inn,
    target: wrapCandidOpt(inn.target),
    events: inn.events.map((e: any) => ({ ...e, kind: unwrapBallKind(e.kind) })),
  };
}

function convertMatch(m: any): any {
  if (!m) return null;
  return {
    ...m,
    innings: m.innings.map(convertInnings),
  };
}

function encodeBallKind(kind: any): any {
  if (kind.__kind__ === 'run') return { run: kind.value };
  if (kind.__kind__ === 'wide') return { wide: null };
  if (kind.__kind__ === 'noBall') return { noBall: null };
  if (kind.__kind__ === 'bye') return { bye: kind.value };
  if (kind.__kind__ === 'legBye') return { legBye: kind.value };
  if (kind.__kind__ === 'wicket') {
    const v = kind.value;
    const fielder = v.fielder.__kind__ === 'Some' ? [v.fielder.value] : [];
    return { wicket: { dismissalType: v.dismissalType, fielder } };
  }
  return kind;
}

export interface backendInterface {
  createMatch(team1: string, team2: string, team1Players: string[], team2Players: string[], totalOvers: bigint, ballType: string, tossWinner: string, tossDecision: string, maxOversPerBowler: bigint, lastManStand: boolean, wicketMode: boolean, customWickets: bigint): Promise<{ matchId: string; scorerToken: string }>;
  getMatch(matchId: string): Promise<Option<any>>;
  getAllMatches(): Promise<any[]>;
  startInnings(matchId: string, scorerToken: string, striker: string, nonStriker: string, bowler: string): Promise<{ ok: boolean; message: string }>;
  addBallEvent(matchId: string, scorerToken: string, kind: any, batsmanName: string, bowlerName: string): Promise<{ ok: boolean; message: string; match: Option<any> }>;
  undoLastBall(matchId: string, scorerToken: string): Promise<{ ok: boolean; message: string; match: Option<any> }>;
  selectNewBowler(matchId: string, scorerToken: string, bowlerName: string): Promise<{ ok: boolean; message: string }>;
  selectNewBatsman(matchId: string, scorerToken: string, batsmanName: string, position: string): Promise<{ ok: boolean; message: string }>;
  endMatch(matchId: string, scorerToken: string): Promise<{ ok: boolean; message: string }>;
  generateSummary(matchId: string): Promise<string>;
}

export interface CreateActorOptions {
  agent?: any;
  agentOptions?: any;
  actorOptions?: any;
  processError?: (error: unknown) => never;
}

export class Backend implements backendInterface {
  private actor: any;
  constructor(actor: any) {
    this.actor = actor;
  }

  async createMatch(team1: string, team2: string, team1Players: string[], team2Players: string[], totalOvers: bigint, ballType: string, tossWinner: string, tossDecision: string, maxOversPerBowler: bigint, lastManStand: boolean, wicketMode: boolean, customWickets: bigint) {
    return this.actor.createMatch(team1, team2, team1Players, team2Players, totalOvers, ballType, tossWinner, tossDecision, maxOversPerBowler, lastManStand, wicketMode, customWickets);
  }

  async getMatch(matchId: string): Promise<Option<any>> {
    const res = await this.actor.getMatch(matchId);
    const arr = Array.isArray(res) ? res : [res];
    return arr.length > 0 && arr[0] != null ? { __kind__: 'Some', value: convertMatch(arr[0]) } : { __kind__: 'None' };
  }

  async getAllMatches() {
    return this.actor.getAllMatches();
  }

  async startInnings(matchId: string, scorerToken: string, striker: string, nonStriker: string, bowler: string) {
    return this.actor.startInnings(matchId, scorerToken, striker, nonStriker, bowler);
  }

  async addBallEvent(matchId: string, scorerToken: string, kind: any, batsmanName: string, bowlerName: string) {
    const encodedKind = encodeBallKind(kind);
    const res = await this.actor.addBallEvent(matchId, scorerToken, encodedKind, batsmanName, bowlerName);
    const matchArr = Array.isArray(res.match) ? res.match : [res.match];
    const matchOpt = matchArr.length > 0 && matchArr[0] != null ? { __kind__: 'Some', value: convertMatch(matchArr[0]) } : { __kind__: 'None' };
    return { ...res, match: matchOpt };
  }

  async undoLastBall(matchId: string, scorerToken: string) {
    const res = await this.actor.undoLastBall(matchId, scorerToken);
    const matchArr = Array.isArray(res.match) ? res.match : [res.match];
    const matchOpt = matchArr.length > 0 && matchArr[0] != null ? { __kind__: 'Some', value: convertMatch(matchArr[0]) } : { __kind__: 'None' };
    return { ...res, match: matchOpt };
  }

  async selectNewBowler(matchId: string, scorerToken: string, bowlerName: string) {
    return this.actor.selectNewBowler(matchId, scorerToken, bowlerName);
  }

  async selectNewBatsman(matchId: string, scorerToken: string, batsmanName: string, position: string) {
    return this.actor.selectNewBatsman(matchId, scorerToken, batsmanName, position);
  }

  async endMatch(matchId: string, scorerToken: string) {
    return this.actor.endMatch(matchId, scorerToken);
  }

  async generateSummary(matchId: string) {
    return this.actor.generateSummary(matchId);
  }
}

export function createActor(canisterId: string, _uploadFile: any, _downloadFile: any, options: CreateActorOptions = {}): Backend {
  const agent = options.agent || HttpAgent.createSync({ ...options.agentOptions });
  const actor = Actor.createActor(idlFactory, { agent, canisterId, ...options.actorOptions });
  return new Backend(actor);
}

export class ExternalBlob {
  _blob?: Uint8Array<ArrayBuffer> | null;
  directURL: string;
  onProgress?: (percentage: number) => void = undefined;
  private constructor(directURL: string, blob: Uint8Array<ArrayBuffer> | null) {
    if (blob) { this._blob = blob; }
    this.directURL = directURL;
  }
  static fromURL(url: string): ExternalBlob {
    return new ExternalBlob(url, null);
  }
  static fromBytes(blob: Uint8Array<ArrayBuffer>): ExternalBlob {
    const url = URL.createObjectURL(new Blob([new Uint8Array(blob)], { type: 'application/octet-stream' }));
    return new ExternalBlob(url, blob);
  }
  public async getBytes(): Promise<Uint8Array<ArrayBuffer>> {
    if (this._blob) { return this._blob; }
    const response = await fetch(this.directURL);
    const blob = await response.blob();
    this._blob = new Uint8Array(await blob.arrayBuffer());
    return this._blob;
  }
  public getDirectURL(): string { return this.directURL; }
  public withUploadProgress(onProgress: (percentage: number) => void): ExternalBlob {
    this.onProgress = onProgress;
    return this;
  }
}
