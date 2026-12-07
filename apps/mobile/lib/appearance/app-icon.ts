import { requireOptionalNativeModule } from "expo-modules-core";

export async function restorePrimaryAppIcon() {
  const native = requireOptionalNativeModule<{
    current(): Promise<string | null>;
    set(name: null): Promise<void>;
  }>("RakazoAppIcon");
  if (native && (await native.current()) != null) await native.set(null);
}
