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
    @State private var documentVersion: Int = 0
    @State private var currentFileName: String = "Exemple complet.md"
    @State private var currentFileURL: URL?
    @State private var hasUnsavedChanges: Bool = false
    @State private var copiedFeedback: Bool = false
    @State private var savedFeedback: Bool = false

    var body: some Scene {
        WindowGroup {
            VStack(spacing: 0) {
                HStack(spacing: 10) {
                    Image(systemName: "doc.richtext")
                        .font(.title3)
                        .foregroundStyle(.blue)
                    VStack(alignment: .leading, spacing: 2) {
                        HStack(spacing: 6) {
                            Text(currentFileName)
                                .font(.headline)
                            if hasUnsavedChanges {
                                Text("• Modifié")
                                    .font(.caption)
                                    .foregroundStyle(.orange)
                            } else if savedFeedback {
                                Text("• Enregistré ✓")
                                    .font(.caption)
                                    .foregroundStyle(.green)
                            }
                        }
                        Text("Éditeur visuel Markdown — Quick Look actif dans le Finder (touche Espace).")
                            .font(.caption)
                            .foregroundStyle(.secondary)
                    }
                    Spacer()
                    if let fileURL = currentFileURL {
                        Button(copiedFeedback ? "Copié ✓" : "Copier le fichier") {
                            PasteboardHelper.copyFile(at: fileURL)
                            copiedFeedback = true
                            DispatchQueue.main.asyncAfter(deadline: .now() + 1.5) {
                                copiedFeedback = false
                            }
                        }
                    }
                    Button("Nouveau") {
                        newDocument()
                    }
                    Button("Exemple") {
                        currentFileURL = nil
                        currentFileName = "Exemple complet.md"
                        markdownText = Self.sampleMarkdown
                        hasUnsavedChanges = false
                        documentVersion += 1
                    }
                    Button("Ouvrir…") {
                        openFile()
                    }
                    Button("Enregistrer") {
                        saveDocument()
                    }
                    .buttonStyle(.borderedProminent)
                    .disabled(currentFileURL != nil && !hasUnsavedChanges)
                }
                .padding(.horizontal, 16)
                .padding(.vertical, 10)
                .background(.bar)

                Divider()

                MarkdownWebView(
                    markdown: markdownText,
                    documentVersion: documentVersion,
                    onContentChanged: { updatedMarkdown in
                        markdownText = updatedMarkdown
                        hasUnsavedChanges = true
                    },
                    onSaveRequested: { updatedMarkdown in
                        markdownText = updatedMarkdown
                        saveDocument()
                    }
                )
            }
            .frame(minWidth: 880, minHeight: 620)
            .onAppear {
                appDelegate.onOpenFile = { url in
                    loadFile(url)
                }
            }
        }
        .commands {
            CommandGroup(replacing: .newItem) {
                Button("Nouveau document") {
                    newDocument()
                }
                .keyboardShortcut("n", modifiers: .command)

                Button("Ouvrir un fichier Markdown…") {
                    openFile()
                }
                .keyboardShortcut("o", modifiers: .command)
            }
            CommandGroup(replacing: .saveItem) {
                Button("Enregistrer") {
                    saveDocument()
                }
                .keyboardShortcut("s", modifiers: .command)

                Button("Enregistrer sous…") {
                    saveDocumentAs()
                }
                .keyboardShortcut("s", modifiers: [.command, .shift])
            }
        }
    }

    private func newDocument() {
        currentFileURL = nil
        currentFileName = "Sans titre.md"
        markdownText = "# Nouveau document\n\n"
        hasUnsavedChanges = false
        documentVersion += 1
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

    private func saveDocument() {
        guard let url = currentFileURL else {
            saveDocumentAs()
            return
        }
        writeMarkdown(to: url)
    }

    private func saveDocumentAs() {
        let panel = NSSavePanel()
        panel.canCreateDirectories = true
        panel.nameFieldStringValue = currentFileURL?.lastPathComponent ?? (currentFileName == "Exemple complet.md" ? "document.md" : currentFileName)
        panel.allowedContentTypes = [
            UTType(filenameExtension: "md") ?? .plainText,
            .plainText,
        ]
        if panel.runModal() == .OK, let url = panel.url {
            writeMarkdown(to: url)
        }
    }

    private func writeMarkdown(to url: URL) {
        do {
            try markdownText.write(to: url, atomically: true, encoding: .utf8)
            currentFileURL = url
            currentFileName = url.lastPathComponent
            hasUnsavedChanges = false
            savedFeedback = true
            DispatchQueue.main.asyncAfter(deadline: .now() + 1.8) {
                savedFeedback = false
            }
        } catch {
            let alert = NSAlert(error: error)
            alert.runModal()
        }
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
            hasUnsavedChanges = false
            documentVersion += 1
        }
    }

    static let sampleMarkdown = """
    ---
    title: QuickView Markdown
    author: Maxime
    tags: [markdown, mermaid, katex, quicklook]
    version: 1.0
    ---

    # QuickView Markdown pour macOS

    Éditez ce document directement en mode **Visuel**, ou basculez vers **Aperçu** et **Markdown**.

    > [!TIP] Astuce
    > Sélectionnez n'importe quel fichier `.md` dans le Finder et appuyez sur `Espace` pour l'afficher instantanément avec Quick Look.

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

    $$
    \\int_{-\\infty}^{\\infty} e^{-x^2}\\,dx = \\sqrt{\\pi}
    $$

    ## Tableaux, Listes de tâches & Code

    | Fonctionnalité | Syntaxe | Support |
    | :--- | :---: | ---: |
    | Surlignage | `==texte==` | ==Oui== |
    | Exposant / Indice | `H~2~O` / `x^2^` | H~2~O / x^2^ |
    | Barré | `~~obsolète~~` | ~~obsolète~~ |

    - [x] Édition visuelle WYSIWYG générant du Markdown
    - [x] Diagrammes Mermaid & Maths KaTeX
    - [x] Barre de style complète

    ```swift
    func greet(_ name: String) -> String {
        return "Bonjour, \\(name) !"
    }
    ```
    """
}
