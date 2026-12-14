import type { Metadata } from "next";
import { BuyukCevsenRoomView } from "@/components/evrad/BuyukCevsenRoomView";

export const metadata: Metadata = {
  title: "Evrâd Odası • HatimTakip",
  description:
    "Büyük Cevşen, sure, salavat ve zikir paylaşım odası.",
};

export default async function EvradRoomPage({
  params,
}: {
  params: Promise<{ code: string }>;
}) {
  const { code } = await params;
  return <BuyukCevsenRoomView roomCode={code} />;
}
