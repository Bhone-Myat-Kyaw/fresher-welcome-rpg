import { spawn } from "node:child_process";

const npmCommand = process.platform === "win32" ? "npm.cmd" : "npm";
const workspaces = [
  { name: "api", args: ["run", "dev", "-w", "@fresher/api"] },
  { name: "web", args: ["run", "dev", "-w", "@fresher/web"] },
];

let shuttingDown = false;

const children = workspaces.map(({ name, args }) => {
  const child = spawn(npmCommand, args, {
    stdio: "inherit",
    env: process.env,
  });

  child.on("error", (error) => {
    console.error(`[dev] failed to start ${name}:`, error.message);
    shutdown(1);
  });

  child.on("exit", (code, signal) => {
    if (shuttingDown) return;
    if (signal) {
      console.error(`[dev] ${name} exited with signal ${signal}`);
    } else if (code !== 0) {
      console.error(`[dev] ${name} exited with code ${code}`);
    }
    shutdown(code ?? 0);
  });

  return child;
});

function shutdown(exitCode) {
  if (shuttingDown) return;
  shuttingDown = true;

  for (const child of children) {
    if (child.exitCode === null && child.signalCode === null) {
      child.kill("SIGTERM");
    }
  }

  const forceExit = setTimeout(() => {
    for (const child of children) {
      if (child.exitCode === null && child.signalCode === null) {
        child.kill("SIGKILL");
      }
    }
    process.exit(exitCode);
  }, 5000);
  forceExit.unref();

  let remaining = children.length;
  for (const child of children) {
    if (child.exitCode !== null || child.signalCode !== null) {
      remaining -= 1;
      continue;
    }
    child.once("exit", () => {
      remaining -= 1;
      if (remaining === 0) process.exit(exitCode);
    });
  }
  if (remaining === 0) process.exit(exitCode);
}

for (const signal of ["SIGINT", "SIGTERM"]) {
  process.on(signal, () => shutdown(0));
}
