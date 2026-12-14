// Messages of the game WebSocket (/api/arena/ws). Each one has a kind in `t`.
// Server -> client: the maps the server builds in server/arena_room.go, arena_http.go, arena.go, football.go, tennis.go.
// Client -> server: inMsg in server/arena.go. The bot judges (ArenaRef, FootRef, TnJudge) emit the same messages locally.

// ---------------- server -> client: room and lobby (arena_room.go, arena_http.go) ----------------
interface RoomPlayer { id: number; name: string; hero: string; pre: string; ready: boolean; on: boolean }
interface RoomMsg {
  t: 'room'; id: string; arena: number; quick: boolean; coop: boolean;
  mode: string;   // '' arena | 'coop' | a mini-game: 'foot' | 'tennis'
  state: 'lobby' | 'countdown' | 'match' | 'end' | 'closed'; you: number; players: (RoomPlayer | null)[];
}
interface CountMsg { t: 'count'; n: number }
interface QueueMsg { t: 'queue' }
interface StartMsg { t: 'start'; arena: number; you: number; mode?: string; coop?: boolean; resume?: boolean }
interface GoneMsg { t: 'gone'; s: number }
interface ErrMsg { t: 'err'; e: 'auth' | 'mode' | 'nf' | 'full' | 'busy' }
interface WaitMsg { t: 'wait'; s: number; left: number }
interface ResumeMsg { t: 'resume' }
interface RematchMsg { t: 'rematch'; s: number }
interface PongMsg { t: 'P'; c: number }
// the other player's hero state, relayed in fights and in football
interface OppStateMsg { t: 'o'; x: number; y: number; vx: number; a: number; f: number; l: number; n: number }
// added by the room to every 'end'; wins: the player's total, only when the store counted the match
interface Reward { dia: number; capped: boolean; wins?: number }
type LobbyServerMsg = RoomMsg | CountMsg | QueueMsg | StartMsg | GoneMsg | ErrMsg | WaitMsg | ResumeMsg | RematchMsg;

// ---------------- server -> client: arena fight (arena.go Referee) ----------------
type ArenaHitKind = 'atk' | 'slide' | 'hz' | 'sup';
interface RoundMsg { t: 'round'; n: number; wins: number[]; hp: number[]; sup: number[] }
interface GoMsg { t: 'go'; left: number }
interface TmMsg { t: 'tm'; left: number }
interface GoldMsg { t: 'gold' }
interface HpMsg { t: 'hp'; hp: number[]; sup: number[]; tgt: number; k: ArenaHitKind; src: number; dir: number }
// tx: Ilya's lightning spot only
interface SupMsg { t: 'sup'; s: number; h: string; x: number; y: number; f: number; tx?: number; sup: number[] }
interface HzRollMsg { t: 'hz'; id: number; k: 'roll'; dir: number; d: number }
interface HzPointMsg { t: 'hz'; id: number; k: 'pt'; x: number; web: number; d: number }
interface SlowMsg { t: 'slow'; tgt: number }
interface RendMsg { t: 'rend'; w: number; why: 'ko' | 'gold' | 'time'; wins: number[]; n: number; over: boolean }
interface ArenaEndMsg { t: 'end'; w: number; wins: number[]; why?: 'ko' | 'left'; reward?: Reward }
type ArenaServerMsg = RoundMsg | GoMsg | TmMsg | GoldMsg | HpMsg | SupMsg | HzRollMsg | HzPointMsg | SlowMsg | RendMsg | ArenaEndMsg | OppStateMsg;

// ---------------- server -> client: football (football.go) ----------------
interface KoMsg { t: 'ko'; sc: number[]; sup: number[]; left: number; gold: boolean }
interface FootGoalMsg { t: 'goal'; s: number; sc: number[] }
interface FxKickMsg { t: 'fx'; k: 'kick'; s: number; x: number; y: number; sup: number[] }
interface FxBrkMsg { t: 'fx'; k: 'brk'; s: number; x: number; y: number; sup?: undefined }
interface PopMsg { t: 'pop' }
type FbBlockWire = [id: number, s: number, col: number, row: number, crack: number, msLeft: number];
// u (built since the reload) and r (reload ms left) are not sent on a resume
interface BlkMsg { t: 'blk'; l: FbBlockWire[]; u?: number[]; r?: number[] }
// m: the ball's mood (FB_MOOD), g: slot + 1 of a super kick in flight, 0 = none
interface BallMsg { t: 'b'; x: number; y: number; vx: number; vy: number; m: number; g: number }
interface StunMsg { t: 'stun'; tgt: number }
interface TrapMsg { t: 'hz'; x: number; d: number }
interface StMsg { t: 'st'; sc: number[]; sup: number[]; left: number; gold: boolean; phase: 'idle' | 'go' | 'play' | 'goal' | 'end' }
interface FootEndMsg { t: 'end'; w: number; sc: number[]; why?: 'left'; reward?: Reward }
type FootServerMsg = KoMsg | GoMsg | TmMsg | GoldMsg | FootGoalMsg | FxKickMsg | FxBrkMsg | PopMsg | BlkMsg | BallMsg | StunMsg | TrapMsg | StMsg | FootEndMsg | OppStateMsg;

// ---------------- server -> client: tennis (tennis.go) ----------------
type TnWireBall = [x: number, y: number, vx: number, vy: number];
interface TscoreMsg { t: 'tscore'; sc: number[]; sup: number[] }
interface ServeMsg { t: 'serve'; s: number; b: TnWireBall }
// s: the next server, absent on the last point
interface PointMsg { t: 'point'; w: number; sc: number[]; s?: number }
interface TfixMsg { t: 'tfix'; live: boolean; b: TnWireBall }
// x: a super shot
interface ThMsg { t: 'th'; s: number; b: TnWireBall; x: boolean; sup: number[] }
interface TpMsg { t: 'tp'; x: number; y: number; f: number; a: number }
interface TstateMsg { t: 'tstate'; sc: number[]; sup: number[]; srv: number; live: boolean; b: TnWireBall }
interface TennisEndMsg { t: 'end'; w: number; sc: number[]; why?: 'left'; reward?: Reward }
type TennisServerMsg = TscoreMsg | ServeMsg | PointMsg | TfixMsg | ThMsg | TpMsg | TstateMsg | TennisEndMsg;

// ---------------- co-op: the server relays d from one client to the other as is ----------------
// v: the vehicle the partner sits in (COOP.vehState), drawn as a copy next to their hero
interface CoopVeh { t: string; fr: string; s: number; dx: number; dy: number; fx: number; ox: number; oy: number; an: number; z: number; cr: number }
interface CoopSt { k: 'st'; x: number; y: number; f: number; a: string; ko: number; w: number; v: CoopVeh | null }
type CoopData = CoopSt | { k: 'kill'; i: number; d: number } | { k: 'bd'; n: number } | { k: 'g' | 'ch'; i: number } | { k: 'next'; l: number }
  | { k: 'boss' | 'ko' | 'rev' | 'fin' };
interface CoopRelayMsg { t: 'c'; d: CoopData }

type ServerMsg = LobbyServerMsg | ArenaServerMsg | FootServerMsg | TennisServerMsg | CoopRelayMsg | PongMsg;

// ---------------- made by NET itself (online/net.ts) ----------------
interface NetStatusMsg { t: 'net'; on?: boolean; dead?: boolean }
interface PingMsg { t: 'ping'; ms: number }
type NetLocalMsg = NetStatusMsg | PingMsg;
// what NET.handler gets: NET answers 'P' itself
type NetMsg = Exclude<ServerMsg, PongMsg> | NetLocalMsg;
// what a match scene gets: the room mode decides which game's messages come
type ArenaNetMsg = ArenaServerMsg | LobbyServerMsg | NetLocalMsg;
type FootNetMsg = FootServerMsg | LobbyServerMsg | NetLocalMsg;
type TennisNetMsg = TennisServerMsg | LobbyServerMsg | NetLocalMsg;

// ---------------- client -> server (inMsg in server/arena.go) ----------------
// the first message; quick: the quick-match queue, else room (an invite room)
interface AuthMsg { t: 'auth'; init: string; room?: string; quick?: boolean; arena?: number; hero?: string; pre?: string; mode?: string }
type NetConnectOpts = Omit<AuthMsg, 't' | 'init'>;
interface PingOut { t: 'p'; c: number }
interface StateOut { t: 's'; x: number; y: number; vx: number; a: number; f: number; l: number; n: number }
interface HitOut { t: 'hit'; k: 'atk' | 'slide' }
interface SupOut { t: 'sup'; x: number; y: number; f: number }
// football: k 'sup' = a super kick
interface KickOut { t: 'k'; x: number; y: number; f: number; k: '' | 'sup' }
interface BuildOut { t: 'bld'; x: number; y: number; f: number }
interface TpOut { t: 'tp'; x: number; y: number; f: number; a: number }
interface ThOut { t: 'th'; d: TnHit }   // TnHit: online/tennis.ts
interface HeroOut { t: 'hero'; hero: string; pre: string }
interface ReadyOut { t: 'ready'; on: boolean }
interface CoopOut { t: 'c'; d: CoopData }
type ArenaClientMsg = StateOut | HitOut | SupOut;
type FootClientMsg = StateOut | KickOut | BuildOut;
type ClientMsg = AuthMsg | PingOut | ArenaClientMsg | KickOut | BuildOut | TpOut | ThOut | HeroOut | ReadyOut | CoopOut
  | { t: 'bg' | 'fg' | 'rematch' | 'leave' };

// a message the mirrored player (slot 1) flips between the local and the canonical frame (toC / fromC)
interface Mirrored { t: string; x?: number; tx?: number; vx?: number; f?: number; dir?: number }

// ---------------- HTTP: in-game invites (server/presence.go) ----------------
// type: '' a room invite (arena, coop or a mini-game) | ask | call | go | no | friend | friendok
interface Invite { id: number; from: number; name: string; room: string; arena: number; coop?: boolean; mode?: string; type?: string; lvl?: number; at: number }
interface JoinReq { to: number; type: 'ask' | 'call' | 'go' | 'no'; room?: string }
// a leaderboard row (server/store.go Entry)
interface BoardEntry { rank: number; id: number; name: string; photo?: string; avatar?: string; time_ms: number; diamonds: number; stars: number; me?: boolean }
interface FriendInfo { id: number; name: string; online: boolean; w?: string; lvl?: number; busy?: boolean }

// ---------------- scene data built from the room ----------------
interface MatchPlayer { name: string; hero: string; pre: string; id?: number; bot?: boolean }
interface MatchData { mode: 'bot' | 'net'; lvl: number; slot: number; mir?: boolean; me: MatchPlayer; opp: MatchPlayer; room?: string; quick?: boolean }
interface MatchResultData extends MatchData { win: boolean; reward: Reward | null; left: boolean }

// ---------------- HTTP: answers of the server (server/*.go) by path, for API.call ----------------
// id is a skin pre, price in Telegram Stars, gems in diamonds, world: a boss gift of that world
interface ShopItem { id: string; title: string; price: number; gems?: number; world?: number }
interface ShopUnlock { ok: boolean; item: string; new: boolean; owned: string[] }
interface ApiRes {
  '/api/hello': { id: number; name: string; wallet?: number };
  '/api/score': { best: { time_ms: number; diamonds: number; stars: number; at: string }; wallet?: number };
  '/api/leaderboard': { level: number; scope: string; entries: BoardEntry[] };
  '/api/shop/owned': { owned: string[]; items: ShopItem[]; currency: string };
  '/api/shop/invoice': { link: string; item: string; price: number };
  '/api/shop/gems': ShopUnlock;
  '/api/shop/gift': ShopUnlock;
  '/api/arena/room': { room: string };
  '/api/arena/invite': { sent: string };
  '/api/presence': { invites: Invite[] };
  '/api/join': { ok: boolean; at: number };
  '/api/players': { players: FriendInfo[] };
  '/api/friends': { friends: FriendInfo[]; code: string };
  '/api/friends/add': { ok: boolean; name: string };
  '/api/friends/request': { ok: boolean };
  '/api/friends/accept': { ok: boolean };
}
