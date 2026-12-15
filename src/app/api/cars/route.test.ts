import { describe, beforeEach, it, expect, vi } from "vitest";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/session";
import type { User } from "@/generated/prisma/client";

import { GET, POST } from "./route";
import { createUser, jsonRequest } from "@/test/helpers";

vi.mock("@/lib/session", () => ({ requireUser: vi.fn() }));

describe("POST /api/cars", () => {
    let user: User;

    beforeEach(async () => {
        await prisma.user.deleteMany();
        user = await createUser("a");
        vi.mocked(requireUser).mockResolvedValue(user);
    });

    it("returns 401 when not logged in", async () => {
        vi.mocked(requireUser).mockRejectedValue(new Error("UNAUTHORIZED"));

        const request = jsonRequest({ model: "IS 350", year: "2021", color: "White" });

        const response = await POST(request);
        expect(response.status).toBe(401);

        const body = await response.json();
        expect(body.error).toBe("must be logged in");
    });

    it("returns 400 when a required field is missing", async () => {
        const request = jsonRequest({ model: "IS 350", year: "2021" });

        const response = await POST(request);
        expect(response.status).toBe(400);

        const body = await response.json();
        expect(body.error).toBe("model, year, and color are required");
    });

    it("creates a car owned by the logged-in user", async () => {
        const request = jsonRequest({ model: "IS 350", year: "2021", color: "White" });

        const response = await POST(request);
        expect(response.status).toBe(200);

        const body = await response.json();
        const car = await prisma.car.findUnique({ where: { id: body.id } });
        expect(car?.model).toBe("IS 350");
        expect(car?.userID).toBe(user.id);
    });
});

describe("GET /api/cars", () => {
    beforeEach(async () => {
        await prisma.user.deleteMany();
    });

    it("returns all cars, newest first", async () => {
        const user = await createUser("a");
        await prisma.car.create({
            data: { model: "older", year: "2020", color: "Black", userID: user.id, datePosted: new Date("2025-01-01") },
        });
        await prisma.car.create({
            data: { model: "newer", year: "2021", color: "White", userID: user.id, datePosted: new Date("2025-06-01") },
        });

        const response = await GET();
        expect(response.status).toBe(200);

        const body = await response.json();
        expect(body).toHaveLength(2);
        expect(body[0].model).toBe("newer");
        expect(body[1].model).toBe("older");
    });
});
