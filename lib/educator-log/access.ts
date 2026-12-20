import { AUTH } from "@/lib/auth/codes";
import { hasAuth, type CurrentUser } from "@/lib/auth/current-user";

/**
 * Who uses the educator log: whoever has its code (coordinators) and the Service Admin, who sees the whole service
 * (SERVICE.ALL_DATA) and uses it the same as a coordinator (Irene, 20/12/2026: the admin did not see Follow-up). The
 * database says the same in public.el_ok().
 */
export const canUseEducatorLog = (me: CurrentUser | null): boolean =>
  Boolean(me?.service) && (hasAuth(me, AUTH.MASTER_DATA_EDUCATOR_LOG) || hasAuth(me, AUTH.SERVICE_ALL_DATA));
