export const examples = [
  { label: "Hello world", code: 'echo "Hello from php-rs!", PHP_EOL;' },
  { label: "Arrays", code: 'echo array_sum([1, 2, 3, 4, 5]), PHP_EOL;' },
  { label: "JSON", code: 'echo json_encode(["engine" => "php-rs", "target" => "wasm"]), PHP_EOL;' },
  {
    label: "Classes",
    code: String.raw`final readonly class LineItem {
    public function __construct(public int $cents, public int $quantity) {}

    public function subtotal(): int {
        return $this->cents * $this->quantity;
    }
}

$basket = [new LineItem(1299, 2), new LineItem(499, 3)];
$total = array_sum(array_map(fn (LineItem $item): int => $item->subtotal(), $basket));
printf("Order total: $%.2f\n", $total / 100);`,
  },
  {
    label: "Generators",
    code: `function fibonacci(int $count): Generator {
    [$a, $b] = [0, 1];
    for ($i = 0; $i < $count; $i++) {
        yield $a;
        [$a, $b] = [$b, $a + $b];
    }
}

echo implode(", ", iterator_to_array(fibonacci(10))), PHP_EOL;`,
  },
  {
    label: "Log parsing",
    code: String.raw`$lines = ["GET /docs 200", "POST /run 422", "GET /runtime 200"];
$pattern = "~^(?<method>[A-Z]+) (?<path>[^ ]+) (?<status>[0-9]{3})$~";

foreach ($lines as $line) {
    if (preg_match($pattern, $line, $match)) {
        printf("%s %s → %d\n", $match["method"], $match["path"], $match["status"]);
    }
}`,
  },
  {
    label: "Exceptions",
    code: String.raw`foreach (["{\"port\":8080}", "{broken"] as $input) {
    try {
        $config = json_decode($input, true, flags: JSON_THROW_ON_ERROR);
        echo "Port: ", $config["port"], PHP_EOL;
    } catch (JsonException $error) {
        echo "Invalid configuration: ", $error->getMessage(), PHP_EOL;
    }
}`,
  },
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
