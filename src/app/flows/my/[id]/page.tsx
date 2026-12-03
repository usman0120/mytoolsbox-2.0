import type { Metadata } from "next";
import { MyFlowPage } from "@/flows/flow-pages";

export const metadata: Metadata = { title: "My Flow", robots: { index: false, follow: true } };
export default async function MyFlow({ params }: { params: Promise<{ id: string }> }) { const { id } = await params; return <MyFlowPage id={id} />; }
