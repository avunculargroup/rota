import { StoreHandle } from "@/components/demo/StoreHandle";
import { Board } from "@/components/manager/Board";
import { Phone } from "@/components/worker/Phone";

export default function Home() {
  return (
    <main className="flex min-h-screen flex-col gap-6 p-6 lg:p-8">
      <div className="flex items-baseline justify-between">
        <h1 className="text-page-title">Rota</h1>
        <span className="text-meta text-muted">Sample data</span>
      </div>
      <div className="flex flex-wrap items-start gap-6 lg:flex-nowrap">
        <Board />
        <Phone />
      </div>
      <StoreHandle />
    </main>
  );
}
