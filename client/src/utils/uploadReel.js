// client/src/utils/uploadReel.js

export async function uploadReel({
  file,
  content,
  visibility = "public",
  token,
  apiUrl,
}) {
  const initResponse = await fetch(
    `${apiUrl}/api/student/media/reel/init`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        contentType: file.type,
        size: file.size,
      }),
    }
  );

  const init = await initResponse.json();

  if (!initResponse.ok) {
    throw new Error(init.message || "Could not start upload.");
  }

  // Upload the video directly to R2, not through Express.
  const uploadResponse = await fetch(init.uploadUrl, {
    method: "PUT",
    headers: {
      "Content-Type": file.type,
    },
    body: file,
  });

  if (!uploadResponse.ok) {
    throw new Error("Uploading the video to storage failed.");
  }

  const completeResponse = await fetch(
    `${apiUrl}/api/student/media/reel/complete`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        uploadId: init.uploadId,
        key: init.key,
        size: file.size,
        content,
        visibility,
      }),
    }
  );

  const result = await completeResponse.json();

  if (!completeResponse.ok) {
    throw new Error(result.message || "Could not queue Reel processing.");
  }

  return result;
}