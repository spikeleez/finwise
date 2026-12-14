#!/usr/bin/env node
/**
 * Sincroniza a versão do FinWise em:
 *   - package.json
 *   - src-tauri/tauri.conf.json
 *   - src-tauri/Cargo.toml
 *
 * Uso:
 *   node scripts/bump-version.mjs patch|minor|major|1.2.3 [--tag]
 */
import fs from "node:fs";
import path from "node:path";
import { execSync } from "node:child_process";

const root = path.resolve(import.meta.dirname, "..");
const pkgPath = path.join(root, "package.json");
const tauriConfPath = path.join(root, "src-tauri", "tauri.conf.json");
const cargoTomlPath = path.join(root, "src-tauri", "Cargo.toml");

const arg = process.argv[2];
const createTag = process.argv.includes("--tag");

if (!arg) {
  console.error("Uso: node scripts/bump-version.mjs <patch|minor|major|X.Y.Z> [--tag]");
  process.exit(1);
}

const pkg = JSON.parse(fs.readFileSync(pkgPath, "utf8"));
const current = pkg.version;
const [maj, min, pat] = current.split(".").map(Number);

let nextVersion = arg.replace(/^v/i, "");
if (arg === "patch" || arg === "hotfix") {
  nextVersion = `${maj}.${min}.${pat + 1}`;
} else if (arg === "minor") {
  nextVersion = `${maj}.${min + 1}.0`;
} else if (arg === "major") {
  nextVersion = `${maj + 1}.0.0`;
}

if (!/^\d+\.\d+\.\d+$/.test(nextVersion)) {
  console.error(`Versão inválida: "${nextVersion}". Use formato semântico X.Y.Z (ex: 1.0.1).`);
  process.exit(1);
}

// 1. package.json
pkg.version = nextVersion;
fs.writeFileSync(pkgPath, JSON.stringify(pkg, null, 2) + "\n", "utf8");

// 2. src-tauri/tauri.conf.json
const tauriConf = JSON.parse(fs.readFileSync(tauriConfPath, "utf8"));
tauriConf.version = nextVersion;
fs.writeFileSync(tauriConfPath, JSON.stringify(tauriConf, null, 2) + "\n", "utf8");

// 3. src-tauri/Cargo.toml (apenas o campo version dentro de [package])
const cargoRaw = fs.readFileSync(cargoTomlPath, "utf8");
const cargoUpdated = cargoRaw.replace(
  /^(\[package\][\s\S]*?^version\s*=\s*")([^"]+)(")/m,
  `$1${nextVersion}$3`
);
fs.writeFileSync(cargoTomlPath, cargoUpdated, "utf8");

console.log(`FinWise versão atualizada: ${current} -> ${nextVersion}`);

if (createTag) {
  const tag = `v${nextVersion}`;
  execSync("git add package.json src-tauri/tauri.conf.json src-tauri/Cargo.toml", {
    cwd: root,
    stdio: "inherit",
  });
  execSync(`git commit -m "chore(release): ${tag}"`, { cwd: root, stdio: "inherit" });
  execSync(`git tag -a ${tag} -m "FinWise ${tag}"`, { cwd: root, stdio: "inherit" });
  console.log(`\nTag ${tag} criada localmente!`);
  console.log(`Para publicar e disparar o auto-update agora, rode:\n  git push origin HEAD --follow-tags`);
}
