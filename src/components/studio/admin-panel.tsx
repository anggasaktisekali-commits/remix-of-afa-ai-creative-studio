import { VideoModelControls } from "./video-controls";
import { useStudio } from "./store";
import { isAdmin } from "@/lib/studio";

// Maintenance controls, shown to the admin account only; everyone else gets nothing at all.
export function AdminPanel() {
  const { user } = useStudio();
  if (!isAdmin(user?.email)) return null;
  return <VideoModelControls />;
}
