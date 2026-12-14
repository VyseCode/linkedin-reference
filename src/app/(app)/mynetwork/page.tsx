import { NetworkView } from "@/components/network/NetworkView";

export default function NetworkPage() {
  return (
    <main className="mx-auto max-w-[1128px] px-4 py-4">
      <h1 className="pb-3 text-xl font-bold text-text-primary">My Network</h1>
      <NetworkView />
    </main>
  );
}
