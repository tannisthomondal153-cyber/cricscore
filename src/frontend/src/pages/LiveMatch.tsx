import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useNavigate, useParams } from "@tanstack/react-router";
import {
  ArrowRight,
  Check,
  Loader2,
  PlayCircle,
  Radio,
  RotateCcw,
  Share2,
  Sparkles,
} from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import type { BallEvent, BallEventKind, Innings, Match } from "../backend.d";
import { backend } from "../backendApi";
import {
  bowlerOvers,
  economy,
  formatDate,
  getScorerToken,
  strikeRate,
  unwrapOption,
} from "../utils/helpers";

function BallPill({ event }: { event: BallEvent }) {
  const kind = event.kind.__kind__;
  let label = "";
  let cls = "";
  if (kind === "wicket") {
    label = "W";
    cls = "bg-destructive text-destructive-foreground";
  } else if (kind === "wide") {
    label = "Wd";
    cls = "bg-warning/20 text-yellow-300 border border-yellow-500/30";
  } else if (kind === "noBall") {
    label = "NB";
    cls = "bg-warning/20 text-yellow-300 border border-yellow-500/30";
  } else if (kind === "bye" || kind === "legBye") {
    label = kind === "bye" ? "B" : "LB";
    cls = "bg-muted text-muted-foreground";
  } else {
    const runs = Number(event.runsScored);
    label = String(runs);
    if (runs === 4)
      cls = "bg-blue-500/20 text-blue-300 border border-blue-500/30";
    else if (runs === 6)
      cls = "bg-primary/20 text-primary border border-primary/30 font-bold";
    else if (runs === 0) cls = "bg-muted/50 text-muted-foreground";
    else cls = "bg-primary/10 text-primary";
  }
  return (
    <span
      className={`inline-flex items-center justify-center w-8 h-8 rounded-full text-xs font-bold ${cls}`}
    >
      {label}
    </span>
  );
}

function WicketModal({
  onConfirm,
  onCancel,
}: {
  onConfirm: (dismissalType: string, fielder: string) => void;
  onCancel: () => void;
}) {
  const [type, setType] = useState("bowled");
  const [fielder, setFielder] = useState("");
  const types = ["bowled", "caught", "lbw", "run out", "stumped", "hit wicket"];
  const needsFielder = ["caught", "run out", "stumped"];
  return (
    <div
      className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4"
      data-ocid="wicket.modal"
    >
      <motion.div
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        className="glass-card-dark rounded-2xl p-6 w-full max-w-sm"
      >
        <h3 className="font-display font-bold text-xl text-destructive mb-4">
          Wicket!
        </h3>
        <div className="grid grid-cols-2 gap-2 mb-4">
          {types.map((t) => (
            <button
              type="button"
              key={t}
              onClick={() => setType(t)}
              className={`px-3 py-2 rounded-xl text-sm font-medium border transition-colors capitalize ${
                type === t
                  ? "bg-destructive text-destructive-foreground border-destructive"
                  : "bg-muted text-muted-foreground border-white/10 hover:border-destructive/50"
              }`}
            >
              {t}
            </button>
          ))}
        </div>
        {needsFielder.includes(type) && (
          <input
            className="w-full bg-accent border border-white/10 rounded-xl px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary mb-4"
            placeholder="Fielder name (optional)"
            value={fielder}
            onChange={(e) => setFielder(e.target.value)}
          />
        )}
        <div className="flex gap-3">
          <Button
            type="button"
            variant="outline"
            className="flex-1 border-white/10"
            onClick={onCancel}
            data-ocid="wicket.cancel_button"
          >
            Cancel
          </Button>
          <Button
            type="button"
            className="flex-1 bg-destructive text-destructive-foreground hover:bg-destructive/90"
            onClick={() => onConfirm(type, fielder)}
            data-ocid="wicket.confirm_button"
          >
            Confirm
          </Button>
        </div>
      </motion.div>
    </div>
  );
}

function SelectPlayerModal({
  title,
  players,
  onSelect,
  onCancel,
}: {
  title: string;
  players: string[];
  onSelect: (name: string) => void;
  onCancel: () => void;
}) {
  return (
    <div
      className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4"
      data-ocid="select_player.modal"
    >
      <motion.div
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        className="glass-card-dark rounded-2xl p-6 w-full max-w-sm"
      >
        <h3 className="font-display font-bold text-xl text-foreground mb-4">
          {title}
        </h3>
        <div className="space-y-2 max-h-72 overflow-y-auto">
          {players.map((p) => (
            <button
              type="button"
              key={p}
              data-ocid="select_player.item.button"
              onClick={() => onSelect(p)}
              className="w-full text-left px-4 py-3 rounded-xl bg-muted text-foreground border border-white/10 hover:bg-primary/10 hover:border-primary/30 transition-colors font-medium"
            >
              {p}
            </button>
          ))}
        </div>
        <Button
          type="button"
          variant="outline"
          className="w-full mt-4 border-white/10"
          onClick={onCancel}
          data-ocid="select_player.cancel_button"
        >
          Cancel
        </Button>
      </motion.div>
    </div>
  );
}

function BattingTable({ innings }: { innings: Innings }) {
  const batted = innings.batsmen.filter((b) => b.didBat);
  return (
    <div data-ocid="scorecard.batting.table" className="overflow-x-auto">
      <Table>
        <TableHeader>
          <TableRow className="border-white/10">
            <TableHead className="text-muted-foreground w-[40%]">
              Batsman
            </TableHead>
            <TableHead className="text-muted-foreground text-right">
              R
            </TableHead>
            <TableHead className="text-muted-foreground text-right">
              B
            </TableHead>
            <TableHead className="text-muted-foreground text-right">
              4s
            </TableHead>
            <TableHead className="text-muted-foreground text-right">
              6s
            </TableHead>
            <TableHead className="text-muted-foreground text-right">
              SR
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {batted.map((b) => (
            <TableRow
              key={b.name}
              className="border-white/5 hover:bg-accent/30"
            >
              <TableCell className="font-medium">
                <div>{b.name}</div>
                {b.isOut ? (
                  <div className="text-xs text-muted-foreground">
                    {b.dismissalInfo || "out"}
                  </div>
                ) : (
                  <div className="text-xs text-primary">not out</div>
                )}
              </TableCell>
              <TableCell className="text-right font-bold score-text">
                {String(b.runs)}
              </TableCell>
              <TableCell className="text-right text-muted-foreground score-text">
                {String(b.balls)}
              </TableCell>
              <TableCell className="text-right text-muted-foreground score-text">
                {String(b.fours)}
              </TableCell>
              <TableCell className="text-right text-muted-foreground score-text">
                {String(b.sixes)}
              </TableCell>
              <TableCell className="text-right text-muted-foreground score-text">
                {strikeRate(b.runs, b.balls)}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
      <div className="flex gap-4 text-xs text-muted-foreground mt-2 px-2">
        <span>
          Extras:{" "}
          {Number(
            innings.extras.wides +
              innings.extras.noBalls +
              innings.extras.byes +
              innings.extras.legByes,
          )}
        </span>
        <span>W:{String(innings.extras.wides)}</span>
        <span>NB:{String(innings.extras.noBalls)}</span>
      </div>
    </div>
  );
}

function BowlingTable({
  innings,
  maxOversPerBowler,
}: { innings: Innings; maxOversPerBowler: bigint }) {
  const maxOv = Number(maxOversPerBowler);
  return (
    <div data-ocid="scorecard.bowling.table" className="overflow-x-auto">
      <Table>
        <TableHeader>
          <TableRow className="border-white/10">
            <TableHead className="text-muted-foreground w-[40%]">
              Bowler
            </TableHead>
            <TableHead className="text-muted-foreground text-right">
              O
            </TableHead>
            <TableHead className="text-muted-foreground text-right">
              R
            </TableHead>
            <TableHead className="text-muted-foreground text-right">
              W
            </TableHead>
            <TableHead className="text-muted-foreground text-right">
              Eco
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {innings.bowlers.map((b) => (
            <TableRow
              key={b.name}
              className="border-white/5 hover:bg-accent/30"
            >
              <TableCell className="font-medium">
                <div>{b.name}</div>
                {maxOv > 0 && (
                  <div className="text-xs text-muted-foreground">
                    {bowlerOvers(b.legalBalls)} ov ({maxOv} max)
                  </div>
                )}
              </TableCell>
              <TableCell className="text-right score-text">
                {bowlerOvers(b.legalBalls)}
              </TableCell>
              <TableCell className="text-right score-text">
                {String(b.runsConceded)}
              </TableCell>
              <TableCell className="text-right font-bold text-destructive score-text">
                {String(b.wickets)}
              </TableCell>
              <TableCell className="text-right text-muted-foreground score-text">
                {economy(b.runsConceded, b.legalBalls)}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}

// Deep-clone a match and apply an optimistic ball event so the UI updates instantly
function applyOptimisticUpdate(match: Match, eventKind: BallEventKind): Match {
  const inningsIdx = Number(match.currentInnings);
  const inn = match.innings[inningsIdx];
  if (!inn) return match;

  // Deep-clone innings
  const updatedInn: Innings = {
    ...inn,
    extras: { ...inn.extras },
    batsmen: inn.batsmen.map((b) => ({ ...b })),
    bowlers: inn.bowlers.map((b) => ({ ...b })),
    events: [...inn.events],
  };

  const kind = eventKind.__kind__;

  if (kind === "run") {
    const runs = (eventKind as { __kind__: "run"; value: bigint }).value;
    updatedInn.totalRuns = updatedInn.totalRuns + runs;
    updatedInn.legalBalls = updatedInn.legalBalls + 1n;
    const bat = updatedInn.batsmen.find((b) => b.name === inn.currentStriker);
    if (bat) {
      bat.runs = bat.runs + runs;
      bat.balls = bat.balls + 1n;
      if (runs === 4n) bat.fours = bat.fours + 1n;
      if (runs === 6n) bat.sixes = bat.sixes + 1n;
    }
    const bowl = updatedInn.bowlers.find((b) => b.name === inn.currentBowler);
    if (bowl) {
      bowl.legalBalls = bowl.legalBalls + 1n;
      bowl.runsConceded = bowl.runsConceded + runs;
    }
  } else if (kind === "wide") {
    updatedInn.totalRuns = updatedInn.totalRuns + 1n;
    updatedInn.extras.wides = updatedInn.extras.wides + 1n;
    const bowl = updatedInn.bowlers.find((b) => b.name === inn.currentBowler);
    if (bowl) {
      bowl.wides = bowl.wides + 1n;
      bowl.runsConceded = bowl.runsConceded + 1n;
    }
  } else if (kind === "noBall") {
    updatedInn.totalRuns = updatedInn.totalRuns + 1n;
    updatedInn.extras.noBalls = updatedInn.extras.noBalls + 1n;
    const bowl = updatedInn.bowlers.find((b) => b.name === inn.currentBowler);
    if (bowl) {
      bowl.noBalls = bowl.noBalls + 1n;
      bowl.runsConceded = bowl.runsConceded + 1n;
    }
  } else if (kind === "bye") {
    const runs = (eventKind as { __kind__: "bye"; value: bigint }).value;
    updatedInn.totalRuns = updatedInn.totalRuns + runs;
    updatedInn.legalBalls = updatedInn.legalBalls + 1n;
    updatedInn.extras.byes = updatedInn.extras.byes + runs;
    const bowl = updatedInn.bowlers.find((b) => b.name === inn.currentBowler);
    if (bowl) bowl.legalBalls = bowl.legalBalls + 1n;
  } else if (kind === "legBye") {
    const runs = (eventKind as { __kind__: "legBye"; value: bigint }).value;
    updatedInn.totalRuns = updatedInn.totalRuns + runs;
    updatedInn.legalBalls = updatedInn.legalBalls + 1n;
    updatedInn.extras.legByes = updatedInn.extras.legByes + runs;
    const bowl = updatedInn.bowlers.find((b) => b.name === inn.currentBowler);
    if (bowl) bowl.legalBalls = bowl.legalBalls + 1n;
  } else if (kind === "wicket") {
    updatedInn.wickets = updatedInn.wickets + 1n;
    updatedInn.legalBalls = updatedInn.legalBalls + 1n;
    const bat = updatedInn.batsmen.find((b) => b.name === inn.currentStriker);
    if (bat) {
      bat.isOut = true;
      bat.balls = bat.balls + 1n;
    }
    const bowl = updatedInn.bowlers.find((b) => b.name === inn.currentBowler);
    if (bowl) {
      bowl.legalBalls = bowl.legalBalls + 1n;
      bowl.wickets = bowl.wickets + 1n;
    }
  }

  const updatedInnings = [...match.innings];
  updatedInnings[inningsIdx] = updatedInn;
  return { ...match, innings: updatedInnings };
}

export default function LiveMatch() {
  const { id } = useParams({ strict: false }) as { id: string };
  const navigate = useNavigate();
  const [match, setMatch] = useState<Match | null>(null);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [copied, setCopied] = useState(false);
  const [summaryLoading, setSummaryLoading] = useState(false);
  const [wicketModal, setWicketModal] = useState(false);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const inFlightRef = useRef(false);

  const scorerToken = id ? getScorerToken(id) : null;
  const isScorer = !!scorerToken;

  const fetchMatch = useCallback(async () => {
    if (!id) return;
    try {
      const opt = await backend.getMatch(id);
      const m = unwrapOption(opt);
      if (m) setMatch(m);
    } catch {}
  }, [id]);

  useEffect(() => {
    if (!id) return;
    setLoading(true);
    fetchMatch().finally(() => setLoading(false));
  }, [id, fetchMatch]);

  const matchStatus = match?.status;

  useEffect(() => {
    if (!matchStatus || matchStatus === "complete") {
      if (intervalRef.current) clearInterval(intervalRef.current);
      return;
    }
    intervalRef.current = setInterval(fetchMatch, 2000);
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [matchStatus, fetchMatch]);

  const currentInnings: Innings | null =
    match && match.innings.length > Number(match.currentInnings)
      ? match.innings[Number(match.currentInnings)]
      : null;

  const handleBallEvent = async (
    kind: "run" | "wide" | "noBall" | "bye" | "legBye",
    value?: bigint,
  ) => {
    if (!match || !scorerToken || !currentInnings) return;
    if (inFlightRef.current) return; // prevent double-tap during in-flight call
    let eventKind: BallEventKind;
    if (kind === "run") eventKind = { __kind__: "run", value: value ?? 0n };
    else if (kind === "bye")
      eventKind = { __kind__: "bye", value: value ?? 0n };
    else if (kind === "legBye")
      eventKind = { __kind__: "legBye", value: value ?? 0n };
    else eventKind = { __kind__: kind };

    // Optimistic update: apply locally before the backend roundtrip
    const prevMatch = match;
    setMatch(applyOptimisticUpdate(match, eventKind));
    setActionLoading(true);
    inFlightRef.current = true;
    try {
      const res = await backend.addBallEvent(
        match.id,
        scorerToken,
        eventKind,
        currentInnings.currentStriker,
        currentInnings.currentBowler,
      );
      if (res.ok) {
        const updated = unwrapOption(res.match);
        if (updated) setMatch(updated);
      } else {
        setMatch(prevMatch); // rollback
        toast.error(res.message || "Error");
      }
    } catch {
      setMatch(prevMatch); // rollback
      toast.error("Failed to record ball");
    } finally {
      setActionLoading(false);
      inFlightRef.current = false;
    }
  };

  const handleWicket = async (dismissalType: string, fielder: string) => {
    if (!match || !scorerToken || !currentInnings) return;
    if (inFlightRef.current) return;
    const fielderOpt = fielder.trim()
      ? { __kind__: "Some" as const, value: fielder.trim() }
      : { __kind__: "None" as const };
    const eventKind: BallEventKind = {
      __kind__: "wicket",
      value: { dismissalType, fielder: fielderOpt },
    };
    setWicketModal(false);

    // Optimistic update
    const prevMatch = match;
    setMatch(applyOptimisticUpdate(match, eventKind));
    setActionLoading(true);
    inFlightRef.current = true;
    try {
      const res = await backend.addBallEvent(
        match.id,
        scorerToken,
        eventKind,
        currentInnings.currentStriker,
        currentInnings.currentBowler,
      );
      if (res.ok) {
        const updated = unwrapOption(res.match);
        if (updated) setMatch(updated);
      } else {
        setMatch(prevMatch); // rollback
        toast.error(res.message || "Error");
      }
    } catch {
      setMatch(prevMatch); // rollback
      toast.error("Failed to record wicket");
    } finally {
      setActionLoading(false);
      inFlightRef.current = false;
    }
  };

  const handleUndo = async () => {
    if (!match || !scorerToken) return;
    setActionLoading(true);
    try {
      const res = await backend.undoLastBall(match.id, scorerToken);
      if (res.ok) {
        const updated = unwrapOption(res.match);
        if (updated) setMatch(updated);
        toast.success("Last ball undone");
      } else toast.error(res.message || "Cannot undo");
    } catch {
      toast.error("Failed to undo");
    } finally {
      setActionLoading(false);
    }
  };

  const handleSelectBowler = async (name: string) => {
    if (!match || !scorerToken) return;
    try {
      const res = await backend.selectNewBowler(match.id, scorerToken, name);
      if (res.ok) await fetchMatch();
      else toast.error(res.message);
    } catch {
      toast.error("Failed to select bowler");
    }
  };

  const handleSelectBatsman = async (name: string) => {
    if (!match || !scorerToken) return;
    try {
      const res = await backend.selectNewBatsman(
        match.id,
        scorerToken,
        name,
        "striker",
      );
      if (res.ok) await fetchMatch();
      else toast.error(res.message);
    } catch {
      toast.error("Failed to select batsman");
    }
  };

  const handleGenerateSummary = async () => {
    if (!match) return;
    setSummaryLoading(true);
    try {
      const summary = await backend.generateSummary(match.id);
      setMatch((prev) => (prev ? { ...prev, aiSummary: summary } : prev));
      toast.success("Summary generated!");
    } catch {
      toast.error("Failed to generate summary");
    } finally {
      setSummaryLoading(false);
    }
  };

  const handleCopyLink = () => {
    const url = `${window.location.origin}/#/match/${match?.id}`;
    navigator.clipboard.writeText(url);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
    toast.success("Link copied!");
  };

  const handleEndMatch = async () => {
    if (!match || !scorerToken) return;
    if (!window.confirm("End this match?")) return;
    try {
      const res = await backend.endMatch(match.id, scorerToken);
      if (res.ok) await fetchMatch();
      else toast.error(res.message);
    } catch {
      toast.error("Failed to end match");
    }
  };

  if (loading) {
    return (
      <div
        data-ocid="live_match.loading_state"
        className="flex items-center justify-center py-24"
      >
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!match) {
    return (
      <div
        data-ocid="live_match.error_state"
        className="max-w-xl mx-auto px-4 py-16 text-center"
      >
        <p className="text-muted-foreground">Match not found</p>
        <Button
          type="button"
          onClick={() => navigate({ to: "/" })}
          className="mt-4 bg-primary text-primary-foreground"
        >
          Back Home
        </Button>
      </div>
    );
  }

  const last6 = currentInnings?.events.slice(-6) ?? [];
  const battingPlayers =
    currentInnings?.battingTeam === match.team1
      ? match.team1Players
      : match.team2Players;
  const outBatsmen =
    currentInnings?.batsmen.filter((b) => b.isOut).map((b) => b.name) ?? [];
  const currentBatsmen = [
    currentInnings?.currentStriker,
    currentInnings?.currentNonStriker,
  ].filter(Boolean) as string[];
  const availableBatsmen = battingPlayers.filter(
    (p) => !outBatsmen.includes(p) && !currentBatsmen.includes(p),
  );
  const bowlingPlayers =
    currentInnings?.bowlingTeam === match.team1
      ? match.team1Players
      : match.team2Players;
  const lastBowler = currentInnings?.events.length
    ? currentInnings.events[currentInnings.events.length - 1]?.bowlerName
    : "";
  const availableBowlers = bowlingPlayers.filter((p) => p !== lastBowler);

  const wicketModeOn = match.wicketMode !== false;
  const maxOvPerBowler = Number(match.maxOversPerBowler ?? 0);

  return (
    <div className="max-w-2xl mx-auto px-4 py-6 space-y-4">
      <AnimatePresence>
        {wicketModeOn && wicketModal && (
          <WicketModal
            onConfirm={handleWicket}
            onCancel={() => setWicketModal(false)}
          />
        )}
        {isScorer && currentInnings?.needNewBatsman && (
          <SelectPlayerModal
            title="New Batsman"
            players={availableBatsmen}
            onSelect={handleSelectBatsman}
            onCancel={() => {}}
          />
        )}
        {isScorer &&
          currentInnings?.needNewBowler &&
          !currentInnings?.needNewBatsman && (
            <SelectPlayerModal
              title="Select Bowler"
              players={availableBowlers}
              onSelect={handleSelectBowler}
              onCancel={() => {}}
            />
          )}
      </AnimatePresence>

      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          {(match.status === "live" || match.status === "innings_break") && (
            <Badge className="bg-destructive/20 text-red-400 border-red-500/30 gap-1 animate-pulse text-xs">
              <Radio className="w-3 h-3" /> LIVE
            </Badge>
          )}
          {!isScorer && (
            <Badge className="bg-muted text-muted-foreground border-muted text-xs">
              Viewing live
            </Badge>
          )}
        </div>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          data-ocid="live_match.share.button"
          onClick={handleCopyLink}
          className="text-muted-foreground hover:text-foreground gap-1.5 text-xs"
        >
          {copied ? (
            <Check className="w-3.5 h-3.5" />
          ) : (
            <Share2 className="w-3.5 h-3.5" />
          )}
          {copied ? "Copied!" : "Share Link"}
        </Button>
      </div>

      <div className="glass-card-dark rounded-2xl p-5">
        <div className="text-center mb-4">
          <h2 className="font-display font-bold text-lg text-foreground">
            {match.team1}{" "}
            <span className="text-muted-foreground text-base font-normal">
              vs
            </span>{" "}
            {match.team2}
          </h2>
        </div>

        {currentInnings && (
          <>
            {match.innings.length === 2 &&
              (() => {
                const target = unwrapOption(currentInnings.target);
                const inn1 = match.innings[0];
                return target ? (
                  <div className="text-center mb-3 py-2 bg-primary/10 rounded-xl border border-primary/20">
                    <span className="text-primary font-semibold text-sm">
                      Target: {String(target)} | {inn1.battingTeam}:{" "}
                      {String(inn1.totalRuns)}/{String(inn1.wickets)}
                    </span>
                  </div>
                ) : null;
              })()}

            <div className="text-center mb-5">
              <div className="font-display font-black text-5xl score-text text-foreground">
                {String(currentInnings.totalRuns)}
                {wicketModeOn && (
                  <span className="text-muted-foreground">
                    /{String(currentInnings.wickets)}
                  </span>
                )}
              </div>
              <div className="text-muted-foreground text-sm mt-1">
                {bowlerOvers(currentInnings.legalBalls)} ov |{" "}
                {currentInnings.battingTeam}
              </div>
            </div>

            <div className="mb-4 space-y-1.5">
              {[currentInnings.currentStriker, currentInnings.currentNonStriker]
                .filter(Boolean)
                .map((name) => {
                  const bat = currentInnings.batsmen.find(
                    (b) => b.name === name,
                  );
                  const isStriker = name === currentInnings.currentStriker;
                  return (
                    <div
                      key={name}
                      className="flex items-center justify-between py-2 px-3 rounded-xl bg-accent/50"
                    >
                      <div className="flex items-center gap-2">
                        <span className="font-medium text-sm text-foreground">
                          {name}
                        </span>
                        {isStriker && (
                          <span className="text-primary text-xs font-bold">
                            *
                          </span>
                        )}
                      </div>
                      {bat && (
                        <span className="text-sm score-text">
                          <span className="text-foreground font-bold">
                            {String(bat.runs)}
                          </span>
                          <span className="text-muted-foreground">
                            ({String(bat.balls)})
                          </span>
                        </span>
                      )}
                    </div>
                  );
                })}
            </div>

            {currentInnings.currentBowler &&
              (() => {
                const bowl = currentInnings.bowlers.find(
                  (b) => b.name === currentInnings.currentBowler,
                );
                return (
                  <div className="flex items-center justify-between py-2 px-3 rounded-xl bg-accent/30 mb-4">
                    <span className="text-sm text-muted-foreground">
                      🎳 {currentInnings.currentBowler}
                    </span>
                    {bowl && (
                      <span className="text-sm score-text text-muted-foreground">
                        {bowlerOvers(bowl.legalBalls)}-
                        {String(bowl.runsConceded)}-{String(bowl.wickets)}
                        {maxOvPerBowler > 0 && (
                          <span className="ml-1.5 text-xs text-muted-foreground/70">
                            ({maxOvPerBowler} max)
                          </span>
                        )}
                      </span>
                    )}
                  </div>
                );
              })()}

            {last6.length > 0 && (
              <div className="flex items-center gap-2">
                <span className="text-xs text-muted-foreground">Last 6:</span>
                <div className="flex gap-1.5">
                  {last6.map((e, i) => (
                    // biome-ignore lint/suspicious/noArrayIndexKey: ball events have no stable id
                    <BallPill key={i} event={e} />
                  ))}
                </div>
              </div>
            )}
          </>
        )}

        {match.status === "innings_break" && (
          <div className="text-center py-4">
            <p className="text-primary font-semibold mb-1">Innings Break</p>
            {match.innings[0] && (
              <p className="text-sm text-muted-foreground mb-4">
                {match.innings[0].battingTeam}:{" "}
                {String(match.innings[0].totalRuns)}/
                {String(match.innings[0].wickets)}
              </p>
            )}
            {isScorer && (
              <Button
                type="button"
                data-ocid="live_match.start_2nd_innings.button"
                onClick={() =>
                  navigate({
                    to: "/match/$id/innings-setup",
                    params: { id: match.id },
                  })
                }
                className="bg-primary text-primary-foreground hover:bg-primary/90 gap-2"
              >
                <PlayCircle className="w-4 h-4" /> Start 2nd Innings
              </Button>
            )}
          </div>
        )}

        {match.status === "complete" && (
          <div className="text-center py-4">
            <div className="text-2xl mb-2">🏆</div>
            <p className="font-display font-bold text-xl text-primary mb-1">
              {match.result}
            </p>
            <p className="text-sm text-muted-foreground mb-4">
              {formatDate(match.createdAt)}
            </p>
            {!match.aiSummary && (
              <Button
                type="button"
                data-ocid="live_match.generate_summary.button"
                onClick={handleGenerateSummary}
                disabled={summaryLoading}
                className="bg-primary text-primary-foreground hover:bg-primary/90 gap-2"
              >
                {summaryLoading ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Sparkles className="w-4 h-4" />
                )}
                {summaryLoading ? "Generating..." : "Generate AI Summary"}
              </Button>
            )}
            {match.aiSummary && (
              <div
                data-ocid="live_match.summary.panel"
                className="mt-4 p-4 bg-primary/5 border border-primary/20 rounded-xl text-left"
              >
                <div className="flex items-center gap-2 mb-2">
                  <Sparkles className="w-4 h-4 text-primary" />
                  <span className="text-primary font-semibold text-sm">
                    AI Match Summary
                  </span>
                </div>
                <p className="text-sm text-foreground leading-relaxed">
                  {match.aiSummary}
                </p>
              </div>
            )}
          </div>
        )}
      </div>

      {isScorer &&
        match.status === "live" &&
        currentInnings &&
        !currentInnings.needNewBatsman &&
        !currentInnings.needNewBowler && (
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            className="glass-card rounded-2xl p-5 space-y-3"
          >
            <div className="grid grid-cols-6 gap-2">
              {[0, 1, 2, 3, 4, 6].map((run) => (
                <button
                  type="button"
                  key={run}
                  data-ocid={`scoring.run_${run}.button`}
                  disabled={actionLoading}
                  onClick={() => handleBallEvent("run", BigInt(run))}
                  className="aspect-square rounded-xl bg-primary text-primary-foreground font-display font-black text-xl hover:bg-primary/90 active:scale-95 transition-all disabled:opacity-50"
                >
                  {run}
                </button>
              ))}
            </div>
            {wicketModeOn && (
              <button
                type="button"
                data-ocid="scoring.wicket.button"
                disabled={actionLoading}
                onClick={() => setWicketModal(true)}
                className="w-full py-3.5 rounded-xl bg-destructive text-destructive-foreground font-display font-black text-lg hover:bg-destructive/90 active:scale-95 transition-all disabled:opacity-50"
              >
                W WICKET
              </button>
            )}
            <div className="grid grid-cols-4 gap-2">
              {[
                { label: "Wd", handler: () => handleBallEvent("wide") },
                { label: "NB", handler: () => handleBallEvent("noBall") },
                { label: "Bye", handler: () => handleBallEvent("bye", 1n) },
                { label: "LB", handler: () => handleBallEvent("legBye", 1n) },
              ].map(({ label, handler }) => (
                <button
                  type="button"
                  key={label}
                  data-ocid={`scoring.extra_${label.toLowerCase()}.button`}
                  disabled={actionLoading}
                  onClick={handler}
                  className="py-3 rounded-xl bg-warning/10 text-yellow-300 border border-yellow-500/20 font-bold text-sm hover:bg-warning/20 active:scale-95 transition-all disabled:opacity-50"
                >
                  {label}
                </button>
              ))}
            </div>
            <div className="flex justify-end">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                data-ocid="scoring.undo.button"
                disabled={actionLoading}
                onClick={handleUndo}
                className="text-muted-foreground hover:text-foreground gap-1.5 text-xs"
              >
                {actionLoading ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <RotateCcw className="w-3.5 h-3.5" />
                )}{" "}
                Undo
              </Button>
            </div>
          </motion.div>
        )}

      {isScorer && match.status === "live" && (
        <div className="flex justify-center">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            data-ocid="live_match.end_match.button"
            onClick={handleEndMatch}
            className="text-muted-foreground hover:text-destructive text-xs gap-1"
          >
            <ArrowRight className="w-3.5 h-3.5" /> End Match
          </Button>
        </div>
      )}

      {currentInnings && (
        <div className="glass-card rounded-2xl p-4">
          <Tabs defaultValue="batting">
            <TabsList className="bg-muted/50 w-full mb-4">
              <TabsTrigger
                value="batting"
                data-ocid="scorecard.batting.tab"
                className="flex-1 data-[state=active]:bg-primary data-[state=active]:text-primary-foreground"
              >
                Batting
              </TabsTrigger>
              <TabsTrigger
                value="bowling"
                data-ocid="scorecard.bowling.tab"
                className="flex-1 data-[state=active]:bg-primary data-[state=active]:text-primary-foreground"
              >
                Bowling
              </TabsTrigger>
              {match.innings.length > 1 && (
                <TabsTrigger
                  value="innings1"
                  data-ocid="scorecard.innings1.tab"
                  className="flex-1 data-[state=active]:bg-primary data-[state=active]:text-primary-foreground"
                >
                  1st Inn
                </TabsTrigger>
              )}
            </TabsList>
            <TabsContent value="batting">
              <BattingTable innings={currentInnings} />
            </TabsContent>
            <TabsContent value="bowling">
              <BowlingTable
                innings={currentInnings}
                maxOversPerBowler={match.maxOversPerBowler ?? 0n}
              />
            </TabsContent>
            {match.innings.length > 1 && (
              <TabsContent value="innings1">
                <BattingTable innings={match.innings[0]} />
                <div className="mt-4">
                  <BowlingTable
                    innings={match.innings[0]}
                    maxOversPerBowler={match.maxOversPerBowler ?? 0n}
                  />
                </div>
              </TabsContent>
            )}
          </Tabs>
        </div>
      )}
    </div>
  );
}
