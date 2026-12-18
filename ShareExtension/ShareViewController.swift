import Cocoa
import UniformTypeIdentifiers

final class ShareViewController: NSViewController {
    override func loadView() {
        self.view = NSView(frame: NSRect(x: 0, y: 0, width: 240, height: 60))
    }

    override func viewDidAppear() {
        super.viewDidAppear()
        copyRawMarkdownFromContext()
    }

    private func copyRawMarkdownFromContext() {
        guard let items = extensionContext?.inputItems as? [NSExtensionItem] else {
            finish()
            return
        }

        let providers = items.compactMap(\.attachments).joined()
        guard let provider = providers.first(where: {
            $0.hasItemConformingToTypeIdentifier(UTType.fileURL.identifier)
        }) else {
            finish()
            return
        }

        provider.loadItem(forTypeIdentifier: UTType.fileURL.identifier, options: nil) { [weak self] item, _ in
            defer {
                DispatchQueue.main.async {
                    self?.finish()
                }
            }

            let fileURL: URL?
            if let url = item as? URL {
                fileURL = url
            } else if let data = item as? Data {
                fileURL = URL(dataRepresentation: data, relativeTo: nil)
            } else {
                fileURL = nil
            }

            guard let url = fileURL else { return }
            let accessed = url.startAccessingSecurityScopedResource()
            defer {
                if accessed { url.stopAccessingSecurityScopedResource() }
            }

            if let markdown = try? HTMLTemplate.readMarkdownFile(at: url) {
                DispatchQueue.main.sync {
                    let pasteboard = NSPasteboard.general
                    pasteboard.clearContents()
                    pasteboard.setString(markdown, forType: .string)
                }
            }
        }
    }

    private func finish() {
        extensionContext?.completeRequest(returningItems: nil, completionHandler: nil)
    }
}
