import { useEffect, useState } from 'react';
import { Row, Col, Card, Statistic, Table, Select } from 'antd';
import { statsApi, gameApi } from '../api';

export default function Stats() {
  const [attributionStats, setAttributionStats] = useState<any>(null);
  const [eventStats, setEventStats] = useState<any>(null);
  const [games, setGames] = useState([]);
  const [gameFilter, setGameFilter] = useState<number | undefined>();
  const [loading, setLoading] = useState(false);

  const fetch = async () => {
    setLoading(true);
    try {
      const params: any = {};
      if (gameFilter) params.game_id = gameFilter;
      const [attr, evt, gameRes] = await Promise.all([
        statsApi.attribution(params),
        statsApi.events(params),
        gameApi.list(),
      ]);
      setAttributionStats(attr.data.data);
      setEventStats(evt.data.data);
      setGames(gameRes.data.data || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetch(); }, [gameFilter]);

  return (
    <div>
      <Card style={{ marginBottom: 16 }}>
        <Select
          allowClear
          placeholder="按游戏筛选"
          style={{ width: 200 }}
          value={gameFilter}
          onChange={setGameFilter}
          options={games.map((g: any) => ({ label: g.app_name, value: g.id }))}
        />
      </Card>

      <Row gutter={16} style={{ marginBottom: 16 }}>
        <Col span={8}>
          <Card><Statistic title="总归因次数" value={attributionStats?.total || 0} loading={loading} /></Card>
        </Col>
        <Col span={8}>
          <Card><Statistic title="总事件数" value={eventStats?.total || 0} loading={loading} /></Card>
        </Col>
      </Row>

      <Row gutter={16}>
        <Col span={12}>
          <Card title="各渠道归因分布" style={{ marginBottom: 16 }}>
            <Table dataSource={attributionStats?.by_channel || []} rowKey="channel_id"
              columns={[
                { title: '渠道ID', dataIndex: 'channel_id' },
                { title: '归因次数', dataIndex: 'count' },
              ]}
              pagination={false} size="small" loading={loading} />
          </Card>
        </Col>
        <Col span={12}>
          <Card title="事件分布" style={{ marginBottom: 16 }}>
            <Table dataSource={eventStats?.by_event_name || []} rowKey="event_name"
              columns={[
                { title: '事件名', dataIndex: 'event_name' },
                { title: '次数', dataIndex: 'count' },
              ]}
              pagination={false} size="small" loading={loading} />
          </Card>
        </Col>
      </Row>

      <Row gutter={16}>
        <Col span={12}>
          <Card title="归因趋势（近30天）" style={{ marginBottom: 16 }}>
            <Table dataSource={attributionStats?.daily_trend || []} rowKey="date"
              columns={[
                { title: '日期', dataIndex: 'date' },
                { title: '归因次数', dataIndex: 'count' },
              ]}
              pagination={false} size="small" loading={loading} />
          </Card>
        </Col>
      </Row>
    </div>
  );
}
