import { QueryClient, isServer } from "@tanstack/react-query";
import { ApiError } from "@/lib/api/http";

function makeQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 0,
        gcTime: 0,
        refetchOnMount: "always",
        retry: (failureCount, error) => {
          if (error instanceof ApiError && (error.status === 401 || error.status === 422)) return false;
          return failureCount < 2;
        },
      },
    },
  });
}

let browserQueryClient: QueryClient | undefined;

/** Server: new client per request. Browser: singleton. */
export function getQueryClient() {
  if (isServer) return makeQueryClient();
  if (!browserQueryClient) browserQueryClient = makeQueryClient();
  return browserQueryClient;
}
