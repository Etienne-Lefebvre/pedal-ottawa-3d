# Adding Orléans: a prompt to start with

Orléans isn't on the map yet. If you'd like to build a part of it, this text gets your Claude started. It sets up your computer, looks at how the map works, and makes a plan with you. It doesn't build anything yet.

1. Do steps 1 to 4 of [CONTRIBUTING.md](CONTRIBUTING.md) first: the two accounts, the three programs, and signing in.
2. Make an empty folder and open it in the **Code** tab of the Claude app, as in step 5 of that guide.
3. Copy the text below with the button at its top right, paste it into Claude, and replace the two parts in [brackets] before you press Enter.

```text
I want to add a part of Orléans to Pedal Ottawa 3D, a 3D bike ride through Ottawa:
https://github.com/Etienne-Lefebvre/pedal-ottawa-3d

I'm new to GitHub and to programming. Explain things in plain words, and ask me before you
install anything, push anything, or post anything on GitHub.

The part I'd like to add: [for example: from Place d'Orléans to the Ottawa River Pathway]
What matters most to me there: [for example: the bike paths, Petrie Island, my own street]

STEP 1: SET UP
Check that Git, Node.js 24 or newer and the GitHub CLI are installed, and that the GitHub
CLI is signed in. Fork the project to my account, download my fork into this folder, and
keep the original as the remote "upstream". Then read these files in it, and follow
the first two throughout: CONTRIBUTING.md, CLAUDE.md, next/README.md, and the section
"The larger map" in ENGINE_PLAN.md. Finish the setup they describe, start the ride, and
tell me how to open it.

STEP 2: MAKE A PLAN, WITHOUT BUILDING ANYTHING YET
What the project's owner already knows (28 December 2026):
- Place d'Orléans is about 11 km east of today's map, so there is a large gap.
- The map is one rectangle (FRAME.wide in js/ottawa-frame.js) with an outline inside it
  (js/ottawa-area.js). Stretching it to Orléans would make the rectangle three to four
  times as large, with more to download, build and load.
- The federal height survey and the City's lists of sidewalks and trees do cover Orléans.
Check this in the code, then compare at least these ways:
  a) a separate, small Orléans map with its own frame and data folder, chosen in the menu
     (the tools already have a switch between two maps, OTTAWA_MAP)
  b) one map that also covers the way there, for example along the river pathway
  c) one map with Orléans as an island that you reach by teleport
For each, tell me what has to change, how much data it adds, what it does to loading time
and phones, and what could break in today's map. Recommend one. Suggest a first piece of
2 to 4 km² at most, and small steps after it, each with something I can look at.

STEP 3: ASK THE OWNER
Look for an existing issue about Orléans. If there is none, draft one with the area, your
recommendation and the open questions. Show it to me, and post it only after I say yes.
Don't start building until the owner has answered.

STEP 4: WHAT I CAN DO MEANWHILE
Give me a list of landmarks, paths and buildings worth getting right, which photos I should
take of each, and what only somebody who lives there can check.

RULES
Real things only: say where each fact comes from, and mark every guess as a guess. No Google
Street View. New texts in English and French. Leave next/data/ out of any pull request. If
something is missing or doesn't work, tell me instead of working around it.

Start with step 1.
```

**What comes next:** the owner answers your issue on GitHub and says which way to go. Then paste the answer into Claude and start on the first piece.

**Another part of the city?** The same text works as a pattern. Change the area, and leave out the three facts about Orléans under "What the project's owner already knows": they don't hold anywhere else.
