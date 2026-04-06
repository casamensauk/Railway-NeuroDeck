import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import api from "@/lib/api";
import { useAuth } from "@/hooks/useAuth";

interface UserProfile {
  id: number;
  themePreference?: string;
  themeIntensity?: string;
  themeTextSize?: string;
}

export function useProfile() {
  const queryClient = useQueryClient();
  const { data: user } = useAuth();

  const { data: profile, isLoading } = useQuery({
    queryKey: ["/api/user-profile/me"],
    queryFn: () => api.get<UserProfile>("/user-profile/me"),
    enabled: !!user,
  });

  const updateProfile = useMutation({
    mutationFn: async (data: Partial<UserProfile>) => {
      return api.patch<UserProfile>("/user-profile/me", data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/user-profile/me"] });
    },
  });

  return { profile, isLoading, updateProfile };
}
