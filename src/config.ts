const DEFAULT_MODEL = process.env.ASACOPILOT_MODEL ?? "claude-sonnet-4-6";

export interface Config {
  model: string;
  auditDbPath: string;
}

export function defaultConfig(): Config {
  return {
    model: DEFAULT_MODEL,
    auditDbPath: "./audit.db.json",
  };
}
