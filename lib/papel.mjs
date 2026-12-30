// Do relatório para o papel, e do cartão para imagem, com o navegador que já está no computador. Nada é baixado:
// abre escondido, com uma pasta de uso só dele, lê o arquivo que a ferramenta acabou de escrever e fecha.
import { spawn, spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";

const existe = (f) => { try { return fs.statSync(f).isFile(); } catch { return false; } };
/** Onde moram os navegadores da família do Chrome. Firefox e Safari não imprimem por comando. */
export function navegador(env = process.env, so = process.platform, tem = existe) {
  if (env.CHROME_PATH) return tem(env.CHROME_PATH) ? env.CHROME_PATH : undefined;
  if (so === "win32") {
    const pastas = [env.PROGRAMFILES, env["PROGRAMFILES(X86)"], env.LOCALAPPDATA].filter(Boolean);
    return ["Google/Chrome/Application/chrome.exe", "Microsoft/Edge/Application/msedge.exe", "BraveSoftware/Brave-Browser/Application/brave.exe", "Chromium/Application/chrome.exe"].flatMap((n) => pastas.map((p) => path.join(p, n))).find(tem);
  }
  if (so === "darwin") return ["Google Chrome", "Microsoft Edge", "Brave Browser", "Chromium"].flatMap((n) => ["/Applications", path.join(env.HOME ?? "", "Applications")].map((p) => `${p}/${n}.app/Contents/MacOS/${n}`)).find(tem);
  return ["google-chrome", "google-chrome-stable", "chromium", "chromium-browser", "microsoft-edge", "brave-browser"].flatMap((n) => (env.PATH ?? "").split(":").filter((p) => p.startsWith("/")).map((p) => `${p}/${n}`)).find(tem);
}
/** Devolve true se o arquivo saiu. `ordem` diz o que fazer: "--print-to-pdf" ou "--screenshot". */
function roda(texto, ext, tipo, saida, ordem, mais, qual) {
  if (!qual) return false;
  const canto = fs.mkdtempSync(path.join(os.tmpdir(), "last-check-")), de = path.join(canto, `pagina.${ext}`), feito = path.join(canto, `pronto.${tipo}`);
  try {
    fs.writeFileSync(de, texto);
    spawnSync(qual, ["--headless=new", "--disable-gpu", "--no-first-run", "--no-default-browser-check", "--disable-extensions", "--disable-background-networking", "--disable-sync", `--user-data-dir=${path.join(canto, "perfil")}`, ...mais, `${ordem}=${feito}`, pathToFileURL(de).href], { stdio: "ignore", timeout: 60_000, windowsHide: true });
    if (!existe(feito) || !fs.statSync(feito).size) return false;
    fs.copyFileSync(feito, saida);
    return true;
  } catch { return false; } finally { try { fs.rmSync(canto, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }); } catch { /* o Windows às vezes segura a pasta: é temporária */ } }
}
export const emPdf = (html, saida, qual = navegador()) => roda(html, "html", "pdf", saida, "--print-to-pdf", ["--no-pdf-header-footer"], qual);
/** A janela sai com a medida do cartão. */
export const emPng = (svg, saida, qual = navegador()) => roda(svg, "svg", "png", saida, "--screenshot", ["--hide-scrollbars", "--force-device-scale-factor=1", "--window-size=1080,1350"], qual);

/** Abre o relatório no programa que a pessoa usa. O caminho vai como argumento, nunca dentro de um comando. Em servidor de testes não há quem olhe. */
export function abreNoNavegador(arq, { plataforma = process.platform, env = process.env, roda = spawn } = {}) {
  if (env.CI) return false;
  const [qual, ...a] = plataforma === "win32" ? ["rundll32", "url.dll,FileProtocolHandler", arq] : [plataforma === "darwin" ? "open" : "xdg-open", arq];
  try { const p = roda(qual, a, { detached: true, stdio: "ignore" }); p.on("error", () => {}); p.unref(); return true; } catch { return false; }
}
