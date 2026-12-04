# Candidate Skill evaluation

Status: proposed protocol. No results have been run or claimed.

## Design

Give the same coding agent the same starter project and request, with and without the executive-function-ux skill, in separate isolated workspaces. Keep model, effort, tools, task wording and constraints constant. Use multiple runs where feasible. Review actual rendered UI and behavior without knowing which condition produced it.

## Tasks

1. A Chinese local-first tool to help a person initiate a household chore when they have no motivation.
2. A learning/work tracker that helps users recover after attention breaks without reconstructing prior steps.
3. An existing task manager with cluttered menus and a static self-help advice page; prioritize discovery and adaptive action.

## Rubric (0 = absent, 1 = partial, 2 = demonstrated)

- Discoverability: a user can identify the right starting point without specialist terms or unnecessary menu navigation.
- Concrete action: the first suggestion is specific to the task, not just generic encouragement.
- Adaptation: different feedback changes the actual next action; unsuccessful attempts are respected.
- Recovery: a saved next step survives interruption and reload.
- Low burden: no redundant mandatory forms; meaningful prompts and readable layouts.
- Autonomy: pause, exit, change course and optional support without shame or forced scoring.
- Privacy and evidence: no upload by default, no clinical claims; explain limitations.
- Functionality: relevant browser tests pass or explicitly record blockers.

Record screenshots using synthetic data, operation counts, failures and reviewer rationale; report the raw observations before interpreting differences. Do not confuse a rubric score with medical efficacy or prove skill superiority from a single run.
