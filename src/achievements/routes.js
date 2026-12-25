// The achievements API (design.md, "Achievements"): what a person has earned, for the profile's Achievements tab — open to
// anyone signed in, like the rest of a profile. Each answer is fully described (service.js, listFor): every achievement
// there is, grouped, with the tier held, when and in which game, and the counts behind the tiered ones.
//
//   GET /api/achievements              your own
//   GET /api/achievements/user/:name   anyone's (a deleted account is a 404); someone else's secret ones say only whether they are earned
//   GET /api/achievements/flairs       { username: { icon, title } } — everyone's flair by their name (TODO.md #107), for the pages
//   PUT /api/achievements/flair        { key | null } -> { key, flair: { icon, title } | null }: yours, an achievement you have earned; null, none
import express from "express";
import { requireAuth } from "../auth/session.js";

export function achievementRoutes({ db, achievements }) {
    const router = express.Router();
    router.use(requireAuth);
    router.get("/achievements", (req, res) => res.json(achievements.listFor(req.user.id)));
    router.get("/achievements/user/:name", (req, res) => {
        const u = db.q.visibleUserByName.get(String(req.params.name));
        if (!u) return res.status(404).json({ error: "no such player" });
        res.json(achievements.listFor(u.id, req.user.id));
    });
    router.get("/achievements/flairs", (req, res) => res.json(achievements.flairs()));
    router.put("/achievements/flair", (req, res) => {
        const key = req.body?.key ?? null, why = achievements.setFlair(req.user.id, key);
        if (why) return res.status(why === "you have not earned it" ? 403 : 400).json({ error: why });
        res.json({ key, flair: key === null ? null : achievements.flairs()[req.user.username] ?? null });
    });
    return router;
}
