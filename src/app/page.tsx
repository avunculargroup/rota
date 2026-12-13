import { Phone } from "@/components/worker/Phone";

export default function Home() {
  return (
    <main className="flex min-h-screen flex-col items-center gap-6 p-8">
      <div className="flex w-full max-w-[1200px] items-baseline justify-between">
        <h1 className="text-page-title">Rota</h1>
        <span className="text-meta text-muted">Sample data</span>
      </div>
      <Phone />
    </main>
  );
}
