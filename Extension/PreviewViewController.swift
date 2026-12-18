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

            var copyURLComponents = URLComponents()
            copyURLComponents.scheme = "quickviewmarkdown"
            copyURLComponents.host = "copy-file"
            copyURLComponents.queryItems = [URLQueryItem(name: "path", value: request.fileURL.path)]
            let copyHref = copyURLComponents.string ?? "quickviewmarkdown://copy-file"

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
              <a class="ql-copy-file-btn" href="\(copyHref)" title="Copier le fichier pour le coller dans le Finder">
                <svg viewBox="0 0 16 16" width="14" height="14" fill="currentColor" aria-hidden="true">
                  <path d="M0 6.75C0 5.784.784 5 1.75 5h1.5a.75.75 0 0 1 0 1.5h-1.5a.25.25 0 0 0-.25.25v7.5c0 .138.112.25.25.25h7.5a.25.25 0 0 0 .25-.25v-1.5a.75.75 0 0 1 1.5 0v1.5A1.75 1.75 0 0 1 9.25 16h-7.5A1.75 1.75 0 0 1 0 14.25Z"/>
                  <path d="M5 1.75C5 .784 5.784 0 6.75 0h7.5C15.216 0 16 .784 16 1.75v7.5A1.75 1.75 0 0 1 14.25 11h-7.5A1.75 1.75 0 0 1 5 9.25Zm1.75-.25a.25.25 0 0 0-.25.25v7.5c0 .138.112.25.25.25h7.5a.25.25 0 0 0 .25-.25v-7.5a.25.25 0 0 0-.25-.25Z"/>
                </svg>
                <span>Copier le fichier</span>
              </a>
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
