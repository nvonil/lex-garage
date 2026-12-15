import { describe, beforeEach, it, expect, vi } from "vitest";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/session";
import type { Car, User } from "@/generated/prisma/client";

import { POST } from "./route";
import { createCar, createUser, jsonRequest, routeParams } from "@/test/helpers";

vi.mock("@/lib/session", () => ({ requireUser: vi.fn() }));

const MISSING_ID = "00000000-0000-0000-0000-000000000000";
const validMod = { category: "Wheels", brand: "Volk", name: "TE37", cost: 2000 };

describe("POST /api/cars/[id]/mods", () => {
    let owner: User;
    let otherUser: User;
    let car: Car;

    beforeEach(async () => {
        await prisma.user.deleteMany();
        owner = await createUser("owner");
        otherUser = await createUser("other");
        car = await createCar(owner.id);
        vi.mocked(requireUser).mockResolvedValue(owner);
    });

    it("returns 401 when not logged in", async () => {
        vi.mocked(requireUser).mockRejectedValue(new Error("UNAUTHORIZED"));

        const response = await POST(jsonRequest(validMod), routeParams(car.id));
        expect(response.status).toBe(401);

        const body = await response.json();
        expect(body.error).toBe("must be logged in");
    });

    it("returns 404 when the car does not exist", async () => {
        const response = await POST(jsonRequest(validMod), routeParams(MISSING_ID));
        expect(response.status).toBe(404);

        const body = await response.json();
        expect(body.error).toBe("car not found");
    });

    it("returns 403 when the car belongs to someone else", async () => {
        vi.mocked(requireUser).mockResolvedValue(otherUser);

        const response = await POST(jsonRequest(validMod), routeParams(car.id));
        expect(response.status).toBe(403);

        const body = await response.json();
        expect(body.error).toBe("not your car");
    });

    it("returns 400 when a required field is missing", async () => {
        const response = await POST(jsonRequest({ category: "Wheels", brand: "Volk", name: "TE37" }), routeParams(car.id));
        expect(response.status).toBe(400);

        const body = await response.json();
        expect(body.error).toBe("category, brand, name, and cost are required");
    });

    it("allows a cost of 0", async () => {
        const response = await POST(jsonRequest({ ...validMod, cost: 0 }), routeParams(car.id));
        expect(response.status).toBe(200);
    });

    it("creates a mod on the car", async () => {
        const response = await POST(jsonRequest(validMod), routeParams(car.id));
        expect(response.status).toBe(200);

        const body = await response.json();
        const mod = await prisma.mod.findUnique({ where: { id: body.id } });
        expect(mod?.carID).toBe(car.id);
        expect(mod?.name).toBe("TE37");
        // cost is a Prisma Decimal so convert it to a plain number before comparing
        expect(Number(mod?.cost)).toBe(2000);
    });
});
