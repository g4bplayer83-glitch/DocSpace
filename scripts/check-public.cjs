"use strict";
const { execFileSync } = require("node:child_process");
function isPrivate(name) {
  const path = name.replaceAll("\\", "/");
  return /(^|\/)(data|uploads|node_modules|storage|backups?|logs|\.ssh|\.aws)\//i.test(path)
    || (/(^|\/)\.env($|\.)/i.test(path) && path !== ".env.example")
    || /\.(pem|key|p12|pfx|sqlite\d*|db|apk|bak|log|zip|sql|dump|7z|tar|gz|jks)$/i.test(path)
    || /(^|\/)(accounts|profiles|chat_history|dm_history|channel_histories|credentials|service[-_]?account[^/]*|[^/]*firebase-adminsdk[^/]*)\.json$/i.test(path)
    || /(^|\/)(id_rsa|id_ed25519|\.npmrc|\.netrc)$/i.test(path);
}
module.exports = { isPrivate };
if (require.main === module) {
  const names = execFileSync("git", ["ls-files", "-z"], { encoding: "utf8" }).split("\0");
  const blocked = names.filter(isPrivate);
  if (blocked.length) {
    console.error("Fichiers locaux suivis par Git (%d). Vérifiez votre index avant publication.", blocked.length);
    process.exitCode = 1;
  }
}
