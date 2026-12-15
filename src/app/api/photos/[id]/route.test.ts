import { describe, beforeEach, it, expect, vi } from "vitest";
import { del } from "@vercel/blob";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/session";
import type { Photo, User } from "@/generated/prisma/client";

import { DELETE } from "./route";
import { createCar, createPhoto, createUser, emptyRequest, routeParams } from "@/test/helpers";

vi.mock("@/lib/session", () => ({ requireUser: vi.fn() }));
// Fake Vercel Blob so tests never delete real files
vi.mock("@vercel/blob", () => ({ del: vi.fn() }));

const MISSING_ID = "00000000-0000-0000-0000-000000000000";

describe("DELETE /api/photos/[id]", () => {
    let owner: User;
    let otherUser: User;
    let photo: Photo;

    beforeEach(async () => {
        await prisma.user.deleteMany();
        owner = await createUser("owner");
        otherUser = await createUser("other");
        const car = await createCar(owner.id);
        photo = await createPhoto(car.id);
        vi.mocked(requireUser).mockResolvedValue(owner);
        vi.mocked(del).mockReset();
    });

    it("returns 401 when not logged in", async () => {
        vi.mocked(requireUser).mockRejectedValue(new Error("UNAUTHORIZED"));

        const response = await DELETE(emptyRequest("DELETE"), routeParams(photo.id));
        expect(response.status).toBe(401);

        const body = await response.json();
        expect(body.error).toBe("must be logged in");
    });

    it("returns 404 when the photo does not exist", async () => {
        const response = await DELETE(emptyRequest("DELETE"), routeParams(MISSING_ID));
        expect(response.status).toBe(404);

        const body = await response.json();
        expect(body.error).toBe("photo not found");
    });

    it("returns 403 when the photo belongs to someone else", async () => {
        vi.mocked(requireUser).mockResolvedValue(otherUser);

        const response = await DELETE(emptyRequest("DELETE"), routeParams(photo.id));
        expect(response.status).toBe(403);

        const body = await response.json();
        expect(body.error).toBe("not your photo");
        expect(del).not.toHaveBeenCalled();
    });

    it("deletes the file from Blob storage and the photo record", async () => {
        const response = await DELETE(emptyRequest("DELETE"), routeParams(photo.id));
        expect(response.status).toBe(200);

        expect(del).toHaveBeenCalledWith(photo.imageURL);

        const deleted = await prisma.photo.findUnique({ where: { id: photo.id } });
        expect(deleted).toBeNull();
    });
});
