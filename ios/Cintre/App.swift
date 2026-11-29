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
            webView.loadHTMLString("<meta name='viewport' content='width=device-width,initial-scale=1'><style>body{font:18px -apple-system;padding:40px;background:#f7f5f0;color:#354a3d}a{display:inline-block;background:#354a3d;color:white;border-radius:26px;padding:14px 24px}</style><h1>cintre</h1><h2>Connexion indisponible</h2><p>Check your connection and try again.</p><a href=\"\(link)\">Réessayer / Retry</a>", baseURL: base)
        }
    }
}
