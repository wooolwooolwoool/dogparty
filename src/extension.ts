// The module 'vscode' contains the VS Code extensibility API
// Import the module and reference it with the alias vscode in your code below
import * as vscode from 'vscode';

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
  private burstCount = 0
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
	const timer = setInterval(() => {
		const rate = this.flushRate()
		if (rate !== null && this.webview != null) {
			// this.webview.postMessage({
			// 	type: "typing",
			// 	totalCount: this.totalCount,
			// 	lastCount: this.lastCount
			// })
      this.lastCount = 0
		}
	}, 500)
  const spriteUri = webviewView.webview.asWebviewUri(
    vscode.Uri.joinPath(
      this._extensionUri,
      "media",
      "dogs.jpg"
    )
  )
  webviewView.webview.html = getWebviewHtml(spriteUri.toString());
  if (this.webview != null) {
    this.webview.onDidReceiveMessage(() => {
      if (!webviewView.visible) {
        clearInterval(timer)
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
  return `
<!DOCTYPE html>
<head>
<style>
  #dog {
    width: 285px;
    height: 285px;
    background-image: url("${Uri}");
    background-repeat: no-repeat;
    background-position: 0px 0px;
    image-rendering: auto;
  }
</style>
</head>
<body style="background:#1e1e1e;color:#ddd;font-family:sans-serif">
  <h2>🐶 Dog Pup Party</h2>
  <div id="dog" style="font-size:48px"></div>
  <div id="count">Total: 0</div>

  <script>
    const count = document.getElementById("count")

    const dog = document.getElementById("dog");

    const FRAME_WIDTH = 285;
    const TOTAL_FRAMES = 2; // 2 or 3
    let frame = 0;
    let timer = null;

    function render() {
      dog.style.backgroundPosition = \`-\${frame * FRAME_WIDTH}px 0px\`;
    }

    function startWag() {
      if (timer) return;

      timer = setInterval(() => {
        frame = (frame + 1) % TOTAL_FRAMES;
        render();
      }, 120); // 振る速さ
    }

    function stopWag() {
      clearInterval(timer);
      timer = null;
      frame = 0; // 基本姿勢
      render();
    }

    render();

    window.addEventListener("message", (ev) => {
      if (ev.data.type === "typing") {
        // count.textContent = "Total: " + ev.data.totalCount + "  Last: " + ev.data.lastCount;

        // // しっぽフリフリ
        // ev.data.lastCount > 0 ? startWag() : stopWag()
        /////////////////////
        count.textContent = "Total: " + ev.data.totalCount
        frame = (frame + 1) % TOTAL_FRAMES;
        render();
      }
      // count.textContent = "Recv: " + ev.data.type
    })
  </script>
</body>
</html>
`
}
