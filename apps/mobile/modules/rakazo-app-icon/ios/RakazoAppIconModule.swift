import ExpoModulesCore
import UIKit

public final class RakazoAppIconModule: Module {
  public func definition() -> ModuleDefinition {
    Name("RakazoAppIcon")

    // Nil while the app shows its primary icon.
    AsyncFunction("current") { () -> String? in
      UIApplication.shared.alternateIconName
    }.runOnQueue(.main)

    AsyncFunction("set") { (name: String?, promise: Promise) in
      guard name == nil else {
        promise.reject("ERR_APP_ICON", "Only the primary app icon is available.")
        return
      }
      UIApplication.shared.setAlternateIconName(nil) { error in
        if let error {
          promise.reject(error)
        } else {
          promise.resolve(nil)
        }
      }
    }.runOnQueue(.main)
  }
}
