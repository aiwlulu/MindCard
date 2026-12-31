"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  addDoc,
  collection,
  doc,
  getDoc,
  getDocs,
  orderBy,
  query,
  serverTimestamp,
  updateDoc,
  where,
  writeBatch,
} from "firebase/firestore/lite";
import { toast } from "react-toastify";
import { db } from "@/lib/firebase";
import { authContext } from "./auth-context";
import {
  buildMindmapPng,
  buildMindmapSvg,
  convertToMarkdown,
  sanitizeFilename,
} from "@/lib/mindmap/export";
import {
  findNode,
  normalizeMindmapData,
  serializeMindmapData,
  updateNode,
} from "@/lib/mindmap/tree";
import { toPublicMindmapData } from "@/lib/mindmap/public";
import { stripBoldMarkers } from "@/lib/mindmap/richtext";
import { readDocumentPalette, readDocumentTheme } from "@/lib/theme";
import type {
  FirestoreMindmapDoc,
  HyperlinkData,
  MindmapContextValue,
  MindmapData,
  MindmapExportFormat,
  MindmapSaveStatus,
  NodeData,
  SaveMindmapOptions,
} from "@/lib/types";

export const MindmapContext = createContext<MindmapContextValue>({
  mindmapData: null,
  updateMindmapData: () => {},
  saveMindmap: async () => {},
  saveStatus: "idle",
  loadMindmap: async () => null,
  currentMindmapId: null,
  setCurrentMindmapId: () => {},
  currentMindmapTitle: null,
  getAllMindmaps: async () => [],
  selectedNode: null,
  setSelectedNode: () => {},
  focusedNodeId: null,
  setFocusedNodeId: () => {},
  updateNodeHyperlink: async () => {},
  exportMindMap: async () => {},
  flushPendingSave: async () => {},
});

export function MindmapProvider({ children }: { children: React.ReactNode }) {
  const { user } = useContext(authContext);
  const [mindmapData, setMindmapData] = useState<MindmapData | null>(null);
  const [currentMindmapId, setCurrentMindmapId] = useState<string | null>(null);
  const [currentMindmapTitle, setCurrentMindmapTitle] = useState<string | null>(
    null
  );
  const [selectedNode, setSelectedNode] = useState<NodeData | null>(null);
  const [focusedNodeId, setFocusedNodeId] = useState<string | null>(null);
  const [isDirty, setIsDirty] = useState(false);
  const [saveStatus, setSaveStatus] = useState<MindmapSaveStatus>("idle");
  const [isCurrentMindmapPublic, setIsCurrentMindmapPublic] = useState(false);

  const updateMindmapData = useCallback(
    (
      updater:
        | MindmapData
        | ((current: MindmapData | null) => MindmapData | null)
    ) => {
      setMindmapData((current) =>
        typeof updater === "function" ? updater(current) : updater
      );
      setIsDirty(true);
      setSaveStatus("unsaved");
    },
    []
  );

  const saveMindmap = useCallback(
    async ({ silent = false }: SaveMindmapOptions = {}) => {
      if (!user) {
        setSaveStatus("error");
        if (!silent) toast.error("You must be logged in to save the mind map.");
        return;
      }

      if (!mindmapData) {
        setSaveStatus("error");
        if (!silent) {
          toast.error("Unable to save the mind map as no data was retrieved.");
        }
        return;
      }

      setSaveStatus("saving");
      try {
        const storedData = serializeMindmapData(mindmapData);
        if (currentMindmapId) {
          const updatedAt = serverTimestamp();
          if (isCurrentMindmapPublic) {
            const batch = writeBatch(db);
            batch.update(doc(db, "mindmaps", currentMindmapId), {
              data: storedData,
              updatedAt,
            });
            batch.set(doc(db, "publicMindmaps", currentMindmapId), {
              data: toPublicMindmapData(mindmapData),
              isPublic: true,
              updatedAt,
            });
            await batch.commit();
          } else {
            await updateDoc(doc(db, "mindmaps", currentMindmapId), {
              data: storedData,
              updatedAt,
            });
          }
          if (!silent) {
            toast("Saved successfully!", {
              autoClose: 1000,
              toastId: "mindmap-save-success",
            });
          }
        } else {
          const docRef = await addDoc(collection(db, "mindmaps"), {
            data: storedData,
            userId: user.uid,
            isPublic: false,
            createdAt: serverTimestamp(),
          });
          setCurrentMindmapId(docRef.id);
          if (!silent) {
            toast("Mind map created successfully", {
              toastId: "mindmap-save-success",
            });
          }
        }
        setIsDirty(false);
        setSaveStatus("saved");
      } catch (error) {
        setSaveStatus("error");
        console.error("Failed to save mind map", error);
        if (!silent) toast.error(getMindmapSaveErrorMessage(error));
      }
    },
    [currentMindmapId, isCurrentMindmapPublic, mindmapData, user]
  );

  useEffect(() => {
    if (!isDirty || !currentMindmapId || !mindmapData) return;

    const timeoutId = window.setTimeout(() => {
      void saveMindmap({ silent: true });
    }, 900);

    return () => window.clearTimeout(timeoutId);
  }, [currentMindmapId, isDirty, mindmapData, saveMindmap]);

  // Lets callers save edits still waiting on the autosave delay before they move on.
  const pendingSaveRef = useRef<(() => Promise<void>) | null>(null);
  useEffect(() => {
    pendingSaveRef.current =
      isDirty && currentMindmapId && mindmapData
        ? () => saveMindmap({ silent: true })
        : null;
  }, [currentMindmapId, isDirty, mindmapData, saveMindmap]);

  const flushPendingSave = useCallback(async () => {
    const save = pendingSaveRef.current;
    pendingSaveRef.current = null;
    if (save) await save();
  }, []);

  // Warn before a reload or tab close drops edits that have not reached Firestore.
  useEffect(() => {
    if (!isDirty && saveStatus !== "saving") return;
    const warn = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [isDirty, saveStatus]);

  const latestLoadRef = useRef(0);

  // Focus only counts while its node exists (it can be deleted or replaced via Markdown).
  const activeFocusedNodeId = useMemo(() => {
    if (!focusedNodeId) return null;
    const root = mindmapData?.root ?? mindmapData?.nodeData;
    return root && findNode(root, focusedNodeId) ? focusedNodeId : null;
  }, [focusedNodeId, mindmapData]);

  const loadMindmap = useCallback(async (id: string): Promise<MindmapData | null> => {
    const loadId = ++latestLoadRef.current;
    await flushPendingSave();
    setSaveStatus("idle");
    try {
      const snapshot = await getDoc(doc(db, "mindmaps", id));
      // A newer route started loading; drop this stale result.
      if (loadId !== latestLoadRef.current) return null;
      if (!snapshot.exists()) {
        setMindmapData(null);
        setCurrentMindmapId(null);
        setFocusedNodeId(null);
        setCurrentMindmapTitle(null);
        setIsCurrentMindmapPublic(false);
        toast.error("Mind map not found.");
        return null;
      }

      const storedData = snapshot.data() as {
        data?: unknown;
        isPublic?: boolean;
      };
      const normalized = normalizeMindmapData(storedData.data);
      setMindmapData(normalized);
      setCurrentMindmapId(id);
      setCurrentMindmapTitle(normalized.nodeData.topic);
      setIsCurrentMindmapPublic(storedData.isPublic === true);
      setSelectedNode(null);
      setFocusedNodeId(null);
      setIsDirty(false);
      setSaveStatus("saved");
      return normalized;
    } catch {
      if (loadId !== latestLoadRef.current) return null;
      setSaveStatus("error");
      setIsCurrentMindmapPublic(false);
      toast.error("Error loading mind map.");
      return null;
    }
  }, [flushPendingSave]);

  const getAllMindmaps = useCallback(
    async (excludeId?: string): Promise<FirestoreMindmapDoc[]> => {
      if (!user) return [];
      // List titles and previews should include edits still waiting to autosave.
      await flushPendingSave();

      try {
        const mindmapsQuery = query(
          collection(db, "mindmaps"),
          where("userId", "==", user.uid),
          orderBy("createdAt", "desc")
        );
        const snapshot = await getDocs(mindmapsQuery);

        return snapshot.docs
          .map((mindmapDoc) => {
            const data = mindmapDoc.data() as {
              data?: unknown;
              createdAt?: FirestoreMindmapDoc["createdAt"];
              updatedAt?: FirestoreMindmapDoc["updatedAt"];
              isPublic?: boolean;
            };
            const normalized = normalizeMindmapData(data.data);
            return {
              id: mindmapDoc.id,
              title: normalized.nodeData.topic,
              createdAt: data.createdAt ?? null,
              updatedAt: data.updatedAt ?? null,
              isPublic: data.isPublic === true,
              branches: (normalized.nodeData.children ?? [])
                .map((child) => stripBoldMarkers(child.topic ?? "").trim())
                .filter(Boolean),
            };
          })
          .filter((mindmap) => mindmap.id !== excludeId);
      } catch {
        toast.error("Error fetching mind maps");
        return [];
      }
    },
    [flushPendingSave, user]
  );

  const updateNodeHyperlink = useCallback(
    async (nodeId: string, hyperlinkData: HyperlinkData | "") => {
      if (!mindmapData || !selectedNode || nodeId !== selectedNode.id) {
        toast.error(
          "Mindmap data is unavailable or no matching node has been selected"
        );
        return;
      }

      const updatedRoot = updateNode(mindmapData.nodeData, nodeId, (node) => {
        const nextNode = { ...node };
        if (hyperlinkData && hyperlinkData.id) {
          nextNode.hyperLink = hyperlinkData.id;
        } else {
          delete nextNode.hyperLink;
        }
        return nextNode;
      });

      if (updatedRoot === mindmapData.nodeData) {
        toast.error("Unable to find the specified node", { autoClose: 1500 });
        return;
      }

      const nextData = { ...mindmapData, nodeData: updatedRoot };
      updateMindmapData(nextData);
      setSelectedNode(findNode(updatedRoot, nodeId));
      toast(
        hyperlinkData && hyperlinkData.id
          ? `Hyperlink for node '${selectedNode.topic}' updated successfully`
          : `Hyperlink for node '${selectedNode.topic}' removed successfully`,
        { autoClose: 1500 }
      );
    },
    [mindmapData, selectedNode, updateMindmapData]
  );

  const exportMindMap = useCallback(
    async (format: MindmapExportFormat = "svg") => {
      if (!mindmapData || typeof document === "undefined") {
        toast.error("Mindmap data is not available.");
        return;
      }

      const fullRoot = mindmapData.root ?? mindmapData.nodeData;
      const root =
        (activeFocusedNodeId ? findNode(fullRoot, activeFocusedNodeId) : null) ??
        fullRoot;
      const safeTitle = sanitizeFilename(root.topic);

      try {
        if (format === "markdown") {
          downloadBlob(
            new Blob([convertToMarkdown(root)], { type: "text/markdown;charset=utf-8" }),
            `MindCard-${safeTitle}.md`
          );
          return;
        }

        // Exports mirror the theme the user is currently looking at.
        const exportOptions = {
          theme: readDocumentTheme(),
          palette: readDocumentPalette(),
        };
        if (format === "png") {
          downloadBlob(
            await buildMindmapPng(root, 2, exportOptions),
            `MindCard-${safeTitle}.png`
          );
          return;
        }

        downloadBlob(
          new Blob([buildMindmapSvg(root, exportOptions)], {
            type: "image/svg+xml;charset=utf-8",
          }),
          `MindCard-${safeTitle}.svg`
        );
      } catch {
        toast.error("An error occurred during the export process.");
      }
    },
    [activeFocusedNodeId, mindmapData]
  );

  const value = useMemo<MindmapContextValue>(
    () => ({
      mindmapData,
      updateMindmapData,
      saveMindmap,
      saveStatus,
      loadMindmap,
      currentMindmapId,
      setCurrentMindmapId,
      currentMindmapTitle,
      getAllMindmaps,
      selectedNode,
      setSelectedNode,
      focusedNodeId: activeFocusedNodeId,
      setFocusedNodeId,
      updateNodeHyperlink,
      exportMindMap,
      flushPendingSave,
    }),
    [
      activeFocusedNodeId,
      currentMindmapId,
      currentMindmapTitle,
      exportMindMap,
      flushPendingSave,
      getAllMindmaps,
      loadMindmap,
      mindmapData,
      saveMindmap,
      saveStatus,
      selectedNode,
      updateMindmapData,
      updateNodeHyperlink,
    ]
  );

  return (
    <MindmapContext.Provider value={value}>{children}</MindmapContext.Provider>
  );
}

function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  // Revoking in the same tick can cancel the download in Firefox and Safari
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function getMindmapSaveErrorMessage(error: unknown): string {
  const code =
    typeof error === "object" && error !== null && "code" in error
      ? String(error.code).replace(/^firestore\//, "")
      : "";

  if (code === "invalid-argument" || code === "resource-exhausted") {
    return "This mind map exceeds Firebase document limits.";
  }
  if (code === "permission-denied" || code === "unauthenticated") {
    return "You do not have permission to save this mind map.";
  }
  if (code === "unavailable") {
    return "Firebase is temporarily unavailable. Please try again.";
  }
  return "Error saving mind map.";
}
