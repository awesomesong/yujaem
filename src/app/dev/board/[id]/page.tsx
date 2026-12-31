import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Preview } from "../preview";
import { screens } from "../screens";

export const metadata = { title: "화면 견본", robots: { index: false } };

export default function Frame({ params }: PageProps<"/dev/board/[id]">) {
  if (process.env.NODE_ENV === "production") notFound();
  return (
    <Suspense>
      <Screen params={params} />
    </Suspense>
  );
}

async function Screen({ params }: Pick<PageProps<"/dev/board/[id]">, "params">) {
  const { id } = await params;
  const screen = screens[Number(id) - 1];
  if (!screen || String(Number(id)) !== id) notFound();
  return <Preview key={id} kind={screen.kind} />;
}
