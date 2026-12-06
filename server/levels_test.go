package main

import "testing"

// levels.json comes from the game scripts: ids must run 1..N, each with a name
func TestEmbeddedLevels(t *testing.T) {
	if maxLevel != len(levelNames()) {
		t.Fatalf("maxLevel = %d, levelNames() has %d", maxLevel, len(levelNames()))
	}
	for i, l := range levels {
		if l.ID != i+1 || l.Name == "" {
			t.Fatalf("levels[%d] = %+v, want id %d with a name", i, l, i+1)
		}
	}
}
