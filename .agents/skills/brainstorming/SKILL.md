---
name: brainstorming
description: Explore design ideas for Neon Clash when planning new fighters, moves, arenas, controls or game modes.
---

# Neon Clash design exploration

Read the relevant parts of index.html and the controls in README.md. Identify the player experience that should change and what should remain familiar. Ask about a missing preference only if it would materially affect the result.

For an open design question, compare two or three approaches using the same criteria. Consider how a player reads an incoming attack, how the opponent can respond, what happens on a shared keyboard and how the change affects low-end hardware. Recommend one approach and explain the main trade-off.

Describe the smallest playable example. For a new move, specify the input, timing, reach, damage, recovery, animation cue and counterplay. For a visual change, check both fighters at menu and gameplay camera distances. For a new mode, describe how to start, win, pause and restart.

Keep the game in one index.html with pinned Three.js, procedural geometry and Web Audio unless the user changes the project requirements.

When implementation is requested, carry it through and test the relevant interactions. For combat changes, check a hit, miss, guard, sidestep and interruption. For UI changes, verify both modes and graphics settings. Report what was tested and any remaining uncertainty.
