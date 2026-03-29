import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { useNavigate } from "@tanstack/react-router";
import {
  ArrowLeft,
  ArrowRight,
  Loader2,
  Plus,
  Settings,
  Trophy,
  Users,
  X,
} from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useState } from "react";
import { toast } from "sonner";
import { backend } from "../backendApi";
import { saveScorerToken } from "../utils/helpers";

type Step = "teams" | "players" | "settings";

const STEPS: Step[] = ["teams", "players", "settings"];
const STEP_LABELS: Record<Step, string> = {
  teams: "Teams",
  players: "Players",
  settings: "Match Settings",
};

export default function NewMatch() {
  const navigate = useNavigate();
  const [step, setStep] = useState<Step>("teams");
  const [loading, setLoading] = useState(false);

  const [team1, setTeam1] = useState("");
  const [team2, setTeam2] = useState("");
  const [team1Players, setTeam1Players] = useState<string[]>([
    "Rohit",
    "Virat",
    "Dhoni",
    "Bumrah",
    "Jadeja",
  ]);
  const [team2Players, setTeam2Players] = useState<string[]>([
    "Warner",
    "Smith",
    "Maxwell",
    "Starc",
    "Hazlewood",
  ]);
  const [totalOvers, setTotalOvers] = useState("10");
  const [ballType, setBallType] = useState("Tennis");
  const [tossWinner, setTossWinner] = useState("");
  const [tossDecision, setTossDecision] = useState("bat");

  // New settings
  const [maxOversPerBowler, setMaxOversPerBowler] = useState("0");
  const [wicketMode, setWicketMode] = useState(true);
  const [customWickets, setCustomWickets] = useState("0");
  const [lastManStand, setLastManStand] = useState(false);

  const stepIdx = STEPS.indexOf(step);

  const addPlayer = (team: 1 | 2) => {
    if (team === 1 && team1Players.length < 11) {
      setTeam1Players((p) => [...p, `Player ${p.length + 1}`]);
    } else if (team === 2 && team2Players.length < 11) {
      setTeam2Players((p) => [...p, `Player ${p.length + 1}`]);
    }
  };

  const removePlayer = (team: 1 | 2, idx: number) => {
    if (team === 1 && team1Players.length > 2) {
      setTeam1Players((p) => p.filter((_, i) => i !== idx));
    } else if (team === 2 && team2Players.length > 2) {
      setTeam2Players((p) => p.filter((_, i) => i !== idx));
    }
  };

  const updatePlayer = (team: 1 | 2, idx: number, val: string) => {
    if (team === 1) {
      setTeam1Players((p) => p.map((n, i) => (i === idx ? val : n)));
    } else {
      setTeam2Players((p) => p.map((n, i) => (i === idx ? val : n)));
    }
  };

  const goNext = () => {
    if (step === "teams") {
      if (!team1.trim() || !team2.trim()) {
        toast.error("Enter both team names");
        return;
      }
      setStep("players");
    } else if (step === "players") {
      if (team1Players.length < 2 || team2Players.length < 2) {
        toast.error("Each team needs at least 2 players");
        return;
      }
      const allFilled1 = team1Players.every((p) => p.trim());
      const allFilled2 = team2Players.every((p) => p.trim());
      if (!allFilled1 || !allFilled2) {
        toast.error("All player names must be filled");
        return;
      }
      setStep("settings");
    }
  };

  const handleCreate = async () => {
    if (!tossWinner) {
      toast.error("Select toss winner");
      return;
    }
    const overs = Number.parseInt(totalOvers);
    if (Number.isNaN(overs) || overs < 1 || overs > 50) {
      toast.error("Overs must be 1-50");
      return;
    }
    const maxBowler = Number.parseInt(maxOversPerBowler);
    if (Number.isNaN(maxBowler) || maxBowler < 0 || maxBowler > overs) {
      toast.error(`Max overs per bowler must be 0-${overs} (0 = unlimited)`);
      return;
    }
    const wickets = Number.parseInt(customWickets);
    if (Number.isNaN(wickets) || wickets < 0) {
      toast.error("Custom wickets must be 0 or more (0 = auto)");
      return;
    }
    setLoading(true);
    try {
      const res = await backend.createMatch(
        team1.trim(),
        team2.trim(),
        team1Players.map((p) => p.trim()),
        team2Players.map((p) => p.trim()),
        BigInt(overs),
        ballType,
        tossWinner,
        tossDecision,
        BigInt(maxBowler),
        lastManStand,
        wicketMode,
        BigInt(wickets),
      );
      saveScorerToken(res.matchId, res.scorerToken);
      toast.success("Match created!");
      navigate({ to: "/match/$id/innings-setup", params: { id: res.matchId } });
    } catch {
      toast.error("Failed to create match");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-xl mx-auto px-4 py-8">
      <div className="flex items-center gap-2 mb-8">
        {STEPS.map((s, i) => (
          <div key={s} className="flex items-center gap-2 flex-1">
            <div
              className={`flex items-center justify-center w-7 h-7 rounded-full text-xs font-bold transition-colors ${
                i < stepIdx
                  ? "bg-primary text-primary-foreground"
                  : i === stepIdx
                    ? "bg-primary text-primary-foreground ring-4 ring-primary/20"
                    : "bg-muted text-muted-foreground"
              }`}
            >
              {i < stepIdx ? "✓" : i + 1}
            </div>
            <span
              className={`text-sm font-medium hidden sm:inline ${
                i === stepIdx ? "text-foreground" : "text-muted-foreground"
              }`}
            >
              {STEP_LABELS[s]}
            </span>
            {i < STEPS.length - 1 && (
              <div
                className={`flex-1 h-px ${i < stepIdx ? "bg-primary" : "bg-muted"}`}
              />
            )}
          </div>
        ))}
      </div>

      <AnimatePresence mode="wait">
        {step === "teams" && (
          <motion.div
            key="teams"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
          >
            <div className="glass-card rounded-2xl p-6">
              <div className="flex items-center gap-3 mb-6">
                <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center">
                  <Users className="w-5 h-5 text-primary" />
                </div>
                <div>
                  <h2 className="font-display font-bold text-xl text-foreground">
                    Team Names
                  </h2>
                  <p className="text-sm text-muted-foreground">
                    Enter the two competing teams
                  </p>
                </div>
              </div>
              <div className="space-y-4">
                <div>
                  <Label
                    htmlFor="team1"
                    className="text-foreground font-medium mb-1.5 block"
                  >
                    Team 1
                  </Label>
                  <Input
                    id="team1"
                    data-ocid="newmatch.team1.input"
                    placeholder="e.g. Mumbai Indians"
                    value={team1}
                    onChange={(e) => setTeam1(e.target.value)}
                    className="bg-accent border-white/10 text-foreground placeholder:text-muted-foreground"
                  />
                </div>
                <div>
                  <Label
                    htmlFor="team2"
                    className="text-foreground font-medium mb-1.5 block"
                  >
                    Team 2
                  </Label>
                  <Input
                    id="team2"
                    data-ocid="newmatch.team2.input"
                    placeholder="e.g. Chennai Super Kings"
                    value={team2}
                    onChange={(e) => setTeam2(e.target.value)}
                    className="bg-accent border-white/10 text-foreground placeholder:text-muted-foreground"
                  />
                </div>
              </div>
            </div>
          </motion.div>
        )}

        {step === "players" && (
          <motion.div
            key="players"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
          >
            <div className="space-y-4">
              {([1, 2] as const).map((teamNum) => {
                const players = teamNum === 1 ? team1Players : team2Players;
                const teamName = teamNum === 1 ? team1 : team2;
                return (
                  <div key={teamNum} className="glass-card rounded-2xl p-5">
                    <h3 className="font-display font-bold text-base text-foreground mb-1">
                      {teamName}{" "}
                      <span className="text-muted-foreground font-normal text-sm">
                        ({players.length} players)
                      </span>
                    </h3>
                    {players.length < 2 && (
                      <p className="text-xs text-destructive mb-3">
                        Minimum 2 players required
                      </p>
                    )}
                    {players.length >= 2 && <div className="mb-3" />}
                    <div className="space-y-2">
                      {players.map((p, i) => (
                        <div
                          // biome-ignore lint/suspicious/noArrayIndexKey: player list uses controlled index edits
                          key={`t${teamNum}-${i}`}
                          className="flex items-center gap-2"
                        >
                          <span className="w-6 text-center text-xs text-muted-foreground font-medium">
                            {i + 1}
                          </span>
                          <Input
                            data-ocid={`newmatch.team${teamNum}.player.input`}
                            value={p}
                            onChange={(e) =>
                              updatePlayer(teamNum, i, e.target.value)
                            }
                            className="bg-accent border-white/10 text-foreground placeholder:text-muted-foreground flex-1"
                          />
                          {players.length > 2 && (
                            <button
                              type="button"
                              onClick={() => removePlayer(teamNum, i)}
                              className="text-muted-foreground hover:text-destructive transition-colors"
                            >
                              <X className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      ))}
                    </div>
                    {players.length < 11 && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => addPlayer(teamNum)}
                        className="mt-3 text-primary hover:text-primary hover:bg-primary/10 gap-1"
                      >
                        <Plus className="w-3.5 h-3.5" /> Add Player
                      </Button>
                    )}
                  </div>
                );
              })}
            </div>
          </motion.div>
        )}

        {step === "settings" && (
          <motion.div
            key="settings"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
          >
            <div className="space-y-4">
              {/* Basic Settings */}
              <div className="glass-card rounded-2xl p-6">
                <div className="flex items-center gap-3 mb-5">
                  <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center">
                    <Settings className="w-5 h-5 text-primary" />
                  </div>
                  <div>
                    <h2 className="font-display font-bold text-xl text-foreground">
                      Match Settings
                    </h2>
                    <p className="text-sm text-muted-foreground">
                      Overs, ball type &amp; toss
                    </p>
                  </div>
                </div>
                <div className="space-y-5">
                  <div>
                    <Label className="text-foreground font-medium mb-2 block">
                      Total Overs
                    </Label>
                    <div className="flex flex-wrap gap-2">
                      {[5, 6, 8, 10, 15, 20].map((o) => (
                        <button
                          type="button"
                          key={o}
                          onClick={() => setTotalOvers(String(o))}
                          className={`px-4 py-2 rounded-xl text-sm font-bold border transition-colors ${totalOvers === String(o) ? "bg-primary text-primary-foreground border-primary" : "bg-muted text-muted-foreground border-white/10 hover:border-primary/50"}`}
                        >
                          {o}
                        </button>
                      ))}
                      <Input
                        data-ocid="newmatch.overs.input"
                        type="number"
                        min="1"
                        max="50"
                        value={totalOvers}
                        onChange={(e) => setTotalOvers(e.target.value)}
                        className="w-20 bg-accent border-white/10 text-foreground text-center"
                      />
                    </div>
                  </div>
                  <div>
                    <Label className="text-foreground font-medium mb-2 block">
                      Ball Type
                    </Label>
                    <div className="flex gap-2">
                      {["Tennis", "Season", "Leather"].map((b) => (
                        <button
                          type="button"
                          key={b}
                          onClick={() => setBallType(b)}
                          className={`px-4 py-2 rounded-xl text-sm font-bold border transition-colors flex-1 ${ballType === b ? "bg-primary text-primary-foreground border-primary" : "bg-muted text-muted-foreground border-white/10 hover:border-primary/50"}`}
                        >
                          {b}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div>
                    <Label className="text-foreground font-medium mb-2 block">
                      Toss Winner
                    </Label>
                    <div className="flex gap-2">
                      {[team1, team2].filter(Boolean).map((t) => (
                        <button
                          type="button"
                          key={t}
                          onClick={() => setTossWinner(t)}
                          className={`px-4 py-2 rounded-xl text-sm font-bold border transition-colors flex-1 ${tossWinner === t ? "bg-primary text-primary-foreground border-primary" : "bg-muted text-muted-foreground border-white/10 hover:border-primary/50"}`}
                        >
                          {t}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div>
                    <Label className="text-foreground font-medium mb-2 block">
                      Toss Decision
                    </Label>
                    <div className="flex gap-2">
                      {["bat", "field"].map((d) => (
                        <button
                          type="button"
                          key={d}
                          onClick={() => setTossDecision(d)}
                          className={`px-4 py-2 rounded-xl text-sm font-bold border transition-colors flex-1 ${tossDecision === d ? "bg-primary text-primary-foreground border-primary" : "bg-muted text-muted-foreground border-white/10 hover:border-primary/50"}`}
                        >
                          {d === "bat" ? "Bat First" : "Field First"}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              {/* Advanced Rules */}
              <div className="glass-card rounded-2xl p-6">
                <h2 className="font-display font-bold text-lg text-foreground mb-1">
                  Game Rules
                </h2>
                <p className="text-sm text-muted-foreground mb-5">
                  Bowling limits, wickets &amp; special modes
                </p>

                <div className="space-y-5">
                  {/* Max overs per bowler */}
                  <div>
                    <Label className="text-foreground font-medium mb-2 block">
                      Max Overs Per Bowler
                    </Label>
                    <div className="flex flex-wrap gap-2">
                      {[0, 2, 3, 4].map((o) => (
                        <button
                          type="button"
                          key={o}
                          onClick={() => setMaxOversPerBowler(String(o))}
                          className={`px-4 py-2 rounded-xl text-sm font-bold border transition-colors ${maxOversPerBowler === String(o) ? "bg-primary text-primary-foreground border-primary" : "bg-muted text-muted-foreground border-white/10 hover:border-primary/50"}`}
                        >
                          {o === 0 ? "∞ Unlimited" : o}
                        </button>
                      ))}
                      <Input
                        data-ocid="newmatch.maxovers.input"
                        type="number"
                        min="0"
                        max={totalOvers}
                        value={maxOversPerBowler}
                        onChange={(e) => setMaxOversPerBowler(e.target.value)}
                        className="w-20 bg-accent border-white/10 text-foreground text-center"
                      />
                    </div>
                    <p className="text-xs text-muted-foreground mt-1.5">
                      0 = unlimited (any bowler can bowl any number of overs)
                    </p>
                  </div>

                  {/* Wicket mode toggle */}
                  <div className="flex items-center justify-between py-3 px-4 rounded-xl bg-accent/40 border border-white/5">
                    <div>
                      <p className="font-medium text-sm text-foreground">
                        Wicket Mode
                      </p>
                      <p className="text-xs text-muted-foreground mt-0.5">
                        Track wickets and dismissals
                      </p>
                    </div>
                    <Switch
                      data-ocid="newmatch.wicketmode.switch"
                      checked={wicketMode}
                      onCheckedChange={setWicketMode}
                    />
                  </div>

                  {wicketMode && (
                    <>
                      {/* Custom wickets */}
                      <div>
                        <Label className="text-foreground font-medium mb-2 block">
                          Wickets to End Innings
                        </Label>
                        <div className="flex flex-wrap gap-2">
                          {[0, 5, 6, 8, 10].map((w) => (
                            <button
                              type="button"
                              key={w}
                              onClick={() => setCustomWickets(String(w))}
                              className={`px-4 py-2 rounded-xl text-sm font-bold border transition-colors ${customWickets === String(w) ? "bg-primary text-primary-foreground border-primary" : "bg-muted text-muted-foreground border-white/10 hover:border-primary/50"}`}
                            >
                              {w === 0 ? "Auto" : w}
                            </button>
                          ))}
                          <Input
                            data-ocid="newmatch.customwickets.input"
                            type="number"
                            min="0"
                            value={customWickets}
                            onChange={(e) => setCustomWickets(e.target.value)}
                            className="w-20 bg-accent border-white/10 text-foreground text-center"
                          />
                        </div>
                        <p className="text-xs text-muted-foreground mt-1.5">
                          0 = auto (players − 1)
                        </p>
                      </div>

                      {/* Last man stand */}
                      <div className="flex items-center justify-between py-3 px-4 rounded-xl bg-accent/40 border border-white/5">
                        <div>
                          <p className="font-medium text-sm text-foreground">
                            Last Man Stand
                          </p>
                          <p className="text-xs text-muted-foreground mt-0.5">
                            Last batsman bats alone after all others are out
                          </p>
                        </div>
                        <Switch
                          data-ocid="newmatch.lastmanstand.switch"
                          checked={lastManStand}
                          onCheckedChange={setLastManStand}
                        />
                      </div>
                    </>
                  )}
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="flex gap-3 mt-6">
        {stepIdx > 0 && (
          <Button
            type="button"
            variant="outline"
            data-ocid="newmatch.back.button"
            onClick={() => setStep(STEPS[stepIdx - 1])}
            className="border-white/10 text-foreground hover:bg-accent gap-2"
          >
            <ArrowLeft className="w-4 h-4" /> Back
          </Button>
        )}
        <div className="flex-1" />
        {step !== "settings" ? (
          <Button
            type="button"
            data-ocid="newmatch.next.button"
            onClick={goNext}
            className="bg-primary text-primary-foreground hover:bg-primary/90 gap-2"
          >
            Next <ArrowRight className="w-4 h-4" />
          </Button>
        ) : (
          <Button
            type="button"
            data-ocid="newmatch.create.submit_button"
            onClick={handleCreate}
            disabled={loading}
            className="bg-primary text-primary-foreground hover:bg-primary/90 gap-2 font-bold"
          >
            {loading ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Trophy className="w-4 h-4" />
            )}
            {loading ? "Creating..." : "Create Match"}
          </Button>
        )}
      </div>
    </div>
  );
}
