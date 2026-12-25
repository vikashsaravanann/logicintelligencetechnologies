import { inBackground } from "@/lib/ops/background";
import fs from "node:fs";
import path from "node:path";
import { NextResponse } from "next/server";
import { getSignedInUser } from "@/lib/logic/server";
import { notifyMobileDownloadByUser } from "@/lib/email/send-ecosystem-email";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function buildMobileConfigXml(iconBase64: string): string {
  return `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
  <key>ConsentText</key>
  <dict>
    <key>default</key>
    <string>Installs Logic Super Intelligence (Logic SI) as a full-screen standalone Home Screen app by Logic Intelligence Technologies. Zero device management policies are installed.</string>
  </dict>
  <key>PayloadContent</key>
  <array>
    <dict>
      <key>FullScreen</key>
      <true/>
      <key>Icon</key>
      <data>
${iconBase64}
      </data>
      <key>IgnoreManifestScope</key>
      <false/>
      <key>IsRemovable</key>
      <true/>
      <key>Label</key>
      <string>Logic SI</string>
      <key>PayloadDescription</key>
      <string>Logic Super Intelligence WebClip Launcher</string>
      <key>PayloadDisplayName</key>
      <string>Logic Super Intelligence</string>
      <key>PayloadIdentifier</key>
      <string>in.logicintelligencetechnologies.logicsi.webclip</string>
      <key>PayloadType</key>
      <string>com.apple.webClip.managed</string>
      <key>PayloadUUID</key>
      <string>7E8B63F2-4D9A-4D7E-A74C-1091B57A0201</string>
      <key>PayloadVersion</key>
      <integer>1</integer>
      <key>Precomposed</key>
      <true/>
      <key>URL</key>
      <string>https://www.logicintelligencetechnologies.in/logic?source=ios-profile</string>
    </dict>
  </array>
  <key>PayloadDescription</key>
  <string>Installs the official Logic Super Intelligence app shortcut on iPhone and iPad.</string>
  <key>PayloadDisplayName</key>
  <string>Logic Super Intelligence</string>
  <key>PayloadIdentifier</key>
  <string>in.logicintelligencetechnologies.logicsi.profile</string>
  <key>PayloadOrganization</key>
  <string>Logic Intelligence Technologies</string>
  <key>PayloadRemovalDisallowed</key>
  <false/>
  <key>PayloadType</key>
  <string>Configuration</string>
  <key>PayloadUUID</key>
  <string>59A34E2C-8D21-41F5-89A3-9C4D02B6B011</string>
  <key>PayloadVersion</key>
  <integer>1</integer>
</dict>
</plist>
`;
}

export async function GET() {
  const iconPath = path.join(process.cwd(), "public", "logic-app", "apple-touch-icon.png");
  const iconBase64 = fs.readFileSync(iconPath).toString("base64");
  const xml = buildMobileConfigXml(iconBase64);

  inBackground(() => getSignedInUser()
    .then((u) =>
      u?.email
        ? notifyMobileDownloadByUser({
            userId: u.id,
            email: u.email,
            fullName: (u.user_metadata?.full_name as string | undefined) ?? null,
            devicePlatform: "iOS (.mobileconfig Profile)",
          })
        : undefined
    ));

  return new NextResponse(xml, {
    status: 200,
    headers: {
      "Content-Type": "application/x-apple-aspen-config; charset=utf-8",
      "Content-Disposition": 'attachment; filename="Logic-Super-Intelligence.mobileconfig"',
      "Cache-Control": "public, max-age=3600",
    },
  });
}
