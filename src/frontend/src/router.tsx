import { Toaster } from "@/components/ui/sonner";
import {
  Outlet,
  createHashHistory,
  createRootRoute,
  createRoute,
  createRouter,
} from "@tanstack/react-router";
import NavBar from "./components/NavBar";
import History from "./pages/History";
import Home from "./pages/Home";
import InningsSetup from "./pages/InningsSetup";
import LiveMatch from "./pages/LiveMatch";
import NewMatch from "./pages/NewMatch";

function RootLayout() {
  return (
    <div className="min-h-screen flex flex-col">
      <NavBar />
      <main className="flex-1">
        <Outlet />
      </main>
      <footer className="py-4 text-center text-xs text-muted-foreground border-t border-white/5">
        © {new Date().getFullYear()}. Built with{" "}
        <span className="text-primary">♥</span> using{" "}
        <a
          href={`https://caffeine.ai?utm_source=caffeine-footer&utm_medium=referral&utm_content=${encodeURIComponent(window.location.hostname)}`}
          target="_blank"
          rel="noopener noreferrer"
          className="text-primary hover:underline"
        >
          caffeine.ai
        </a>
      </footer>
      <Toaster theme="dark" position="bottom-right" />
    </div>
  );
}

const rootRoute = createRootRoute({ component: RootLayout });
const homeRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/",
  component: Home,
});
const newMatchRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/new",
  component: NewMatch,
});
const inningsSetupRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/match/$id/innings-setup",
  component: InningsSetup,
});
const liveMatchRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/match/$id",
  component: LiveMatch,
});
const historyRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/history",
  component: History,
});

const routeTree = rootRoute.addChildren([
  homeRoute,
  newMatchRoute,
  inningsSetupRoute,
  liveMatchRoute,
  historyRoute,
]);
const hashHistory = createHashHistory();

export const router = createRouter({ routeTree, history: hashHistory });

declare module "@tanstack/react-router" {
  interface Register {
    router: typeof router;
  }
}
