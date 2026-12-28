import { z } from "zod";
import { db } from "@/db";
import { findUserById, updateUser } from "@/db/queries/users";
import { countActiveOwners, usersWithPassword } from "@/db/queries/auth-routes";
import { body, handle } from "../../../_lib/http";
import { ApiError, notFound } from "../../../_lib/errors";
import { staffUpdateInput } from "../../../_lib/auth";
import { endUserSessions } from "../../../_lib/betterAuth";
import { toStaffAccount } from "@/utils/api/auth";

type Ctx = RouteContext<"/api/admin/staff/[id]">;

/* PATCH /api/admin/staff/[id] (owner): { name?, role?, disabled? }. Disabling ends their sessions. */
export const PATCH = handle<Ctx, "owner">("owner", async (req, ctx, viewer) => {
  const { id } = await ctx.params;
  if (!z.uuid().safeParse(id).success) throw notFound("That staff account");
  const input = await body(req, staffUpdateInput);

  const demoting = input.role === "staff";
  const disabling = input.disabled === true;
  if (id === viewer.id && (demoting || disabling))
    throw new ApiError("UNPROCESSABLE", "You can't remove your own owner access or switch off your own account.");

  const user = await db.transaction(async (tx) => {
    const target = await findUserById(id, tx);
    if (!target || target.role === "customer") throw notFound("That staff account");
    if (target.role === "owner" && !target.disabledAt && (demoting || disabling) && (await countActiveOwners(tx)) <= 1)
      throw new ApiError("UNPROCESSABLE", "There must always be at least one owner.");

    const changes = {
      ...(input.name !== undefined && { name: input.name }),
      ...(input.role !== undefined && { role: input.role }),
      ...(input.disabled !== undefined && { disabledAt: input.disabled ? (target.disabledAt ?? new Date()) : null }),
    };
    if (!Object.keys(changes).length) return target;
    return (await updateUser(id, changes, tx)) ?? target;
  });
  if (disabling) await endUserSessions(id);
  return toStaffAccount(user, (await usersWithPassword([id])).has(id));
});
