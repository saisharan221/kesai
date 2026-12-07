// Routes on the local instance, from the fixed ids the seed writes (../seed/host.ts).
import { IDS } from "../seed/host.ts";

export const W = `/workspaces/${IDS.workspace}`;
export const NPS = `${W}/surveys/${IDS.surveys.nps}`;
export const FEEDBACK = `${W}/surveys/${IDS.surveys.feedback}`;
// Parts whose checks run a row (and could change the survey) use the waitlist survey, so the
// screens captured from the others stay as seeded. ../up.sh re-seeds on every start.
export const WAITLIST = `${W}/surveys/${IDS.surveys.waitlist}`;
