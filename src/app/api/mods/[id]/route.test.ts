import { describe, beforeEach, it, expect, vi } from "vitest";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/session";
import type { Mod, User } from "@/generated/prisma/client";

import { DELETE, PATCH } from "./route";
import { createCar, createMod, createUser, emptyRequest, jsonRequest, routeParams } from "@/test/helpers";

vi.mock("@/lib/session", () => ({ requireUser: vi.fn() }));

const MISSING_ID = "00000000-0000-0000-0000-000000000000";

describe("mods/[id]", () => {
    let owner: User;
    let otherUser: User;
    let mod: Mod;

    beforeEach(async () => {
        await prisma.user.deleteMany();
        owner = await createUser("owner");
        otherUser = await createUser("other");
        const car = await createCar(owner.id);
        mod = await createMod(car.id);
        vi.mocked(requireUser).mockResolvedValue(owner);
    });

    describe("PATCH", () => {
        it("returns 401 when not logged in", async () => {
            vi.mocked(requireUser).mockRejectedValue(new Error("UNAUTHORIZED"));

            const response = await PATCH(jsonRequest({ name: "CE28" }, "PATCH"), routeParams(mod.id));
            expect(response.status).toBe(401);

            const body = await response.json();
            expect(body.error).toBe("must be logged in");
        });

        it("returns 404 when the mod does not exist", async () => {
            const response = await PATCH(jsonRequest({ name: "CE28" }, "PATCH"), routeParams(MISSING_ID));
            expect(response.status).toBe(404);

            const body = await response.json();
            expect(body.error).toBe("mod not found");
        });

        it("returns 403 when the mod belongs to someone else", async () => {
            vi.mocked(requireUser).mockResolvedValue(otherUser);

            const response = await PATCH(jsonRequest({ name: "CE28" }, "PATCH"), routeParams(mod.id));
            expect(response.status).toBe(403);

            const body = await response.json();
            expect(body.error).toBe("not your mod");
        });

        it("updates the mod", async () => {
            const response = await PATCH(jsonRequest({ name: "CE28" }, "PATCH"), routeParams(mod.id));
            expect(response.status).toBe(200);

            const updated = await prisma.mod.findUnique({ where: { id: mod.id } });
            expect(updated?.name).toBe("CE28");
            expect(updated?.brand).toBe("Volk");
        });
    });

    describe("DELETE", () => {
        it("returns 401 when not logged in", async () => {
            vi.mocked(requireUser).mockRejectedValue(new Error("UNAUTHORIZED"));

            const response = await DELETE(emptyRequest("DELETE"), routeParams(mod.id));
            expect(response.status).toBe(401);

            const body = await response.json();
            expect(body.error).toBe("must be logged in");
        });

        it("returns 404 when the mod does not exist", async () => {
            const response = await DELETE(emptyRequest("DELETE"), routeParams(MISSING_ID));
            expect(response.status).toBe(404);

            const body = await response.json();
            expect(body.error).toBe("mod not found");
        });

        it("returns 403 when the mod belongs to someone else", async () => {
            vi.mocked(requireUser).mockResolvedValue(otherUser);

            const response = await DELETE(emptyRequest("DELETE"), routeParams(mod.id));
            expect(response.status).toBe(403);

            const body = await response.json();
            expect(body.error).toBe("not your mod");
        });

        it("deletes the mod", async () => {
            const response = await DELETE(emptyRequest("DELETE"), routeParams(mod.id));
            expect(response.status).toBe(200);

            const deleted = await prisma.mod.findUnique({ where: { id: mod.id } });
            expect(deleted).toBeNull();
        });
    });
});
