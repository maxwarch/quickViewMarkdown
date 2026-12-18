import Foundation

enum HTMLTemplate {
    static var webResourcesBaseURL: URL? {
        Bundle.main.resourceURL?.appendingPathComponent("SharedWebResources", isDirectory: true)
    }

    /// Builds a self-contained HTML page that renders `markdown` using the bundled
    /// `SharedWebResources` (markdown-it, Mermaid, KaTeX, Highlight.js, DOMPurify).
    static func buildHTML(markdown: String) -> String {
        let escaped = escapeForHTMLTextarea(markdown)
        return """
        <!DOCTYPE html>
        <html lang="fr">
        <head>
          <meta charset="utf-8" />
          <meta name="viewport" content="width=device-width, initial-scale=1.0" />
          <title>QuickView Markdown</title>
          <link rel="stylesheet" href="katex.min.css" />
          <link rel="stylesheet" href="github-adaptive.min.css" />
          <link rel="stylesheet" href="styles.css" />
        </head>
        <body>
          <textarea id="md-source" style="display:none;">\(escaped)</textarea>
          <main id="markdown-body"></main>
          <script src="mermaid.min.js"></script>
          <script src="renderer.bundle.js"></script>
        </body>
        </html>
        """
    }

    private static func escapeForHTMLTextarea(_ text: String) -> String {
        text
            .replacingOccurrences(of: "&", with: "&amp;")
            .replacingOccurrences(of: "<", with: "&lt;")
            .replacingOccurrences(of: ">", with: "&gt;")
    }

    /// Reads a Markdown file with UTF-8 first, falling back to common encodings.
    static func readMarkdownFile(at url: URL) throws -> String {
        let data = try Data(contentsOf: url)
        if let utf8 = String(data: data, encoding: .utf8) {
            return utf8
        }
        if let latin1 = String(data: data, encoding: .isoLatin1) {
            return latin1
        }
        if let macRoman = String(data: data, encoding: .macOSRoman) {
            return macRoman
        }
        return String(decoding: data, as: UTF8.self)
    }
}
