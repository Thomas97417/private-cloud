import { cronJobs } from "convex/server";

import { internal } from "./_generated/api";
import { PURGE_INTERVAL_MS } from "./transfers/rules";

const crons = cronJobs();
crons.interval("check budget thresholds", { minutes: 5 }, internal.finance.alerts.check);
crons.hourly("sync provider usage", { minuteUTC: 7 }, internal.finance.store.hourly);
crons.interval("purge temporary transfers", { seconds: PURGE_INTERVAL_MS / 1000 }, internal.transferCleanup.purgeExpired);
crons.hourly("purge transfer reservations", { minuteUTC: 0 }, internal.transferCleanupDb.purgeQuota);
crons.daily("purge Sentry events", { hourUTC: 3, minuteUTC: 15 }, internal.sentry.cleanup);

export default crons;
