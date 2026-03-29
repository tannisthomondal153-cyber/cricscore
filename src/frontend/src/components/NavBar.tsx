import { Button } from "@/components/ui/button";
import { Link, useNavigate } from "@tanstack/react-router";
import { Plus } from "lucide-react";

export default function NavBar() {
  const navigate = useNavigate();
  return (
    <header className="sticky top-0 z-40 glass-card-dark border-b border-white/5">
      <div className="max-w-3xl mx-auto px-4 h-16 flex items-center justify-between">
        <Link to="/" className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center">
            <span className="text-primary-foreground font-display font-bold text-sm">
              CS
            </span>
          </div>
          <span className="font-display font-bold text-lg text-foreground">
            CricScore
          </span>
        </Link>

        <nav className="hidden sm:flex items-center gap-1">
          <Link
            to="/"
            data-ocid="nav.live_scores.link"
            className="px-3 py-1.5 rounded-lg text-sm font-medium transition-colors text-muted-foreground hover:text-foreground hover:bg-accent [&.active]:text-primary [&.active]:bg-primary/10"
          >
            Live Scores
          </Link>
          <Link
            to="/history"
            data-ocid="nav.history.link"
            className="px-3 py-1.5 rounded-lg text-sm font-medium transition-colors text-muted-foreground hover:text-foreground hover:bg-accent [&.active]:text-primary [&.active]:bg-primary/10"
          >
            History
          </Link>
        </nav>

        <Button
          type="button"
          size="sm"
          data-ocid="nav.new_match.button"
          onClick={() => navigate({ to: "/new" })}
          className="bg-primary text-primary-foreground hover:bg-primary/90 font-semibold gap-1.5"
        >
          <Plus className="w-4 h-4" />
          <span className="hidden sm:inline">New Match</span>
        </Button>
      </div>
    </header>
  );
}
