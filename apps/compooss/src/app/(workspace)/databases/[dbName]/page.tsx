import { DatabaseView } from "@/lib/components/databases/database-view.component";
import { databaseRepository } from "@/lib/core-modules/database/database.repository";
import { notFound, redirect } from "next/navigation";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Database - Compooss",
  description: "Browse collections in this database.",
};

type Props = {
  params: Promise<{ dbName: string }>;
};

export default async function DatabasePage({ params }: Props) {
  const { dbName } = await params;
  let database;
  try {
    database = await databaseRepository.getDatabase(dbName);
  } catch (error) {
    if (error instanceof Error && error.message.includes("No active MongoDB connection")) {
      redirect("/");
    }
    throw error;
  }
  if (!database) notFound();
  return <DatabaseView dbName={dbName} />;
}
