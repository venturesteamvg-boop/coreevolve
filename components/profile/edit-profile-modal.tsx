"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useRouter } from "next/navigation";
import { ExternalLink, X } from "lucide-react";
import { DefaultAvatar } from "@/components/shared/default-avatar";

type EditProfileModalProps = {
  name: string;
  bio?: string;
  avatarUrl?: string | null;
};

type ApiResponse<T> = {
  data: T | null;
  error: { message: string } | null;
};

type UploadedMedia = {
  publicUrl: string;
};

export function EditProfileModal({
  name,
  bio = "dev",
  avatarUrl = null,
}: EditProfileModalProps) {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [isOpen, setIsOpen] = useState(false);
  const [fullName, setFullName] = useState(name);
  const [pronouns, setPronouns] = useState("");
  const [shortBio, setShortBio] = useState(bio);
  const [currentAvatarUrl, setCurrentAvatarUrl] = useState<string | null>(avatarUrl);
  const [isSaving, setIsSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) {
      return;
    }

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [isOpen]);

  async function patchProfile(payload: {
    full_name?: string;
    bio?: string | null;
    avatar_url?: string | null;
  }) {
    const response = await fetch("/api/profile", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const result = (await response.json()) as ApiResponse<unknown>;

    if (!response.ok || result.error) {
      throw new Error(result.error?.message ?? "Could not update profile.");
    }

    return result.data;
  }

  async function updateAvatar(file: File) {
    if (!file.type.startsWith("image/")) {
      setMessage("Please choose an image file.");
      return;
    }

    setIsSaving(true);
    setMessage(null);

    try {
      const formData = new FormData();
      formData.set("bucket", "avatars");
      formData.set("file", file);

      const response = await fetch("/api/media", {
        method: "POST",
        body: formData,
      });
      const result = (await response.json()) as ApiResponse<UploadedMedia>;

      if (!response.ok || result.error || !result.data?.publicUrl) {
        throw new Error(result.error?.message ?? "Could not upload avatar.");
      }

      await patchProfile({ avatar_url: result.data.publicUrl });
      setCurrentAvatarUrl(result.data.publicUrl);
      router.refresh();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not upload avatar.");
    } finally {
      setIsSaving(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    }
  }

  async function removeAvatar() {
    setIsSaving(true);
    setMessage(null);

    try {
      await patchProfile({ avatar_url: null });
      setCurrentAvatarUrl(null);
      router.refresh();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not remove avatar.");
    } finally {
      setIsSaving(false);
    }
  }

  async function saveProfile() {
    if (!fullName.trim()) {
      setMessage("Name is required.");
      return;
    }

    setIsSaving(true);
    setMessage(null);

    try {
      await patchProfile({
        full_name: fullName.trim(),
        bio: shortBio.trim() || null,
        avatar_url: currentAvatarUrl,
      });
      setIsOpen(false);
      router.refresh();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not save profile.");
    } finally {
      setIsSaving(false);
    }
  }

  function openModal() {
    setFullName(name);
    setShortBio(bio);
    setCurrentAvatarUrl(avatarUrl);
    setMessage(null);
    setIsOpen(true);
  }

  return (
    <>
      <button
        type="button"
        onClick={openModal}
        className="text-[16px] text-[#1A8917]"
      >
        Edit profile
      </button>

      {isOpen && typeof document !== "undefined"
        ? createPortal(
            <div className="fixed inset-0 z-[9999] overflow-y-auto bg-black/30">
              <div className="mx-auto my-6 w-[min(90vw,600px)] rounded-[4px] bg-white shadow-[0_2px_18px_rgba(0,0,0,0.18)]">
                <div className="relative px-9 pt-9 text-center">
                  <h2 className="text-[22px] font-bold text-[#242424]">
                    Profile information
                  </h2>
                  <button
                    type="button"
                    onClick={() => setIsOpen(false)}
                    className="absolute right-6 top-6 flex h-10 w-10 items-center justify-center text-[#6B6B6B] transition hover:text-[#242424]"
                    aria-label="Close profile information"
                  >
                    <X className="h-6 w-6 stroke-[1.4]" />
                  </button>
                </div>

                <div className="px-9 pb-7 pt-9">
                  <section>
                    <p className="text-[16px] text-[#6B6B6B]">Photo</p>
                    <div className="mt-4 flex items-start gap-7">
                      <DefaultAvatar name={fullName} src={currentAvatarUrl} size="xl" />
                      <div className="pt-2">
                        <input
                          ref={fileInputRef}
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={(event) => {
                            const file = event.currentTarget.files?.[0];
                            if (file) {
                              void updateAvatar(file);
                            }
                          }}
                        />
                        <div className="flex items-center gap-6 text-[16px]">
                          <button
                            type="button"
                            onClick={() => fileInputRef.current?.click()}
                            disabled={isSaving}
                            className="text-[#1A8917] disabled:opacity-50"
                          >
                            Update
                          </button>
                          <button
                            type="button"
                            onClick={() => void removeAvatar()}
                            disabled={isSaving || !currentAvatarUrl}
                            className="text-[#C94A44] disabled:opacity-40"
                          >
                            Remove
                          </button>
                        </div>
                        <p className="mt-5 max-w-[390px] text-[16px] leading-6 text-[#6B6B6B]">
                          Recommended: Square JPG, PNG, or GIF, at least 1,000 pixels per side.
                        </p>
                        {message ? (
                          <p className="mt-3 max-w-[390px] text-[14px] text-[#C94A44]">
                            {message}
                          </p>
                        ) : null}
                      </div>
                    </div>
                  </section>

                  <FieldCounter label="Name*" value={fullName} limit={50}>
                    <input
                      value={fullName}
                      onChange={(event) => setFullName(event.target.value.slice(0, 50))}
                      className="h-[52px] w-full rounded-[4px] border-0 bg-[#F2F2F2] px-4 text-[16px] text-[#242424] outline-none"
                    />
                  </FieldCounter>

                  <FieldCounter label="Pronouns" value={pronouns} limit={4}>
                    <input
                      value={pronouns}
                      onChange={(event) => setPronouns(event.target.value.slice(0, 4))}
                      placeholder="Add..."
                      className="h-[52px] w-full rounded-[4px] border-0 bg-[#F2F2F2] px-4 text-[16px] text-[#242424] outline-none placeholder:text-[#8F8F8F]"
                    />
                  </FieldCounter>

                  <FieldCounter label="Short bio" value={shortBio} limit={160}>
                    <textarea
                      value={shortBio}
                      onChange={(event) => setShortBio(event.target.value.slice(0, 160))}
                      className="h-[104px] w-full resize-none rounded-[4px] border-0 bg-[#F2F2F2] px-4 py-4 text-[16px] text-[#242424] outline-none"
                    />
                  </FieldCounter>

                  <div className="mt-9 border-t border-[#E6E6E6] pt-8">
                    <h3 className="text-[18px] text-[#242424]">Activity Tab</h3>
                    <p className="mt-2 text-[15px] text-[#6B6B6B]">
                      Control which public actions appear on your profile&apos;s recent activity tab
                    </p>
                    <div className="mt-7 space-y-7">
                      {["Claps", "Responses", "Highlights"].map((item) => (
                        <label
                          key={item}
                          className="flex cursor-pointer items-center justify-between text-[17px] text-[#242424]"
                        >
                          {item}
                          <input
                            type="checkbox"
                            defaultChecked
                            className="h-5 w-5 accent-[#242424]"
                          />
                        </label>
                      ))}
                    </div>
                  </div>

                  <div className="mt-8 border-t border-[#E6E6E6] pt-8">
                    <div className="flex items-start justify-between gap-6">
                      <div>
                        <h3 className="text-[18px] text-[#242424]">About Page</h3>
                        <p className="mt-2 max-w-[520px] text-[15px] leading-6 text-[#6B6B6B]">
                          Personalize with images and more to paint more of a vivid portrait of
                          yourself than your &apos;Short bio.&apos;
                        </p>
                      </div>
                      <ExternalLink className="mt-1 h-5 w-5 text-[#6B6B6B]" />
                    </div>
                  </div>
                </div>

                <div className="flex justify-end gap-4 bg-white px-9 pb-8 pt-5">
                  <button
                    type="button"
                    onClick={() => setIsOpen(false)}
                    className="rounded-full border border-[#1A8917] px-7 py-3 text-[16px] text-[#1A8917]"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={() => void saveProfile()}
                    disabled={isSaving || !fullName.trim()}
                    className="rounded-full bg-[#1A8917] px-7 py-3 text-[16px] text-white disabled:bg-[#CDE8CC]"
                  >
                    {isSaving ? "Saving" : "Save"}
                  </button>
                </div>
              </div>
            </div>,
            document.body,
          )
        : null}
    </>
  );
}

function FieldCounter({
  label,
  value,
  limit,
  children,
}: {
  label: string;
  value: string;
  limit: number;
  children: React.ReactNode;
}) {
  return (
    <label className="mt-9 block">
      <span className="mb-3 block text-[16px] text-[#242424]">{label}</span>
      {children}
      <span className="mt-3 block text-right text-[16px] text-[#242424]">
        {value.length}/{limit}
      </span>
    </label>
  );
}
