import { HatimApp } from "@/components/HatimApp";

export default async function RoomPage({
  params,
}: {
  params: Promise<{ code: string }>;
}) {
  const { code } = await params;
  return <HatimApp initialRoomCode={code} />;
}
