"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.isValidPaystackSignature = isValidPaystackSignature;
const node_crypto_1 = require("node:crypto");
const isHexDigest = (signature) => /^[0-9a-f]{128}$/i.test(signature);
const matchesDigest = (rawBody, secret, signature) => {
    if (!isHexDigest(signature))
        return false;
    const expected = (0, node_crypto_1.createHmac)("sha512", secret).update(rawBody).digest();
    return (0, node_crypto_1.timingSafeEqual)(expected, Buffer.from(signature, "hex"));
};
const matchesTimestampedDigest = (rawBody, header, secret, nowSeconds) => {
    let timestamp;
    const signatures = [];
    for (const part of header.split(",")) {
        const separator = part.indexOf("=");
        if (separator < 0)
            continue;
        const key = part.slice(0, separator).trim();
        const value = part.slice(separator + 1).trim();
        if (key === "t") {
            if (timestamp !== undefined || !/^\d+$/.test(value))
                return false;
            timestamp = Number(value);
        }
        else if (key === "v1") {
            const signatureSeparator = value.indexOf(":");
            if (signatureSeparator >= 0) {
                signatures.push(value.slice(signatureSeparator + 1));
            }
        }
    }
    if (timestamp === undefined ||
        Math.abs(nowSeconds - timestamp) > 300 ||
        signatures.length === 0) {
        return false;
    }
    const expected = (0, node_crypto_1.createHmac)("sha512", secret)
        .update(`${timestamp}.`)
        .update(rawBody)
        .digest();
    return signatures.some((signature) => {
        if (!isHexDigest(signature))
            return false;
        return (0, node_crypto_1.timingSafeEqual)(expected, Buffer.from(signature, "hex"));
    });
};
function isValidPaystackSignature(rawBody, legacySignature, timestampedSignature, secretKey, webhookSecret, nowSeconds = Math.floor(Date.now() / 1000)) {
    if (legacySignature &&
        matchesDigest(rawBody, secretKey, legacySignature.trim())) {
        return true;
    }
    return Boolean(webhookSecret &&
        timestampedSignature &&
        matchesTimestampedDigest(rawBody, timestampedSignature, webhookSecret, nowSeconds));
}
//# sourceMappingURL=paystack-signature.js.map