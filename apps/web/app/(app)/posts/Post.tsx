"use client"

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
// schema file only (zod, no database), like ProfileForm does
import { PHOTO_ERROR, PostPhoto } from "../../../../../packages/domain/src/schemas/post";

// maxPhotoBytes comes from page.tsx (MAX_ATTACHMENT_BYTES in storage.ts), so
// this check and the server's always agree. The server check is the real one.
export function Post({ maxPhotoBytes }: { maxPhotoBytes: number }) {
const [status, setStatus] = useState<"empty" | "ready" | "posting" | "error">("empty");
const [content, setContent] = useState("");
const [title, setTitle] = useState("");
const [errorMes, setErrorMes] = useState("");
const [photo, setPhoto] = useState<File | null>(null);
const [preview, setPreview] = useState<string | null>(null);
const fileInput = useRef<HTMLInputElement>(null);

const router = useRouter();

// the preview is a temporary blob: URL; free it when the photo changes or the form goes away
useEffect(() => {
    if (!photo) { setPreview(null); return; }
    const url = URL.createObjectURL(photo);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
}, [photo]);

function clearPhoto() {
    setPhoto(null);
    if (fileInput.current) fileInput.current.value = ""; // so picking the same file again still fires onChange
}

function pickPhoto(file: File | undefined) {
    if (!file) { clearPhoto(); return; }
    if (!PostPhoto(maxPhotoBytes).safeParse({ type: file.type, size: file.size }).success) {
        clearPhoto();
        setErrorMes(PHOTO_ERROR);
        setStatus("error");
        return;
    }
    setPhoto(file);
    if (status === "error") setStatus(title.trim() === "" ? "empty" : "ready");
}

//submit
async function submit(e: React.FormEvent) {
    e.preventDefault();
    // aria-disabled doesn't block clicks; this does
    if (status === "posting") return;
    if (title.trim() === "") { // `required` lets a title of only spaces through
        setErrorMes("Title is required.");
        setStatus("error");
        return;
    }
    setStatus("posting");

    // multipart, so the photo can travel with the text; the browser sets the Content-Type boundary
    const form = new FormData();
    form.set("title", title);
    form.set("content", content);
    if (photo) form.set("photo", photo);

    try{
    //sends the post to API
    const res = await fetch("/api/posts", {
        method: "POST",
        body: form,
        // give up instead of "posting" forever; a photo gets longer to upload
        signal: AbortSignal.timeout(photo ? 30_000 : 10_000)
    }
    )
    if(res.ok){ //The post was successful, server saved the post to database.
        setTitle("");
        setContent("");
        clearPhoto();
        setStatus("empty");
        router.refresh();
    }else{
        // 400 (title, photo type/size) and 503 (photo storage down) both carry a message
        const err = await res.json().catch(() => null);
        setErrorMes(err?.error?.message ?? "Could Not Reach Server, Try Again Later.");
        setStatus("error");
    }
}catch (err){
    if (err instanceof DOMException && err.name === "TimeoutError") {
        // The server may still have saved it, so reload the list to show the truth.
        setErrorMes("Not sure that saved. Check your posts below.");
        router.refresh();
    } else {
        setErrorMes("Could Not Reach Server, Try Again Later.");
    }
    setStatus("error");
}
}

const canSubmit = status !== "posting" && title.trim() !== "";

return(
    <form onSubmit={submit}>
    <label>Title:
        <input
        id="title"
        className="border"
        required
        value={title}
        onChange={ (e) => {
            const text = e.target.value;
            setTitle(text);
            setStatus(text.trim() === "" ? "empty" : "ready");
            }}
        ></input>
        </label>
        <label>Content:
        <textarea
        className="border"
        value={content}
        onChange={ (e) => setContent(e.target.value)}
        /></label>
        <label className="block">Photo (optional, JPG, PNG or WebP, up to 5 MB):
        <input
        ref={fileInput}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        className="block"
        onChange={ (e) => pickPhoto(e.target.files?.[0])}
        /></label>
        {preview && (
            <div className="flex items-start gap-2">
                <img src={preview} alt="Preview of the photo you picked" className="h-24 w-24 rounded object-cover" />
                <button type="button" onClick={clearPhoto} className="rounded border px-2 py-1">Remove</button>
            </div>
        )}
        <p role="alert">{status === "error" ? errorMes : ""}</p>

        <button type="submit" aria-disabled={!canSubmit}>Post</button>
    </form>
)
}

