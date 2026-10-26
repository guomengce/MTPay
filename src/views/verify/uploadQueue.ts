const pendingUploads = new Set<Promise<boolean>>();

export function trackKycUpload(task: Promise<boolean>) {
  pendingUploads.add(task);
  void task.finally(() => pendingUploads.delete(task));
}

export async function waitForKycUploads() {
  if (!pendingUploads.size) return;
  const results = await Promise.all([...pendingUploads]);
  if (results.some((success) => !success)) throw new Error('KYC file upload failed');
}
