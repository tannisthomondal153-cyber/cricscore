import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { useNavigate } from "@tanstack/react-router";
import {
  ChevronRight,
  History as HistoryIcon,
  Radio,
  Trophy,
} from "lucide-react";
import { motion } from "motion/react";
import { useEffect, useState } from "react";
import type { MatchSummary } from "../backend.d";
import { backend } from "../backendApi";
import { formatDate } from "../utils/helpers";

export default function History() {
  const navigate = useNavigate();
  const [matches, setMatches] = useState<MatchSummary[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    backend
      .getAllMatches()
      .then((ms) =>
        setMatches(ms.sort((a, b) => Number(b.createdAt - a.createdAt))),
      )
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="max-w-3xl mx-auto px-4 py-8">
      <div className="flex items-center gap-3 mb-8">
        <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center">
          <HistoryIcon className="w-5 h-5 text-primary" />
        </div>
        <div>
          <h1 className="font-display font-bold text-2xl text-foreground">
            Match History
          </h1>
          <p className="text-sm text-muted-foreground">
            All past and ongoing matches
          </p>
        </div>
      </div>

      {loading ? (
        <div data-ocid="history.loading_state" className="space-y-3">
          {[1, 2, 3, 4].map((i) => (
            <Skeleton key={i} className="h-24 rounded-2xl bg-card" />
          ))}
        </div>
      ) : matches.length === 0 ? (
        <div
          data-ocid="history.empty_state"
          className="glass-card rounded-2xl p-12 text-center"
        >
          <HistoryIcon className="w-12 h-12 text-muted-foreground mx-auto mb-3" />
          <h3 className="font-display font-bold text-lg text-foreground mb-1">
            No matches yet
          </h3>
          <p className="text-muted-foreground text-sm">
            Completed matches will appear here.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {matches.map((match, i) => (
            <motion.div
              key={match.id}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.04 }}
              data-ocid={`history.item.${i + 1}`}
              onClick={() =>
                navigate({ to: "/match/$id", params: { id: match.id } })
              }
              className="glass-card rounded-2xl p-4 cursor-pointer hover:border-white/15 transition-all group"
            >
              <div className="flex items-start gap-3">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1.5">
                    {match.status === "live" ||
                    match.status === "innings_break" ? (
                      <Badge className="bg-destructive/20 text-red-400 border-red-500/30 gap-1 text-xs">
                        <Radio className="w-3 h-3" /> Live
                      </Badge>
                    ) : match.status === "complete" ? (
                      <Badge className="bg-primary/10 text-primary border-primary/20 text-xs">
                        <Trophy className="w-3 h-3 mr-1" /> Complete
                      </Badge>
                    ) : (
                      <Badge className="bg-muted text-muted-foreground border-muted text-xs">
                        Setup
                      </Badge>
                    )}
                    <span className="text-xs text-muted-foreground">
                      {formatDate(match.createdAt)}
                    </span>
                  </div>
                  <h3 className="font-display font-bold text-base text-foreground mb-1">
                    {match.team1}{" "}
                    <span className="text-muted-foreground text-sm font-normal">
                      vs
                    </span>{" "}
                    {match.team2}
                  </h3>
                  {(match.score1 || match.score2) && (
                    <div className="text-sm text-muted-foreground">
                      {match.score1 && (
                        <span className="mr-3">
                          {match.team1}:{" "}
                          <span className="text-foreground font-medium score-text">
                            {match.score1}
                          </span>
                        </span>
                      )}
                      {match.score2 && (
                        <span>
                          {match.team2}:{" "}
                          <span className="text-foreground font-medium score-text">
                            {match.score2}
                          </span>
                        </span>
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
          ))}
        </div>
      )}
    </div>
  );
}
