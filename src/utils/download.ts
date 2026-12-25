/**
 * Triggers a browser download for the given blob.
 */
export function downloadBlob(blob: Blob, filename: string): void {
  const downloadUrl = URL.createObjectURL(blob);
  const linkElement = document.createElement("a");
  linkElement.href = downloadUrl;
  linkElement.download = filename;
  document.body.appendChild(linkElement);
  linkElement.click();
  document.body.removeChild(linkElement);
  setTimeout(() => URL.revokeObjectURL(downloadUrl), 6000);
}
