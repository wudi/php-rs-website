export const examples = [
  { filename: "hello.php", code: 'echo "Hello from php-rs!", PHP_EOL;' },
  { filename: "arrays.php", code: 'echo array_sum([1, 2, 3, 4, 5]), PHP_EOL;' },
  { filename: "json.php", code: 'echo json_encode(["engine" => "php-rs", "target" => "wasm"]), PHP_EOL;' },
  {
    filename: "classes.php",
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
    filename: "generators.php",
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
    filename: "logs.php",
    code: String.raw`$lines = ["GET /docs 200", "POST /run 422", "GET /runtime 200"];
$pattern = "~^(?<method>[A-Z]+) (?<path>[^ ]+) (?<status>[0-9]{3})$~";

foreach ($lines as $line) {
    if (preg_match($pattern, $line, $match)) {
        printf("%s %s → %d\n", $match["method"], $match["path"], $match["status"]);
    }
}`,
  },
  {
    filename: "exceptions.php",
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
