import archive from "@/public/data/archive.v1.json";
import { ArchiveExperience } from "./components/ArchiveExperience";

export default function Home() {
  return <ArchiveExperience archive={archive} />;
}
