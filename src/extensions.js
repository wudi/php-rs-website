// Native CLI module inventory from the default macOS (Apple Silicon) build.
export const defaultExtensions = [
  "bcmath", "bz2", "calendar", "Core", "ctype", "curl", "date",
  "dba", "dom", "exif", "FFI", "fileinfo", "filter", "ftp",
  "gd", "gettext", "gmp", "hash", "iconv", "intl", "json",
  "ldap", "lexbor", "libxml", "mbstring", "mysqli", "mysqlnd", "odbc",
  "OPcache", "openssl", "pcntl", "pcre", "PDO", "pdo_dblib", "pdo_mysql",
  "PDO_ODBC", "pdo_pgsql", "pdo_sqlite", "pgsql", "Phar", "posix", "random",
  "readline", "Reflection", "session", "shmop", "SimpleXML", "snmp", "soap",
  "sockets", "sodium", "SPL", "sqlite3", "standard", "sysvmsg", "sysvsem",
  "sysvshm", "tidy", "tokenizer", "uri", "xml", "xmlreader", "xmlwriter",
  "xsl", "zip", "zlib",
];

export const optionalExtensions = [
  { name: "ev", feature: "ext-ev" },
  { name: "memcached", feature: "ext-memcached" },
  { name: "parallel", feature: "ext-parallel" },
  { name: "redis", feature: "ext-redis" },
  { name: "yaml", feature: "ext-yaml" },
];
