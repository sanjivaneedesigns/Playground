import type { Metadata } from "next";
import { notFound } from "next/navigation";
import World from "@/components/World";
import { isRoom, rooms } from "@/content/site";

type Props = { params: Promise<{ room: string }> };

export const dynamicParams = false;
export const generateStaticParams = () => Object.keys(rooms).map((room) => ({ room }));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { room } = await params;
  return isRoom(room) ? { title: rooms[room].title, description: rooms[room].lede } : {};
}

export default async function RoomPage({ params }: Props) {
  const { room } = await params;
  if (!isRoom(room)) notFound();
  return <World start={room} />;
}
