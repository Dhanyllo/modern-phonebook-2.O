import { QueryClient, QueryCache, MutationCache } from "@tanstack/react-query";

const handleGlobalError = (error) => {
  console.error("Global API error:", error);

  if (error?.status === 401 || error?.message === "Not authenticated") {
    window.location.href = "/login";
  }
};

export const queryClient = new QueryClient({
  queryCache: new QueryCache({
    onError: handleGlobalError,
  }),

  mutationCache: new MutationCache({
    onError: handleGlobalError,
  }),

  defaultOptions: {
    queries: {
      retry: false,
    },

    mutations: {
      retry: false,
    },
  },
});
