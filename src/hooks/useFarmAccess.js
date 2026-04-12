import { useAuth } from "@/lib/AuthContext";

/**
 * Returns the farm access context for the current user.
 * - Admin users: full access to all farms (assignedFarmId = null)
 * - Manager/Supervisor users: restricted to their assigned farm_id
 */
export function useFarmAccess() {
  const { currentUser } = useAuth();
  const isOwner = currentUser?.role === "admin";
  const assignedFarmId = isOwner ? null : (currentUser?.farm_id || null);
  return { isOwner, assignedFarmId };
}