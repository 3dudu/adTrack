import { useEffect, useState } from 'react';
import { Row, Col, Card, Statistic, Table } from 'antd';
import { statsApi } from '../api';

export default function Dashboard() {
  const [attributionStats, setAttributionStats] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    statsApi.attribution().then(res => {
      setAttributionStats(res.data.data);
    }).finally(() => setLoading(false));
  }, []);

  const todayTotal = attributionStats?.daily_trend?.slice(-1)?.[0]?.count || 0;
  const totalAttributions = attributionStats?.total || 0;

  return (
    <div>
      <Row gutter={16} style={{ marginBottom: 16 }}>
        <Col span={6}>
          <Card><Statistic title="总归因次数" value={totalAttributions} loading={loading} /></Card>
        </Col>
        <Col span={6}>
          <Card><Statistic title="今日归因" value={todayTotal} loading={loading} /></Card>
        </Col>
        <Col span={6}>
          <Card><Statistic title="渠道数" value={attributionStats?.by_channel?.length || 0} loading={loading} /></Card>
        </Col>
        <Col span={6}>
          <Card><Statistic title="匹配方式" value={attributionStats?.by_match_type?.length || 0} loading={loading} suffix="种" /></Card>
        </Col>
      </Row>

      {attributionStats?.by_channel && (
        <Card title="按渠道归因分布" style={{ marginBottom: 16 }}>
          <Table
            dataSource={attributionStats.by_channel}
            rowKey="channel_id"
            columns={[
              { title: '渠道ID', dataIndex: 'channel_id', key: 'channel_id' },
              { title: '归因次数', dataIndex: 'count', key: 'count' },
            ]}
            pagination={false}
            size="small"
          />
        </Card>
      )}

      {attributionStats?.daily_trend && (
        <Card title="近30天归因趋势">
          <Table
            dataSource={attributionStats.daily_trend}
            rowKey="date"
            columns={[
              { title: '日期', dataIndex: 'date', key: 'date' },
              { title: '归因次数', dataIndex: 'count', key: 'count' },
            ]}
            pagination={false}
            size="small"
          />
        </Card>
      )}
    </div>
  );
}
