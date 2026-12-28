# Help build Pedal Ottawa 3D

Anyone can help with this 3D map of Ottawa, even if you've never programmed. You say in plain words what should change, Claude Code writes the code, and you check the result by riding there. Then you send your change in as a **pull request**, and the project's owner decides whether it goes into the map.

**Just want to report a mistake?** You only need step 1. Then [open an issue](https://github.com/Etienne-Lefebvre/pedal-ottawa-3d/issues/new) and say where it is, what's wrong and how it looks in real life. A photo you took helps a lot.

**Setup, once:** [1. GitHub account](#step-1-make-a-github-account) · [2. Claude Code](#step-2-get-claude-code) · [3. Three programs](#step-3-install-three-programs) · [4. Sign in](#step-4-connect-your-computer-to-github) · [5. Your copy](#step-5-get-your-own-copy-of-the-project)

**For every change:** [6. Make it](#step-6-make-a-change) · [7. Send it in](#step-7-send-in-your-pull-request) · [What happens next](#what-happens-next)

**Good to know:** [What you can change](#what-you-can-change) · [Rules](#rules) · [Staying safe](#staying-safe) · [If something goes wrong](#if-something-goes-wrong)

<details>
<summary><b>I already know Git and Claude Code. What's the short version?</b></summary>

```sh
gh repo fork Etienne-Lefebvre/pedal-ottawa-3d --clone
cd pedal-ottawa-3d
npm install
node next/fetch-engine.mjs
npm run serve      # http://127.0.0.1:8777/
npm run walls      # the same, after changing the walls of a building
npm test
```

Work on a branch, open the pull request against `main`, and leave `next/data/` out of it ([why](#why-some-changes-show-up-later)). Please read the [rules](#rules) about sources and photographs. `CLAUDE.md` and `next/README.md` explain how the code works.

</details>

## Words you'll meet

| Word | What it means here |
| --- | --- |
| **Repository** (repo) | The project's folder on GitHub, with its whole history |
| **Fork** | Your own copy of it on GitHub. You can't break the original from there |
| **Branch** | A separate line of work inside your copy, one for each change |
| **Commit** | A saved step, with a short note on what changed |
| **Push** | Sending your commits from your computer to GitHub |
| **Pull request** (PR) | Asking the owner to take your change into the original |
| **Merge** | The owner accepts, and your change becomes part of the project |
| **Main** | The branch that holds the project's current version |

## What you need

- A computer with Windows 10 or 11, or macOS 13 or newer, and about 1 GB of free space.
- [Google Chrome](https://www.google.com/chrome/). Claude also uses it to take pictures of the ride.
- A GitHub account, which is free.
- A paid Claude plan, such as Pro. The free plan doesn't include Claude Code. See [Claude's prices](https://claude.com/pricing).

## Step 1: Make a GitHub account

1. Go to [github.com/signup](https://github.com/signup) and follow the steps. Everyone can see your username, so choose one you're happy to show.
2. Open the email GitHub sends you and confirm your address.
3. Hide your email address: on GitHub, click your picture at the top right, then **Settings**, then **Emails**, and turn on **Keep my email addresses private**. Every change you send in is public, and this keeps your address out of it.
4. Recommended: under **Settings**, then **Password and authentication**, turn on two-factor authentication.

## Step 2: Get Claude Code

1. Make an account at [claude.ai](https://claude.ai) and choose a paid plan.
2. Download the Claude desktop app for [Windows](https://claude.ai/claude-code/desktop-download?platform=win) or [macOS](https://claude.ai/claude-code/desktop-download?platform=mac), and install it.
3. Open the app, sign in, and click the **Code** tab at the top of the sidebar.

If anything looks different on your screen, Anthropic keeps an up-to-date guide: [Get started with the desktop app](https://code.claude.com/docs/en/desktop-quickstart).

## Step 3: Install three programs

Download each one and accept the settings its installer suggests:

| Program | What it's for | Download |
| --- | --- | --- |
| **Git** | Keeps track of changes | [Windows](https://git-scm.com/downloads/win) · [macOS](https://git-scm.com/downloads/mac) |
| **Node.js**, version 24 or newer | Runs the ride on your computer | [nodejs.org](https://nodejs.org/en/download) |
| **GitHub CLI** | Lets Claude work with your GitHub account | [cli.github.com](https://cli.github.com) |

Then **close the Claude app completely and open it again**. Otherwise it won't find the new programs.

## Step 4: Connect your computer to GitHub

You do this yourself, once, in a window for typing commands:

1. Open it. On Windows, press the Start button, type `PowerShell` and press Enter. On a Mac, press Cmd + Space, type `Terminal` and press Enter.
2. Copy this line, paste it in and press Enter:

   ```sh
   gh auth login --hostname github.com --git-protocol https --web
   ```

3. If it asks whether to authenticate Git with your GitHub credentials, answer **Y**.
4. It shows a one-time code. Copy it and press Enter. Your browser opens: sign in to GitHub, enter the code, and approve.
5. To check, type `gh auth status`. It should say that you're logged in.

## Step 5: Get your own copy of the project

1. Make an empty folder, for example `ottawa` inside your user folder. Avoid folders that OneDrive or iCloud keeps in sync, which on many computers includes Documents and Desktop.
2. In the Claude app's **Code** tab, choose **Local** under the box you type in, then **Open folder…**, and pick your new folder.
3. Beside it you can choose how much Claude asks you. In **Manual**, it asks before it changes a file or runs a command. That's a good choice for the start.
4. Paste this and press Enter:

   ```text
   I want to help build Pedal Ottawa 3D. I'm new to GitHub and to programming,
   so explain each step in plain words, and ask me before you install anything.

   1. Check that Git, Node.js 24 or newer and the GitHub CLI are installed, and that
      the GitHub CLI is signed in.
   2. Fork https://github.com/Etienne-Lefebvre/pedal-ottawa-3d to my GitHub account and
      download my fork into this folder. Keep the original as the remote "upstream".
   3. In the downloaded folder, run "npm install" and "node next/fetch-engine.mjs".
   4. For this project only, set my Git name to my GitHub username and my Git email to my
      GitHub no-reply address.
   5. Start the ride with "npm run serve" and tell me how to open it.
   ```

5. The download takes a few minutes. When Claude is done, open http://127.0.0.1:8777/ in Chrome. That's the ride, running on your own computer.
6. Start a **new session** in the Code tab and open the folder `pedal-ottawa-3d` that is now inside yours. From now on, always work in that one: Claude finds the project's own instructions there (`CLAUDE.md`).

## Step 6: Make a change

1. **Pick something small**, ideally a place you know well. Look through the [pull requests](https://github.com/Etienne-Lefebvre/pedal-ottawa-3d/pulls) and [issues](https://github.com/Etienne-Lefebvre/pedal-ottawa-3d/issues) to see whether somebody is already on it.
2. **Tell Claude three things:** where it is, what should be different, and how you know. You can drag photos into the box. For example:

   ```text
   I'd like to make a change on a new branch. The text about the Aberdeen Pavilion
   should also mention [fact]. My source is [address of the page].
   Tell me first what you'd change, in plain words, and wait for my OK.
   ```

3. **Look at it yourself.** Ask Claude to start the ride, open http://127.0.0.1:8777/, reload the page and ride there. Claude can't really judge whether a place looks right, but you can.
4. **Say what's still off**, as often as you need: "the roof is too flat", "the railing should be black". You can also ask for pictures from before and after.

### What you can change

| Change | Example of what to ask | When you see it |
| --- | --- | --- |
| **Texts and translations** | "The French name of this sight is wrong. It should be …" | Right away |
| **A landmark, modelled by hand** | "Build a model of this statue after my photos. It stands at …" | Right away. If it replaces an ordinary building, that building stays until the map is rebuilt |
| **How the ride works or looks** | "On my phone, this button is too small." | Right away |
| **The walls of a building** | "The building at 123 Example Street is red brick with six storeys, not concrete. Here's my photo." | After `npm run walls`, about half a minute |
| **A street, path, bike lane or bridge** | "This bike lane has a concrete curb, not posts." | After the map is rebuilt |
| **A new part of the city** | [Open an issue](https://github.com/Etienne-Lefebvre/pedal-ottawa-3d/issues/new) first and say which area | After the map is rebuilt |

- **To see changed walls,** ask Claude: "Show me the building with `npm run walls`." The first time, this downloads 48 MB of map data by itself.
- **Streets and paths come from [OpenStreetMap](https://www.openstreetmap.org).** If something is wrong there too, please correct it there. The ride takes it over the next time its map data is downloaded, and everyone else who uses OpenStreetMap gains as well.
- **A new part of the city is a big job.** The outline of the map is in `js/ottawa-area.js`, but everything inside it has to be downloaded, built and checked. Talk about it in an issue before you start. You can already help by collecting photos and building models of the landmarks there. For Orléans there is [a prompt to start with](ORLEANS_PROMPT.md), which also works as a pattern for other areas.

### Why some changes show up later

The finished map in `next/data/` isn't written by hand. Programs build it from about 700 MB of source data that isn't in this repository. You change the description, for example the line for a building, and the owner rebuilds the map after accepting your change.

For walls, a smaller part of the data is enough, and `npm run walls` gets it for you. It builds a map for your eyes only and leaves `next/data/` as it is. Streets, paths, bridges and new parts of the city need all of the source data, so you'll see those once the owner has rebuilt the map.

So **please leave `next/data/` out of your pull request.** Every rebuild changes hundreds of files there, and two rebuilt maps can't be combined. Just say in your pull request that the map needs a rebuild.

## Step 7: Send in your pull request

1. When you're happy with the change, paste this:

   ```text
   Tell me in plain words what you changed. Then run the tests, commit the change, push it
   to my fork, and open a pull request to the main branch of
   Etienne-Lefebvre/pedal-ottawa-3d. Follow the project's pull request template, and show
   me the title and text before you send it.
   ```

2. Claude gives you the address of your pull request. Open it and check that it says what you mean.
3. Add pictures if you have them: click **Edit** in the **⋯** menu of your text and drag them in.

<details>
<summary><b>If Claude can push your change but can't open the pull request</b></summary>

1. Open your fork on GitHub: `github.com/YOUR-USERNAME/pedal-ottawa-3d`.
2. Click **Compare & pull request**. If you don't see it, open the **Pull requests** tab and click **New pull request**.
3. Check the top line. The base repository should be `Etienne-Lefebvre/pedal-ottawa-3d` with the base `main`, and the head repository should be your fork with your branch.
4. Fill in the text and click **Create pull request**.

</details>

## What happens next

- **The owner looks at it** and may write a comment or ask for something. GitHub sends you an email. To answer with a change, open your Claude session and paste the comment: "The owner wrote this about my pull request: … Please make that change and push it again." The pull request updates by itself.
- **If it's accepted,** it's merged into the project. The [public site](https://etienne-lefebvre.github.io/pedal-ottawa-3d/) is published by hand, so your change appears there with the next update, not immediately.
- **Not everything can go in.** If your idea is large, ask in an issue first, so you don't work for nothing.

**For your next change,** start from the newest version:

```text
My last pull request is finished. Get the newest main from upstream, update my fork,
and start a new branch. This time I'd like to …
```

## Rules

1. **Real things only.** This map shows Ottawa as it is. Say where each fact comes from: your own photo, a public page, or "I ride there every day". If something is a guess, write that it's a guess.
2. **No Google Street View,** not even as a model to copy from. Its terms don't allow it.
3. **Photographs:** your own are best. [Wikimedia Commons](https://commons.wikimedia.org) and [KartaView](https://kartaview.org) are fine too, with the photo's address. You may look at pictures on other sites for facts such as colour or storeys, but never copy them into the project. Leave people's faces and licence plates out of the photos you send in.
4. **Free material only.** Textures, models and data need a licence that allows their use here, and a credit.
5. **English and French.** Every new text in the ride needs both. Claude can translate, but say so in the pull request if no French speaker has read it.
6. **One subject for each pull request.** Three small ones are easier to accept than one large one.
7. **Your work becomes open source.** It's published under the project's [MIT License](LICENSE), and anyone may use it.

## Staying safe

- **Never paste a password, a sign-in code or a token** into Claude, an issue or a pull request.
- **Issues and pull requests are public.** Leave out your home address, phone number and other private things.
- **Read what Claude asks before you approve it.** If you don't understand it, ask "What does this do, and why do you need it?"
- **You can't damage the original project.** You work in your own copy, and only the owner can accept a change.

## If something goes wrong

| What you see | What to do |
| --- | --- |
| The Code tab asks you to upgrade | Claude Code needs a paid plan (step 2) |
| `git`, `node` or `gh` is "not found" or "not recognized" | Close the Claude app and the command window completely, and open them again |
| "Permission denied" or "403" when pushing | Tell Claude: "Push to my fork (origin), not to upstream" |
| Seven tests with "Overpass" in their name fail | That's known on Windows and isn't your fault |
| Some tests are skipped | They need the source data of the map. That's fine |
| `npm run walls` says that a ride is already running | Tell Claude: "Stop the ride that is running, then start `npm run walls`" |
| The ride is slow | Choose **Medium** or **Low** under Graphics in the menu |
| "Address already in use" or `EADDRINUSE` | The ride is already running. Open http://127.0.0.1:8777/ |
| GitHub says your branch has conflicts | Tell Claude: "Bring the newest main from upstream into my branch and solve the conflicts. Explain what you decide" |

For anything else, paste the whole message into Claude and ask what it means. If you're still stuck, [open an issue](https://github.com/Etienne-Lefebvre/pedal-ottawa-3d/issues/new) and describe what you did and what you saw. Beginners' questions are welcome.
