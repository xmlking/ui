import { FileInputTrigger } from "@ui-sdk/react/file-input";
import { cropImage } from "@ui-sdk/react/image";
import {
  type ImageCrop,
  ImageCropper,
  ImageCropperImage,
  ImageCropperRotate,
  ImageCropperSelection,
  ImageCropperViewport,
  ImageCropperZoom,
} from "@ui-sdk/react/image-cropper";
import { toast } from "@ui-sdk/react/toast";
import { RotateCwIcon, UploadIcon } from "lucide-react";
import * as React from "react";

import { Button } from "@/registry/ui-sdk/components/ui/button";
import { Spinner } from "@/registry/ui-sdk/components/ui/spinner";

import { FileUpload, FileUploadDropzone } from "@/registry/ui-sdk/components/sumo/file-upload";
import { SettingsCard } from "@/registry/ui-sdk/components/auth/settings/settings-card";
import { UserAvatar } from "@/registry/ui-sdk/components/auth/user-avatar";
import type { AuthResult, User } from "@/registry/ui-sdk/lib/auth/auth-client";
import { useAuth, useLocalization } from "@/registry/ui-sdk/lib/auth/auth-provider";
import { errorMessage } from "@/registry/ui-sdk/lib/auth/errors";
import { useAuthMutation } from "@/registry/ui-sdk/lib/auth/queries";

// A data URL lives in the user row and every session read; keep it small.
const MAX_DATA_URL_LENGTH = 200_000;

class AvatarError extends Error {}

function readAsDataURL(file: File) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}

/** An object URL for `file` while it's shown, revoked after. */
function useObjectURL(file: File | undefined) {
  const [url, setUrl] = React.useState<string>();
  React.useEffect(() => {
    if (!file) return;
    const created = URL.createObjectURL(file);
    setUrl(created);
    return () => {
      URL.revokeObjectURL(created);
      setUrl(undefined);
    };
  }, [file]);
  return url;
}

/**
 * Crops a chosen picture, stores it with `<AuthProvider avatar={{ upload }}>` (else as a small
 * data URL), and hands its URL to `onSave`, like `updateUser({ image })`. For avatars and
 * organization logos; `shape` is how the selection looks, the saved file is square.
 */
export function PictureCropper({
  file,
  onSave,
  onDone,
  successMessage,
  shape = "circle",
}: {
  file: File;
  onSave: (url: string) => Promise<AuthResult<unknown>>;
  onDone: () => void;
  successMessage: string;
  shape?: "circle" | "rectangle";
}) {
  const { avatar, localization } = useAuth();
  const { common, avatarCard: text } = useLocalization();
  const src = useObjectURL(file);
  const [crop, setCrop] = React.useState<ImageCrop>();
  const size = avatar ? avatar.size : 256;
  const upload = avatar ? avatar.upload : undefined;

  const save = useAuthMutation(
    async (_client, region: ImageCrop) => {
      const cropped = await cropImage(file, region, {
        width: size,
        type: "image/webp",
        quality: 0.9,
        name: "picture.webp",
      });
      const image = upload ? await upload(cropped) : await readAsDataURL(cropped);
      if (!upload && image.length > MAX_DATA_URL_LENGTH) {
        throw new AvatarError(text.tooLarge);
      }
      return onSave(image);
    },
    {
      successMessage,
      toastErrors: false,
      onSuccess: onDone,
      onError: (error) =>
        toast.error(
          error instanceof AvatarError
            ? error.message
            : error.name === "AuthClientError"
              ? errorMessage(error, localization)
              : text.uploadFailed,
        ),
    },
  );

  if (!src) return null;
  return (
    <ImageCropper
      aria-label={text.crop}
      aspectRatio={1}
      className="flex flex-col items-center gap-4"
      crop={crop}
      disabled={save.isPending}
      maxZoom={4}
      mode="frame"
      onCropChange={setCrop}
      shape={shape}
      src={src}
    >
      <ImageCropperViewport className="relative size-64 max-w-full touch-none overflow-hidden rounded-lg bg-muted select-none">
        <ImageCropperImage alt="" className="max-w-none" />
        <ImageCropperSelection className="data-[shape=circle]:rounded-full data-[shape=rectangle]:rounded-xl shadow-[0_0_0_9999px_--theme(--color-black/55%)] outline-2 outline-background focus-visible:outline-ring" />
      </ImageCropperViewport>
      <div className="flex w-64 max-w-full items-center gap-2">
        <ImageCropperZoom aria-label={text.zoom} className="min-w-0 flex-1 accent-primary" />
        <ImageCropperRotate
          aria-label={text.rotate}
          render={<Button size="icon-sm" type="button" variant="outline" />}
        >
          <RotateCwIcon aria-hidden="true" />
        </ImageCropperRotate>
      </div>
      <div className="flex gap-2">
        <Button disabled={save.isPending} onClick={onDone} type="button" variant="ghost">
          {common.cancel}
        </Button>
        <Button
          aria-busy={save.isPending || undefined}
          disabled={!crop || save.isPending}
          onClick={() => crop && save.mutate(crop)}
          type="button"
        >
          {save.isPending && <Spinner data-icon="inline-start" />}
          {common.save}
        </Button>
      </div>
    </ImageCropper>
  );
}

/**
 * The user's picture: choose or drop an image, crop it in a circle, and save it with
 * `<AuthProvider avatar={{ upload }}>`, or as a small data URL without one. Hidden with
 * `avatar={false}`.
 */
export function ChangeAvatarCard({ user }: { user: User }) {
  const { avatar, client } = useAuth();
  const { avatarCard: text } = useLocalization();
  const [file, setFile] = React.useState<File>();
  const previous = React.useRef(user.image);

  // The picture just replaced, for the app's `delete` to clean up.
  React.useEffect(() => {
    const old = previous.current;
    previous.current = user.image;
    if (avatar && avatar.delete && old && old !== user.image) {
      avatar.delete(old).catch(() => undefined);
    }
  }, [avatar, user.image]);

  const remove = useAuthMutation((client) => client.updateUser({ image: null }), {
    successMessage: text.removed,
  });

  if (!avatar) return null;
  return (
    <SettingsCard
      action={
        !file &&
        user.image && (
          <Button
            aria-busy={remove.isPending || undefined}
            disabled={remove.isPending}
            onClick={() => remove.mutate()}
            variant="outline"
          >
            {remove.isPending && <Spinner data-icon="inline-start" />}
            {text.remove}
          </Button>
        )
      }
      description={text.description}
      title={text.title}
    >
      {file ? (
        <PictureCropper
          file={file}
          onDone={() => setFile(undefined)}
          onSave={(image) => client.updateUser({ image })}
          successMessage={text.saved}
        />
      ) : (
        <FileUpload
          accept="image/*"
          onReject={() => toast.error(text.notAnImage)}
          onValueChange={(files) => setFile(files[0])}
          value={[]}
        >
          <FileUploadDropzone className="flex-row justify-start gap-4 border-solid px-4 py-4 text-start">
            <FileInputTrigger
              aria-label={text.choose}
              className="rounded-full outline-offset-2"
              render={<button type="button" />}
            >
              <UserAvatar className="size-16" size="lg" user={user} />
            </FileInputTrigger>
            <FileInputTrigger render={<Button size="sm" type="button" variant="outline" />}>
              <UploadIcon aria-hidden="true" data-icon="inline-start" />
              {text.choose}
            </FileInputTrigger>
          </FileUploadDropzone>
        </FileUpload>
      )}
    </SettingsCard>
  );
}
