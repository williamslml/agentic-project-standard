// Lo que comparten los hooks: leer la entrada, guardar el estado de la sesión y responder a Claude Code.

const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");

function input() {
  try {
    return JSON.parse(fs.readFileSync(0, "utf8") || "{}");
  } catch {
    return {};
  }
}

function stateFile(sessionId) {
  return path.join(os.tmpdir(), "aps-hooks", `${String(sessionId || "sin-sesion").replace(/[^\w-]/g, "")}.json`);
}

function loadState(sessionId) {
  try {
    return JSON.parse(fs.readFileSync(stateFile(sessionId), "utf8"));
  } catch {
    return {};
  }
}

function saveState(sessionId, state) {
  const file = stateFile(sessionId);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, JSON.stringify(state));
}

// El texto del último mensaje del asistente en la transcripción, si se puede leer.
function lastAssistantText(transcriptPath) {
  let lines;
  try {
    lines = fs.readFileSync(transcriptPath, "utf8").trim().split("\n");
  } catch {
    return "";
  }
  for (let i = lines.length - 1; i >= 0; i--) {
    let entry;
    try {
      entry = JSON.parse(lines[i]);
    } catch {
      continue;
    }
    if (entry.type === "user" && typeof entry.message?.content === "string") return "";
    if (entry.type !== "assistant") continue;
    const text = (entry.message?.content || [])
      .filter((c) => c.type === "text")
      .map((c) => c.text)
      .join("\n");
    if (text.trim()) return text;
  }
  return "";
}

function deny(reason) {
  process.stdout.write(
    JSON.stringify({
      hookSpecificOutput: { hookEventName: "PreToolUse", permissionDecision: "deny", permissionDecisionReason: reason },
    }),
  );
  process.exit(0);
}

function block(reason) {
  process.stdout.write(JSON.stringify({ decision: "block", reason }));
  process.exit(0);
}

module.exports = { input, loadState, saveState, lastAssistantText, deny, block };
