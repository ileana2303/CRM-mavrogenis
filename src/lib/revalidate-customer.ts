import { revalidatePath } from "next/cache";

/** After a write, invalidate customer list, hub, and edit server caches. */
export function revalidateCustomerRoutes(doctorId: string) {
  revalidatePath("/customers");
  revalidatePath(`/customers/${doctorId}`);
  revalidatePath(`/customers/${doctorId}/edit`);
}