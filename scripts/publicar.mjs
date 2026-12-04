import { execSync } from "node:child_process";

const customMsg = process.argv.slice(2).join(" ").trim();
const commitMsg = customMsg || `Actualizacion KORTA (${new Date().toISOString().slice(0, 10)})`;

function run(cmd) {
  console.log(`\n▶ ${cmd}`);
  execSync(cmd, { stdio: "inherit" });
}

try {
  console.log("=== KORTA (By CJTP Systems) • Publicando a Producción ===");
  run("npm run build");
  run("git add .");
  try {
    run(`git commit -m "${commitMsg.replace(/"/g, "'")}"`);
  } catch {
    console.log("ℹ️ No hay cambios nuevos pendientes de commit.");
  }
  run("git push origin main");
  console.log("\n✅ ¡Publicado! Vercel actualizará korta-five.vercel.app en ~45 segundos.");
} catch {
  console.error("\n❌ Se detuvo la publicación para proteger producción.");
  process.exit(1);
}
