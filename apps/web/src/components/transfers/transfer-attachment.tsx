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
  file?: File;
  action?: ReactNode;
  trigger?: ReactNode;
  className?: string;
  wrapName?: boolean;
}

export function TransferAttachment({
  name,
  description,
  state,
  file,
  action,
  trigger,
  className,
  wrapName = false,
}: TransferAttachmentProps) {
  return (
    <Attachment state={state} className={cn("w-full flex-nowrap rounded-xl", className)}>
      <FileMedia file={file} />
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

function FileMedia({ file }: { file?: File }) {
  const [preview, setPreview] = useState<string>();

  useEffect(() => {
    if (
      !file ||
      !/^image\/(avif|gif|jpeg|png|webp)$/.test(file.type) ||
      file.size > 15_000_000
    ) {
      setPreview(undefined);
      return;
    }
    const url = URL.createObjectURL(file);
    setPreview(url);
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
          onError={() => setPreview(undefined)}
        />
      ) : (
        <FileIcon aria-hidden="true" />
      )}
    </AttachmentMedia>
  );
}
