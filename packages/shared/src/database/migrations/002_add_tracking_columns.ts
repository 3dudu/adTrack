import type { Knex } from 'knex';

export async function up(knex: Knex): Promise<void> {
  await knex.schema.alterTable('ad_tracking_events', (table) => {
    table.string('referrer', 2048);
    table.string('campaign_id', 255);
    table.string('os_version', 64);
    table.string('network_type', 32);
  });
}

export async function down(knex: Knex): Promise<void> {
  await knex.schema.alterTable('ad_tracking_events', (table) => {
    table.dropColumn('referrer');
    table.dropColumn('campaign_id');
    table.dropColumn('os_version');
    table.dropColumn('network_type');
  });
}
