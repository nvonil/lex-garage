import { describe, beforeEach, it, expect, vi } from "vitest";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/session";
import type { Car, User } from "@/generated/prisma/client";

import { DELETE, GET, PATCH } from "./route";
import { createCar, createMod, createPhoto, createUser, emptyRequest, jsonRequest, routeParams } from "@/test/helpers";

vi.mock("@/lib/session", () => ({ requireUser: vi.fn() }));

const MISSING_ID = "00000000-0000-0000-0000-000000000000";

describe("cars/[id]", () => {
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

    describe("GET", () => {
        it("returns 404 when the car does not exist", async () => {
            const response = await GET(emptyRequest(), routeParams(MISSING_ID));
            expect(response.status).toBe(404);

            const body = await response.json();
            expect(body.error).toBe("car not found");
        });

        it("returns the car with its mods and photos", async () => {
            await createMod(car.id);
            await createPhoto(car.id);

            const response = await GET(emptyRequest(), routeParams(car.id));
            expect(response.status).toBe(200);

            const body = await response.json();
            expect(body.id).toBe(car.id);
            expect(body.mods).toHaveLength(1);
            expect(body.photos).toHaveLength(1);
        });
    });

    describe("PATCH", () => {
        it("returns 401 when not logged in", async () => {
            vi.mocked(requireUser).mockRejectedValue(new Error("UNAUTHORIZED"));

            const response = await PATCH(jsonRequest({ color: "Red" }, "PATCH"), routeParams(car.id));
            expect(response.status).toBe(401);

            const body = await response.json();
            expect(body.error).toBe("must be logged in");
        });

        it("returns 404 when the car does not exist", async () => {
            const response = await PATCH(jsonRequest({ color: "Red" }, "PATCH"), routeParams(MISSING_ID));
            expect(response.status).toBe(404);

            const body = await response.json();
            expect(body.error).toBe("car not found");
        });

        it("returns 403 when the car belongs to someone else", async () => {
            vi.mocked(requireUser).mockResolvedValue(otherUser);

            const response = await PATCH(jsonRequest({ color: "Red" }, "PATCH"), routeParams(car.id));
            expect(response.status).toBe(403);

            const body = await response.json();
            expect(body.error).toBe("not your car");
        });

        it("updates the car", async () => {
            const response = await PATCH(jsonRequest({ color: "Red" }, "PATCH"), routeParams(car.id));
            expect(response.status).toBe(200);

            const updated = await prisma.car.findUnique({ where: { id: car.id } });
            expect(updated?.color).toBe("Red");
            expect(updated?.model).toBe("IS 350");
        });
    });

    describe("DELETE", () => {
        it("returns 401 when not logged in", async () => {
            vi.mocked(requireUser).mockRejectedValue(new Error("UNAUTHORIZED"));

            const response = await DELETE(emptyRequest("DELETE"), routeParams(car.id));
            expect(response.status).toBe(401);

            const body = await response.json();
            expect(body.error).toBe("must be logged in");
        });

        it("returns 404 when the car does not exist", async () => {
            const response = await DELETE(emptyRequest("DELETE"), routeParams(MISSING_ID));
            expect(response.status).toBe(404);

            const body = await response.json();
            expect(body.error).toBe("car not found");
        });

        it("returns 403 when the car belongs to someone else", async () => {
            vi.mocked(requireUser).mockResolvedValue(otherUser);

            const response = await DELETE(emptyRequest("DELETE"), routeParams(car.id));
            expect(response.status).toBe(403);

            const body = await response.json();
            expect(body.error).toBe("not your car");
        });

        it("deletes the car", async () => {
            const response = await DELETE(emptyRequest("DELETE"), routeParams(car.id));
            expect(response.status).toBe(200);

            const deleted = await prisma.car.findUnique({ where: { id: car.id } });
            expect(deleted).toBeNull();
        });
    });
});
