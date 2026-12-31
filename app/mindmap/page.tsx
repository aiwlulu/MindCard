"use client";
import React, { useEffect, useRef, useState, useContext } from "react";
import { useRouter } from "next/navigation";
import MindMapList from "@/components/MindMapList";
import {
  collection,
  addDoc,
  serverTimestamp,
  doc,
  getDoc,
  writeBatch,
} from "firebase/firestore/lite";
import { toast } from "react-toastify";
import { db } from "@/lib/firebase";
import { authContext } from "@/lib/store/auth-context";
import { MindmapContext } from "@/lib/store/mindmap-context";
import { normalizeMindmapData, serializeMindmapData } from "@/lib/mindmap/tree";
import { stripBoldMarkers } from "@/lib/mindmap/richtext";
import { toPublicMindmapData } from "@/lib/mindmap/public";
import { formatShortDate } from "@/lib/utils/relative-date";
import type { MindmapListItem } from "@/lib/types";

export default function MindmapPage() {
  const router = useRouter();
  const { user } = useContext(authContext);
  const { getAllMindmaps } = useContext(MindmapContext);
  const [mindMaps, setMindMaps] = useState<MindmapListItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let active = true;

    if (!user) {
      setIsLoading(false);
      return () => {
        active = false;
      };
    }

    setIsLoading(true);
    getAllMindmaps()
      .then((maps) => {
        if (!active) return;
        const formattedMaps: MindmapListItem[] = maps.map((map) => ({
          ...map,
          description: (map.updatedAt ?? map.createdAt)
            ? formatShortDate(new Date((map.updatedAt ?? map.createdAt)!.seconds * 1000))
            : "Not available",
        }));
        setMindMaps(formattedMaps);
      })
      .catch(() => {
        if (active) setMindMaps([]);
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [user, getAllMindmaps]);

  const handleMindMapCreate = async () => {
    if (!user) {
      toast.error("Sign in to create a mind map.");
      return;
    }
    try {
      const docRef = await addDoc(collection(db, "mindmaps"), {
        data: { nodeData: { id: "root", root: true, topic: "New Mind Map" } },
        userId: user.uid,
        isPublic: false,
        createdAt: serverTimestamp(),
      });
      router.push(`/mindmap/${docRef.id}`);
    } catch {
      toast.error("Unable to create the mind map. Please try again.");
    }
  };

  // One copy per click, even if the button is pressed again while saving.
  const duplicatingRef = useRef(new Set<string>());

  const duplicateMindMap = async (id: string) => {
    if (!user) {
      toast.error("Sign in to duplicate a mind map.");
      return;
    }
    if (duplicatingRef.current.has(id)) return;
    duplicatingRef.current.add(id);
    try {
      const source = await getDoc(doc(db, "mindmaps", id));
      if (!source.exists()) throw new Error("Mind map not found");
      const normalized = normalizeMindmapData((source.data() as { data?: unknown }).data);
      const copy = {
        nodeData: { ...normalized.nodeData, topic: `${normalized.nodeData.topic} (copy)` },
      };
      // Copies start private; the public link stays with the original.
      const docRef = await addDoc(collection(db, "mindmaps"), {
        data: serializeMindmapData(copy),
        userId: user.uid,
        isPublic: false,
        createdAt: serverTimestamp(),
      });
      const item: MindmapListItem = {
        id: docRef.id,
        title: copy.nodeData.topic,
        createdAt: null,
        updatedAt: null,
        isPublic: false,
        description: formatShortDate(new Date()),
        branches: (copy.nodeData.children ?? [])
          .map((child) => stripBoldMarkers(child.topic ?? "").trim())
          .filter(Boolean),
      };
      setMindMaps((current) => [item, ...current]);
      toast("Mind map duplicated.", { autoClose: 1200 });
    } catch {
      toast.error("Unable to duplicate the mind map.");
    } finally {
      duplicatingRef.current.delete(id);
    }
  };

  const deleteMindMap = async (id: string) => {
    try {
      const batch = writeBatch(db);
      batch.delete(doc(db, "publicMindmaps", id));
      batch.delete(doc(db, "mindmaps", id));
      await batch.commit();
      setMindMaps((prev) => prev.filter((map) => map.id !== id));
      toast("Mind map deleted.", { autoClose: 1200 });
    } catch {
      toast.error("Unable to delete the mind map.");
    }
  };

  const publicUrl = (id: string) => `${window.location.origin}/share/${id}`;

  const copyPublicLink = async (id: string) => {
    try {
      await navigator.clipboard.writeText(publicUrl(id));
      toast("Public link copied.", { autoClose: 1200 });
    } catch {
      toast.error("Unable to copy the public link.");
    }
  };

  const togglePublicSharing = async (id: string, isPublic: boolean) => {
    try {
      const sourceRef = doc(db, "mindmaps", id);
      const publicRef = doc(db, "publicMindmaps", id);
      const updatedAt = serverTimestamp();
      const batch = writeBatch(db);

      if (isPublic) {
        const source = await getDoc(sourceRef);
        if (!source.exists()) throw new Error("Mind map not found");
        const stored = source.data() as { data?: unknown };
        const normalized = normalizeMindmapData(stored.data);
        batch.update(sourceRef, { isPublic: true, updatedAt });
        batch.set(publicRef, {
          data: toPublicMindmapData(normalized),
          isPublic: true,
          updatedAt,
        });
      } else {
        batch.update(sourceRef, { isPublic: false, updatedAt });
        batch.delete(publicRef);
      }

      await batch.commit();
      setMindMaps((current) =>
        current.map((map) => (map.id === id ? { ...map, isPublic } : map))
      );
      if (isPublic) {
        await copyPublicLink(id);
      } else {
        toast("Public access disabled.", { autoClose: 1200 });
      }
    } catch {
      toast.error("Unable to update public sharing.");
    }
  };

  return (
    <MindMapList
      mindMaps={mindMaps}
      isLoading={isLoading}
      onMindMapCreate={() => void handleMindMapCreate()}
      onDeleteMindMap={(id) => void deleteMindMap(id)}
      onDuplicateMindMap={(id) => void duplicateMindMap(id)}
      onTogglePublic={(id, isPublic) => void togglePublicSharing(id, isPublic)}
      onCopyPublicLink={(id) => void copyPublicLink(id)}
    />
  );
}
