# HackFlow · Hackathon operations

HackFlow coordinates organizers, teams and judges across an event. The central challenge is giving teams time to refine their work while keeping the entries stable once judging begins.

## From team registration to judging

1. An organizer creates an event with start, submission and judging dates. Participants register and organize into teams. The event lifecycle service uses these dates to determine the current stage.
2. During the active period, a team can save a draft with a project title, description, repository link, demo video and technology stack. Final submission clears the draft flag and records a submission time.
3. At the submission deadline, the effective stage moves to judging. Participant submission changes are checked against that stage. Judges can review entries, and separate routes support leaderboards and certificates.

## Why the deadline is checked twice

A participant may leave an editing page open across the deadline. The submission controller checks the effective event stage when handling a change. This lets it reject a late request even if the page still displays an edit button or a scheduled status update has yet to run.

## Suggested demo

Create a short test event and save a draft while active. Submit it and inspect the timestamp. After the deadline, attempt another edit from the same page and check that the saved entry remains unchanged. Compare the organizer and judge views.

## Scope and limitations

A timestamp establishes when the entry was submitted. An external repository or video can still change independently. Organizers who require immutable judging material should record the reviewed commit or preserve a submission snapshot.

## Explore the implementation

- [Event stage calculation](backend/src/services/event-lifecycle.service.js)
- [Submission checks](backend/src/controllers/submission.controller.js)
- [Judge operations](backend/src/controllers/judge.controller.js)

[Return to the README](README.md)
