import type { Metadata } from "next";
import type React from "react";
import { initializeApp, getApp, getApps } from "firebase/app";
import { doc, getDoc, getFirestore } from "firebase/firestore/lite";
import { buildShareMetadata } from "@/lib/share-metadata";

const APP_NAME = "share-metadata";
const READ_TIMEOUT_MS = 3000;

// Firestore only, no Auth: public maps are readable without signing in.
function publicDb() {
  const app = getApps().some((a) => a.name === APP_NAME)
    ? getApp(APP_NAME)
    : initializeApp(
        {
          apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
          projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
          appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
        },
        APP_NAME
      );
  return getFirestore(app);
}

async function readPublicMap(id: string): Promise<unknown> {
  const timeout = new Promise<null>((resolve) => setTimeout(() => resolve(null), READ_TIMEOUT_MS));
  const read = getDoc(doc(publicDb(), "publicMindmaps", id))
    .then((snapshot) => (snapshot.exists() ? snapshot.data() : null))
    .catch(() => null);
  return Promise.race([read, timeout]);
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  return buildShareMetadata(id, await readPublicMap(id));
}

export default function ShareLayout({ children }: { children: React.ReactNode }) {
  return children;
}
