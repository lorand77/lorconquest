// The achievements API (design.md, "Achievements"): what a person has earned, for the profile's Achievements tab — open to
// anyone signed in, like the rest of a profile. Each answer is fully described (service.js, listFor): every achievement
// there is, grouped, with the tier held, when and in which game, and the counts behind the tiered ones.
//
//   GET /api/achievements              your own
//   GET /api/achievements/user/:name   anyone's (a deleted account is a 404)
//   GET /api/achievements/flairs       { username: emoji } — everyone's flair by their name (TODO.md #107), for the pages to show
//   PUT /api/achievements/flair        { key | null } -> { flair }: yours, the icon of an achievement you have earned; null, none
import express from "express";
import { requireAuth } from "../auth/session.js";

export function achievementRoutes({ db, achievements }) {
    const router = express.Router();
    router.use(requireAuth);
    router.get("/achievements", (req, res) => res.json(achievements.listFor(req.user.id)));
    router.get("/achievements/flairs", (req, res) => res.json(Object.fromEntries(db.q.flairs.all().map((r) => [r.username, r.flair]))));
    // the icon is kept, not the key: every name in every list shows it without the catalogue; only one earned may be chosen
    router.put("/achievements/flair", (req, res) => {
        const key = req.body?.key ?? null;
        if (key === null) { db.q.setFlair.run(null, req.user.id); return res.json({ flair: null }); }
        if (typeof key !== "string") return res.status(400).json({ error: "an achievement's key, or null" });
        const item = achievements.listFor(req.user.id).groups.flatMap((g) => g.items).find((a) => a.key === key);
        if (!item) return res.status(400).json({ error: "no such achievement" });
        if (!item.tier) return res.status(403).json({ error: "you have not earned it" });
        db.q.setFlair.run(item.icon, req.user.id);
        res.json({ flair: item.icon });
    });
    router.get("/achievements/user/:name", (req, res) => {
        const u = db.q.visibleUserByName.get(String(req.params.name));
        if (!u) return res.status(404).json({ error: "no such player" });
        res.json(achievements.listFor(u.id));
    });
    return router;
}
