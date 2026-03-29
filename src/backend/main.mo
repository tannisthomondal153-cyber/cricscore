import Map "mo:core/Map";
import Int "mo:core/Int";
import Time "mo:core/Time";
import Text "mo:core/Text";
import Order "mo:core/Order";
import HttpOutcall "./http-outcalls/outcall";

actor {
  // ─── Types ──────────────────────────────────────────────────────────

  type WicketInfo = { dismissalType : Text; fielder : ?Text };

  type BallEventKind = {
    #run : Nat;
    #wide;
    #noBall;
    #bye : Nat;
    #legBye : Nat;
    #wicket : WicketInfo;
  };

  type BallEvent = {
    over : Nat;
    ball : Nat;
    batsmanName : Text;
    bowlerName : Text;
    kind : BallEventKind;
    runsScored : Nat;
    isLegal : Bool;
  };

  type PlayerBat = {
    name : Text;
    runs : Nat;
    balls : Nat;
    fours : Nat;
    sixes : Nat;
    isOut : Bool;
    dismissalInfo : Text;
    didBat : Bool;
  };

  type PlayerBowl = {
    name : Text;
    legalBalls : Nat;
    runsConceded : Nat;
    wickets : Nat;
    wides : Nat;
    noBalls : Nat;
  };

  type Extras = { wides : Nat; noBalls : Nat; byes : Nat; legByes : Nat };

  type Innings = {
    battingTeam : Text;
    bowlingTeam : Text;
    totalRuns : Nat;
    wickets : Nat;
    legalBalls : Nat;
    extras : Extras;
    batsmen : [PlayerBat];
    bowlers : [PlayerBowl];
    currentStriker : Text;
    currentNonStriker : Text;
    currentBowler : Text;
    events : [BallEvent];
    isComplete : Bool;
    target : ?Nat;
    needNewBowler : Bool;
    needNewBatsman : Bool;
  };

  // Old Match type (without new fields) — used only for stable migration
  type MatchV1 = {
    id : Text;
    team1 : Text;
    team2 : Text;
    team1Players : [Text];
    team2Players : [Text];
    totalOvers : Nat;
    ballType : Text;
    tossWinner : Text;
    tossDecision : Text;
    scorerToken : Text;
    innings : [Innings];
    currentInnings : Nat;
    status : Text;
    result : Text;
    createdAt : Int;
    aiSummary : Text;
  };

  // Current Match type with new fields
  type Match = {
    id : Text;
    team1 : Text;
    team2 : Text;
    team1Players : [Text];
    team2Players : [Text];
    totalOvers : Nat;
    ballType : Text;
    tossWinner : Text;
    tossDecision : Text;
    scorerToken : Text;
    innings : [Innings];
    currentInnings : Nat;
    status : Text;
    result : Text;
    createdAt : Int;
    aiSummary : Text;
    maxOversPerBowler : Nat;
    lastManStand : Bool;
    wicketMode : Bool;
    customWickets : Nat;
  };

  type MatchSummary = {
    id : Text;
    team1 : Text;
    team2 : Text;
    status : Text;
    result : Text;
    score1 : Text;
    score2 : Text;
    createdAt : Int;
  };

  // ─── Storage ──────────────────────────────────────────────────────────

  // `matches` keeps the V1 type so the upgrade can read existing stable data.
  // After postupgrade runs, it is always empty; live data lives in `matchesV2`.
  stable var matches = Map.empty<Text, MatchV1>();
  stable var matchesV2 = Map.empty<Text, Match>();
  stable var matchCounter : Nat = 0;

  // ─── Migration ──────────────────────────────────────────────────────────

  system func postupgrade() {
    // Migrate any V1 records into V2 with default values for new fields.
    for ((id, old) in matches.entries()) {
      let migrated : Match = {
        id = old.id;
        team1 = old.team1;
        team2 = old.team2;
        team1Players = old.team1Players;
        team2Players = old.team2Players;
        totalOvers = old.totalOvers;
        ballType = old.ballType;
        tossWinner = old.tossWinner;
        tossDecision = old.tossDecision;
        scorerToken = old.scorerToken;
        innings = old.innings;
        currentInnings = old.currentInnings;
        status = old.status;
        result = old.result;
        createdAt = old.createdAt;
        aiSummary = old.aiSummary;
        maxOversPerBowler = 0;
        lastManStand = false;
        wicketMode = true;
        customWickets = 0;
      };
      matchesV2.add(id, migrated);
    };
    // Clear old storage so it doesn’t occupy memory after migration.
    matches := Map.empty<Text, MatchV1>();
  };

  // ─── Helpers ──────────────────────────────────────────────────────────

  func genToken(seed : Nat) : Text {
    "tok_" # seed.toText() # "_" # (Time.now() % 999999).toText();
  };

  func inningsScore(inn : Innings) : Text {
    let overs = inn.legalBalls / 6;
    let balls = inn.legalBalls % 6;
    inn.totalRuns.toText() # "/" # inn.wickets.toText()
      # " (" # overs.toText() # "." # balls.toText() # " ov)";
  };

  func emptyBatsman(name : Text) : PlayerBat = {
    name; runs = 0; balls = 0; fours = 0; sixes = 0;
    isOut = false; dismissalInfo = ""; didBat = false;
  };

  func emptyBowler(name : Text) : PlayerBowl = {
    name; legalBalls = 0; runsConceded = 0; wickets = 0; wides = 0; noBalls = 0;
  };

  func updateBatsman(batsmen : [PlayerBat], name : Text, fn : PlayerBat -> PlayerBat) : [PlayerBat] {
    batsmen.map(func b {
      if (b.name == name) fn(b) else b;
    });
  };

  func ensureBatsman(batsmen : [PlayerBat], name : Text) : [PlayerBat] {
    switch (batsmen.find(func b = b.name == name)) {
      case (?_) { batsmen };
      case null { batsmen.concat([emptyBatsman(name)]) };
    };
  };

  func updateBowler(bowlers : [PlayerBowl], name : Text, fn : PlayerBowl -> PlayerBowl) : [PlayerBowl] {
    let ensured = switch (bowlers.find(func b = b.name == name)) {
      case (?_) { bowlers };
      case null { bowlers.concat([emptyBowler(name)]) };
    };
    ensured.map(func b {
      if (b.name == name) fn(b) else b;
    });
  };

  func ensureBowler(bowlers : [PlayerBowl], name : Text) : [PlayerBowl] {
    switch (bowlers.find(func b = b.name == name)) {
      case (?_) { bowlers };
      case null { bowlers.concat([emptyBowler(name)]) };
    };
  };

  func bowlerLegalBallCount(bowlers : [PlayerBowl], name : Text) : Nat {
    switch (bowlers.find(func b = b.name == name)) {
      case (?bw) { bw.legalBalls };
      case null { 0 };
    };
  };

  func applyEvent(
    inn : Innings, kind : BallEventKind,
    batsmanName : Text, bowlerName : Text,
    totalOvers : Nat, wicketMode : Bool,
    lastManStand : Bool, customWickets : Nat, playerCount : Nat
  ) : Innings {
    let currentOver = inn.legalBalls / 6;
    let currentBall = inn.legalBalls % 6;

    var runsScored : Nat = 0;
    var isLegal = true;
    var newExtras = inn.extras;
    var newWickets = inn.wickets;
    var newBatsmen = ensureBatsman(inn.batsmen, batsmanName);
    var newBowlers = inn.bowlers;
    var newStriker = inn.currentStriker;
    var newNonStriker = inn.currentNonStriker;
    var newNeedNewBatsman = false;

    switch (kind) {
      case (#run(r)) {
        runsScored := r;
        newBatsmen := updateBatsman(newBatsmen, batsmanName, func b = {
          b with
          runs = b.runs + r;
          balls = b.balls + 1;
          fours = b.fours + (if (r == 4) 1 else 0);
          sixes = b.sixes + (if (r == 6) 1 else 0);
          didBat = true;
        });
        newBowlers := updateBowler(newBowlers, bowlerName, func bw = {
          bw with runsConceded = bw.runsConceded + r; legalBalls = bw.legalBalls + 1;
        });
        if (r % 2 == 1) {
          newStriker := inn.currentNonStriker;
          newNonStriker := inn.currentStriker;
        };
      };
      case (#wide) {
        isLegal := false;
        runsScored := 1;
        newExtras := { newExtras with wides = newExtras.wides + 1 };
        newBowlers := updateBowler(newBowlers, bowlerName, func bw = {
          bw with runsConceded = bw.runsConceded + 1; wides = bw.wides + 1;
        });
      };
      case (#noBall) {
        isLegal := false;
        runsScored := 1;
        newExtras := { newExtras with noBalls = newExtras.noBalls + 1 };
        newBatsmen := updateBatsman(newBatsmen, batsmanName, func b = {
          b with balls = b.balls + 1; didBat = true;
        });
        newBowlers := updateBowler(newBowlers, bowlerName, func bw = {
          bw with runsConceded = bw.runsConceded + 1; noBalls = bw.noBalls + 1;
        });
      };
      case (#bye(r)) {
        runsScored := r;
        newExtras := { newExtras with byes = newExtras.byes + r };
        newBatsmen := updateBatsman(newBatsmen, batsmanName, func b = {
          b with balls = b.balls + 1; didBat = true;
        });
        newBowlers := updateBowler(newBowlers, bowlerName, func bw = {
          bw with legalBalls = bw.legalBalls + 1;
        });
        if (r % 2 == 1) {
          newStriker := inn.currentNonStriker;
          newNonStriker := inn.currentStriker;
        };
      };
      case (#legBye(r)) {
        runsScored := r;
        newExtras := { newExtras with legByes = newExtras.legByes + r };
        newBatsmen := updateBatsman(newBatsmen, batsmanName, func b = {
          b with balls = b.balls + 1; didBat = true;
        });
        newBowlers := updateBowler(newBowlers, bowlerName, func bw = {
          bw with legalBalls = bw.legalBalls + 1;
        });
        if (r % 2 == 1) {
          newStriker := inn.currentNonStriker;
          newNonStriker := inn.currentStriker;
        };
      };
      case (#wicket(w)) {
        if (wicketMode) {
          newWickets := inn.wickets + 1;
          let dismissal = w.dismissalType # (switch (w.fielder) {
            case (?f) " (" # f # ")";
            case null "";
          });
          newBatsmen := updateBatsman(newBatsmen, batsmanName, func b = {
            b with isOut = true; dismissalInfo = dismissal; balls = b.balls + 1; didBat = true;
          });
          newBowlers := updateBowler(newBowlers, bowlerName, func bw = {
            bw with wickets = bw.wickets + 1; legalBalls = bw.legalBalls + 1;
          });
          newNeedNewBatsman := true;
        } else {
          // wicketMode off: treat as dot ball
          newBatsmen := updateBatsman(newBatsmen, batsmanName, func b = {
            b with balls = b.balls + 1; didBat = true;
          });
          newBowlers := updateBowler(newBowlers, bowlerName, func bw = {
            bw with legalBalls = bw.legalBalls + 1;
          });
        };
      };
    };

    let newLegalBalls = if (isLegal) inn.legalBalls + 1 else inn.legalBalls;
    let newTotalRuns = inn.totalRuns + runsScored;

    var newNeedNewBowler = false;
    if (isLegal and (newLegalBalls % 6 == 0) and newLegalBalls > 0) {
      let tmp = newStriker;
      newStriker := newNonStriker;
      newNonStriker := tmp;
      newNeedNewBowler := true;
    };

    let maxBalls = totalOvers * 6;
    let wicketLimit = if (customWickets > 0) customWickets
                      else if (playerCount > 1) playerCount - 1
                      else 10;
    let allOut = if (wicketMode) {
      if (lastManStand) newWickets >= playerCount
      else newWickets >= wicketLimit
    } else false;
    let oversUp = newLegalBalls >= maxBalls;
    let targetChased = switch (inn.target) {
      case (?t) newTotalRuns >= t;
      case null false;
    };
    let inningsComplete = allOut or oversUp or targetChased;

    let event : BallEvent = {
      over = currentOver; ball = currentBall;
      batsmanName; bowlerName; kind; runsScored; isLegal;
    };

    let allEvents = inn.events.concat([event]);
    let eventCount = allEvents.size();
    let trimmedEvents = if (eventCount > 60)
      allEvents.sliceToArray(eventCount - 60, eventCount)
    else allEvents;

    {
      inn with
      totalRuns = newTotalRuns;
      wickets = newWickets;
      legalBalls = newLegalBalls;
      extras = newExtras;
      batsmen = newBatsmen;
      bowlers = newBowlers;
      currentStriker = newStriker;
      currentNonStriker = newNonStriker;
      events = trimmedEvents;
      isComplete = inningsComplete;
      needNewBowler = if (inningsComplete) false else newNeedNewBowler;
      needNewBatsman = if (inningsComplete) false else newNeedNewBatsman;
    };
  };

  func computeResult(m : Match) : Text {
    if (m.innings.size() < 2) return "";
    let inn1 = m.innings[0];
    let inn2 = m.innings[1];
    if (inn2.totalRuns >= inn1.totalRuns + 1) {
      let playersInTeam = if (inn2.battingTeam == m.team1) m.team1Players.size() else m.team2Players.size();
      let wicketLimit = if (m.customWickets > 0) m.customWickets
                        else if (playersInTeam > 1) playersInTeam - 1
                        else 10;
      let wicketsLeft : Nat = if (inn2.wickets < wicketLimit) wicketLimit - inn2.wickets else 0;
      inn2.battingTeam # " won by " # wicketsLeft.toText() # " wicket" # (if (wicketsLeft == 1) "" else "s");
    } else if (inn1.totalRuns > inn2.totalRuns) {
      let diff = inn1.totalRuns - inn2.totalRuns;
      inn1.battingTeam # " won by " # diff.toText() # " run" # (if (diff == 1) "" else "s");
    } else {
      "Match tied";
    };
  };

  func updateInnings(innings : [Innings], idx : Nat, newInn : Innings) : [Innings] {
    innings.mapEntries(func(inn, i) {
      if (i == idx) newInn else inn;
    });
  };

  // ─── Public API ──────────────────────────────────────────────────────────

  public func createMatch(
    team1 : Text, team2 : Text,
    team1Players : [Text], team2Players : [Text],
    totalOvers : Nat, ballType : Text,
    tossWinner : Text, tossDecision : Text,
    maxOversPerBowler : Nat, lastManStand : Bool,
    wicketMode : Bool, customWickets : Nat
  ) : async { matchId : Text; scorerToken : Text } {
    matchCounter += 1;
    let id = "M" # matchCounter.toText();
    let token = genToken(matchCounter);
    let m : Match = {
      id; team1; team2; team1Players; team2Players;
      totalOvers; ballType; tossWinner; tossDecision;
      scorerToken = token;
      innings = [];
      currentInnings = 0;
      status = "setup";
      result = "";
      createdAt = Time.now();
      aiSummary = "";
      maxOversPerBowler;
      lastManStand;
      wicketMode;
      customWickets;
    };
    matchesV2.add(id, m);
    { matchId = id; scorerToken = token };
  };

  public query func getMatch(matchId : Text) : async ?Match {
    matchesV2.get(matchId);
  };

  public query func getAllMatches() : async [MatchSummary] {
    let all = matchesV2.values().toArray();
    let sorted = all.sort(func(a : Match, b : Match) : Order.Order {
      if (a.createdAt > b.createdAt) #less
      else if (a.createdAt < b.createdAt) #greater
      else #equal
    });
    sorted.map(func m : MatchSummary {
      let s1 = if (m.innings.size() > 0) inningsScore(m.innings[0]) else "-";
      let s2 = if (m.innings.size() > 1) inningsScore(m.innings[1]) else "-";
      { id = m.id; team1 = m.team1; team2 = m.team2;
        status = m.status; result = m.result;
        score1 = s1; score2 = s2; createdAt = m.createdAt };
    });
  };

  public func startInnings(
    matchId : Text, scorerToken : Text,
    striker : Text, nonStriker : Text, bowler : Text
  ) : async { ok : Bool; message : Text } {
    switch (matchesV2.get(matchId)) {
      case null { { ok = false; message = "Match not found" } };
      case (?m) {
        if (m.scorerToken != scorerToken) return { ok = false; message = "Unauthorized" };
        if (m.status == "complete") return { ok = false; message = "Match already complete" };
        let innIdx = m.currentInnings;
        if (innIdx >= 2) return { ok = false; message = "Both innings played" };
        let (batting, bowling) = if (innIdx == 0) {
          if (m.tossDecision == "bat")
            (m.tossWinner, if (m.tossWinner == m.team1) m.team2 else m.team1)
          else
            (if (m.tossWinner == m.team1) m.team2 else m.team1, m.tossWinner)
        } else {
          let inn1 = m.innings[0];
          (inn1.bowlingTeam, inn1.battingTeam)
        };
        let target : ?Nat = if (innIdx == 1) ?(m.innings[0].totalRuns + 1) else null;
        let battingPlayers = if (batting == m.team1) m.team1Players else m.team2Players;
        var initBatsmen = battingPlayers.map(emptyBatsman);
        initBatsmen := updateBatsman(initBatsmen, striker, func b = { b with didBat = true });
        initBatsmen := updateBatsman(initBatsmen, nonStriker, func b = { b with didBat = true });
        let newInn : Innings = {
          battingTeam = batting; bowlingTeam = bowling;
          totalRuns = 0; wickets = 0; legalBalls = 0;
          extras = { wides = 0; noBalls = 0; byes = 0; legByes = 0 };
          batsmen = initBatsmen;
          bowlers = [emptyBowler(bowler)];
          currentStriker = striker; currentNonStriker = nonStriker;
          currentBowler = bowler;
          events = []; isComplete = false; target;
          needNewBowler = false; needNewBatsman = false;
        };
        let updated : Match = { m with innings = m.innings.concat([newInn]); status = "live" };
        matchesV2.add(matchId, updated);
        { ok = true; message = "Innings started" };
      };
    };
  };

  public func addBallEvent(
    matchId : Text, scorerToken : Text,
    kind : BallEventKind, batsmanName : Text, bowlerName : Text
  ) : async { ok : Bool; message : Text; match : ?Match } {
    switch (matchesV2.get(matchId)) {
      case null { { ok = false; message = "Match not found"; match = null } };
      case (?m) {
        if (m.scorerToken != scorerToken) return { ok = false; message = "Unauthorized"; match = null };
        if (m.status != "live") return { ok = false; message = "Match not live"; match = null };
        let innIdx = m.currentInnings;
        if (innIdx >= m.innings.size()) return { ok = false; message = "No active innings"; match = null };
        let inn = m.innings[innIdx];
        if (inn.isComplete) return { ok = false; message = "Innings complete"; match = null };
        if (inn.needNewBowler) return { ok = false; message = "Select new bowler first"; match = null };
        if (inn.needNewBatsman) return { ok = false; message = "Select new batsman first"; match = null };
        // Enforce bowler over limit
        if (m.maxOversPerBowler > 0) {
          switch (kind) {
            case (#wide) {};
            case (#noBall) {};
            case (_) {
              let bl = bowlerLegalBallCount(inn.bowlers, bowlerName);
              if (bl >= m.maxOversPerBowler * 6) {
                return { ok = false; message = bowlerName # " has reached the max overs limit"; match = null };
              };
            };
          };
        };
        let playerCount = if (inn.battingTeam == m.team1) m.team1Players.size() else m.team2Players.size();
        let updatedInn = applyEvent(inn, kind, batsmanName, bowlerName, m.totalOvers, m.wicketMode, m.lastManStand, m.customWickets, playerCount);
        let newInnings = updateInnings(m.innings, innIdx, updatedInn);
        var newStatus = m.status;
        var newCurrentInnings = m.currentInnings;
        var newResult = m.result;
        if (updatedInn.isComplete) {
          if (innIdx == 0) {
            newStatus := "innings_break";
            newCurrentInnings := 1;
          } else {
            newStatus := "complete";
            let tempMatch : Match = { m with innings = newInnings; status = "complete" };
            newResult := computeResult(tempMatch);
          };
        };
        let updated : Match = { m with innings = newInnings; status = newStatus; currentInnings = newCurrentInnings; result = newResult };
        matchesV2.add(matchId, updated);
        { ok = true; message = "Ball recorded"; match = ?updated };
      };
    };
  };

  public func undoLastBall(
    matchId : Text, scorerToken : Text
  ) : async { ok : Bool; message : Text; match : ?Match } {
    switch (matchesV2.get(matchId)) {
      case null { { ok = false; message = "Match not found"; match = null } };
      case (?m) {
        if (m.scorerToken != scorerToken) return { ok = false; message = "Unauthorized"; match = null };
        let innIdx = m.currentInnings;
        if (innIdx >= m.innings.size()) return { ok = false; message = "No innings"; match = null };
        let inn = m.innings[innIdx];
        if (inn.events.size() == 0) return { ok = false; message = "No events to undo"; match = null };
        let lastIdx = inn.events.size() - 1;
        let last = inn.events[lastIdx];
        let remaining = inn.events.sliceToArray(0, lastIdx);
        let newRuns = if (inn.totalRuns >= last.runsScored) inn.totalRuns - last.runsScored else 0;
        let newLegal = if (last.isLegal and inn.legalBalls > 0) inn.legalBalls - 1 else inn.legalBalls;
        var newWickets = inn.wickets;
        var newBatsmen = inn.batsmen;
        var newBowlers = inn.bowlers;
        var newExtras = inn.extras;
        switch (last.kind) {
          case (#wicket(_)) {
            newWickets := if (inn.wickets > 0) inn.wickets - 1 else 0;
            newBatsmen := updateBatsman(newBatsmen, last.batsmanName, func b = {
              b with isOut = false; dismissalInfo = "";
                     balls = if (b.balls > 0) b.balls - 1 else 0;
            });
            newBowlers := updateBowler(newBowlers, last.bowlerName, func bw = {
              bw with wickets = if (bw.wickets > 0) bw.wickets - 1 else 0;
                       legalBalls = if (bw.legalBalls > 0) bw.legalBalls - 1 else 0;
            });
          };
          case (#run(r)) {
            newBatsmen := updateBatsman(newBatsmen, last.batsmanName, func b = {
              b with runs = if (b.runs >= r) b.runs - r else 0;
                     balls = if (b.balls > 0) b.balls - 1 else 0;
                     fours = if (r == 4 and b.fours > 0) b.fours - 1 else b.fours;
                     sixes = if (r == 6 and b.sixes > 0) b.sixes - 1 else b.sixes;
            });
            newBowlers := updateBowler(newBowlers, last.bowlerName, func bw = {
              bw with runsConceded = if (bw.runsConceded >= r) bw.runsConceded - r else 0;
                       legalBalls = if (bw.legalBalls > 0) bw.legalBalls - 1 else 0;
            });
          };
          case (#wide) {
            newExtras := { newExtras with wides = if (newExtras.wides > 0) newExtras.wides - 1 else 0 };
            newBowlers := updateBowler(newBowlers, last.bowlerName, func bw = {
              bw with runsConceded = if (bw.runsConceded > 0) bw.runsConceded - 1 else 0;
                       wides = if (bw.wides > 0) bw.wides - 1 else 0;
            });
          };
          case (#noBall) {
            newExtras := { newExtras with noBalls = if (newExtras.noBalls > 0) newExtras.noBalls - 1 else 0 };
            newBatsmen := updateBatsman(newBatsmen, last.batsmanName, func b = {
              b with balls = if (b.balls > 0) b.balls - 1 else 0;
            });
            newBowlers := updateBowler(newBowlers, last.bowlerName, func bw = {
              bw with runsConceded = if (bw.runsConceded > 0) bw.runsConceded - 1 else 0;
                       noBalls = if (bw.noBalls > 0) bw.noBalls - 1 else 0;
            });
          };
          case (#bye(r)) {
            newExtras := { newExtras with byes = if (newExtras.byes >= r) newExtras.byes - r else 0 };
            newBatsmen := updateBatsman(newBatsmen, last.batsmanName, func b = {
              b with balls = if (b.balls > 0) b.balls - 1 else 0;
            });
            newBowlers := updateBowler(newBowlers, last.bowlerName, func bw = {
              bw with legalBalls = if (bw.legalBalls > 0) bw.legalBalls - 1 else 0;
            });
          };
          case (#legBye(r)) {
            newExtras := { newExtras with legByes = if (newExtras.legByes >= r) newExtras.legByes - r else 0 };
            newBatsmen := updateBatsman(newBatsmen, last.batsmanName, func b = {
              b with balls = if (b.balls > 0) b.balls - 1 else 0;
            });
            newBowlers := updateBowler(newBowlers, last.bowlerName, func bw = {
              bw with legalBalls = if (bw.legalBalls > 0) bw.legalBalls - 1 else 0;
            });
          };
        };
        let updatedInn : Innings = {
          inn with
          totalRuns = newRuns; wickets = newWickets; legalBalls = newLegal;
          extras = newExtras; batsmen = newBatsmen; bowlers = newBowlers;
          events = remaining; isComplete = false;
          needNewBowler = false; needNewBatsman = false;
        };
        let newInnings = updateInnings(m.innings, innIdx, updatedInn);
        let updated : Match = { m with innings = newInnings; status = "live" };
        matchesV2.add(matchId, updated);
        { ok = true; message = "Last ball undone"; match = ?updated };
      };
    };
  };

  public func selectNewBowler(
    matchId : Text, scorerToken : Text, bowlerName : Text
  ) : async { ok : Bool; message : Text } {
    switch (matchesV2.get(matchId)) {
      case null { { ok = false; message = "Match not found" } };
      case (?m) {
        if (m.scorerToken != scorerToken) return { ok = false; message = "Unauthorized" };
        let innIdx = m.currentInnings;
        if (innIdx >= m.innings.size()) return { ok = false; message = "No innings" };
        let inn = m.innings[innIdx];
        let newBowlers = ensureBowler(inn.bowlers, bowlerName);
        let updatedInn : Innings = { inn with currentBowler = bowlerName; bowlers = newBowlers; needNewBowler = false };
        let newInnings = updateInnings(m.innings, innIdx, updatedInn);
        matchesV2.add(matchId, { m with innings = newInnings });
        { ok = true; message = "Bowler selected" };
      };
    };
  };

  public func selectNewBatsman(
    matchId : Text, scorerToken : Text, batsmanName : Text, position : Text
  ) : async { ok : Bool; message : Text } {
    switch (matchesV2.get(matchId)) {
      case null { { ok = false; message = "Match not found" } };
      case (?m) {
        if (m.scorerToken != scorerToken) return { ok = false; message = "Unauthorized" };
        let innIdx = m.currentInnings;
        if (innIdx >= m.innings.size()) return { ok = false; message = "No innings" };
        let inn = m.innings[innIdx];
        let newStriker = if (position == "striker") batsmanName else inn.currentStriker;
        let newNonStriker = if (position == "nonstriker") batsmanName else inn.currentNonStriker;
        let newBatsmen = updateBatsman(inn.batsmen, batsmanName, func b = { b with didBat = true });
        let updatedInn : Innings = {
          inn with
          currentStriker = newStriker;
          currentNonStriker = newNonStriker;
          batsmen = newBatsmen;
          needNewBatsman = false;
        };
        let newInnings = updateInnings(m.innings, innIdx, updatedInn);
        matchesV2.add(matchId, { m with innings = newInnings });
        { ok = true; message = "Batsman selected" };
      };
    };
  };

  public func endMatch(
    matchId : Text, scorerToken : Text
  ) : async { ok : Bool; message : Text } {
    switch (matchesV2.get(matchId)) {
      case null { { ok = false; message = "Match not found" } };
      case (?m) {
        if (m.scorerToken != scorerToken) return { ok = false; message = "Unauthorized" };
        let result = computeResult(m);
        matchesV2.add(matchId, { m with status = "complete"; result });
        { ok = true; message = "Match ended" };
      };
    };
  };

  public func generateSummary(matchId : Text) : async Text {
    switch (matchesV2.get(matchId)) {
      case null { "Match not found" };
      case (?m) {
        let s1 = if (m.innings.size() > 0) inningsScore(m.innings[0]) else "Did not bat";
        let s2 = if (m.innings.size() > 1) inningsScore(m.innings[1]) else "Did not bat";
        let bat1 = if (m.innings.size() > 0) m.innings[0].battingTeam else m.team1;
        let bat2 = if (m.innings.size() > 1) m.innings[1].battingTeam else m.team2;
        let prompt = "Generate a concise cricket match summary (3-4 sentences). " #
          "Match: " # m.team1 # " vs " # m.team2 # ". " #
          "Format: " # m.totalOvers.toText() # " overs, " # m.ballType # " ball. " #
          "1st Innings (" # bat1 # "): " # s1 # ". " #
          "2nd Innings (" # bat2 # "): " # s2 # ". " #
          "Result: " # m.result # ". " #
          "Write like a newspaper match report. Keep it factual and brief.";
        let escapedPrompt = prompt.replace(#text "\"", "'");
        let body = "{\"contents\":[{\"parts\":[{\"text\":\"" # escapedPrompt # "\"}]}]}";
        let fallback = m.team1 # " vs " # m.team2 # ". " # bat1 # ": " # s1 # ". " # bat2 # ": " # s2 # ". " # m.result # ".";
        try {
          let response = await HttpOutcall.httpPostRequest(
            "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=GEMINI_API_KEY",
            [{ name = "Content-Type"; value = "application/json" }],
            body,
            transform
          );
          let parts = response.split(#text "\"text\": \"").toArray();
          if (parts.size() > 1) {
            let afterText = parts[1];
            let endParts = afterText.split(#text "\"").toArray();
            if (endParts.size() > 0 and endParts[0] != "") {
              let extracted = endParts[0];
              matchesV2.add(matchId, { m with aiSummary = extracted });
              return extracted;
            };
          };
          matchesV2.add(matchId, { m with aiSummary = fallback });
          fallback;
        } catch (_) {
          matchesV2.add(matchId, { m with aiSummary = fallback });
          fallback;
        };
      };
    };
  };

  public query func transform(input : HttpOutcall.TransformationInput) : async HttpOutcall.TransformationOutput {
    HttpOutcall.transform(input);
  };
};
