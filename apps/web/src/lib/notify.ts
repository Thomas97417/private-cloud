import { toast } from "@/components/ui/toast";

export const notify = {
  success(title: string) {
    return toast.add({ type: "success", title, timeout: 4000 });
  },
  info(title: string, description: string) {
    return toast.add({ type: "info", title, description });
  },
  error(title: string, description = "Réessayez dans un instant.") {
    return toast.add({ type: "error", title, description, timeout: 6500 });
  },
};
