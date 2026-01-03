// The module 'vscode' contains the VS Code extensibility API
// Import the module and reference it with the alias vscode in your code below
import * as vscode from 'vscode';
import fs from "fs";
import path from "path";

const INTERVAL = 5000

function loadTemplate(name: string): string {
  try {
    let text = fs.readFileSync(path.join(__dirname, "../templates", `${name}.html`), "utf-8");
    return text;
  } catch (error) {
    vscode.window.showErrorMessage(`Failed to load template: ${name}`);
    console.error(`Failed to load template: ${name}`, error);
    return `<html><body><h1>Error loading template: ${name}</h1></body></html>`;
  }
}

// This method is called when your extension is activated
// Your extension is activated the very first time the command is executed
export function activate(context: vscode.ExtensionContext) {
  console.log("Activeating Command Sidebar Extension");
  context.subscriptions.push(
    vscode.window.registerWebviewViewProvider(
      "DogPartySidebar",
      new DogPartySidebarProvider(context.extensionUri, context)
    )
  );
}

// This method is called when your extension is deactivated
export function deactivate() {}

class DogPartySidebarProvider implements vscode.WebviewViewProvider {
  public webview: vscode.Webview | null = null;
  private _disposables: vscode.Disposable[] = [];

  // ---- Typing Aggregator ----
  private totalCount = 0
  private lastCount = 0
  private last = Date.now()

  private flushRate(): number | null {
    const now = Date.now()
    if (now - this.last >= 100) {
      const rate = this.totalCount * 10 // keys/sec
      return rate
    }
    return null
  }

  constructor(
    private readonly _extensionUri: vscode.Uri,
    private readonly context: vscode.ExtensionContext // context を受け取る
  ) {}

  resolveWebviewView(webviewView: vscode.WebviewView) {
    this.webview = webviewView.webview;
    webviewView.webview.options = {
      enableScripts: true,
      // Restrict the webview to only load resources from the `dist` and `webview-ui/build` directories
      localResourceRoots: [this._extensionUri],
    };

	// typing event
	var typingDisposable =
        vscode.workspace.onDidChangeTextDocument((e) => {
          // エディタの入力だけ
          if (e.document.uri.scheme !== "file") {
            return
          }
          this.totalCount++
          this.lastCount++
          if (this.webview != null) {
            this.webview.postMessage({
              type: "typing",
              totalCount: this.totalCount
            })
          }
        });

	// rate timer
  const spriteUri = webviewView.webview.asWebviewUri(
    vscode.Uri.joinPath(
      this._extensionUri,
      "media",
      "dogs_2.jpg"
    )
  )
  webviewView.webview.html = getWebviewHtml(spriteUri.toString());
  if (this.webview != null) {
    this.webview.onDidReceiveMessage(() => {
      if (!webviewView.visible) {
        typingDisposable.dispose()
      } else {
        typingDisposable =
          vscode.workspace.onDidChangeTextDocument((e) => {
            // エディタの入力だけ
            if (e.document.uri.scheme !== "file") {
              return
            }
            this.totalCount++
            this.lastCount++
            if (this.webview != null) {
              this.webview.postMessage({
                type: "typing",
                totalCount: this.totalCount
              })
            }
          });
      }
      });
    }
  }
}

function getWebviewHtml(Uri: string): string {
  return loadTemplate("sidebar").replace("${Uri}", Uri).replace("${INTERVAL}", INTERVAL.toString());
}
