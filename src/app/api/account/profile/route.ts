import { db } from "@/db";
import { findUserById, findUserByLogin, updateUser } from "@/db/queries/users";
import { countActiveOwners, deleteUser } from "@/db/queries/auth-routes";
import { body, handle, noContent } from "../../_lib/http";
import { ApiError, conflict, notFound } from "../../_lib/errors";
import { deleteAccountInput, profileInput } from "../../_lib/auth";
import { auth, endSession, hasPassword, toApiError } from "../../_lib/betterAuth";
import { toPublicUser } from "@/utils/api/auth";
import { findUploadByUrl } from "@/db/queries/uploads-routes";
import { releasePictures } from "../../_lib/pictures";

/* GET /api/account/profile: types/account.ts Session (plus id and role) */
export const GET = handle("user", async (_req, _ctx, viewer) => {
  const user = await findUserById(viewer.id);
  if (!user) throw notFound("Your account");
  return toPublicUser(user);
});

/*
  PATCH /api/account/profile: { name?, email?, phone?, business?, address?, smsUpdates?, image? }
  image is the url from POST /api/uploads/[id]/complete for an "avatar_image" upload this account made,
  or null to remove the photo. The photo it replaces is deleted from storage (releasePictures).
*/
export const PATCH = handle("user", async (req, _ctx, viewer) => {
  const input = await body(req, profileInput);
  const user = await findUserById(viewer.id);
  if (!user) throw notFound("Your account");

  const emailChanged = input.email !== undefined && input.email !== user.email;
  const phoneChanged = input.phone !== undefined && input.phone !== user.phone;
  const [byEmail, byPhone] = await Promise.all([
    emailChanged ? findUserByLogin(input.email!) : undefined,
    phoneChanged && input.phone ? findUserByLogin(input.phone) : undefined,
  ]);
  const fields: Record<string, string> = {};
  if (byEmail && byEmail.id !== user.id) fields.email = "Another account already uses this email.";
  if (byPhone && byPhone.id !== user.id) fields.phone = "Another account already uses this phone number.";
  if (Object.keys(fields).length) throw conflict("Those details belong to another account.", fields);

  const imageChanged = input.image !== undefined && input.image !== user.image;
  if (imageChanged && input.image) await assertOwnAvatar(input.image, user.id);

  if (!Object.keys(input).length) return toPublicUser(user);
  const updated = await updateUser(user.id, {
    ...input,
    ...(emailChanged && { emailVerified: false }),
  });
  /* only our own uploads are deleted, so a Google picture url is simply forgotten */
  if (imageChanged) await releasePictures([user.image]);
  return toPublicUser(updated ?? user);
});

/*
  DELETE /api/account/profile: { password }. Orders stay with user_id set to null.
  Accounts that only use Google have no password: they must have signed in within the last 15 minutes.
*/
const RECENT_SIGN_IN_MS = 15 * 60_000;

export const DELETE = handle("user", async (req, _ctx, viewer) => {
  const { password } = await body(req, deleteAccountInput);
  const user = await findUserById(viewer.id);
  if (!user) throw notFound("Your account");

  if (await hasPassword(user.id)) {
    if (!password) throw new ApiError("VALIDATION", "Enter your password.", { password: "Enter your password" });
    try {
      await auth.api.verifyPassword({ body: { password }, headers: req.headers });
    } catch (err) {
      toApiError(err, { message: "That password isn't right.", fields: { password: "That isn't your password" } });
    }
  } else {
    const current = await auth.api.getSession({ headers: req.headers });
    if (!current || Date.now() - new Date(current.session.createdAt).getTime() > RECENT_SIGN_IN_MS)
      throw new ApiError("UNPROCESSABLE", "For your safety, sign out and sign in with Google again, then delete the account.");
  }

  await db.transaction(async (tx) => {
    if (user.role === "owner" && !user.disabledAt && (await countActiveOwners(tx)) <= 1)
      throw new ApiError("UNPROCESSABLE", "You're the only owner. Make someone else an owner before deleting your account.");
    await deleteUser(user.id, tx);
  });
  await endSession();
  await releasePictures([user.image]);
  return noContent();
});

/* The new photo must be a finished profile-photo upload from this account */
async function assertOwnAvatar(url: string, userId: string) {
  const row = await findUploadByUrl(url);
  if (!row || row.kind !== "avatar_image" || !row.confirmed || row.userId !== userId)
    throw new ApiError("VALIDATION", "Upload the photo again.", { image: "Upload the photo again" });
}
