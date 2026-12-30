/** Local Monopoly-style rules. No UI, storage, network, or backend dependencies. */

export type PlayerTone = "indigo" | "emerald" | "amber" | "rose" | "slate";
export type MonopolyPhase = "roll" | "action" | "finished";
export type SpaceKind =
  | "go"
  | "property"
  | "railroad"
  | "utility"
  | "tax"
  | "chance"
  | "community"
  | "jail"
  | "parking"
  | "go-to-jail";

export interface MonopolyPlayer {
  id: string;
  userId: string | null;
  name: string;
  isBot: boolean;
  tone: PlayerTone;
  position: number;
  cash: number;
  properties: number[];
  inJail: boolean;
  jailTurns: number;
  bankrupt: boolean;
}

export interface MonopolySpace {
  index: number;
  name: string;
  kind: SpaceKind;
  price?: number;
  rent?: number;
  group?: string;
}

export interface PropertyState {
  ownerId: string;
  houses: number;
}

export interface GameEvent {
  id: string;
  text: string;
  timestamp: string;
}

export interface MonopolyGame {
  players: MonopolyPlayer[];
  currentPlayerIndex: number;
  dice: [number, number];
  phase: MonopolyPhase;
  turnNumber: number;
  properties: Record<string, PropertyState>;
  lastEvents: GameEvent[];
  lastCard: string | null;
  extraTurn: boolean;
  winnerId: string | null;
}

export interface GameOutcome {
  game: MonopolyGame;
  events: GameEvent[];
}

export const MONOPOLY_SPACES: MonopolySpace[] = [
  { index: 0, name: "GO", kind: "go" },
  { index: 1, name: "Mediterranean Avenue", kind: "property", price: 60, rent: 8, group: "brown" },
  { index: 2, name: "Community Chest", kind: "community" },
  { index: 3, name: "Baltic Avenue", kind: "property", price: 60, rent: 12, group: "brown" },
  { index: 4, name: "Income Tax", kind: "tax", price: 200 },
  { index: 5, name: "Reading Railroad", kind: "railroad", price: 200, rent: 25 },
  { index: 6, name: "Oriental Avenue", kind: "property", price: 100, rent: 16, group: "light-blue" },
  { index: 7, name: "Chance", kind: "chance" },
  { index: 8, name: "Vermont Avenue", kind: "property", price: 100, rent: 16, group: "light-blue" },
  { index: 9, name: "Connecticut Avenue", kind: "property", price: 120, rent: 20, group: "light-blue" },
  { index: 10, name: "Jail · Just visiting", kind: "jail" },
  { index: 11, name: "St. Charles Place", kind: "property", price: 140, rent: 24, group: "pink" },
  { index: 12, name: "Electric Company", kind: "utility", price: 150, rent: 30 },
  { index: 13, name: "States Avenue", kind: "property", price: 140, rent: 24, group: "pink" },
  { index: 14, name: "Virginia Avenue", kind: "property", price: 160, rent: 28, group: "pink" },
  { index: 15, name: "Pennsylvania Railroad", kind: "railroad", price: 200, rent: 25 },
  { index: 16, name: "St. James Place", kind: "property", price: 180, rent: 32, group: "orange" },
  { index: 17, name: "Community Chest", kind: "community" },
  { index: 18, name: "Tennessee Avenue", kind: "property", price: 180, rent: 32, group: "orange" },
  { index: 19, name: "New York Avenue", kind: "property", price: 200, rent: 36, group: "orange" },
  { index: 20, name: "Free Parking", kind: "parking" },
  { index: 21, name: "Kentucky Avenue", kind: "property", price: 220, rent: 40, group: "red" },
  { index: 22, name: "Chance", kind: "chance" },
  { index: 23, name: "Indiana Avenue", kind: "property", price: 220, rent: 40, group: "red" },
  { index: 24, name: "Illinois Avenue", kind: "property", price: 240, rent: 44, group: "red" },
  { index: 25, name: "B&O Railroad", kind: "railroad", price: 200, rent: 25 },
  { index: 26, name: "Atlantic Avenue", kind: "property", price: 260, rent: 48, group: "yellow" },
  { index: 27, name: "Ventnor Avenue", kind: "property", price: 260, rent: 48, group: "yellow" },
  { index: 28, name: "Water Works", kind: "utility", price: 150, rent: 30 },
  { index: 29, name: "Marvin Gardens", kind: "property", price: 280, rent: 52, group: "yellow" },
  { index: 30, name: "Go To Jail", kind: "go-to-jail" },
  { index: 31, name: "Pacific Avenue", kind: "property", price: 300, rent: 56, group: "green" },
  { index: 32, name: "North Carolina Avenue", kind: "property", price: 300, rent: 56, group: "green" },
  { index: 33, name: "Community Chest", kind: "community" },
  { index: 34, name: "Pennsylvania Avenue", kind: "property", price: 320, rent: 60, group: "green" },
  { index: 35, name: "Short Line", kind: "railroad", price: 200, rent: 25 },
  { index: 36, name: "Chance", kind: "chance" },
  { index: 37, name: "Park Place", kind: "property", price: 350, rent: 70, group: "dark-blue" },
  { index: 38, name: "Luxury Tax", kind: "tax", price: 100 },
  { index: 39, name: "Boardwalk", kind: "property", price: 400, rent: 80, group: "dark-blue" },
];

const TONES: PlayerTone[] = ["indigo", "emerald", "amber", "rose", "slate"];
const clone = <T>(value: T): T => JSON.parse(JSON.stringify(value)) as T;
const eventId = () => globalThis.crypto?.randomUUID?.() ?? Math.random().toString(36).slice(2);

export function createPlayer(
  id: string,
  name: string,
  userId: string | null,
  isBot: boolean,
  index: number,
): MonopolyPlayer {
  return {
    id,
    userId,
    name,
    isBot,
    tone: TONES[index % TONES.length] ?? "indigo",
    position: 0,
    cash: 1500,
    properties: [],
    inJail: false,
    jailTurns: 0,
    bankrupt: false,
  };
}

export function createMonopolyGame(players: MonopolyPlayer[]): MonopolyGame {
  return {
    players: clone(players).map((player) => ({
      ...player,
      position: 0,
      cash: 1500,
      properties: [],
      inJail: false,
      jailTurns: 0,
      bankrupt: false,
    })),
    currentPlayerIndex: 0,
    dice: [0, 0],
    phase: "roll",
    turnNumber: 1,
    properties: {},
    lastEvents: [],
    lastCard: null,
    extraTurn: false,
    winnerId: null,
  };
}

function currentPlayer(game: MonopolyGame): MonopolyPlayer {
  const player = game.players[game.currentPlayerIndex];
  if (!player) throw new Error("No active player");
  return player;
}

function spaceAt(index: number): MonopolySpace {
  const space = MONOPOLY_SPACES[index];
  if (!space) throw new Error("Unknown board space");
  return space;
}

function emit(game: MonopolyGame, events: GameEvent[], text: string) {
  const event = { id: `game-event-${eventId()}`, text, timestamp: new Date().toISOString() };
  events.push(event);
  game.lastEvents = [event, ...game.lastEvents].slice(0, 30);
}

function ownerOf(game: MonopolyGame, index: number): MonopolyPlayer | undefined {
  const property = game.properties[String(index)];
  return property ? game.players.find((player) => player.id === property.ownerId) : undefined;
}

function releaseProperties(game: MonopolyGame, player: MonopolyPlayer) {
  for (const [key, property] of Object.entries(game.properties)) {
    if (property.ownerId === player.id) delete game.properties[key];
  }
  player.properties = [];
}

function checkWinner(game: MonopolyGame, events: GameEvent[]) {
  const solvent = game.players.filter((player) => !player.bankrupt);
  if (solvent.length === 1 && game.players.length > 1) {
    const winner = solvent[0];
    if (winner) {
      game.winnerId = winner.id;
      game.phase = "finished";
      emit(game, events, `${winner.name} wins the game.`);
    }
  }
}

function pay(game: MonopolyGame, events: GameEvent[], player: MonopolyPlayer, amount: number, to?: MonopolyPlayer) {
  player.cash -= amount;
  if (to && !to.bankrupt) to.cash += amount;
  if (player.cash < 0) {
    player.cash = 0;
    player.bankrupt = true;
    releaseProperties(game, player);
    emit(game, events, `${player.name} is out of cash and leaves the game.`);
    checkWinner(game, events);
  }
}

function moveBy(game: MonopolyGame, events: GameEvent[], player: MonopolyPlayer, steps: number) {
  const previous = player.position;
  const next = (previous + steps) % MONOPOLY_SPACES.length;
  if (next < previous) {
    player.cash += 200;
    emit(game, events, `${player.name} passes GO and collects $200.`);
  }
  player.position = next;
  emit(game, events, `${player.name} lands on ${spaceAt(next).name}.`);
}

function drawCard(game: MonopolyGame, events: GameEvent[], player: MonopolyPlayer, random: () => number) {
  const cards = [
    { text: "LAN troubleshooting commendation. Collect $50.", cash: 50 },
    { text: "Office supplies reimbursement. Collect $25.", cash: 25 },
    { text: "Team lunch contribution. Pay $40.", cash: -40 },
    { text: "Hardware repair invoice. Pay $75.", cash: -75 },
    { text: "Training grant approved. Collect $100.", cash: 100 },
  ];
  const card = cards[Math.floor(random() * cards.length)] ?? cards[0]!;
  game.lastCard = card.text;
  emit(game, events, `${player.name}: ${card.text}`);
  if (card.cash > 0) player.cash += card.cash;
  if (card.cash < 0) pay(game, events, player, Math.abs(card.cash));
}

function resolveSpace(game: MonopolyGame, events: GameEvent[], player: MonopolyPlayer, random: () => number) {
  const space = spaceAt(player.position);
  if (space.kind === "go-to-jail") {
    player.position = 10;
    player.inJail = true;
    player.jailTurns = 0;
    game.extraTurn = false;
    emit(game, events, `${player.name} goes to Jail.`);
    return;
  }
  if (space.kind === "tax") {
    const amount = space.price ?? 100;
    emit(game, events, `${player.name} pays $${amount} in taxes.`);
    pay(game, events, player, amount);
    return;
  }
  if (space.kind === "chance" || space.kind === "community") {
    drawCard(game, events, player, random);
    return;
  }
  if (space.kind === "property" || space.kind === "railroad" || space.kind === "utility") {
    const property = game.properties[String(space.index)];
    if (!property) {
      emit(game, events, `${space.name} is available for $${space.price ?? 0}.`);
      return;
    }
    const owner = ownerOf(game, space.index);
    if (owner && owner.id !== player.id) {
      const rent = space.rent ?? 25;
      emit(game, events, `${player.name} pays ${owner.name} $${rent} rent.`);
      pay(game, events, player, rent, owner);
      return;
    }
    emit(game, events, `${player.name} is visiting their own property.`);
    return;
  }
  if (space.kind === "parking") emit(game, events, `${player.name} takes a breather at Free Parking.`);
  if (space.kind === "jail") emit(game, events, `${player.name} is just visiting Jail.`);
}

export function rollMonopolyDice(
  source: MonopolyGame,
  playerId: string,
  random: () => number = Math.random,
): GameOutcome {
  const game = clone(source);
  const events: GameEvent[] = [];
  if (game.phase === "finished") throw new Error("This game has finished.");
  if (game.phase !== "roll") throw new Error("Finish the current action before rolling again.");
  const player = currentPlayer(game);
  if (player.id !== playerId) throw new Error("It is not this player’s turn.");
  if (player.bankrupt) throw new Error("A bankrupt player cannot roll.");
  const first = Math.floor(random() * 6) + 1;
  const second = Math.floor(random() * 6) + 1;
  game.dice = [first, second];
  game.extraTurn = first === second;
  game.lastCard = null;
  emit(game, events, `${player.name} rolls ${first} + ${second}.`);

  if (player.inJail) {
    if (first === second) {
      player.inJail = false;
      player.jailTurns = 0;
      emit(game, events, `${player.name} rolls doubles and leaves Jail.`);
    } else {
      player.jailTurns += 1;
      game.extraTurn = false;
      if (player.jailTurns >= 3) {
        player.inJail = false;
        player.jailTurns = 0;
        emit(game, events, `${player.name} pays $50 and leaves Jail.`);
        pay(game, events, player, 50);
      } else {
        emit(game, events, `${player.name} stays in Jail for this turn.`);
        game.phase = "action";
        return { game, events };
      }
    }
  }

  moveBy(game, events, player, first + second);
  resolveSpace(game, events, player, random);
  game.phase = game.phase === "finished" ? "finished" : "action";
  return { game, events };
}

export function buyMonopolyProperty(source: MonopolyGame, playerId: string): GameOutcome {
  const game = clone(source);
  const events: GameEvent[] = [];
  const player = currentPlayer(game);
  if (game.phase !== "action") throw new Error("Roll before buying a property.");
  if (player.id !== playerId) throw new Error("It is not this player’s turn.");
  const space = spaceAt(player.position);
  if (!(["property", "railroad", "utility"] as SpaceKind[]).includes(space.kind)) {
    throw new Error("This space cannot be purchased.");
  }
  const price = space.price ?? 0;
  if (game.properties[String(space.index)]) throw new Error("This property already has an owner.");
  if (player.cash < price) throw new Error("Not enough cash for this property.");
  player.cash -= price;
  player.properties.push(space.index);
  game.properties[String(space.index)] = { ownerId: player.id, houses: 0 };
  emit(game, events, `${player.name} buys ${space.name} for $${price}.`);
  return { game, events };
}

export function endMonopolyTurn(source: MonopolyGame, playerId: string): GameOutcome {
  const game = clone(source);
  const events: GameEvent[] = [];
  const player = currentPlayer(game);
  if (game.phase !== "action") throw new Error("There is no action to finish.");
  if (player.id !== playerId) throw new Error("It is not this player’s turn.");
  if (game.extraTurn && !player.inJail && !player.bankrupt) {
    game.extraTurn = false;
    game.phase = "roll";
    emit(game, events, `${player.name} rolled doubles and plays again.`);
    return { game, events };
  }
  game.extraTurn = false;
  game.lastCard = null;
  let nextIndex = game.currentPlayerIndex;
  for (let count = 0; count < game.players.length; count += 1) {
    nextIndex = (nextIndex + 1) % game.players.length;
    const next = game.players[nextIndex];
    if (next && !next.bankrupt) break;
  }
  game.currentPlayerIndex = nextIndex;
  game.turnNumber += 1;
  game.dice = [0, 0];
  game.phase = "roll";
  const next = currentPlayer(game);
  emit(game, events, `It is now ${next.name}’s turn.`);
  return { game, events };
}

export function runMonopolyBotTurn(source: MonopolyGame, random: () => number = Math.random): GameOutcome {
  const player = currentPlayer(source);
  if (!player.isBot) throw new Error("The current player is not a bot.");
  let outcome = rollMonopolyDice(source, player.id, random);
  const events = [...outcome.events];
  if (outcome.game.phase === "finished") return { game: outcome.game, events };
  const current = currentPlayer(outcome.game);
  const space = spaceAt(current.position);
  const price = space.price ?? 0;
  if (
    outcome.game.phase === "action" &&
    (space.kind === "property" || space.kind === "railroad" || space.kind === "utility") &&
    !outcome.game.properties[String(space.index)] &&
    current.cash >= price + 150
  ) {
    const bought = buyMonopolyProperty(outcome.game, current.id);
    outcome = bought;
    events.push(...bought.events);
  }
  if (outcome.game.phase === "action") {
    const ended = endMonopolyTurn(outcome.game, current.id);
    outcome = ended;
    events.push(...ended.events);
  }
  return { game: outcome.game, events };
}
