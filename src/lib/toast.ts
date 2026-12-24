import { toast } from "sonner";

/** Central UI feedback for API and mutation results. */
export const appToast = {
  success(message: string) {
    toast.success(message);
  },
  error(message: string) {
    toast.error(message);
  },
  warning(message: string) {
    toast.warning(message);
  },
};