export const examples = [
  { label: "Hello world", code: 'echo "Hello from php-rs!", PHP_EOL;' },
  { label: "Arrays", code: 'echo array_sum([1, 2, 3, 4, 5]), PHP_EOL;' },
  { label: "JSON", code: 'echo json_encode(["engine" => "php-rs", "target" => "wasm"]), PHP_EOL;' },
];

export const exampleCommand = ({ code }) => `php-rs -r '${code}'`;

export const help = [
  "php-rs -r 'echo 2 + 2;'  Run PHP code",
  "echo 2 + 2;              Run PHP directly",
  "<?php echo 2 + 2;        Run a script from stdin",
  "clear                    Clear the terminal",
  "↑ / ↓                    Browse command history",
  "Shift + Enter            Insert a line break",
  "Ctrl + C                 Stop a running command",
].join("\n");

function tokenize(command) {
  const words = [];
  let word = "";
  let quote = null;
  let started = false;

  for (let index = 0; index < command.length; index += 1) {
    const char = command[index];
    const next = command[index + 1];
    if (char === "\\" && quote !== "'" && (!quote || ['"', '\\', '$', '`', "\n"].includes(next))) {
      if (next === undefined) throw new Error("Incomplete escape.");
      if (next !== "\n") {
        word += next;
        started = true;
      }
      index += 1;
    } else if (quote) {
      if (char === quote) quote = null;
      else word += char;
    } else if (char === "'" || char === '"') {
      quote = char;
      started = true;
    } else if (/\s/.test(char)) {
      if (started) words.push(word);
      word = "";
      started = false;
    } else {
      word += char;
      started = true;
    }
  }

  if (quote) throw new Error("Unclosed quote.");
  if (started) words.push(word);
  return words;
}

export function parseCommand(command) {
  const first = command.trimStart();
  if (first.startsWith("<?")) return { args: [], stdin: command };
  if (!/^(?:php-rs(?:-wasi)?|php)(?:\s|$)/.test(first)) return { args: ["-r", command] };

  const [, option, code, ...args] = tokenize(first);
  if (option !== "-r" || code === undefined) {
    throw new Error("Usage: php-rs -r 'PHP code' [--] [args …]");
  }
  return { args: ["-r", code, ...args] };
}
