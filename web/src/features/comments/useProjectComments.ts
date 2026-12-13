import { useCallback, useMemo } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import type { CreateProjectCommentInput } from "@/lib/api/types";
import {
  createProjectComment,
  deleteProjectComment,
  listProjectComments,
  replyProjectComment,
  resolveProjectComment,
  updateProjectComment
} from "@/features/comments/api";
import { groupCommentThreads } from "@/features/comments/commentThreads";

/** Comments of other members appear within this interval. */
export const COMMENT_REFRESH_MS = 20_000;

export function useProjectComments(projectId: string, enabled: boolean) {
  const queryClient = useQueryClient();
  const queryKey = useMemo(() => ["naskah-project-comments", projectId], [projectId]);
  const query = useQuery({
    queryKey,
    queryFn: () => listProjectComments(projectId),
    enabled: enabled && !!projectId,
    refetchInterval: enabled ? COMMENT_REFRESH_MS : false,
    refetchOnWindowFocus: true,
    retry: false
  });
  const comments = query.data;
  const threads = useMemo(() => groupCommentThreads(comments ?? []), [comments]);
  const refresh = useCallback(
    () => queryClient.invalidateQueries({ queryKey }),
    [queryClient, queryKey]
  );
  const run = useCallback(
    async <T,>(operation: () => Promise<T>) => {
      const result = await operation();
      await refresh();
      return result;
    },
    [refresh]
  );

  return {
    threads,
    loading: query.isPending && enabled,
    error: query.error,
    refresh,
    createThread: (input: CreateProjectCommentInput) =>
      run(() => createProjectComment(projectId, input)),
    reply: (threadId: string, body: string) =>
      run(() => replyProjectComment(projectId, threadId, body)),
    edit: (commentId: string, body: string) =>
      run(() => updateProjectComment(projectId, commentId, body)),
    setResolved: (threadId: string, resolved: boolean) =>
      run(() => resolveProjectComment(projectId, threadId, resolved)),
    remove: (commentId: string) => run(() => deleteProjectComment(projectId, commentId))
  };
}

export type ProjectCommentsController = ReturnType<typeof useProjectComments>;
