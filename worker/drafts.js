import { draftInput } from "../src/salon/draftTypes.js";
import { check } from "../src/salon/ledger.js";
import { railwayOrigin } from "../src/salon/host.js";
export const hasDrafts = (env) =>
  typeof env.SALON_DRAFT_TOKEN === "string" &&
  env.SALON_DRAFT_TOKEN.length >= 32;
export async function createDraft(env, data) {
  const input = draftInput(data);
  check(
    input && hasDrafts(env),
    "Choose a supported draft and connect the staff service.",
  );
  const error =
    "Draft unavailable. Your records are unchanged. Use the template or retry.";
  const result = await fetch(
    railwayOrigin + "/api/staff-draft",
    {
      method: "POST",
      redirect: "error",
      headers: {
        "Content-Type": "application/json",
        Authorization: "Bearer " + env.SALON_DRAFT_TOKEN,
      },
      body: JSON.stringify(input),
    },
  ).catch(() => null);
  check(result?.ok, error);
  const body = await result.json().catch(() => null);
  check(
    typeof body?.text === "string" &&
      body.text.length > 0 &&
      body.text.length <= 1200,
    error,
  );
  return { text: body.text };
}
