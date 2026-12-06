// Native CLI module inventory from the default macOS (Apple Silicon) build.
export const defaultExtensions = [
  "bcmath", "bz2", "calendar", "Core", "ctype", "curl", "date",
  "dba", "dom", "exif", "FFI", "fileinfo", "filter", "ftp",
  "gd", "gettext", "gmp", "hash", "iconv", "intl", "json",
  "ldap", "lexbor", "libxml", "mbstring", "mysqli", "mysqlnd", "odbc",
  "openssl", "pcntl", "pcre", "PDO", "pdo_dblib", "pdo_mysql",
  "PDO_ODBC", "pdo_pgsql", "pdo_sqlite", "pgsql", "Phar", "posix", "random",
  "readline", "Reflection", "session", "shmop", "SimpleXML", "snmp", "soap",
  "sockets", "sodium", "SPL", "sqlite3", "standard", "sysvmsg", "sysvsem",
  "sysvshm", "tidy", "tokenizer", "uri", "xml", "xmlreader", "xmlwriter",
  "xsl", "Zend OPcache", "zip", "zlib",
];

export const optionalExtensions = [
  { name: "ev", feature: "ext-ev" },
  { name: "igbinary", feature: "ext-redis-igbinary" },
  { name: "imap", feature: "ext-imap" },
  { name: "memcached", feature: "ext-memcached" },
  { name: "mongodb", feature: "ext-mongodb" },
  { name: "msgpack", feature: "ext-redis-msgpack" },
  { name: "parallel", feature: "ext-parallel" },
  { name: "pcov", feature: "ext-pcov" },
  { name: "pdo_sqlsrv", feature: "ext-pdo-sqlsrv" },
  { name: "redis", feature: "ext-redis" },
  { name: "sqlsrv", feature: "ext-sqlsrv" },
  { name: "xdebug", feature: "ext-xdebug" },
  { name: "yaml", feature: "ext-yaml" },
];
