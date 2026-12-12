"use client";

import Link from "next/link";
import { FloppyDiskIcon, UserIcon } from "@phosphor-icons/react";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { Textarea } from "@/components/ui/textarea";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { UpdateProfile } from "../../../packages/domain/src/schemas/profiles";

type Values = {
  name: string;
  description: string;
  linkedin: string;
  github: string;
  profileUrl: string;
  collegeId: string;
};
type Props = {
  initialValues: { [K in keyof Values]: string | null };
  colleges: { id: string; name: string }[];
  profileHref: string;
};
export default function ProfileForm({ initialValues, colleges, profileHref }: Props) {
  const router = useRouter();
  const [values, setValues] = useState<Values>({
    name: initialValues.name ?? "",
    description: initialValues.description ?? "", linkedin: initialValues.linkedin ?? "",
    github: initialValues.github ?? "", profileUrl: initialValues.profileUrl ?? "",
    collegeId: initialValues.collegeId ?? "",
  });
  const [status, setStatus] = useState<"editing" | "saving" | "saved" | "error">("editing");
  const [message, setMessage] = useState("");
  const [errors, setErrors] = useState<Partial<Record<keyof Values, string>>>({});
  const pending = useRef(false);
  const form = useRef<HTMLFormElement>(null);

  function edit(field: keyof Values, value: string) {
    setValues((previous) => ({ ...previous, [field]: value }));
    setErrors((previous) => ({ ...previous, [field]: undefined }));
    setStatus("editing");
    setMessage("");
  }

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (pending.current) return;
    const parsed = UpdateProfile.safeParse(values);
    if (!parsed.success) {
      const fieldErrors: Partial<Record<keyof Values, string>> = {};
      for (const issue of parsed.error.issues) {
        const field = issue.path[0] as keyof Values;
        if (Object.hasOwn(values, field) && !fieldErrors[field]) fieldErrors[field] = issue.message;
      }
      setErrors(fieldErrors);
      const first = Object.keys(fieldErrors)[0];
      if (first) form.current?.querySelector<HTMLElement>(`[name="${first}"]`)?.focus();
      return;
    }
    pending.current = true;
    setStatus("saving");
    setErrors({});
    setMessage("");
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 15000);
    try {
      const response = await fetch("/api/profiles/me", {
        method: "PATCH", headers: { "Content-Type": "application/json" },
        body: JSON.stringify(parsed.data), signal: controller.signal,
      });
      const body = await response.json().catch(() => null);
      if (!response.ok) {
        setStatus("error");
        setMessage(body?.error?.message ?? "Could not save profile. Try again.");
        return;
      }
      setStatus("saved");
      setMessage("Profile saved");
      router.push(profileHref);
    } catch {
      setStatus("error");
      setMessage(controller.signal.aborted
        ? "Saving timed out. Your changes may have saved; retry to confirm."
        : "Could not reach the server. Your edits are still here. Try again.");
    } finally {
      clearTimeout(timer);
      pending.current = false;
    }
  }

  function fieldProps(field: keyof Values) {
    return {
      id: field,
      name: field,
      value: values[field],
      "aria-invalid": Boolean(errors[field]),
      "aria-describedby": errors[field] ? `${field}-error` : undefined,
      onChange: (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => edit(field, event.target.value),
    };
  }

  function fieldError(field: keyof Values) {
    return errors[field] && <p id={`${field}-error`} className="text-sm text-destructive" role="alert">{errors[field]}</p>;
  }

  const saving = status === "saving";
  const labelClass = "block text-sm font-semibold";

  return (
    <form ref={form} method="post" onSubmit={submit} noValidate aria-busy={saving} className="space-y-5">
      <fieldset disabled={saving} className="min-w-0 space-y-5">
        <legend className="sr-only">Profile information</legend>
        <Card>
          <CardHeader>
            <h2 className="text-lg font-semibold text-secondary">Profile details</h2>
            <CardDescription>Introduce yourself to your campus community.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="min-w-0 space-y-2">
                <label htmlFor="name" className={labelClass}>Name</label>
                <Input {...fieldProps("name")} autoComplete="name" placeholder="Your name" />
                {fieldError("name")}
              </div>
              <div className="min-w-0 space-y-2">
                <label htmlFor="collegeId" className={labelClass}>College</label>
                <NativeSelect {...fieldProps("collegeId")} className="w-full">
                  <NativeSelectOption value="">Select your college</NativeSelectOption>
                  {colleges.map((college) => (
                    <NativeSelectOption key={college.id} value={college.id}>{college.name}</NativeSelectOption>
                  ))}
                </NativeSelect>
                {fieldError("collegeId")}
              </div>
            </div>
            <div className="space-y-2">
              <label htmlFor="description" className={labelClass}>Bio</label>
              <Textarea {...fieldProps("description")} rows={4} placeholder="Tell classmates a little about yourself" />
              {fieldError("description")}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <h2 className="text-lg font-semibold text-secondary">Profile photo</h2>
            <CardDescription>Add a link to a photo classmates can recognize.</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-wrap items-center gap-4 sm:flex-nowrap">
            <div className="grid size-16 shrink-0 place-items-center overflow-hidden rounded-full bg-accent text-accent-foreground">
              {initialValues.profileUrl
                ? <img src={initialValues.profileUrl} alt="Saved profile photo" className="size-full object-cover" />
                : <UserIcon aria-hidden="true" className="size-7" weight="duotone" />}
            </div>
            <div className="min-w-0 flex-1 basis-full space-y-2 sm:basis-auto">
              <label htmlFor="profileUrl" className={labelClass}>Photo URL</label>
              <Input {...fieldProps("profileUrl")} type="url" placeholder="https://example.com/photo.jpg" />
              {fieldError("profileUrl")}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <h2 className="text-lg font-semibold text-secondary">Social links</h2>
            <CardDescription>Share where classmates can find you online.</CardDescription>
          </CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-2">
            <div className="min-w-0 space-y-2">
              <label htmlFor="linkedin" className={labelClass}>LinkedIn URL</label>
              <Input {...fieldProps("linkedin")} type="url" placeholder="https://linkedin.com/in/your-name" />
              {fieldError("linkedin")}
            </div>
            <div className="min-w-0 space-y-2">
              <label htmlFor="github" className={labelClass}>GitHub URL</label>
              <Input {...fieldProps("github")} type="url" placeholder="https://github.com/your-name" />
              {fieldError("github")}
            </div>
          </CardContent>
        </Card>
      </fieldset>

      {status === "error" && <p role="alert" className="rounded-md bg-destructive/10 px-4 py-3 text-sm text-destructive">{message}</p>}
      <div className="flex flex-wrap items-center justify-end gap-3">
        {saving ? (
          <span aria-disabled="true" className={buttonVariants({ variant: "outline", size: "lg", className: "opacity-50" })}>Cancel</span>
        ) : (
          <Link href={profileHref} className={buttonVariants({ variant: "outline", size: "lg" })}>Cancel</Link>
        )}
        <Button type="submit" size="lg" disabled={saving || status === "saved"}>
          <FloppyDiskIcon aria-hidden="true" data-icon="inline-start" />
          {saving ? "Saving?" : "Save Profile"}
        </Button>
      </div>
      <p role="status" aria-live="polite" className="sr-only">
        {saving ? "Saving profile?" : status === "saved" ? message : ""}
      </p>
    </form>
  );
}
