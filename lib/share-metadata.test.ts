import { buildShareMetadata } from "./share-metadata";

const publicMap = {
  isPublic: true,
  data: {
    nodeData: {
      id: "root",
      topic: "Trip plan",
      root: true,
      children: [
        { id: "a", topic: "Flights" },
        { id: "b", topic: "Hotels" },
      ],
    },
  },
};

describe("buildShareMetadata", () => {
  it("uses the map title and first-level topics for public maps", () => {
    const meta = buildShareMetadata("map-1", publicMap);

    expect(meta.title).toBe("Trip plan");
    expect(meta.description).toBe("A mind map on MindCard: Flights · Hotels");
    expect(meta.openGraph).toMatchObject({
      title: "Trip plan",
      url: "/share/map-1",
      images: [expect.objectContaining({ url: "/og.png", width: 1200 })],
    });
    expect(meta.robots).toBeUndefined();
  });

  it.each([
    ["private", { ...publicMap, isPublic: false }],
    ["missing", null],
  ])("reveals nothing about a %s map", (_, stored) => {
    const meta = buildShareMetadata("map-1", stored);
    const text = JSON.stringify(meta);

    expect(meta.title).toBe("Shared mind map");
    expect(meta.robots).toEqual({ index: false });
    expect(text).not.toContain("Trip plan");
    expect(text).not.toContain("Flights");
  });

  it("keeps long descriptions under 160 characters", () => {
    const children = Array.from({ length: 40 }, (_, i) => ({ id: `n${i}`, topic: `Branch ${i}` }));
    const meta = buildShareMetadata("map-1", {
      isPublic: true,
      data: { nodeData: { id: "root", topic: "Big", root: true, children } },
    });

    expect((meta.description as string).length).toBeLessThanOrEqual(160);
    expect(meta.description).toMatch(/…$/);
  });
});
