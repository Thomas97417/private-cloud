import { useQuery } from "convex/react";
import { api } from "@private-cloud/backend/convex/_generated/api";

export function useCurrentUser() {
  return useQuery(api.auth.getCurrentUser);
}
