export type LoginResult = "success" | "refused" | "service" | "network";

export const loginResults: [LoginResult, string][] = [
  ["success", "Success"],
  ["refused", "Credentials refused"],
  ["service", "Service failure"],
  ["network", "Connection failure"],
];
