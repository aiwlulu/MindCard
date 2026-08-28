import {
  createFirestoreMindmapStore,
  createMindmapService,
  type MindmapDocument,
  type MindmapStore,
} from "./mindmaps";

function timestamp(value: string) {
  return { toDate: () => new Date(value) };
}

const documents: MindmapDocument[] = [
  {
    id: "map-1",
    userId: "user-1",
    data: {
      nodeData: {
        id: "root",
        topic: "Project",
        root: true,
        children: [
          {
            id: "alpha",
            topic: "Alpha",
            hyperLink: "private-map-id",
            children: [{ id: "detail", topic: "Important detail" }],
          },
          { id: "beta", topic: "Beta" },
        ],
      },
    },
    createdAt: timestamp("2026-08-20T10:00:00.000Z"),
    updatedAt: timestamp("2026-08-21T10:00:00.000Z"),
    isPublic: true,
    secretField: "must not leak",
  },
  {
    id: "map-2",
    userId: "user-2",
    data: { nodeData: { id: "other-root", topic: "Other user's map" } },
    createdAt: timestamp("2026-08-19T10:00:00.000Z"),
  },
];

function createFakeStore(): MindmapStore {
  return {
    listByUser: jest.fn(async (userId: string, limit: number) =>
      documents.filter((document) => document.userId === userId).slice(0, limit)
    ),
    getById: jest.fn(async (mapId: string) =>
      documents.find((document) => document.id === mapId) ?? null
    ),
  };
}

describe("read-only mindmap service", () => {
  it("lists bounded summaries with normalized timestamps and no raw fields", async () => {
    const store = createFakeStore();
    const service = createMindmapService(store);

    await expect(service.list("user-1", 100)).resolves.toEqual([
      {
        id: "map-1",
        title: "Project",
        createdAt: "2026-08-20T10:00:00.000Z",
        updatedAt: "2026-08-21T10:00:00.000Z",
        isPublic: true,
        nodeCount: 4,
      },
    ]);
    expect(store.listByUser).toHaveBeenCalledWith("user-1", 50);
  });

  it("returns a normalized map and markdown only for its owner", async () => {
    const store = createFakeStore();
    const service = createMindmapService(store);

    await expect(service.get("user-1", "map-1")).resolves.toEqual({
      id: "map-1",
      title: "Project",
      createdAt: "2026-08-20T10:00:00.000Z",
      updatedAt: "2026-08-21T10:00:00.000Z",
      isPublic: true,
      nodeCount: 4,
      data: {
        nodeData: {
          id: "root",
          topic: "Project",
          root: true,
          children: [
            {
              id: "alpha",
              topic: "Alpha",
              hyperLink: "private-map-id",
              children: [{ id: "detail", topic: "Important detail" }],
            },
            { id: "beta", topic: "Beta" },
          ],
        },
      },
      markdown:
        "# Project\n## Alpha\n### Important detail\n## Beta\n",
    });

    await expect(service.get("user-1", "map-2")).rejects.toThrow(
      "Mind map not found."
    );
    await expect(service.get("user-1", "missing-map")).rejects.toThrow(
      "Mind map not found."
    );
  });

  it("searches node topics case-insensitively and includes the ancestor path", async () => {
    const store = createFakeStore();
    const service = createMindmapService(store);

    await expect(service.search("user-1", "DETAIL", 10)).resolves.toEqual([
      {
        mapId: "map-1",
        mapTitle: "Project",
        nodeId: "detail",
        topic: "Important detail",
        path: ["Project", "Alpha", "Important detail"],
      },
    ]);
    expect(store.listByUser).toHaveBeenCalledWith("user-1", 100);
  });

  it("caps search results even when many nodes match", async () => {
    const store: MindmapStore = {
      listByUser: jest.fn(async () => [
        {
          ...documents[0],
          data: {
            nodeData: {
              id: "root",
              topic: "match root",
              children: [
                { id: "one", topic: "match one" },
                { id: "two", topic: "match two" },
              ],
            },
          },
        },
      ]),
      getById: jest.fn(),
    };
    const service = createMindmapService(store);

    await expect(service.search("user-1", "match", 2)).resolves.toHaveLength(2);
  });

  it("uses an ownership query in the Firestore store", async () => {
    const get = jest.fn().mockResolvedValue({
      docs: [
        {
          id: "map-1",
          data: () => ({ data: { nodeData: { topic: "Project" } }, userId: "user-1" }),
        },
      ],
    });
    const limit = jest.fn().mockReturnValue({ get });
    const orderBy = jest.fn().mockReturnValue({ limit });
    const where = jest.fn().mockReturnValue({ orderBy });
    const collection = jest.fn().mockReturnValue({ where });

    const store = createFirestoreMindmapStore({ collection } as never);

    await expect(store.listByUser("user-1", 7)).resolves.toEqual([
      {
        id: "map-1",
        data: { nodeData: { topic: "Project" } },
        userId: "user-1",
      },
    ]);
    expect(collection).toHaveBeenCalledWith("mindmaps");
    expect(where).toHaveBeenCalledWith("userId", "==", "user-1");
    expect(orderBy).toHaveBeenCalledWith("createdAt", "desc");
    expect(limit).toHaveBeenCalledWith(7);
  });
});
