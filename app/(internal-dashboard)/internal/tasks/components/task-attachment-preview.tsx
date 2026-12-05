"use client";

import type { TaskAttachmentItem } from "@/app/services/task.service";
import { ExternalLink, FileText } from "lucide-react";
import { useState } from "react";
import { getAttachmentLink, getAttachmentThumbnailUrl } from "./task-attachment-preview-utils";

interface Props {
  attachment: TaskAttachmentItem;
  sizeLabel: string;
}

function Thumbnail({ url }: { url: string | null }) {
  const [failed, setFailed] = useState(false);
  return (
    <span className="flex h-16 w-20 shrink-0 items-center justify-center overflow-hidden rounded-md border bg-muted/40">
      {url && !failed ? (
        // The existing authorized API provides the original attachment URL.
        // A native image avoids routing private ERP data through the Next image optimizer.
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={url}
          alt=""
          width={80}
          height={64}
          loading="lazy"
          decoding="async"
          referrerPolicy="no-referrer"
          className="block h-full w-full object-contain"
          onError={() => setFailed(true)}
        />
      ) : (
        <FileText aria-hidden="true" className="size-6 text-muted-foreground" />
      )}
    </span>
  );
}

export function TaskAttachmentPreview({ attachment, sizeLabel }: Props) {
  const original = getAttachmentLink(attachment.fileUrl);
  const thumbnail = getAttachmentThumbnailUrl(attachment);
  const content = (
    <>
      <Thumbnail key={thumbnail ?? "file"} url={thumbnail} />
      <span className="min-w-0 flex-1">
        <span className="block truncate text-sm font-medium group-hover:underline" title={attachment.fileName}>
          {attachment.fileName}
        </span>
        <span className="block text-xs text-muted-foreground">{sizeLabel}</span>
        {!original && <span className="block text-xs text-muted-foreground">Tautan file tidak valid</span>}
      </span>
      {original && <ExternalLink aria-hidden="true" className="size-3.5 shrink-0 text-muted-foreground" />}
    </>
  );
  return original ? (
    <a
      href={original}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={`Buka ${attachment.fileName} di tab baru (${sizeLabel})`}
      className="group flex min-w-0 flex-1 items-center gap-3 rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
    >
      {content}
    </a>
  ) : (
    <div className="flex min-w-0 flex-1 items-center gap-3">{content}</div>
  );
}
