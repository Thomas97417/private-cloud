import { cronJobs } from "convex/server";

import { internal } from "./_generated/api";
import { PURGE_INTERVAL_MS } from "./transfers/rules";

const crons = cronJobs();
crons.interval("check budget thresholds", { minutes: 5 }, internal.finance.alerts.check);
crons.hourly("sync provider usage", { minuteUTC: 7 }, internal.finance.store.hourly);
crons.interval("purge temporary transfers", { seconds: PURGE_INTERVAL_MS / 1000 }, internal.transferCleanup.purgeExpired);
crons.hourly("purge transfer reservations", { minuteUTC: 0 }, internal.transferCleanupDb.purgeQuota);

export default crons;
