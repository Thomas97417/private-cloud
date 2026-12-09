import { cronJobs } from "convex/server";

import { internal } from "./_generated/api";
import { PURGE_INTERVAL_MS } from "./transfers/rules";

const crons = cronJobs();
crons.interval("purge temporary transfers", { seconds: PURGE_INTERVAL_MS / 1000 }, internal.transferCleanup.purgeExpired);
crons.hourly("purge transfer reservations", { minuteUTC: 0 }, internal.transferCleanupDb.purgeQuota);

export default crons;
