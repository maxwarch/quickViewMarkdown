import SwiftUI
import WebKit

struct MarkdownWebView: NSViewRepresentable {
    let markdown: String
    let documentVersion: Int
    let onContentChanged: (String) -> Void
    let onSaveRequested: (String) -> Void

    func makeCoordinator() -> Coordinator {
        Coordinator(onContentChanged: onContentChanged, onSaveRequested: onSaveRequested)
    }

    func makeNSView(context: Context) -> WKWebView {
        let contentController = WKUserContentController()
        contentController.add(context.coordinator, name: "editorBridge")

        let config = WKWebViewConfiguration()
        config.userContentController = contentController
        config.preferences.setValue(true, forKey: "developerExtrasEnabled")

        let webView = WKWebView(frame: .zero, configuration: config)
        webView.navigationDelegate = context.coordinator
        webView.uiDelegate = context.coordinator
        webView.setValue(false, forKey: "drawsBackground")
        return webView
    }

    func updateNSView(_ webView: WKWebView, context: Context) {
        context.coordinator.onContentChanged = onContentChanged
        context.coordinator.onSaveRequested = onSaveRequested

        guard context.coordinator.lastDocumentVersion != documentVersion else { return }
        context.coordinator.lastDocumentVersion = documentVersion

        if context.coordinator.hasLoadedInitialHTML {
            let encoded = (try? JSONEncoder().encode(markdown)).flatMap { String(data: $0, encoding: .utf8) } ?? "\"\""
            webView.evaluateJavaScript("window.loadMarkdownDocument && window.loadMarkdownDocument(\(encoded));")
        } else {
            context.coordinator.hasLoadedInitialHTML = true
            let html = HTMLTemplate.buildEditorHTML(markdown: markdown)
            webView.loadHTMLString(html, baseURL: HTMLTemplate.webResourcesBaseURL)
        }
    }

    final class Coordinator: NSObject, WKNavigationDelegate, WKUIDelegate, WKScriptMessageHandler {
        var lastDocumentVersion: Int = -1
        var hasLoadedInitialHTML: Bool = false
        var onContentChanged: (String) -> Void
        var onSaveRequested: (String) -> Void

        init(
            onContentChanged: @escaping (String) -> Void,
            onSaveRequested: @escaping (String) -> Void
        ) {
            self.onContentChanged = onContentChanged
            self.onSaveRequested = onSaveRequested
        }

        func userContentController(_ userContentController: WKUserContentController, didReceive message: WKScriptMessage) {
            guard message.name == "editorBridge",
                  let body = message.body as? [String: Any],
                  let type = body["type"] as? String,
                  let markdown = body["markdown"] as? String else {
                return
            }

            DispatchQueue.main.async {
                if type == "contentChanged" {
                    self.onContentChanged(markdown)
                } else if type == "saveRequested" {
                    self.onSaveRequested(markdown)
                }
            }
        }

        func webView(
            _ webView: WKWebView,
            runJavaScriptTextInputPanelWithPrompt prompt: String,
            defaultText: String?,
            initiatedByFrame frame: WKFrameInfo,
            completionHandler: @escaping (String?) -> Void
        ) {
            let alert = NSAlert()
            alert.messageText = prompt
            alert.addButton(withTitle: "OK")
            alert.addButton(withTitle: "Annuler")
            let input = NSTextField(frame: NSRect(x: 0, y: 0, width: 320, height: 24))
            input.stringValue = defaultText ?? ""
            alert.accessoryView = input
            alert.window.initialFirstResponder = input
            let response = alert.runModal()
            completionHandler(response == .alertFirstButtonReturn ? input.stringValue : nil)
        }

        func webView(
            _ webView: WKWebView,
            decidePolicyFor navigationAction: WKNavigationAction,
            decisionHandler: @escaping (WKNavigationActionPolicy) -> Void
        ) {
            if navigationAction.navigationType == .linkActivated,
               let url = navigationAction.request.url,
               let scheme = url.scheme?.lowercased(),
               scheme == "http" || scheme == "https" || scheme == "mailto" {
                NSWorkspace.shared.open(url)
                decisionHandler(.cancel)
                return
            }
            decisionHandler(.allow)
        }
    }
}
