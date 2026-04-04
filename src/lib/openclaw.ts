import { execSync } from "child_process";

/**
 * Execute an OpenClaw agent command and return the output.
 * This uses the CLI approach (simpler than WebSocket for now).
 */
export function runOpenClawAgent(message: string): string {
  try {
    const result = execSync(
      `openclaw agent --message ${JSON.stringify(message)} --deliver`,
      {
        encoding: "utf-8",
        timeout: 120_000, // 2 minute timeout
        stdio: ["pipe", "pipe", "pipe"],
      }
    );
    return result.trim();
  } catch (error) {
    const err = error as { stderr?: string; message?: string };
    throw new Error(
      `OpenClaw command failed: ${err.stderr || err.message}`
    );
  }
}

/**
 * Run a gog CLI command for Gmail/Drive operations.
 */
export function runGogCommand(args: string): string {
  try {
    const result = execSync(`gog ${args}`, {
      encoding: "utf-8",
      timeout: 60_000,
      stdio: ["pipe", "pipe", "pipe"],
    });
    return result.trim();
  } catch (error) {
    const err = error as { stderr?: string; message?: string };
    throw new Error(`gog command failed: ${err.stderr || err.message}`);
  }
}

/**
 * Check if OpenClaw gateway is running.
 */
export function isGatewayRunning(): boolean {
  try {
    execSync("openclaw gateway call health", {
      encoding: "utf-8",
      timeout: 5_000,
      stdio: ["pipe", "pipe", "pipe"],
    });
    return true;
  } catch {
    return false;
  }
}
