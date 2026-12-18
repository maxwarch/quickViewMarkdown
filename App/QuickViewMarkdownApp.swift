import SwiftUI
import UniformTypeIdentifiers

enum PasteboardHelper {
    static func copyFile(at fileURL: URL) {
        let process = Process()
        process.executableURL = URL(fileURLWithPath: "/usr/bin/osascript")
        process.arguments = [
            "-e", "on run argv",
            "-e", "set the clipboard to POSIX file (item 1 of argv)",
            "-e", "end run",
            fileURL.path,
        ]
        do {
            try process.run()
            process.waitUntilExit()
        } catch {
            NSLog("QuickViewMarkdown osascript copy failed: %@", error.localizedDescription)
        }
    }
}

final class AppDelegate: NSObject, NSApplicationDelegate {
    var onOpenFile: ((URL) -> Void)?

    func application(_ application: NSApplication, open urls: [URL]) {
        for url in urls {
            if url.scheme == "quickviewmarkdown", url.host == "copy-file" {
                let components = URLComponents(url: url, resolvingAgainstBaseURL: false)
                if let path = components?.queryItems?.first(where: { $0.name == "path" })?.value {
                    let fileURL = URL(fileURLWithPath: path)
                    PasteboardHelper.copyFile(at: fileURL)
                    DispatchQueue.main.async {
                        NSApp.hide(nil)
                    }
                }
            } else {
                onOpenFile?(url)
            }
        }
    }
}

@main
struct QuickViewMarkdownApp: App {
    @NSApplicationDelegateAdaptor(AppDelegate.self) private var appDelegate
    @State private var markdownText: String = Self.sampleMarkdown
    @State private var currentFileName: String = "Exemple complet.md"
    @State private var currentFileURL: URL?
    @State private var copiedFeedback: Bool = false

    var body: some Scene {
        WindowGroup {
            VStack(spacing: 0) {
                HStack(spacing: 12) {
                    Image(systemName: "doc.richtext")
                        .font(.title3)
                        .foregroundStyle(.blue)
                    VStack(alignment: .leading, spacing: 2) {
                        Text(currentFileName)
                            .font(.headline)
                        Text("Coup d'œil (Quick Look) : sélectionnez un fichier .md dans le Finder et appuyez sur Espace.")
                            .font(.caption)
                            .foregroundStyle(.secondary)
                    }
                    Spacer()
                    if let fileURL = currentFileURL {
                        Button(copiedFeedback ? "Copié ✓" : "Copier le fichier") {
                            copyFileToPasteboard(fileURL)
                            copiedFeedback = true
                            DispatchQueue.main.asyncAfter(deadline: .now() + 1.5) {
                                copiedFeedback = false
                            }
                        }
                    }
                    Button("Exemple") {
                        currentFileURL = nil
                        currentFileName = "Exemple complet.md"
                        markdownText = Self.sampleMarkdown
                    }
                    Button("Ouvrir un fichier…") {
                        openFile()
                    }
                    .buttonStyle(.borderedProminent)
                }
                .padding(.horizontal, 16)
                .padding(.vertical, 10)
                .background(.bar)

                Divider()

                MarkdownWebView(markdown: markdownText)
            }
            .frame(minWidth: 780, minHeight: 580)
            .onAppear {
                appDelegate.onOpenFile = { url in
                    loadFile(url)
                }
            }
        }
        .commands {
            CommandGroup(replacing: .newItem) {
                Button("Ouvrir un fichier Markdown…") {
                    openFile()
                }
                .keyboardShortcut("o", modifiers: .command)
            }
        }
    }

    private func openFile() {
        let panel = NSOpenPanel()
        panel.canChooseFiles = true
        panel.canChooseDirectories = false
        panel.allowsMultipleSelection = false
        panel.allowedContentTypes = [
            UTType(filenameExtension: "md") ?? .plainText,
            UTType(filenameExtension: "markdown") ?? .plainText,
            .plainText,
        ]
        if panel.runModal() == .OK, let url = panel.url {
            loadFile(url)
        }
    }

    private func handleIncomingURL(_ url: URL) {
        if url.scheme == "quickviewmarkdown", url.host == "copy-file" {
            let components = URLComponents(url: url, resolvingAgainstBaseURL: false)
            if let path = components?.queryItems?.first(where: { $0.name == "path" })?.value {
                let fileURL = URL(fileURLWithPath: path)
                copyFileToPasteboard(fileURL)
                NSApp.hide(nil)
            }
            return
        }
        loadFile(url)
    }

    private func copyFileToPasteboard(_ fileURL: URL) {
        PasteboardHelper.copyFile(at: fileURL)
    }

    private func loadFile(_ url: URL) {
        let accessed = url.startAccessingSecurityScopedResource()
        defer {
            if accessed { url.stopAccessingSecurityScopedResource() }
        }
        if let content = try? HTMLTemplate.readMarkdownFile(at: url) {
            currentFileURL = url
            currentFileName = url.lastPathComponent
            markdownText = content
        }
    }

    static let sampleMarkdown = """
    ---
    title: QuickView Markdown
    author: Maxime
    tags: [markdown, mermaid, katex, quicklook]
    version: 1.0
    ---

    # QuickView Markdown pour macOS :sparkles:

    Ce module **Quick Look** prend en charge l'ensemble des fonctionnalités Markdown modernes, directement hors-ligne dans le Finder.

    [[toc]]

    > [!TIP] Astuce Quick Look
    > Sélectionnez n'importe quel fichier `.md` dans le Finder et appuyez sur <kbd>Espace</kbd> pour l'afficher instantanément.

    > [!NOTE]+ Détails techniques (dépliable)
    > - Moteur **markdown-it** + **GFM** (tables, task lists, strikethrough, autolinks)
    > - Diagrammes **Mermaid** (Flowchart, Sequence, Gantt, Class, State, ER, Mindmap…)
    > - Formules mathématiques **KaTeX** (`$...$` et `$$...$$`)
    > - Coloration syntaxique **Highlight.js** (~190 langages)

    ## Diagrammes Mermaid

    ```mermaid
    flowchart LR
        A[Fichier .md dans Finder] -->|Espace| B(Quick Look Extension)
        B --> C{Parseur Markdown}
        C -->|Texte & Tables| D[HTML + CSS]
        C -->|Blocs mermaid| E[Rendu SVG Mermaid]
        C -->|Formules LaTeX| F[Rendu KaTeX]
        D & E & F --> G[Aperçu natif Clair/Sombre]
    ```

    ## Formules Mathématiques (KaTeX)

    En ligne : $E = mc^2$ et $\\sum_{i=1}^{n} i = \\frac{n(n+1)}{2}$.

    En bloc :

    $$
    \\int_{-\\infty}^{\\infty} e^{-x^2}\\,dx = \\sqrt{\\pi}
    $$

    ## Tableaux, Listes de tâches & Code

    | Fonctionnalité | Syntaxe | Support |
    | :--- | :---: | ---: |
    | Surlignage | `==texte==` | ==Oui== |
    | Exposant / Indice | `H~2~O` / `x^2^` | H~2~O / x^2^ |
    | Barré | `~~obsolète~~` | ~~obsolète~~ |

    - [x] Support CommonMark & GitHub Flavored Markdown
    - [x] Diagrammes Mermaid & Maths KaTeX
    - [x] Notes de bas de page[^1], listes de définitions et callouts

    ```swift
    func greet(_ name: String) -> String {
        return "Bonjour, \\(name) !"
    }
    ```

    Terme Markdown
    : Définition claire associée au terme ci-dessus.

    [^1]: Exemple de note de bas de page interactive.
    """
}
