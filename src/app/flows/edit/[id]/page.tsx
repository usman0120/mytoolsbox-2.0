import type { Metadata } from "next";
import { EditFlowPage } from "@/flows/flow-pages";

export const metadata: Metadata = { title: "Edit Flow", robots: { index: false, follow: true } };
export default async function EditFlow({ params }: { params: Promise<{ id: string }> }) { const { id } = await params; return <EditFlowPage id={id} />; }
