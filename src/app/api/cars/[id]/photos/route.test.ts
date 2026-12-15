import { describe, beforeEach, it, expect, vi } from "vitest";
import { put } from "@vercel/blob";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/session";
import type { Car, User } from "@/generated/prisma/client";

import { POST } from "./route";
import { createCar, createUser, formRequest, routeParams } from "@/test/helpers";

vi.mock("@/lib/session", () => ({ requireUser: vi.fn() }));
// Fake Vercel Blob so tests never upload real files
vi.mock("@vercel/blob", () => ({ put: vi.fn() }));

const MISSING_ID = "00000000-0000-0000-0000-000000000000";

function photoForm(file?: File) {
    const formData = new FormData();
    if (file) {
        formData.append("photo", file);
    }
    return formRequest(formData);
}

function pngFile(sizeBytes = 10) {
    return new File([new Uint8Array(sizeBytes)], "car.png", { type: "image/png" });
}

describe("POST /api/cars/[id]/photos", () => {
    let owner: User;
    let otherUser: User;
    let car: Car;

    beforeEach(async () => {
        await prisma.user.deleteMany();
        owner = await createUser("owner");
        otherUser = await createUser("other");
        car = await createCar(owner.id);
        vi.mocked(requireUser).mockResolvedValue(owner);
        vi.mocked(put).mockReset();
        vi.mocked(put).mockResolvedValue({ url: "https://blob.test/cars/car.png" } as Awaited<ReturnType<typeof put>>);
    });

    it("returns 401 when not logged in", async () => {
        vi.mocked(requireUser).mockRejectedValue(new Error("UNAUTHORIZED"));

        const response = await POST(photoForm(pngFile()), routeParams(car.id));
        expect(response.status).toBe(401);

        const body = await response.json();
        expect(body.error).toBe("must be logged in");
    });

    it("returns 404 when the car does not exist", async () => {
        const response = await POST(photoForm(pngFile()), routeParams(MISSING_ID));
        expect(response.status).toBe(404);

        const body = await response.json();
        expect(body.error).toBe("car not found");
    });

    it("returns 403 when the car belongs to someone else", async () => {
        vi.mocked(requireUser).mockResolvedValue(otherUser);

        const response = await POST(photoForm(pngFile()), routeParams(car.id));
        expect(response.status).toBe(403);

        const body = await response.json();
        expect(body.error).toBe("not your car");
    });

    it("returns 400 when no file is sent", async () => {
        const response = await POST(photoForm(), routeParams(car.id));
        expect(response.status).toBe(400);

        const body = await response.json();
        expect(body.error).toBe("photo file is required");
    });

    it("returns 400 when the file type is not allowed", async () => {
        const gif = new File([new Uint8Array(10)], "car.gif", { type: "image/gif" });

        const response = await POST(photoForm(gif), routeParams(car.id));
        expect(response.status).toBe(400);

        const body = await response.json();
        expect(body.error).toBe("file must be jpeg, png, or webp");
    });

    it("returns 400 when the file is over 5MB", async () => {
        const response = await POST(photoForm(pngFile(5 * 1024 * 1024 + 1)), routeParams(car.id));
        expect(response.status).toBe(400);

        const body = await response.json();
        expect(body.error).toBe("file must be under 5MB");
    });

    it("uploads the file and saves a photo record", async () => {
        const response = await POST(photoForm(pngFile()), routeParams(car.id));
        expect(response.status).toBe(200);

        expect(put).toHaveBeenCalledOnce();

        const body = await response.json();
        const photo = await prisma.photo.findUnique({ where: { id: body.id } });
        expect(photo?.carID).toBe(car.id);
        expect(photo?.imageURL).toBe("https://blob.test/cars/car.png");
    });
});
