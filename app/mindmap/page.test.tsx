import React from "react";
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import MindmapPage from "./page";
import { authContext } from "@/lib/store/auth-context";
import { MindmapContext } from "@/lib/store/mindmap-context";
import type { MindmapContextValue } from "@/lib/types";

const mockBatchUpdate = jest.fn();
const mockBatchSet = jest.fn();
const mockBatchDelete = jest.fn();
const mockBatchCommit = jest.fn().mockResolvedValue(undefined);
const mockGetDoc = jest.fn();

jest.mock("next/navigation", () => ({
  useRouter: () => ({ push: jest.fn() }),
}));

jest.mock("firebase/firestore/lite", () => ({
  addDoc: jest.fn(),
  collection: jest.fn(),
  deleteDoc: jest.fn(),
  doc: jest.fn((_database, collectionName, id) => ({ collectionName, id })),
  getDoc: (...args: unknown[]) => mockGetDoc(...args),
  serverTimestamp: jest.fn(() => "SERVER_TIMESTAMP"),
  updateDoc: jest.fn(),
  writeBatch: jest.fn(() => ({
    update: mockBatchUpdate,
    set: mockBatchSet,
    delete: mockBatchDelete,
    commit: mockBatchCommit,
  })),
}));

jest.mock("@/lib/firebase", () => ({ db: { name: "database" } }));
const mockToast = jest.fn();
const mockToastError = jest.fn();
jest.mock("react-toastify", () => ({
  toast: Object.assign(
    (...args: unknown[]) => mockToast(...args),
    { error: (...args: unknown[]) => mockToastError(...args) }
  ),
}));
jest.mock("@/components/MindMapList", () =>
  function MockMindMapList({
    mindMaps,
    isLoading,
    onTogglePublic,
    onDeleteMindMap,
    onDuplicateMindMap,
  }: {
    mindMaps: Array<{ id: string; title?: string; isPublic?: boolean }>;
    isLoading: boolean;
    onTogglePublic: (id: string, isPublic: boolean) => void;
    onDeleteMindMap: (id: string) => void;
    onDuplicateMindMap: (id: string) => void;
  }) {
    if (isLoading) return <div role="status">Loading mind maps…</div>;

    return mindMaps.length ? (
      <>
        <button onClick={() => onTogglePublic(mindMaps[0].id, true)}>
          Publish test map
        </button>
        <button onClick={() => onDeleteMindMap(mindMaps[0].id)}>
          Delete test map
        </button>
        <button onClick={() => onDuplicateMindMap(mindMaps[mindMaps.length - 1].id)}>
          Duplicate test map
        </button>
        <ul aria-label="Listed maps">
          {mindMaps.map((map) => (
            <li key={map.id}>{map.title}</li>
          ))}
        </ul>
      </>
    ) : (
      <div>No maps</div>
    );
  }
);

const context: MindmapContextValue = {
  mindmapData: null,
  updateMindmapData: jest.fn(),
  saveMindmap: jest.fn(),
  loadMindmap: jest.fn(),
  currentMindmapId: null,
  setCurrentMindmapId: jest.fn(),
  currentMindmapTitle: null,
  getAllMindmaps: jest.fn().mockResolvedValue([
    {
      id: "map-1",
      title: "Test map",
      createdAt: { seconds: 1 } as never,
      isPublic: false,
    },
  ]),
  selectedNode: null,
  setSelectedNode: jest.fn(),
  focusedNodeId: null,
  setFocusedNodeId: jest.fn(),
  updateNodeHyperlink: jest.fn(),
  exportMindMap: jest.fn(),
  flushPendingSave: jest.fn().mockResolvedValue(undefined),
};

describe("Mindmap folder public sharing", () => {
  beforeEach(() => {
    mockBatchUpdate.mockClear();
    mockBatchSet.mockClear();
    mockBatchDelete.mockClear();
    mockBatchCommit.mockClear().mockResolvedValue(undefined);
    mockToast.mockClear();
    mockToastError.mockClear();
    mockGetDoc.mockReset().mockResolvedValue({
      exists: () => true,
      data: () => ({
        userId: "user-1",
        data: {
          nodeData: {
            id: "root",
            root: true,
            topic: "Test map",
            children: [
              { id: "child", topic: "Private card", hyperLink: "secret-map" },
            ],
          },
        },
      }),
    });
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: { writeText: jest.fn().mockResolvedValue(undefined) },
    });
  });

  it("publishes a sanitized snapshot instead of exposing the private document", async () => {
    await act(async () => {
      render(
        <authContext.Provider
          value={{ user: { uid: "user-1" } as never, loading: false } as never}
        >
          <MindmapContext.Provider value={context}>
            <MindmapPage />
          </MindmapContext.Provider>
        </authContext.Provider>
      );
    });

    await act(async () => {
      fireEvent.click(
        await screen.findByRole("button", { name: "Publish test map" })
      );
    });

    await waitFor(() => expect(mockBatchCommit).toHaveBeenCalledTimes(1));
    expect(mockBatchSet).toHaveBeenCalledWith(
      { collectionName: "publicMindmaps", id: "map-1" },
      expect.objectContaining({
        isPublic: true,
        data: expect.objectContaining({ schemaVersion: 2, rootId: "root" }),
      })
    );
    expect(JSON.stringify(mockBatchSet.mock.calls[0][1])).not.toContain(
      "secret-map"
    );
  });

  it("keeps the map listed and reports the failure when deletion is rejected", async () => {
    mockBatchCommit.mockRejectedValueOnce(new Error("permission-denied"));

    await act(async () => {
      render(
        <authContext.Provider
          value={{ user: { uid: "user-1" } as never, loading: false } as never}
        >
          <MindmapContext.Provider value={context}>
            <MindmapPage />
          </MindmapContext.Provider>
        </authContext.Provider>
      );
    });

    await act(async () => {
      fireEvent.click(await screen.findByRole("button", { name: "Delete test map" }));
    });

    await waitFor(() =>
      expect(mockToastError).toHaveBeenCalledWith("Unable to delete the mind map.")
    );
    expect(screen.getByRole("button", { name: "Delete test map" })).toBeInTheDocument();
  });

  it("shows a loading state while mind maps are being fetched", async () => {
    const loadingContext = {
      ...context,
      getAllMindmaps: jest.fn().mockReturnValue(new Promise<never>(() => {})),
    };

    await act(async () => {
      render(
        <authContext.Provider
          value={{ user: { uid: "user-1" } as never, loading: false } as never}
        >
          <MindmapContext.Provider value={loadingContext}>
            <MindmapPage />
          </MindmapContext.Provider>
        </authContext.Provider>
      );
    });

    expect(screen.getByRole("status")).toHaveTextContent("Loading mind maps");
    expect(screen.queryByText("No maps")).not.toBeInTheDocument();
  });

  it("duplicates a map once as a private copy and lists it first", async () => {
    const mockAddDoc = (jest.requireMock("firebase/firestore/lite") as {
      addDoc: jest.Mock;
    }).addDoc;
    let finishAdd: (value: { id: string }) => void = () => {};
    mockAddDoc.mockReset().mockImplementation(
      () => new Promise((resolve) => (finishAdd = resolve))
    );

    await act(async () => {
      render(
        <authContext.Provider
          value={{ user: { uid: "user-1" } as never, loading: false } as never}
        >
          <MindmapContext.Provider value={context}>
            <MindmapPage />
          </MindmapContext.Provider>
        </authContext.Provider>
      );
    });

    const duplicate = screen.getByRole("button", { name: "Duplicate test map" });
    await act(async () => {
      fireEvent.click(duplicate);
      fireEvent.click(duplicate);
    });
    await act(async () => finishAdd({ id: "map-copy" }));

    await waitFor(() => expect(mockToast).toHaveBeenCalledWith("Mind map duplicated.", expect.anything()));
    expect(mockAddDoc).toHaveBeenCalledTimes(1);
    const written = mockAddDoc.mock.calls[0][1];
    expect(written).toMatchObject({ userId: "user-1", isPublic: false, createdAt: "SERVER_TIMESTAMP" });
    expect(JSON.stringify(written.data)).toContain("Test map (copy)");
    // Card links inside the map are kept in the private copy.
    expect(JSON.stringify(written.data)).toContain("secret-map");
    expect(screen.getAllByRole("listitem").map((item) => item.textContent)).toEqual([
      "Test map (copy)",
      "Test map",
    ]);
  });
});
