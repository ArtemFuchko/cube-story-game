package main

import (
	_ "embed"
	"encoding/json"
	"fmt"
)

// levels.json is generated from the game scripts by levels.mjs (the Docker build runs it),
// so a new level in the game raises maxLevel on the next deploy without a change here.
//
//go:embed levels.json
var levelsJSON []byte

type levelInfo struct {
	ID   int    `json:"id"`
	Name string `json:"name"`
}

var (
	levels   = mustParseLevels(levelsJSON)
	maxLevel = len(levels)
)

func levelNames() map[int]string {
	names := make(map[int]string, len(levels))
	for _, l := range levels {
		names[l.ID] = l.Name
	}
	return names
}

func mustParseLevels(b []byte) []levelInfo {
	var ls []levelInfo
	if err := json.Unmarshal(b, &ls); err != nil {
		panic(fmt.Sprintf("parse embedded levels.json: %v", err))
	}
	if len(ls) == 0 {
		panic("embedded levels.json has no levels")
	}
	return ls
}
