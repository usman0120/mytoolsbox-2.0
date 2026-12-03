import type { Metadata } from "next";
import { Suspense } from "react";
import { NewFlowPage } from "@/flows/flow-pages";
import { PageSkeleton } from "@/components/common/loading-skeleton";

export const metadata: Metadata = { title: "Build a Flow", robots: { index: false, follow: true }, alternates: { canonical: "/flows" } };
export default function NewFlow() { return <Suspense fallback={<PageSkeleton label="Loading the Flow builder" />}><NewFlowPage /></Suspense>; }
