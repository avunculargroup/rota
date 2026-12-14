import { DemoBar } from "@/components/demo/DemoBar";
import { MobileDemo } from "@/components/demo/MobileDemo";
import { Panes } from "@/components/demo/Panes";
import { StoreHandle } from "@/components/demo/StoreHandle";
import { StoryScroller } from "@/components/demo/StoryScroller";
import { Board } from "@/components/manager/Board";
import { Phone } from "@/components/worker/Phone";
import { RotaLogo } from "@/components/brand/RotaLogo";

export default function Home() {
  return (
    <main className="flex min-h-screen flex-col gap-6 p-4 lg:p-8">
      <h1 className="text-page-title">
        <RotaLogo height={32} accent="var(--accent)" ink="var(--ink)" />
      </h1>
      <DemoBar />
      <MobileDemo />
      <Panes board={<Board />} phone={<Phone />} />
      <StoryScroller />
      <StoreHandle />
    </main>
  );
}
