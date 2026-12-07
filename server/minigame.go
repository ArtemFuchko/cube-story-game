package main

// Mini-games for two (football, tennis): rooms and the quick-match queue of the arena, a judge of
// their own. The room calls the game from its goroutine only, so a game needs no locks.

// miniGame judges one match. emit(-1, m) goes to both players; emit with {"t": "end", "w": slot}
// ends the match (the room grants rewards). OnMsg returns true when the message belonged to the game.
type miniGame interface {
	Start()
	Tick(dt int64)
	OnMsg(s int, m inMsg) bool
	Forfeit(s int)
	Resume(s int) // tell a returning player where things stand
}

type miniCtor func(field int, heroes [2]string, seed int64, emit func(int, msg)) miniGame

// miniGames: mode -> constructor. The field is an arena level (arenaCols): its world is the backdrop.
var miniGames = map[string]miniCtor{"foot": newFootball}

func validMode(games map[string]miniCtor, mode string) bool {
	return mode == "" || mode == "coop" || games[mode] != nil
}
