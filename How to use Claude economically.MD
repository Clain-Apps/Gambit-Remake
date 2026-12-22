## Summary: keep these in mind every session

**Before any task, ask:**

- Is this a small question or change? Use a small model (Haiku) at low effort.
- Is this a design decision or a hard bug? Use Opus at higher effort, and only then.
- Is this big work? Plan it first, approve the plan, then build one piece per fresh conversation.
- Am I starting a new task in an old conversation? Run `/clear` first.
- Do I know the size? Ask for a line count or file list before reading anything big.
- Can I point to a file path instead of pasting it or reading the whole codebase?

**Cost traps to avoid:**

- Long conversations: every message re-reads everything before it.
- Reading a whole old codebase in one session: its size is re-sent on every later turn. Summarise it once and reuse the summary.
- Whole-app builds in one session: highest cost and hardest to fix.
- Retry loops: cap fix attempts at one, then report back.

**Check:** `/usage` before and after typical tasks, and before any large job. If it's past about half your budget, do small things first or wait for the reset.

**Commit small and often,** so a bad change is easy to undo.

---

Most important, in order

Keep conversations short and focused. Every message re-reads the whole conversation so far, so a long thread gets more expensive with each reply. Start a new one (/clear) when the task changes.
Match the model and effort to the task. Use a small model or low effort for questions, renames and small fixes. Save the big model and high effort for design decisions and hard bugs.
Give precise requests. Name the file, the behaviour you want and how you'll know it's done. Vague requests make me search and read more.
Let me check my own work, but cap it. Tests and type checks catch mistakes cheaply. Tell me "stop after one fix attempt and report back" so I don't loop on a problem.
Plan big work before building it. Ask for a plan first, approve it, then have me build one piece at a time, with a fresh conversation for each piece.
Commit often. Small commits make it easy to undo a bad change instead of asking me to rework it.
Quick habits that save quota

Use /usage before and after a typical task to learn what it costs.
Don't paste huge files. Point me to the path instead.
Turn off features you don't need, such as prompt suggestions, if you find them distracting.
Don't ask me to re-check things you've already confirmed.
Your auto question
I can't confirm how "auto" chooses a model, so I won't guess. Check /model and the Claude Code docs for the current behaviour. Don't rely on it to save quota: pick the model yourself, since it's more predictable.

Switching back
I'm running on Haiku now because you set it. That's fine for small questions, but for building features or working through tricky bugs, switch back to a larger model with /model.

Model question: Claude Opus 4.6 vs newer
You're running on Opus 4.6 right now. Here's the picture from the current model lineup:

Model Price (in/out per MTok) Key difference
Opus 5.5 (current default) $4 / $20 Latest Opus — cheaper than 4.6, more capable, adaptive thinking always on
Opus 4.6 (this session) $5 / $25 Older, more expensive, still good but superseded
Sonnet 5.5 $2 / $10 Very capable at everyday coding, much cheaper
Haiku 5.5 $0.10 / $0.50 Fast and cheap for simple tasks
Short answer: There's no advantage to staying on 4.6 for coding. Opus 5.5 is both cheaper and more capable. If you're using Claude Code, you can toggle with /model or /fast. For API use, claude-opus-5-5 is the recommended default.

As a rough guide, 1,000 lines of code is about 10,000–12,000 tokens.

Relative cost, with a quick Haiku chat = 1

Task Rough relative cost Notes
Chit-chat or a general question 1 Your current baseline
Count files or lines, list folders 1–2 Very cheap; good way to size a job first
Explain one small file (under ~200 lines) 3–5 Affordable
Read one module (~500–1,000 lines) and summarise it 10–30 Noticeable but reasonable
Read the whole old codebase, say 10k+ lines 50–200+ Expensive. Its size stays in context and is re-sent every turn
Write one small module, with tests and iteration 50–150 Cost depends on how many fix-and-retry loops happen
Build a whole app in one session 300+ Highest risk. Context grows huge and gets compressed, and mistakes cost the most to unpick
Any of the above on Opus at high effort Multiply by several Only use it where the judgement matters
These are order-of-magnitude estimates, not exact figures. Use them to compare tasks, not to predict your meter.

Practical rules to stay safe

Size before you commit. Ask for a line count and file list first. This costs almost nothing and tells you whether the next step is affordable.
Read in targeted pieces. Ask for specific files or line ranges, not "read everything".
Summarise once, reuse forever. Read the old code once in a fresh session, save the summary to a file, and point later sessions at the summary instead of the source.
Run /clear between tasks so old context doesn't ride along on every new request.
Check /usage before large jobs. If it's past about half your budget, do the small things first or wait for the reset.
Stop long sessions early. If one is getting long and the work is drifting, start a new session with a short handoff note.
