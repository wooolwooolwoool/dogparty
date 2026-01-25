// The module 'vscode' contains the VS Code extensibility API
// Import the module and reference it with the alias vscode in your code below
import * as vscode from 'vscode';
import fs from "fs";
import path from "path";

const INTERVAL = 5000
let totalCount = 0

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
  console.log("Activeating Dog Party extension");
  let disposable = vscode.commands.registerCommand('dogParty.start', () => {
      vscode.window.showInformationMessage('Dog Party started!');
      // Create and show a new webview
      const panel = vscode.window.createWebviewPanel(
        'dogParty', // Identifies the type of the webview. Used internally
        'Dog Party', // Title of the panel displayed to the user
        vscode.ViewColumn.Two, // Editor column to show the new webview panel in.
        {enableScripts: true, retainContextWhenHidden: true} // Webview options. More on these later.
      );
      // And set its HTML content
      const spriteUri = panel.webview.asWebviewUri(
        vscode.Uri.joinPath(
          context.extensionUri,
          "media"
        )
      );
      panel.webview.html = getWebviewHtml(spriteUri.toString());

      // typing event
      let typingDisposable =
          vscode.workspace.onDidChangeTextDocument((e) => {
            // エディタの入力だけ
            if (e.document.uri.scheme !== "file") {
              return
            }
            totalCount++
            if (panel.webview != null) {
              panel.webview.postMessage({
                type: "typing",
                totalCount: totalCount
              })
            }
          });
      // panel.webview.onDidReceiveMessage(() => {
      // if (!panel.visible) {
      //   if (typingDisposable != null) {
      //     typingDisposable.dispose();
      //   }
      // } else {
      //   typingDisposable =
      //     vscode.workspace.onDidChangeTextDocument((e) => {
      //       // エディタの入力だけ
      //       if (e.document.uri.scheme !== "file") {
      //         return
      //       }
      //       totalCount++
      //       if (panel.webview != null) {
      //         panel.webview.postMessage({
      //           type: "typing",
      //           totalCount: totalCount
      //         })
      //       }
      //     });
      // }
      // });
  });

  context.subscriptions.push(disposable);

  const provider = new DogPartyViewProvider(context.extensionUri);

  context.subscriptions.push(
      vscode.window.registerWebviewViewProvider('dog-party-view', provider)
  );
}

// This method is called when your extension is deactivated
export function deactivate() {}

function getWebviewHtml(Uri: string): string {
  // mediaの中からdogs_xxx.jpgを検索して埋め込む
  const DogStyles = fs.readdirSync(path.join(__dirname, "../media"))
    .filter(file => file.startsWith("dogs_") && file.endsWith(".jpg"))
    .map(file => {
      let name = file.replace("dogs_", "").replace(".jpg", "").replace(/_/g, " ");
      name = name.charAt(0).toUpperCase() + name.slice(1);
      return {file: file, name: name};
    });
  return loadTemplate("sidebar")
    .replaceAll("${Uri}", Uri)
    .replaceAll("${INTERVAL}", INTERVAL.toString())
    .replaceAll("${DogImage_default}", "dogs_Corgi.jpg")
    .replaceAll("${DogStyles}", JSON.stringify(DogStyles));
}

class DogPartyViewProvider implements vscode.WebviewViewProvider {
    constructor(private readonly _extensionUri: vscode.Uri) {}
    // VSCodeがビューを表示する準備ができた時に呼ばれる
    public resolveWebviewView(
        webviewView: vscode.WebviewView,
        context: vscode.WebviewViewResolveContext,
        _token: vscode.CancellationToken,
    ) {
        webviewView.webview.options = {
            enableScripts: true, // JSを有効にする
        };

        const spriteUri = webviewView.webview.asWebviewUri(
          vscode.Uri.joinPath(
            this._extensionUri,
            "media"
          )
        );
        // ここで表示したいHTMLを注入
        webviewView.webview.html = getWebviewHtml(spriteUri.toString());
        vscode.workspace.onDidChangeTextDocument((e) => {
            // エディタの入力だけ
            if (e.document.uri.scheme !== "file") {
              return
            }
            totalCount++
            if (webviewView.webview != null) {
              webviewView.webview.postMessage({
                type: "typing",
                totalCount: totalCount
              })
            }
          });
    }

  }
