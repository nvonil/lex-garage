import { prisma } from "@/lib/prisma";

export function jsonRequest(body: unknown, method = "POST") {
    return new Request("http://localhost/test", {
        method,
        body: JSON.stringify(body),
    });
}

export function emptyRequest(method = "GET") {
    return new Request("http://localhost/test", { method });
}

export function formRequest(formData: FormData) {
    return new Request("http://localhost/test", {
        method: "POST",
        body: formData,
    });
}

// Dynamic routes like cars/[id] receive their URL params as a Promise in the second argument
export function routeParams(id: string) {
    return { params: Promise.resolve({ id }) };
}

export async function createUser(name: string) {
    return prisma.user.create({
        data: { email: `${name}@test.com`, username: name, password: "hashedpassword" },
    });
}

export async function createCar(userID: string) {
    return prisma.car.create({
        data: { model: "IS 350", year: "2021", color: "White", userID },
    });
}

export async function createMod(carID: string) {
    return prisma.mod.create({
        data: { category: "Wheels", brand: "Volk", name: "TE37", cost: 2000, carID },
    });
}

export async function createPhoto(carID: string) {
    return prisma.photo.create({
        data: { imageURL: "https://blob.test/cars/photo.png", carID },
    });
}
