<?php
declare(strict_types=1);
if (PHP_SAPI !== 'cli') { http_response_code(404); exit; }
require_once __DIR__ . '/conexao.php';

try {
    $db = baborace_db();
    $lock = 'baborace:' . (getenv('BABORACE_DB_NAME') ?: 'baboracex') . ':migrations';
    $stmt = $db->prepare('SELECT GET_LOCK(?, 30)');
    $stmt->bind_param('s', $lock);
    $stmt->execute();
    if ((int)$stmt->get_result()->fetch_row()[0] !== 1) throw new RuntimeException('Não foi possível obter o lock de migração.');
    try {
        $db->query('CREATE TABLE IF NOT EXISTS schema_migrations (versao VARCHAR(100) PRIMARY KEY, checksum CHAR(64) NOT NULL, aplicada_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP) ENGINE=InnoDB');
        $files = glob(__DIR__ . '/../sql/migrations/*.sql');
        if (!$files) throw new RuntimeException('DDL das migrações não encontrado.');
        sort($files);
        foreach ($files as $file) {
            $version = basename($file);
            $checksum = hash_file('sha256', $file);
            $stmt = $db->prepare('SELECT checksum FROM schema_migrations WHERE versao = ?');
            $stmt->bind_param('s', $version);
            $stmt->execute();
            $old = $stmt->get_result()->fetch_assoc();
            if ($old) {
                if (!hash_equals($old['checksum'], $checksum)) throw new RuntimeException('DDL já aplicado foi alterado: ' . $version);
                continue;
            }
            $db->multi_query(file_get_contents($file));
            do { if ($result = $db->store_result()) $result->free(); } while ($db->more_results() && $db->next_result());
            $stmt = $db->prepare('INSERT INTO schema_migrations (versao, checksum) VALUES (?, ?)');
            $stmt->bind_param('ss', $version, $checksum);
            $stmt->execute();
            fwrite(STDOUT, 'Migração aplicada: ' . $version . PHP_EOL);
        }
        foreach (array_filter(array_map('trim', explode(',', getenv('BABORACE_ADMIN_EMAILS') ?: ''))) as $email) {
            $email = strtolower($email);
            if (!filter_var($email, FILTER_VALIDATE_EMAIL) || strlen($email) > 254) throw new RuntimeException('E-mail inválido no bootstrap administrativo.');
            // Existing users, roles and revocations are never overwritten by startup.
            $stmt = $db->prepare("INSERT IGNORE INTO admin_usuarios (email, papel) VALUES (?, 'admin')");
            $stmt->bind_param('s', $email);
            $stmt->execute();
        }
    } finally {
        $stmt = $db->prepare('SELECT RELEASE_LOCK(?)');
        $stmt->bind_param('s', $lock);
        $stmt->execute();
    }
} catch (Throwable $error) {
    fwrite(STDERR, 'Migração interrompida: ' . $error->getMessage() . PHP_EOL);
    exit(1);
}
