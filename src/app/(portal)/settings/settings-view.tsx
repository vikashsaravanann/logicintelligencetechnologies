import { loadSettingsBootstrap, type SettingsAuthUser } from "@/lib/logic/settings-bootstrap";
import { SettingsClientShell } from "./components/settings-client-shell";
import { resolveTab } from "./settings-tabs";

export type SettingsUser = SettingsAuthUser;

/**
 * Unified Settings Window: loads the user's Settings bootstrap once on open
 * and hands all 25+ modules to `SettingsClientShell` for zero-reload instant tab switching.
 */
export async function SettingsView({
  active: raw,
  user,
  inModal,
  showList = false,
}: {
  active: string;
  user: SettingsUser;
  inModal: boolean;
  showList?: boolean;
}) {
  const active = resolveTab(raw);
  const bootstrap = await loadSettingsBootstrap(user);

  return (
    <SettingsClientShell
      initialTab={active}
      initialShowList={showList}
      inModal={inModal}
      initialBootstrap={bootstrap}
    />
  );
}
