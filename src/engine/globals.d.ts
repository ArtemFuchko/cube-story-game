// Globals from lang.js, which loads before the game (dist/game.js).
declare function tr(s: string, ...args: unknown[]): string;
declare const LANG: { code: string; label: string; next(): void };
interface Window { CSG_API_URL?: string; ASSET_V?: Record<string, string>; Telegram?: any; WEBP_OK?: boolean; LANG?: typeof LANG; webkitAudioContext?: typeof AudioContext }
// Arcade callbacks: the level code names the types of the two objects on the callback params (Phaser types them as any body or tile)
declare namespace Phaser.Physics.Arcade {
  interface Factory {
    collider<A = Phaser.Types.Physics.Arcade.GameObjectWithBody | Phaser.Tilemaps.Tile, B = Phaser.Types.Physics.Arcade.GameObjectWithBody | Phaser.Tilemaps.Tile>(object1: Phaser.Types.Physics.Arcade.ArcadeColliderType, object2: Phaser.Types.Physics.Arcade.ArcadeColliderType, collideCallback?: ((a: A, b: B) => void) | null, processCallback?: ((a: A, b: B) => boolean) | null, callbackContext?: unknown): Phaser.Physics.Arcade.Collider;
    overlap<A = Phaser.Types.Physics.Arcade.GameObjectWithBody | Phaser.Tilemaps.Tile, B = Phaser.Types.Physics.Arcade.GameObjectWithBody | Phaser.Tilemaps.Tile>(object1: Phaser.Types.Physics.Arcade.ArcadeColliderType, object2: Phaser.Types.Physics.Arcade.ArcadeColliderType, collideCallback?: ((a: A, b: B) => void) | null, processCallback?: ((a: A, b: B) => boolean) | null, callbackContext?: unknown): Phaser.Physics.Arcade.Collider;
  }
}
