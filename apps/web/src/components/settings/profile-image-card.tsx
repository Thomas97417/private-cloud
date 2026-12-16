import { api } from "@private-cloud/backend/convex/_generated/api";
import { useMutation, useQuery } from "convex/react";
import { ImagePlus, Loader2, UserRound } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { Button } from "@/components/ui/button";
import { authClient } from "@/lib/auth-client";
import { notify } from "@/lib/notify";
import { cn } from "@/lib/utils";
import { SettingRow } from "./settings-card";

const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

export default function ProfileImageCard({ image }: { image?: string }) {
  const generateAvatarUploadUrl = useMutation(api.r2.generateAvatarUploadUrl);
  const syncMetadata = useMutation(api.r2.syncMetadata);
  const metadata = useQuery(
    api.r2.getMetadata,
    image?.startsWith("avatars/") ? { key: image } : "skip",
  );
  const fileInput = useRef<HTMLInputElement>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [preview, setPreview] = useState<string>();
  const [dragging, setDragging] = useState(false);
  const imageUrl = preview ?? metadata?.url;

  useEffect(() => {
    if (preview) return () => URL.revokeObjectURL(preview);
  }, [preview]);

  async function processFile(file: File) {
    if (isUploading) return;
    if (!file.type.startsWith("image/")) {
      notify.error("Format non pris en charge", "Choisissez un fichier image.");
      return;
    }
    if (file.size > MAX_IMAGE_BYTES) {
      notify.error(
        "Image trop volumineuse",
        "L’image doit peser au maximum 5 Mio.",
      );
      return;
    }

    setIsUploading(true);
    try {
      const { key, url } = await generateAvatarUploadUrl();
      const response = await fetch(url, {
        method: "PUT",
        headers: { "Content-Type": file.type },
        body: file,
      });
      if (!response.ok) throw new Error("Avatar upload failed");
      await syncMetadata({ key });
      const { error } = await authClient.updateUser({ image: key });
      if (error) throw error;

      setPreview(URL.createObjectURL(file));
      notify.success("Photo de profil mise à jour");
    } catch {
      notify.error("Impossible de modifier la photo");
    } finally {
      setIsUploading(false);
    }
  }

  return (
    <SettingRow
      title="Photo de profil"
      description="Choisissez une image de 5 Mio maximum."
    >
      <div
        className={cn(
          "flex flex-wrap items-center gap-3 rounded-xl sm:gap-4",
          dragging && "bg-accent outline-2 outline-offset-4 outline-ring",
        )}
        onDragOver={(event) => {
          event.preventDefault();
          setDragging(!isUploading);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(event) => {
          event.preventDefault();
          setDragging(false);
          const file = event.dataTransfer.files[0];
          if (file) void processFile(file);
        }}
      >
        <span className="grid size-16 shrink-0 place-items-center overflow-hidden rounded-full bg-accent text-accent-foreground">
          {imageUrl ? (
            <img
              src={imageUrl}
              alt="Votre photo de profil"
              className="size-full object-cover"
            />
          ) : (
            <UserRound
              aria-hidden="true"
              className="size-7"
              strokeWidth={1.6}
            />
          )}
        </span>
        <input
          ref={fileInput}
          hidden
          type="file"
          accept="image/*"
          aria-label="Choisir une photo de profil"
          onChange={(event) => {
            const file = event.currentTarget.files?.[0];
            event.currentTarget.value = "";
            if (file) void processFile(file);
          }}
        />
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={isUploading}
          onClick={() => fileInput.current?.click()}
        >
          {isUploading ? (
            <Loader2 aria-hidden="true" className="animate-spin" />
          ) : (
            <ImagePlus aria-hidden="true" />
          )}
          {isUploading ? "Envoi…" : "Changer la photo"}
        </Button>
      </div>
    </SettingRow>
  );
}
