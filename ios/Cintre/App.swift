import SwiftUI
import WebKit
import SafariServices
import UserNotifications

final class CintreAppDelegate: NSObject, UIApplicationDelegate {
    static var deviceToken: String?
    func application(_ application: UIApplication, didFinishLaunchingWithOptions launchOptions: [UIApplication.LaunchOptionsKey: Any]? = nil) -> Bool {
        UNUserNotificationCenter.current().requestAuthorization(options: [.alert, .badge, .sound]) { granted, _ in
            guard granted else { return }
            DispatchQueue.main.async { application.registerForRemoteNotifications() }
        }
        return true
    }
    func application(_ application: UIApplication, didRegisterForRemoteNotificationsWithDeviceToken deviceToken: Data) {
        CintreAppDelegate.deviceToken = deviceToken.map { String(format: "%02x", $0) }.joined()
    }
    func application(_ application: UIApplication, didFailToRegisterForRemoteNotificationsWithError error: Error) {}
}

@main
struct CintreApp: App {
    @UIApplicationDelegateAdaptor(CintreAppDelegate.self) private var appDelegate
    private let rawURL = Bundle.main.object(forInfoDictionaryKey: "CintreBaseURL") as? String ?? ""
    var body: some Scene {
        WindowGroup {
            if let url = URL(string: rawURL), url.scheme == "https", url.host != nil {
                CintreWebView(url: url)
                    .ignoresSafeArea(.container, edges: [.bottom, .top])
            } else {
                VStack(spacing: 18) {
                    Image(systemName: "hanger").font(.system(size: 58)).foregroundStyle(.green)
                    Text("cintre").font(.system(size: 44, design: .serif)).bold()
                    Text("Configuration requise").font(.title2)
                    Text("Renseigne l'adresse HTTPS du serveur Cintre dans le réglage CINTRE_BASE_URL du projet Xcode.")
                        .multilineTextAlignment(.center).foregroundStyle(.secondary)
                    Text("Set the HTTPS URL of your Cintre server in the Xcode build setting.")
                        .font(.footnote).multilineTextAlignment(.center)
                }.padding(30)
            }
        }
    }
}
struct CintreWebView: UIViewRepresentable {
    let url: URL
    func makeCoordinator() -> Coordinator { Coordinator(base: url) }
    func makeUIView(context: Context) -> WKWebView {
        let config = WKWebViewConfiguration()
        config.websiteDataStore = .default()
        let view = WKWebView(frame: .zero, configuration: config)
        view.navigationDelegate = context.coordinator
        view.uiDelegate = context.coordinator
        view.allowsBackForwardNavigationGestures = true
        view.scrollView.contentInsetAdjustmentBehavior = .never
        view.load(URLRequest(url: url, cachePolicy: .useProtocolCachePolicy))
        return view
    }
    func updateUIView(_ view: WKWebView, context: Context) {}
    final class Coordinator: NSObject, WKNavigationDelegate, WKUIDelegate {
        let base: URL
        init(base: URL) { self.base = base }
        func webView(_ webView: WKWebView, decidePolicyFor action: WKNavigationAction, decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
            guard let target = action.request.url else { decisionHandler(.cancel); return }
            if target.host == base.host || target.scheme == "about" { decisionHandler(.allow); return }
            if let host = target.host, host == "checkout.stripe.com" || host == "connect.stripe.com" || host.hasSuffix(".stripe.com") { decisionHandler(.allow); return }
            if target.scheme == "https" || target.scheme == "mailto" { UIApplication.shared.open(target) }
            decisionHandler(.cancel)
        }
        func webView(_ webView: WKWebView, createWebViewWith configuration: WKWebViewConfiguration, for navigationAction: WKNavigationAction, windowFeatures: WKWindowFeatures) -> WKWebView? {
            if let target = navigationAction.request.url, target.scheme == "https" { UIApplication.shared.open(target) }
            return nil
        }
        func webView(_ webView: WKWebView, didFinish navigation: WKNavigation!) {
            guard let token = CintreAppDelegate.deviceToken else { return }
            webView.evaluateJavaScript("window.cintreAPNs&&window.cintreAPNs('\(token)')", completionHandler: nil)
        }
        func webView(_ webView: WKWebView, didFailProvisionalNavigation navigation: WKNavigation!, withError error: Error) {
            let link = base.absoluteString.replacingOccurrences(of: "&", with: "&amp;").replacingOccurrences(of: "\"", with: "&quot;").replacingOccurrences(of: "<", with: "&lt;")
            let fr = (Locale.preferredLanguages.first ?? "fr").hasPrefix("fr")
            let title = fr ? "Pas de connexion" : "No connection"
            let message = fr ? "Vérifie ta connexion et réessaie." : "Check your connection and try again."
            let button = fr ? "Réessayer" : "Try again"
            webView.loadHTMLString("<meta name='viewport' content='width=device-width,initial-scale=1'><style>body{margin:0;min-height:100vh;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;padding:40px;box-sizing:border-box;background:#f7f5f0;color:#242422;font-family:-apple-system,Helvetica,sans-serif}h1{font:700 40px Georgia,serif;color:#354a3d;letter-spacing:-1px;margin:14px 0 0}h2{font:400 26px Georgia,serif;margin:38px 0 8px}p{color:#6b6b61;font-size:17px;line-height:1.5;margin:0 0 28px;max-width:280px}a{display:inline-block;background:#354a3d;color:#fff;text-decoration:none;font-weight:600;border-radius:999px;padding:14px 34px}</style><svg width='56' height='56' viewBox='0 0 64 64' fill='none' stroke='#354a3d' stroke-width='4' stroke-linecap='round' stroke-linejoin='round'><path d='M32 24c0-5 4-9 9-9s8 3.500 8 8c0 4-3 7-8 8l-9 6'/><path d='M32 38L8 54h48z'/></svg><h1>cintre</h1><h2>\(title)</h2><p>\(message)</p><a href=\"\(link)\">\(button)</a>", baseURL: base)
        }
    }
}
