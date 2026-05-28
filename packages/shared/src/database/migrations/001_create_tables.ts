import type { Knex } from 'knex';

export async function up(knex: Knex): Promise<void> {
  // 1. games
  await knex.schema.createTable('games', (table) => {
    table.bigIncrements('id').primary();
    table.string('app_name', 255).notNullable();
    table.string('app_package_name', 255);
    table.string('app_store_id', 255);
    table.enu('platform', ['ios', 'android', 'all']).defaultTo('all');
    table.tinyint('status').defaultTo(1);
    table.datetime('created_at').defaultTo(knex.fn.now());
    table.datetime('updated_at').defaultTo(knex.fn.now());
  });

  // 2. ad_networks
  await knex.schema.createTable('ad_networks', (table) => {
    table.bigIncrements('id').primary();
    table.string('network_name', 255).notNullable();
    table.enu('network_type', ['facebook', 'google', 'tiktok', 'unity', 'applovin', 'custom']).notNullable();
    table.json('config');
    table.tinyint('status').defaultTo(1);
    table.datetime('created_at').defaultTo(knex.fn.now());
    table.datetime('updated_at').defaultTo(knex.fn.now());
  });

  // 3. tracking_channels
  await knex.schema.createTable('tracking_channels', (table) => {
    table.bigIncrements('id').primary();
    table.bigInteger('game_id').unsigned().notNullable().references('id').inTable('games').onDelete('CASCADE');
    table.bigInteger('network_id').unsigned().notNullable().references('id').inTable('ad_networks');
    table.string('channel_name', 255).notNullable();
    table.string('callback_url', 1024);
    table.string('campaign_id', 255);
    table.json('tracking_params');
    table.tinyint('status').defaultTo(1);
    table.datetime('created_at').defaultTo(knex.fn.now());
    table.datetime('updated_at').defaultTo(knex.fn.now());
    table.index('game_id');
    table.index('network_id');
  });

  // 4. ad_tracking_events
  await knex.schema.createTable('ad_tracking_events', (table) => {
    table.bigIncrements('id').primary();
    table.bigInteger('game_id').unsigned().notNullable().references('id').inTable('games').onDelete('CASCADE');
    table.bigInteger('channel_id').unsigned();
    table.enu('event_type', ['impression', 'click']).notNullable();
    table.string('device_idfa', 255);
    table.string('device_gaid', 255);
    table.string('device_oaid', 255);
    table.string('device_ip', 45);
    table.string('device_ua', 512);
    table.string('click_id', 255);
    table.string('callback', 1024);
    table.json('raw_data');
    table.datetime('reported_at').notNullable();
    table.datetime('created_at').defaultTo(knex.fn.now());
    table.index(['game_id', 'event_type', 'reported_at'], 'idx_event');
    table.index('device_idfa');
    table.index('device_gaid');
    table.index('device_oaid');
  });

  // 5. game_events
  await knex.schema.createTable('game_events', (table) => {
    table.bigIncrements('id').primary();
    table.bigInteger('game_id').unsigned().notNullable().references('id').inTable('games').onDelete('CASCADE');
    table.string('event_name', 255).notNullable();
    table.string('device_idfa', 255);
    table.string('device_gaid', 255);
    table.string('device_oaid', 255);
    table.string('device_ip', 45);
    table.string('user_id', 255);
    table.decimal('event_value', 15, 2);
    table.json('raw_data');
    table.datetime('occurred_at').notNullable();
    table.datetime('created_at').defaultTo(knex.fn.now());
    table.index(['game_id', 'event_name', 'occurred_at'], 'idx_event_game');
    table.index('device_idfa');
    table.index('device_gaid');
    table.index('device_oaid');
  });

  // 6. attribution_rules
  await knex.schema.createTable('attribution_rules', (table) => {
    table.bigIncrements('id').primary();
    table.bigInteger('game_id').unsigned().notNullable().references('id').inTable('games').onDelete('CASCADE');
    table.string('rule_name', 255).notNullable();
    table.string('algorithm', 100).notNullable().defaultTo('first-touch');
    table.json('algorithm_config');
    table.json('trigger_events').notNullable();
    table.integer('priority').defaultTo(0);
    table.tinyint('status').defaultTo(1);
    table.datetime('created_at').defaultTo(knex.fn.now());
    table.datetime('updated_at').defaultTo(knex.fn.now());
    table.index('algorithm');
  });

  // 7. attribution_accumulators
  await knex.schema.createTable('attribution_accumulators', (table) => {
    table.bigIncrements('id').primary();
    table.bigInteger('game_id').unsigned().notNullable();
    table.bigInteger('rule_id').unsigned().notNullable();
    table.string('device_idfa', 255);
    table.string('device_gaid', 255);
    table.string('device_oaid', 255);
    table.string('event_name', 255).notNullable();
    table.integer('event_count').unsigned().defaultTo(0);
    table.decimal('event_sum', 20, 2).defaultTo(0);
    table.datetime('window_start').notNullable();
    table.datetime('window_end').notNullable();
    table.tinyint('threshold_met').defaultTo(0);
    table.tinyint('attributed').defaultTo(0);
    table.datetime('created_at').defaultTo(knex.fn.now());
    table.datetime('updated_at').defaultTo(knex.fn.now());
    table.unique(['game_id', 'rule_id', 'device_idfa', 'device_gaid', 'device_oaid', 'event_name', 'window_start'], 'uk_window');
    table.index(['game_id', 'rule_id', 'threshold_met', 'attributed'], 'idx_threshold');
  });

  // 8. attribution_results
  await knex.schema.createTable('attribution_results', (table) => {
    table.bigIncrements('id').primary();
    table.bigInteger('game_id').unsigned().notNullable();
    table.bigInteger('channel_id').unsigned();
    table.bigInteger('rule_id').unsigned().notNullable();
    table.enu('match_type', ['click', 'impression']).notNullable();
    table.string('match_field', 50).notNullable();
    table.bigInteger('tracking_event_id').unsigned().notNullable();
    table.bigInteger('trigger_event_id').unsigned().notNullable();
    table.json('accumulation_snapshot');
    table.enu('callback_status', ['pending', 'sent', 'failed']).defaultTo('pending');
    table.string('callback_url', 1024);
    table.text('callback_response');
    table.datetime('callback_sent_at');
    table.datetime('created_at').defaultTo(knex.fn.now());
    table.index(['game_id', 'callback_status'], 'idx_game_callback');
    table.index(['game_id', 'rule_id', 'match_field'], 'idx_rule_device');
    table.index('created_at', 'idx_created');
  });
}

export async function down(knex: Knex): Promise<void> {
  await knex.schema.dropTableIfExists('attribution_results');
  await knex.schema.dropTableIfExists('attribution_accumulators');
  await knex.schema.dropTableIfExists('attribution_rules');
  await knex.schema.dropTableIfExists('game_events');
  await knex.schema.dropTableIfExists('ad_tracking_events');
  await knex.schema.dropTableIfExists('tracking_channels');
  await knex.schema.dropTableIfExists('ad_networks');
  await knex.schema.dropTableIfExists('games');
}
