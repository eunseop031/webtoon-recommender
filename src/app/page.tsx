import { App } from "@/components/App";
import { getPublicCatalog } from "@/lib/catalog";

export default function Home() {
  return <App catalog={getPublicCatalog()} />;
}
