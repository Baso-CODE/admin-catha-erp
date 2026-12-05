export interface ThreadComment {
  id: string;
  parentCommentId?: string | null;
  deletedAt?: string | null;
  createdAt: string;
}

export function groupCommentThreads<T extends ThreadComment>(comments: T[]) {
  const ordered = [...comments].sort((a, b) =>
    a.createdAt.localeCompare(b.createdAt) || a.id.localeCompare(b.id),
  );
  const roots = ordered.filter(item => !item.parentCommentId);
  const rootIds = new Set(roots.map(item => item.id));
  const replies = new Map<string, T[]>();
  for (const item of ordered) {
    if (!item.parentCommentId || !rootIds.has(item.parentCommentId)) continue;
    const list = replies.get(item.parentCommentId) ?? [];
    list.push(item);
    replies.set(item.parentCommentId, list);
  }
  // Do not lose valid roots; malformed/orphan rows are surfaced separately.
  return {
    threads: roots.map(root => ({ root, replies: replies.get(root.id) ?? [] })).filter(thread => !thread.root.deletedAt || thread.replies.length > 0),
    orphanCount: ordered.filter(item => item.parentCommentId && !rootIds.has(item.parentCommentId)).length,
    activeCount: ordered.filter(item => !item.deletedAt).length,
  };
}

export function isCommentTextValid(value: string): boolean {
  return value.trim().length > 0 && value.length <= 5000;
}
