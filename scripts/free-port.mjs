// Frees TCP port 3000 before `next dev` starts, so a single dev server always
// owns :3000 instead of Next.js silently falling back to :3001. Multiple dev
// servers cause two problems: doubled Prisma connections (Supabase caps the
// session pooler at 15) and stale Server Action IDs (each build gets its own
// action manifest, so a tab loaded from the other server 404s on every action).
import { execSync } from "node:child_process";

const PORT = Number(process.env.PORT ?? 3000);

function run(cmd) {
  try {
    return execSync(cmd, { stdio: ["ignore", "pipe", "ignore"] }).toString();
  } catch {
    return "";
  }
}

function pidsOnPort(port) {
  if (process.platform === "win32") {
    return [
      ...new Set(
        run("netstat -ano -p tcp")
          .split(/\r?\n/)
          .filter((line) => new RegExp(`:${port}\\s`).test(line) && /LISTENING/i.test(line))
          .map((line) => line.trim().split(/\s+/).pop())
          .filter((pid) => pid && pid !== "0"),
      ),
    ];
  }
  return run(`lsof -ti tcp:${port}`)
    .split(/\s+/)
    .filter(Boolean);
}

const pids = pidsOnPort(PORT);
if (pids.length === 0) {
  console.log(`port ${PORT} is free`);
} else {
  for (const pid of pids) {
    try {
      if (process.platform === "win32") execSync(`taskkill /F /PID ${pid}`, { stdio: "ignore" });
      else process.kill(Number(pid), "SIGKILL");
      console.log(`freed port ${PORT} (killed pid ${pid})`);
    } catch {
      console.log(`could not free port ${PORT} (pid ${pid}) — may need elevated permissions`);
    }
  }
}
