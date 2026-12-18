import Foundation
import JavaScriptCore
import Quartz
import UniformTypeIdentifiers

final class PreviewViewController: QLPreviewProvider, QLPreviewingController {
    private static let sharedLock = NSLock()
    private static var cachedResources: (
        coreJS: String,
        mermaidJS: String,
        stylesCSS: String,
        hljsCSS: String,
        katexCSS: String
    )?

    private static func loadResources() -> (
        coreJS: String,
        mermaidJS: String,
        stylesCSS: String,
        hljsCSS: String,
        katexCSS: String
    )? {
        sharedLock.lock()
        defer { sharedLock.unlock() }
        if let cached = cachedResources {
            return cached
        }
        guard let base = HTMLTemplate.webResourcesBaseURL else { return nil }
        guard
            let coreJS = try? String(contentsOf: base.appendingPathComponent("core-renderer.bundle.js"), encoding: .utf8),
            let stylesCSS = try? String(contentsOf: base.appendingPathComponent("styles.css"), encoding: .utf8),
            let hljsCSS = try? String(contentsOf: base.appendingPathComponent("github-adaptive.min.css"), encoding: .utf8),
            let katexCSS = try? String(contentsOf: base.appendingPathComponent("katex.min.css"), encoding: .utf8)
        else {
            return nil
        }
        let mermaidJS = (try? String(contentsOf: base.appendingPathComponent("mermaid.min.js"), encoding: .utf8)) ?? ""
        let bundle = (coreJS, mermaidJS, stylesCSS, hljsCSS, katexCSS)
        cachedResources = bundle
        return bundle
    }

    func providePreview(
        for request: QLFilePreviewRequest,
        completionHandler handler: @escaping (QLPreviewReply?, Error?) -> Void
    ) {
        do {
            let markdown = try HTMLTemplate.readMarkdownFile(at: request.fileURL)
            guard let res = Self.loadResources() else {
                throw NSError(
                    domain: "com.maximekuil.QuickViewMarkdown",
                    code: 1,
                    userInfo: [NSLocalizedDescriptionKey: "Ressources Markdown introuvables dans le bundle."]
                )
            }

            let ctx = JSContext()
            var jsErrorMessage: String?
            ctx?.exceptionHandler = { _, exception in
                jsErrorMessage = exception?.toString()
            }
            ctx?.evaluateScript(res.coreJS)
            let renderFn = ctx?.objectForKeyedSubscript("renderMarkdownToHTML")
            let renderedBody = renderFn?.call(withArguments: [markdown])?.toString() ?? ""

            if let jsErrorMessage {
                throw NSError(
                    domain: "com.maximekuil.QuickViewMarkdown",
                    code: 2,
                    userInfo: [NSLocalizedDescriptionKey: "Erreur JS: \(jsErrorMessage)"]
                )
            }

            let html = """
            <!DOCTYPE html>
            <html lang="fr">
            <head>
              <meta charset="utf-8" />
              <meta name="viewport" content="width=device-width, initial-scale=1.0" />
              <title>\(request.fileURL.lastPathComponent)</title>
              <style>\(res.katexCSS)</style>
              <style>\(res.hljsCSS)</style>
              <style>\(res.stylesCSS)</style>
            </head>
            <body>
              <main id="markdown-body">\(renderedBody)</main>
              <script>\(res.mermaidJS)</script>
              <script>
                (function() {
                  if (typeof mermaid === 'undefined') return;
                  var isDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
                  mermaid.initialize({
                    startOnLoad: false,
                    theme: isDark ? 'dark' : 'default',
                    securityLevel: 'loose'
                  });
                  var nodes = document.querySelectorAll('pre.mermaid');
                  nodes.forEach(function(el, idx) {
                    var src = el.getAttribute('data-mermaid-src') || el.textContent || '';
                    mermaid.render('m-' + idx, src).then(function(res) {
                      var div = document.createElement('div');
                      div.className = 'mermaid-rendered';
                      div.innerHTML = res.svg;
                      el.replaceWith(div);
                    }).catch(function() {});
                  });
                })();
              </script>
            </body>
            </html>
            """

            let reply = QLPreviewReply(
                dataOfContentType: .html,
                contentSize: CGSize(width: 900, height: 700)
            ) { replyToUpdate in
                replyToUpdate.stringEncoding = .utf8
                return Data(html.utf8)
            }
            handler(reply, nil)
        } catch {
            handler(nil, error)
        }
    }
}
