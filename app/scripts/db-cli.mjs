import {
  applyPendingMigrations,
  createDirectClient,
  getMigrationStatus,
  loadAppEnv,
  maskDatabaseUrl,
  parseEnvFlag,
  resolveDatabaseConfig,
  resolveEnvFilename,
  verifyRlsIsolation,
} from './db-lib.mjs';

async function main() {
  const args = process.argv.slice(2);
  const envName = parseEnvFlag(args);
  const positional = args.filter((arg) => !arg.startsWith('--'));
  const command = positional[0] ?? 'status';

  if (!['status', 'up', 'verify-rls'].includes(command)) {
    throw new Error(
      `Comando inválido: ${command}. Use: status | up | verify-rls [--env=dev|staging|test|production]`,
    );
  }

  const filename = resolveEnvFilename(envName);
  const loadedEnvPath = loadAppEnv(process.cwd(), envName);
  const config = resolveDatabaseConfig(process.env, filename);
  const client = createDirectClient(config.directUrl);

  console.log(
    `env: ${envName} (${loadedEnvPath ? `${filename} carregado` : 'variáveis do processo'})`,
  );
  console.log(`target: ${maskDatabaseUrl(config.directUrl)}`);

  await client.connect();
  try {
    if (command === 'status') {
      const status = await getMigrationStatus(client);
      console.log(`postgres: ${status.serverVersion}`);
      console.log(`user: ${status.currentUser}`);
      console.log(`role myfitpenpal_app: ${status.appRoleExists ? 'OK' : 'ausente'}`);
      console.log(
        `food_catalog: ${status.catalogCount === null ? 'tabela ausente' : `${status.catalogCount} itens`}`,
      );
      console.log(
        `aplicadas (${status.applied.length}): ${status.applied.map((m) => m.filename).join(', ') || 'nenhuma'}`,
      );
      console.log(
        `pendentes (${status.pending.length}): ${status.pending.map((m) => m.filename).join(', ') || 'nenhuma'}`,
      );
      if (status.checksumMismatches.length > 0) {
        console.error(`checksum mismatch:\n${status.checksumMismatches.join('\n')}`);
        process.exitCode = 1;
      }
      return;
    }

    if (command === 'up') {
      const result = await applyPendingMigrations(client);
      console.log(`já aplicadas: ${result.alreadyAppliedCount}`);
      console.log(
        `aplicadas agora (${result.appliedNow.length}): ${result.appliedNow.join(', ') || 'nenhuma (idempotente)'}`,
      );
      return;
    }

    const rls = await verifyRlsIsolation(client);
    for (const check of rls.checks) {
      console.log(`${check.passed ? 'PASS' : 'FAIL'} ${check.name} (${check.detail})`);
    }
    if (!rls.passed) {
      process.exitCode = 1;
    }
  } finally {
    await client.end();
  }
}

main().catch((err) => {
  const message = err instanceof Error ? err.message : String(err);
  console.error(`erro: ${message}`);
  process.exit(1);
});
