import { api } from "@private-cloud/backend/convex/_generated/api";
import { MAX_AVATAR_INPUT_BYTES } from "@private-cloud/backend/shared/avatar";
import { useAction, useQuery } from "convex/react";
import { ImagePlus, Loader2, UserRound } from "lucide-react";
import { useRef, useState } from "react";

import { Button } from "@/components/ui/button";
import { avatarPixels } from "@/lib/avatar";
import { notify } from "@/lib/notify";
import { cn } from "@/lib/utils";
import { SettingRow } from "./settings-card";

export default function ProfileImageCard({ image }: { image?: string }) {
  const upload = useAction(api.avatarUpload.upload);
  const metadata = useQuery(
    api.r2.getMetadata,
    image?.startsWith("avatars/") ? { key: image } : "skip",
  );
  const fileInput = useRef<HTMLInputElement>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [dragging, setDragging] = useState(false);
  const imageUrl = metadata?.url;

  async function processFile(file: File) {
    if (isUploading) return;
    if (!file.type.startsWith("image/")) {
      notify.error("Format non pris en charge", "Choisissez un fichier image.");
      return;
    }
    if (file.size > MAX_AVATAR_INPUT_BYTES) {
      notify.error(
        "Image trop volumineuse",
        "L’image doit peser au maximum 5 Mio.",
      );
      return;
    }

    setIsUploading(true);
    try {
      await upload({ pixels: await avatarPixels(file) });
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
