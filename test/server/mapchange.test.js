// A map redrawn under a game (scenarios.js, fp; rooms.js): a saved game names its towns by number, and a scenario.json changed
// since the game began — towns added, renumbered — would put its armies, fleets and owners on other towns. Such a game is ended as
// outdated when the server starts, as one whose rules changed is, and has no replay; a game on an unchanged map goes on.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { connect, emitAck, newGame, startServer, sturdyRoot, tempDb } from "./helpers.js";

test("a game whose map has changed since it began is ended as outdated on the next start; one on the same map goes on", async () => {
    const root = sturdyRoot([]), dbPath = tempDb();
    let server = await startServer({ dbPath, root });
    const id = await newGame(server, { scenario: "mitteleuropa", country: "BAV", seed: 5 });
    assert.ok(server.app.db.q.game.get(id).map_fp, "the map's fingerprint kept when the game starts");
    await server.close();
    server = await startServer({ dbPath, root });                                  // the same map: it goes on
    assert.equal(server.app.db.q.game.get(id).status, "active");
    await server.close();
    const file = path.join(root, "scenarios", "mitteleuropa", "scenario.json");    // the map redrawn: a town renamed
    const data = JSON.parse(fs.readFileSync(file, "utf8"));
    data.settlements[0].name += " (new)";
    fs.writeFileSync(file, JSON.stringify(data));
    server = await startServer({ dbPath, root });
    try {
        assert.equal(server.app.db.q.game.get(id).status, "outdated");
        // opening it says why, not "no such game" (the page puts it over the map)
        const s = await connect(server, "alice");
        assert.match((await emitAck(s, "join", { gameId: id })).error, /ended unfinished when the rules \(now version \d+\) or its map changed/);
        s.close();
    } finally {
        await server.close();
    }
});
