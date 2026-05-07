from pathlib import Path

path = Path("ios/App/App/AppDelegate.swift")

text = path.read_text()

if "privacyBlurView" in text:
    print("Already patched")
    raise SystemExit

inject = '''

    var privacyBlurView: UIVisualEffectView?

    func applicationWillResignActive(_ application: UIApplication) {
        let blurEffect = UIBlurEffect(style: .regular)
        privacyBlurView = UIVisualEffectView(effect: blurEffect)
        privacyBlurView?.frame = window?.bounds ?? UIScreen.main.bounds

        if let blurView = privacyBlurView {
            window?.addSubview(blurView)
        }
    }

    func applicationDidBecomeActive(_ application: UIApplication) {
        privacyBlurView?.removeFromSuperview()
        privacyBlurView = nil
    }

'''

text = text.replace(
"@UIApplicationMain",
inject + "\n@UIApplicationMain"
)

path.write_text(text)

print("✅ iOS privacy blur enabled")
