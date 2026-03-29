import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useNavigate } from "@tanstack/react-router";
import {
  AlertCircle,
  ChevronRight,
  Clock,
  Plus,
  Radio,
  RefreshCw,
  Trophy,
  Zap,
} from "lucide-react";
import { motion } from "motion/react";
import { useCallback, useEffect, useState } from "react";
import type { MatchSummary } from "../backend.d";
import { backend } from "../backendApi";

function MatchCard({ match, index }: { match: MatchSummary; index: number }) {
  const navigate = useNavigate();
  const isLive = match.status === "live" || match.status === "innings_break";

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.05 }}
      data-ocid={`matches.item.${index + 1}`}
      onClick={() => navigate({ to: "/match/$id", params: { id: match.id } })}
      className="glass-card rounded-2xl p-4 cursor-pointer hover:border-white/15 transition-all hover:shadow-glow group"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-2">
            {isLive ? (
              <Badge className="bg-destructive/20 text-red-400 border-red-500/30 gap-1 text-xs">
                <Radio className="w-3 h-3" /> LIVE
              </Badge>
            ) : match.status === "complete" ? (
              <Badge className="bg-primary/10 text-primary border-primary/20 text-xs">
                <Trophy className="w-3 h-3 mr-1" /> Done
              </Badge>
            ) : (
              <Badge className="bg-muted text-muted-foreground border-muted text-xs">
                <Clock className="w-3 h-3 mr-1" /> Setup
              </Badge>
            )}
          </div>
          <h3 className="font-display font-bold text-base text-foreground mb-1 truncate">
            {match.team1}{" "}
            <span className="text-muted-foreground font-normal text-sm">
              vs
            </span>{" "}
            {match.team2}
          </h3>
          {match.score1 && (
            <div className="text-sm text-muted-foreground space-y-0.5">
              <div className="score-text">
                {match.team1}:{" "}
                <span className="text-foreground font-medium">
                  {match.score1}
                </span>
              </div>
              {match.score2 && (
                <div className="score-text">
                  {match.team2}:{" "}
                  <span className="text-foreground font-medium">
                    {match.score2}
                  </span>
                </div>
              )}
            </div>
          )}
          {match.result && (
            <p className="text-primary text-sm font-medium mt-1">
              {match.result}
            </p>
          )}
        </div>
        <ChevronRight className="w-5 h-5 text-muted-foreground group-hover:text-foreground transition-colors flex-shrink-0 mt-1" />
      </div>
    </motion.div>
  );
}

export default function Home() {
  const navigate = useNavigate();
  const [matches, setMatches] = useState<MatchSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchMatches = useCallback(() => {
    setLoading(true);
    setError(null);
    backend
      .getAllMatches()
      .then((ms) =>
        setMatches(ms.sort((a, b) => Number(b.createdAt - a.createdAt))),
      )
      .catch(() => {
        setError(
          "Failed to load matches. Check your connection and try again.",
        );
      })
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    fetchMatches();
  }, [fetchMatches]);

  const liveMatches = matches.filter(
    (m) => m.status === "live" || m.status === "innings_break",
  );
  const otherMatches = matches.filter(
    (m) => m.status !== "live" && m.status !== "innings_break",
  );

  return (
    <div className="max-w-3xl mx-auto px-4 py-8">
      <motion.div
        initial={{ opacity: 0, y: -12 }}
        animate={{ opacity: 1, y: 0 }}
        className="glass-card-dark rounded-3xl p-8 mb-8 text-center relative overflow-hidden"
      >
        <div className="absolute inset-0 bg-gradient-to-br from-primary/5 to-transparent pointer-events-none" />
        <div className="relative">
          <div className="inline-flex items-center gap-2 bg-primary/10 border border-primary/20 rounded-full px-4 py-1.5 mb-4">
            <Zap className="w-4 h-4 text-primary" />
            <span className="text-primary text-sm font-semibold">
              Real-time Cricket Scoring
            </span>
          </div>
          <h1 className="font-display text-4xl font-bold text-foreground mb-3">
            Score your match,
            <br />
            <span className="text-primary">ball by ball</span>
          </h1>
          <p className="text-muted-foreground mb-6 max-w-sm mx-auto">
            Create a match, share the link, and let everyone follow live. No
            login required.
          </p>
          <Button
            type="button"
            size="lg"
            data-ocid="home.new_match.primary_button"
            onClick={() => navigate({ to: "/new" })}
            className="bg-primary text-primary-foreground hover:bg-primary/90 font-bold text-base px-8 gap-2 shadow-glow"
          >
            <Plus className="w-5 h-5" />
            Start Scoring
          </Button>
        </div>
      </motion.div>

      {loading ? (
        <div data-ocid="matches.loading_state" className="space-y-3">
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-24 rounded-2xl bg-card" />
          ))}
        </div>
      ) : error ? (
        <div
          data-ocid="matches.error_state"
          className="glass-card rounded-2xl p-8 text-center"
        >
          <div className="w-14 h-14 rounded-2xl bg-destructive/10 flex items-center justify-center mx-auto mb-4">
            <AlertCircle className="w-7 h-7 text-destructive" />
          </div>
          <h3 className="font-display font-bold text-lg text-foreground mb-1">
            Couldn't load matches
          </h3>
          <p className="text-muted-foreground text-sm mb-5">{error}</p>
          <Button
            type="button"
            data-ocid="matches.retry.button"
            onClick={fetchMatches}
            className="bg-primary text-primary-foreground hover:bg-primary/90 gap-2"
          >
            <RefreshCw className="w-4 h-4" /> Retry
          </Button>
        </div>
      ) : (
        <>
          {liveMatches.length > 0 && (
            <section className="mb-6">
              <h2 className="font-display font-bold text-base text-muted-foreground uppercase tracking-wider mb-3 flex items-center gap-2">
                <Radio className="w-4 h-4 text-red-400" /> Live Now
              </h2>
              <div className="space-y-3">
                {liveMatches.map((m, i) => (
                  <MatchCard key={m.id} match={m} index={i} />
                ))}
              </div>
            </section>
          )}

          {otherMatches.length > 0 && (
            <section>
              <h2 className="font-display font-bold text-base text-muted-foreground uppercase tracking-wider mb-3">
                Recent Matches
              </h2>
              <div className="space-y-3">
                {otherMatches.map((m, i) => (
                  <MatchCard key={m.id} match={m} index={i} />
                ))}
              </div>
            </section>
          )}

          {matches.length === 0 && (
            <div
              data-ocid="matches.empty_state"
              className="glass-card rounded-2xl p-12 text-center"
            >
              <div className="w-16 h-16 rounded-2xl bg-primary/10 flex items-center justify-center mx-auto mb-4">
                <Zap className="w-8 h-8 text-primary" />
              </div>
              <h3 className="font-display font-bold text-xl text-foreground mb-2">
                No matches yet
              </h3>
              <p className="text-muted-foreground mb-4">
                Create your first match and start scoring!
              </p>
              <Button
                type="button"
                data-ocid="home.empty_new_match.button"
                onClick={() => navigate({ to: "/new" })}
                className="bg-primary text-primary-foreground hover:bg-primary/90"
              >
                <Plus className="w-4 h-4 mr-2" /> Create Match
              </Button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
