import "server-only";
import {
  DeleteObjectCommand,
  PutObjectCommand,
  S3Client,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";

const accountId = process.env.R2_ACCOUNT_ID ?? "";
const accessKeyId = process.env.R2_ACCESS_KEY_ID ?? "";
const secretAccessKey = process.env.R2_SECRET_ACCESS_KEY ?? "";
const bucket = process.env.R2_BUCKET_NAME ?? "";
const publicUrl = (process.env.R2_PUBLIC_URL ?? "").replace(/\/+$/, "");

/** True when all Cloudflare R2 settings are present. */
export const r2Configured = Boolean(
  accountId && accessKeyId && secretAccessKey && bucket && publicUrl
);

function client() {
  return new S3Client({
    region: "auto",
    endpoint: `https://${accountId}.r2.cloudflarestorage.com`,
    credentials: { accessKeyId, secretAccessKey },
  });
}

export type PresignResult = { uploadUrl: string; publicUrl: string; key: string };

/** Presigned PUT URL so the browser uploads straight to R2. */
export async function presignPut(
  key: string,
  contentType: string,
  expiresIn = 300
): Promise<PresignResult | null> {
  if (!r2Configured) return null;

  const command = new PutObjectCommand({
    Bucket: bucket,
    Key: key,
    ContentType: contentType,
  });
  const uploadUrl = await getSignedUrl(client(), command, { expiresIn });

  return { uploadUrl, publicUrl: `${publicUrl}/${key}`, key };
}

/** Best-effort delete used when an admin removes an uploaded image. */
export async function deleteR2Object(key: string): Promise<void> {
  if (!r2Configured) return;
  try {
    await client().send(
      new DeleteObjectCommand({ Bucket: bucket, Key: key })
    );
  } catch (error) {
    console.error("[r2] delete failed:", (error as Error).message);
  }
}
