import type { AxiosResponse } from "axios";

/** Read the filename from `Content-Disposition`, falling back to a default. */
export function filenameFromResponse(
  response: AxiosResponse<Blob>,
  fallback: string
): string {
  const disposition =
    response.headers["content-disposition"] ??
    response.headers["Content-Disposition"] ??
    "";

  const match = /filename\*?=(?:UTF-8''|")?([^";]+)/i.exec(String(disposition));
  if (match?.[1]) {
    try {
      return decodeURIComponent(match[1].replace(/"/g, ""));
    } catch {
      return match[1].replace(/"/g, "");
    }
  }
  return fallback;
}

/** Trigger a browser download for a Blob response. */
export function downloadResponse(
  response: AxiosResponse<Blob>,
  fallbackName: string
) {
  const blob = new Blob([response.data], { type: "application/octet-stream" });
  const url = window.URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filenameFromResponse(response, fallbackName);
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.URL.revokeObjectURL(url);
}

/** Reject files that are not the expected extension / are too large. */
export function validateFile(
  file: File,
  options: { extensions: string[]; maxSizeMb?: number }
): string | null {
  const name = file.name.toLowerCase();
  if (!options.extensions.some((extension) => name.endsWith(extension))) {
    return `Unsupported file type. Allowed: ${options.extensions.join(", ")}`;
  }
  const maxSize = options.maxSizeMb ?? 2;
  if (file.size / 1024 / 1024 > maxSize) {
    return `File is too large. Maximum size is ${maxSize} MB`;
  }
  return null;
}

/** Copy text to the clipboard with a fallback for insecure contexts. */
export async function copyText(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    /* fall through */
  }

  const activeElement =
    document.activeElement instanceof HTMLElement
      ? document.activeElement
      : null;
  const selection = window.getSelection();
  const ranges: Range[] = [];
  if (selection) {
    for (let index = 0; index < selection.rangeCount; index += 1) {
      ranges.push(selection.getRangeAt(index).cloneRange());
    }
  }

  const textarea = document.createElement("textarea");
  textarea.value = text;
  textarea.readOnly = true;
  textarea.contentEditable = "true";
  textarea.setAttribute("aria-hidden", "true");
  textarea.style.position = "fixed";
  textarea.style.top = "0";
  textarea.style.left = "-9999px";
  textarea.style.width = "1px";
  textarea.style.height = "1px";
  textarea.style.opacity = "0";
  textarea.style.fontSize = "16px";
  textarea.style.userSelect = "text";

  try {
    document.body.appendChild(textarea);
    textarea.focus({ preventScroll: true });
    textarea.select();
    textarea.setSelectionRange(0, text.length);
    return document.execCommand("copy");
  } catch {
    return false;
  } finally {
    textarea.remove();
    activeElement?.focus({ preventScroll: true });
    if (selection) {
      selection.removeAllRanges();
      ranges.forEach((range) => selection.addRange(range));
    }
  }
}

/**
 * Copy text which is still being fetched. Safari only grants clipboard access
 * during the original click, so ClipboardItem is given the pending text
 * immediately instead of awaiting the API and losing that permission.
 */
export async function copyTextFromPromise(
  textPromise: Promise<string>
): Promise<boolean> {
  const guardedText = textPromise.then((text) => {
    if (!text) throw new Error("clipboard text is empty");
    return text;
  });

  if (
    navigator.clipboard &&
    navigator.clipboard.write &&
    window.isSecureContext &&
    typeof ClipboardItem !== "undefined"
  ) {
    try {
      await navigator.clipboard.write([
        new ClipboardItem({
          "text/plain": guardedText.then(
            (text) => new Blob([text], { type: "text/plain" })
          ),
        }),
      ]);
      return true;
    } catch {
      /* fall through to the selection based fallback */
    }
  }

  try {
    return await copyText(await guardedText);
  } catch {
    return false;
  }
}
