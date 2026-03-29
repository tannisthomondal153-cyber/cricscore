import { Button } from "@/components/ui/button";
import { useNavigate, useParams } from "@tanstack/react-router";
import { Loader2, PlayCircle, Swords } from "lucide-react";
import { motion } from "motion/react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import type { Match } from "../backend.d";
import { backend } from "../backendApi";
import { getScorerToken, unwrapOption } from "../utils/helpers";

export default function InningsSetup() {
  const { id } = useParams({ strict: false }) as { id: string };
  const navigate = useNavigate();
  const [match, setMatch] = useState<Match | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [striker, setStriker] = useState("");
  const [nonStriker, setNonStriker] = useState("");
  const [bowler, setBowler] = useState("");

  useEffect(() => {
    if (!id) return;
    backend
      .getMatch(id)
      .then((opt) => {
        const m = unwrapOption(opt);
        if (!m) {
          toast.error("Match not found");
          navigate({ to: "/" });
          return;
        }
        setMatch(m);
      })
      .finally(() => setLoading(false));
  }, [id, navigate]);

  if (loading) {
    return (
      <div
        data-ocid="innings_setup.loading_state"
        className="flex items-center justify-center py-24"
      >
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!match) return null;

  const scorerToken = getScorerToken(match.id);
  if (!scorerToken) {
    navigate({ to: "/match/$id", params: { id: match.id } });
    return null;
  }

  const inningsNum = Number(match.currentInnings);
  const { team1, team2, tossWinner, tossDecision } = match;
  const team1BatsFirst =
    (tossWinner === team1 && tossDecision === "bat") ||
    (tossWinner === team2 && tossDecision === "field");

  // For 2nd innings, derive teams from the actual recorded innings[0] data
  // to stay in sync with what the backend uses, not re-compute from toss logic.
  const battingTeam =
    inningsNum === 0
      ? team1BatsFirst
        ? team1
        : team2
      : (match.innings[0]?.bowlingTeam ?? (team1BatsFirst ? team2 : team1));

  const bowlingTeam =
    inningsNum === 0
      ? team1BatsFirst
        ? team2
        : team1
      : (match.innings[0]?.battingTeam ?? (team1BatsFirst ? team1 : team2));

  const battingPlayers =
    battingTeam === team1 ? match.team1Players : match.team2Players;
  const bowlingPlayers =
    bowlingTeam === team1 ? match.team1Players : match.team2Players;

  const handleStart = async () => {
    if (!striker || !nonStriker || !bowler) {
      toast.error("Select all players");
      return;
    }
    if (striker === nonStriker) {
      toast.error("Striker and non-striker must be different");
      return;
    }
    setSubmitting(true);
    try {
      const res = await backend.startInnings(
        match.id,
        scorerToken,
        striker,
        nonStriker,
        bowler,
      );
      if (res.ok) {
        toast.success("Innings started!");
        navigate({ to: "/match/$id", params: { id: match.id } });
      } else {
        toast.error(res.message || "Failed to start innings");
      }
    } catch {
      toast.error("Error starting innings");
    } finally {
      setSubmitting(false);
    }
  };

  const inningsLabel = inningsNum === 0 ? "1st Innings" : "2nd Innings";
  const isSecondInnings = inningsNum > 0;

  // Build rules summary
  const maxBowlerOvNum = Number(match.maxOversPerBowler);
  const customWicketsNum = Number(match.customWickets);

  return (
    <div className="max-w-xl mx-auto px-4 py-8">
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
      >
        <div className="mb-6 text-center">
          <div className="inline-flex items-center gap-2 bg-primary/10 border border-primary/20 rounded-full px-4 py-1.5 mb-3">
            <PlayCircle className="w-4 h-4 text-primary" />
            <span className="text-primary text-sm font-semibold">
              {inningsLabel} Setup
            </span>
          </div>
          <h1 className="font-display font-bold text-2xl text-foreground">
            {battingTeam} <span className="text-muted-foreground">vs</span>{" "}
            {bowlingTeam}
          </h1>
        </div>

        {/* 2nd Innings Banner */}
        {isSecondInnings && (
          <motion.div
            initial={{ opacity: 0, scale: 0.97 }}
            animate={{ opacity: 1, scale: 1 }}
            className="mb-5 rounded-2xl border border-primary/30 bg-primary/10 p-4 text-center"
            data-ocid="innings_setup.second_innings.panel"
          >
            <div className="flex items-center justify-center gap-2 mb-1.5">
              <Swords className="w-4 h-4 text-primary" />
              <span className="font-display font-bold text-primary text-sm uppercase tracking-wider">
                2nd Innings — Chase
              </span>
            </div>
            {match.innings[0] && (
              <p className="text-sm text-muted-foreground">
                <span className="text-foreground font-semibold">
                  {battingTeam}
                </span>{" "}
                need{" "}
                <span className="text-primary font-bold">
                  {String(match.innings[0].totalRuns + 1n)} runs
                </span>{" "}
                to win in {String(match.totalOvers)} overs
              </p>
            )}
            <p className="text-xs text-muted-foreground mt-1.5">
              Bowling:{" "}
              <span className="text-foreground font-medium">{bowlingTeam}</span>
            </p>
          </motion.div>
        )}

        {/* Match Rules Summary */}
        <div className="glass-card rounded-2xl p-4 mb-5">
          <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-3">
            Match Rules
          </p>
          <div className="flex flex-wrap gap-x-5 gap-y-2">
            <div className="flex items-center gap-1.5">
              <span className="text-xs text-muted-foreground">Overs:</span>
              <span className="text-xs font-bold text-foreground">
                {String(match.totalOvers)}
              </span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="text-xs text-muted-foreground">Ball:</span>
              <span className="text-xs font-bold text-foreground">
                {match.ballType}
              </span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="text-xs text-muted-foreground">Wickets:</span>
              <span
                className={`text-xs font-bold ${match.wicketMode ? "text-foreground" : "text-muted-foreground line-through"}`}
              >
                {match.wicketMode ? "On" : "Off (runs only)"}
              </span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="text-xs text-muted-foreground">
                Bowler limit:
              </span>
              <span className="text-xs font-bold text-foreground">
                {maxBowlerOvNum === 0
                  ? "Unlimited"
                  : `${maxBowlerOvNum} ov max`}
              </span>
            </div>
            {match.wicketMode && customWicketsNum > 0 && (
              <div className="flex items-center gap-1.5">
                <span className="text-xs text-muted-foreground">
                  Wickets to end:
                </span>
                <span className="text-xs font-bold text-foreground">
                  {customWicketsNum}
                </span>
              </div>
            )}
            {match.wicketMode && match.lastManStand && (
              <div className="flex items-center gap-1.5">
                <span className="text-xs font-bold text-primary">
                  ⚡ Last Man Stand
                </span>
              </div>
            )}
          </div>
        </div>

        <div className="space-y-5">
          <div className="glass-card rounded-2xl p-5">
            <h3 className="font-display font-bold text-base text-foreground mb-4">
              Opening Batsmen{" "}
              <span className="text-muted-foreground font-normal text-sm">
                ({battingTeam})
              </span>
            </h3>
            <div className="space-y-3">
              <div>
                <p className="text-xs text-muted-foreground font-medium mb-2 uppercase tracking-wide">
                  Striker (faces first ball)
                </p>
                <div className="grid grid-cols-2 gap-2">
                  {battingPlayers.map((p) => (
                    <button
                      type="button"
                      key={`striker-${p}`}
                      data-ocid="innings_setup.striker.button"
                      onClick={() => setStriker(p)}
                      disabled={p === nonStriker}
                      className={`px-3 py-2 rounded-xl text-sm font-medium border transition-colors text-left ${
                        striker === p
                          ? "bg-primary text-primary-foreground border-primary"
                          : p === nonStriker
                            ? "opacity-30 cursor-not-allowed bg-muted border-muted"
                            : "bg-muted text-foreground border-white/10 hover:border-primary/50"
                      }`}
                    >
                      {p}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <p className="text-xs text-muted-foreground font-medium mb-2 uppercase tracking-wide">
                  Non-Striker
                </p>
                <div className="grid grid-cols-2 gap-2">
                  {battingPlayers.map((p) => (
                    <button
                      type="button"
                      key={`nonstriker-${p}`}
                      data-ocid="innings_setup.non_striker.button"
                      onClick={() => setNonStriker(p)}
                      disabled={p === striker}
                      className={`px-3 py-2 rounded-xl text-sm font-medium border transition-colors text-left ${
                        nonStriker === p
                          ? "bg-primary text-primary-foreground border-primary"
                          : p === striker
                            ? "opacity-30 cursor-not-allowed bg-muted border-muted"
                            : "bg-muted text-foreground border-white/10 hover:border-primary/50"
                      }`}
                    >
                      {p}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>

          <div className="glass-card rounded-2xl p-5">
            <h3 className="font-display font-bold text-base text-foreground mb-4">
              Opening Bowler{" "}
              <span className="text-muted-foreground font-normal text-sm">
                ({bowlingTeam})
              </span>
            </h3>
            <div className="grid grid-cols-2 gap-2">
              {bowlingPlayers.map((p) => (
                <button
                  type="button"
                  key={`bowler-${p}`}
                  data-ocid="innings_setup.bowler.button"
                  onClick={() => setBowler(p)}
                  className={`px-3 py-2 rounded-xl text-sm font-medium border transition-colors text-left ${
                    bowler === p
                      ? "bg-primary text-primary-foreground border-primary"
                      : "bg-muted text-foreground border-white/10 hover:border-primary/50"
                  }`}
                >
                  {p}
                </button>
              ))}
            </div>
          </div>

          <Button
            type="button"
            data-ocid="innings_setup.start.submit_button"
            onClick={handleStart}
            disabled={submitting || !striker || !nonStriker || !bowler}
            className="w-full bg-primary text-primary-foreground hover:bg-primary/90 font-bold py-3 text-base gap-2"
          >
            {submitting ? (
              <Loader2 className="w-5 h-5 animate-spin" />
            ) : (
              <PlayCircle className="w-5 h-5" />
            )}
            {submitting ? "Starting..." : `Start ${inningsLabel}`}
          </Button>
        </div>
      </motion.div>
    </div>
  );
}
