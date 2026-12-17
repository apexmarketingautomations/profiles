import express from "express";
import { timingSafeEqual } from "node:crypto";
import { draftInput } from "../src/salon/draftTypes.js";
const tasks = {
  brief:
    "Write a three-line manager briefing using these sandbox counts. Start with today's workload, name any priority and suggest one next action. No forecasts, staffing assumptions or invented numbers.",
  review:
    "Write a warm two-sentence review reply using only the star rating and general topic. Thank the guest. For low scores acknowledge the concern and invite private follow-up. Avoid admitting specific facts, sharing private details, offering rewards or asking for changes to a review.",
  retention:
    "Write a brief, warm rebooking invitation for a previous guest, mentioning only the selected service. No claims of availability, incentives or promises. End in an invitation to book.",
};
export function staffDrafts({ env = process.env, request = fetch } = {}) {
  const router = express.Router();
  const key = (env.OPEN_AI_API || env.OPENAI_API_KEY || "").trim();
  const token = env.SALON_DRAFT_TOKEN || "";
  let minute = -1,
    used = 0;
  router.use((req, res, next) => {
    res.set("Cache-Control", "no-store");
    const actual = Buffer.from(req.get("authorization") || "");
    const expected = Buffer.from("Bearer " + token);
    if (
      token.length < 32 ||
      actual.length !== expected.length ||
      !timingSafeEqual(actual, expected)
    )
      return res.sendStatus(404);
    if (!key) return res.sendStatus(503);
    next();
  });
  router.post(
    "/",
    express.json({ limit: "1kb", inflate: false }),
    async (req, res) => {
      const input = draftInput(req.body);
      if (!input) return res.sendStatus(400);
      const current = Math.floor(Date.now() / 60000);
      if (current !== minute) {
        minute = current;
        used = 0;
      }
      if (++used > 12) return res.sendStatus(429);
      try {
        const response = await request("https://api.openai.com/v1/responses", {
          method: "POST",
          redirect: "error",
          signal: AbortSignal.timeout(12000),
          headers: {
            Authorization: "Bearer " + key,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            model: env.OPENAI_MODEL || "gpt-4.1-mini",
            store: false,
            max_output_tokens: 240,
            instructions:
              "You draft for Profiles Downtown, a salon in Fort Myers. Use plain text. No names, placeholders, links, phone numbers or markdown. Never say any action has been taken. " +
              tasks[input.kind],
            input: JSON.stringify(input),
          }),
        });
        if (!response.ok) {
          console.warn("Staff draft provider status", response.status);
          return res.sendStatus(502);
        }
        const data = await response.json();
        const text = data.output
          ?.flatMap((item) => item.content || [])
          .find((c) => c.type === "output_text")
          ?.text?.trim();
        if (
          data.status !== "completed" ||
          !text ||
          text.length > 1200 ||
          /(?:https?:|www\.|@)/i.test(text)
        )
          return res.sendStatus(502);
        res.json({ text });
      } catch {
        res.sendStatus(502);
      }
    },
  );
  router.use((err, req, res, next) => res.sendStatus(400));
  return router;
}
