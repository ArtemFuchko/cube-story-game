// Globals from lang.js, which loads before the game (dist/game.js).
declare function tr(s: string, ...args: unknown[]): string;
declare const LANG: { code: string; label: string; next(): void };
// the part of the CrazyGames SDK v3 the game calls (docs.crazygames.com/sdk); lang.js starts it and leaves the promise here
interface CgSdk {
  environment: string;
  game: { gameplayStart(): void; gameplayStop(): void; loadingStart(): void; loadingStop(): void; settings: { muteAudio: boolean }; addSettingsChangeListener(f: (s: { muteAudio: boolean }) => void): void };
}
interface Window { CSG_API_URL?: string; CSG_PLATFORM?: string; CG_SDK?: Promise<CgSdk | null>; ASSET_V?: Record<string, string>; Telegram?: { WebApp?: TgWebApp }; WEBP_OK?: boolean; LANG?: typeof LANG; webkitAudioContext?: typeof AudioContext }
// Arcade callbacks: the level code names the types of the two objects on the callback params (Phaser types them as any body or tile)
declare namespace Phaser.Physics.Arcade {
  interface Factory {
    collider<A = Phaser.Types.Physics.Arcade.GameObjectWithBody | Phaser.Tilemaps.Tile, B = Phaser.Types.Physics.Arcade.GameObjectWithBody | Phaser.Tilemaps.Tile>(object1: Phaser.Types.Physics.Arcade.ArcadeColliderType, object2: Phaser.Types.Physics.Arcade.ArcadeColliderType, collideCallback?: ((a: A, b: B) => void) | null, processCallback?: ((a: A, b: B) => boolean) | null, callbackContext?: unknown): Phaser.Physics.Arcade.Collider;
    overlap<A = Phaser.Types.Physics.Arcade.GameObjectWithBody | Phaser.Tilemaps.Tile, B = Phaser.Types.Physics.Arcade.GameObjectWithBody | Phaser.Tilemaps.Tile>(object1: Phaser.Types.Physics.Arcade.ArcadeColliderType, object2: Phaser.Types.Physics.Arcade.ArcadeColliderType, collideCallback?: ((a: A, b: B) => void) | null, processCallback?: ((a: A, b: B) => boolean) | null, callbackContext?: unknown): Phaser.Physics.Arcade.Collider;
  }
}

type TgInset = { top?: number; left?: number; right?: number; bottom?: number };
// the part of Telegram.WebApp the game calls; the methods newer than 6.0 are optional, the code checks them first
interface TgWebApp {
  initData: string; initDataUnsafe?: { user?: { id: number; first_name?: string; last_name?: string; username?: string; photo_url?: string } }; platform: string;
  ready(): void; expand(): void; disableVerticalSwipes?(): void; requestFullscreen?(): void; isVersionAtLeast?(v: string): boolean;
  onEvent?(ev: string, cb: () => void): void; openInvoice?(link: string, cb: (status: string) => void): void;
  safeAreaInset?: TgInset; contentSafeAreaInset?: TgInset;
  HapticFeedback?: { impactOccurred(style: string): void; notificationOccurred(type: string): void };
  CloudStorage?: { setItem(k: string, v: string): void; getItem(k: string, cb: (err: unknown, val: string) => void): void };
}
