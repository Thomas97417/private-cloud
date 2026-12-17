import { canPreviewTransferImage } from "@private-cloud/backend/shared/transfer-preview";
import { FileIcon } from "lucide-react";
import {
  useEffect,
  useState,
  type ComponentProps,
  type ReactNode,
} from "react";

import {
  Attachment,
  AttachmentActions,
  AttachmentContent,
  AttachmentDescription,
  AttachmentMedia,
  AttachmentTitle,
} from "@/components/ui/attachment";
import { cn } from "@/lib/utils";

interface TransferAttachmentProps {
  name: string;
  description: string;
  state?: ComponentProps<typeof Attachment>["state"];
  size?: ComponentProps<typeof Attachment>["size"];
  file?: File;
  previewUrl?: string;
  action?: ReactNode;
  trigger?: ReactNode;
  className?: string;
  wrapName?: boolean;
}

export function TransferAttachment({
  name,
  description,
  state,
  size,
  file,
  previewUrl,
  action,
  trigger,
  className,
  wrapName = false,
}: TransferAttachmentProps) {
  return (
    <Attachment state={state} size={size} className={cn("w-full flex-nowrap rounded-xl", className)}>
      <FileMedia file={file} previewUrl={previewUrl} />
      <AttachmentContent>
        <AttachmentTitle
          title={name}
          className={wrapName ? "wrap-anywhere text-sm whitespace-normal" : "text-sm"}
        >
          {name}
        </AttachmentTitle>
        <AttachmentDescription>{description}</AttachmentDescription>
      </AttachmentContent>
      {trigger}
      {action && <AttachmentActions>{action}</AttachmentActions>}
    </Attachment>
  );
}

function FileMedia({ file, previewUrl }: { file?: File; previewUrl?: string }) {
  const [localPreview, setLocalPreview] = useState<string>();
  const [failedSource, setFailedSource] = useState<string>();
  const source = file ? localPreview : previewUrl;
  const preview = source === failedSource ? undefined : source;

  useEffect(() => {
    if (!file || !canPreviewTransferImage(file)) {
      setLocalPreview(undefined);
      return;
    }
    const url = URL.createObjectURL(file);
    setLocalPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  return (
    <AttachmentMedia
      variant={preview ? "image" : "icon"}
      className="rounded-lg bg-accent text-accent-foreground"
    >
      {preview ? (
        <img
          src={preview}
          alt=""
          decoding="async"
          loading="lazy"
          referrerPolicy="no-referrer"
          onError={() => setFailedSource(preview)}
        />
      ) : (
        <FileIcon aria-hidden="true" />
      )}
    </AttachmentMedia>
  );
}
