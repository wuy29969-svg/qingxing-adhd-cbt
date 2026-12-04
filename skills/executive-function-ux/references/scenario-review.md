# Scenario review and common failure modes

| Scenario | Failure pattern | Better behavior to verify |
|---|---|---|
| Want to start an everyday task but stuck | Generic "take a small step" or long intake | Find the start entry quickly and receive a task-relevant, doable first action |
| Attempt did not work | Repeated synonym of the same advice | Record no action without shame; change strategy or allow rest |
| Attention interrupted | User must reconstruct the task from memory | Resume from a saved task cue and next action |
| Too many tasks | More planning forms and simultaneous goals | Identify one priority or blocker, then one action |
| Time estimate wrong | Penalty, overstated accuracy, mandatory timer | Optional estimate/actual comparison and ability to replan |
| Feeling exhausted | Pressure to continue or score better | A respected pause, return later, or stop altogether |
| Returning to app | Unfinished progress lost or hidden | Clear direct resume path, with new task still available |

## Validate

Use fresh synthetic scenarios on a phone-sized viewport and a desktop. Check keyboard and reduced-motion settings where relevant. Capture before/after paths, including alternate and cancellation choices. Prefer browser automation or manual observation over counting new components.

Track identifiable engineering measures: number of operations to first useful action, number of required inputs, branch differences, resumption state after reload, and absence of unexpected data sharing. A person trialing the tool may optionally report whether a real action occurred, whether support helped, and whether they applied a strategy outside the software. Do not label these results a clinical efficacy study.

For a new capability, wire it into an existing high-frequency use case before inventing a separate menu. If it cannot be discovered at the moment it is needed, the feature is not sufficient merely because it exists.
