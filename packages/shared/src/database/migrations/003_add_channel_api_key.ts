import type { Knex } from 'knex';

export async function up(knex: Knex): Promise<void> {
  await knex.schema.alterTable('tracking_channels', (table) => {
    table.string('api_key', 64).unique().index();
  });
}

export async function down(knex: Knex): Promise<void> {
  await knex.schema.alterTable('tracking_channels', (table) => {
    table.dropColumn('api_key');
  });
}
