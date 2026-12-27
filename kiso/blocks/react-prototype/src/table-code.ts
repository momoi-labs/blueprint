export const tableOptions = {
  density: ["compact", "comfortable", "spacious"],
  frame: ["default", "none"],
  header: ["tinted", "plain"],
} as const;

export function tableCode(sample: string, options: Record<string, string> = {}) {
  return Object.keys(tableOptions).reduce((code, name) => {
    const value = options[name];
    return value ? code.replace(new RegExp(`(^  ${name} = )"[^"]*"`, "m"), `$1"${value}"`) : code;
  }, sample);
}
