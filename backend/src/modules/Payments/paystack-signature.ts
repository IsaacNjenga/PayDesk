import { createHmac, timingSafeEqual } from "node:crypto";

const isHexDigest = (signature: string) => /^[0-9a-f]{128}$/i.test(signature);

const matchesDigest = (rawBody: Buffer, secret: string, signature: string) => {
  if (!isHexDigest(signature)) return false;
  const expected = createHmac("sha512", secret).update(rawBody).digest();
  return timingSafeEqual(expected, Buffer.from(signature, "hex"));
};

const matchesTimestampedDigest = (
  rawBody: Buffer,
  header: string,
  secret: string,
  nowSeconds: number,
) => {
  let timestamp: number | undefined;
  const signatures: string[] = [];

  for (const part of header.split(",")) {
    const separator = part.indexOf("=");
    if (separator < 0) continue;

    const key = part.slice(0, separator).trim();
    const value = part.slice(separator + 1).trim();
    if (key === "t") {
      if (timestamp !== undefined || !/^\d+$/.test(value)) return false;
      timestamp = Number(value);
    } else if (key === "v1") {
      const signatureSeparator = value.indexOf(":");
      if (signatureSeparator >= 0) {
        signatures.push(value.slice(signatureSeparator + 1));
      }
    }
  }

  if (
    timestamp === undefined ||
    Math.abs(nowSeconds - timestamp) > 300 ||
    signatures.length === 0
  ) {
    return false;
  }

  const expected = createHmac("sha512", secret)
    .update(`${timestamp}.`)
    .update(rawBody)
    .digest();

  return signatures.some((signature) => {
    if (!isHexDigest(signature)) return false;
    return timingSafeEqual(expected, Buffer.from(signature, "hex"));
  });
};

export function isValidPaystackSignature(
  rawBody: Buffer,
  legacySignature: string | undefined,
  timestampedSignature: string | undefined,
  secretKey: string,
  webhookSecret?: string,
  nowSeconds = Math.floor(Date.now() / 1000),
): boolean {
  if (
    legacySignature &&
    matchesDigest(rawBody, secretKey, legacySignature.trim())
  ) {
    return true;
  }

  return Boolean(
    webhookSecret &&
      timestampedSignature &&
      matchesTimestampedDigest(
        rawBody,
        timestampedSignature,
        webhookSecret,
        nowSeconds,
      ),
  );
}
