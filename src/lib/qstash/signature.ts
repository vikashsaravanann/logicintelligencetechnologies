import { Receiver } from "@upstash/qstash";
import { verifySignatureAppRouter } from "@upstash/qstash/nextjs";

type SigningConfig = {
  currentSigningKey?: string;
  nextSigningKey?: string;
  devMode: false;
};

export function createQStashVerifiedHandler(
  path: string,
  callbackBaseUrl: string,
  signingConfig: SigningConfig,
  handler: (request: Request) => Promise<Response>,
): (request: Request) => Promise<Response> {
  const sdkVerifiedHandler =
    signingConfig.currentSigningKey && signingConfig.nextSigningKey
      ? verifySignatureAppRouter(handler, signingConfig)
      : null;

  return async (request: Request) => {
    const signature = request.headers.get("upstash-signature");
    if (!signature) return new Response("Unauthorized", { status: 401 });
    if (!signingConfig.currentSigningKey || !signingConfig.nextSigningKey) {
      return new Response("QStash signature verification is not configured", { status: 503 });
    }
    if (!sdkVerifiedHandler) return new Response("QStash signature verification is not configured", { status: 503 });

    try {
      const receiver = new Receiver(signingConfig);
      await receiver.verify({
        signature,
        body: await request.clone().text(),
        url: new URL(path, callbackBaseUrl).toString(),
      });
    } catch {
      return new Response("Unauthorized", { status: 401 });
    }
    return sdkVerifiedHandler(request);
  };
}
