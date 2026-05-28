import { useEffect, useState } from 'react';
import { Table, Tag, Select, Card } from 'antd';
import { resultApi, gameApi } from '../api';

export default function AttributionResults() {
  const [data, setData] = useState([]);
  const [games, setGames] = useState([]);
  const [loading, setLoading] = useState(false);
  const [gameFilter, setGameFilter] = useState<number | undefined>();

  const fetch = async () => {
    setLoading(true);
    try {
      const params: any = {};
      if (gameFilter) params.game_id = gameFilter;
      const [res, gameRes] = await Promise.all([
        resultApi.query(params),
        gameApi.list(),
      ]);
      setData(res.data.data?.items || []);
      setGames(gameRes.data.data || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetch(); }, [gameFilter]);

  const callbackStatusMap: Record<string, { color: string; text: string }> = {
    pending: { color: 'orange', text: '待回传' },
    sent: { color: 'green', text: '已回传' },
    failed: { color: 'red', text: '回传失败' },
  };

  const columns = [
    { title: 'ID', dataIndex: 'id', width: 80 },
    { title: '游戏', dataIndex: 'game_name' },
    { title: '匹配方式', dataIndex: 'match_type', render: (t: string) => t === 'click' ? <Tag color="blue">点击</Tag> : <Tag color="cyan">展示</Tag> },
    { title: '匹配字段', dataIndex: 'match_field' },
    {
      title: '回传状态', dataIndex: 'callback_status',
      render: (s: string) => {
        const m = callbackStatusMap[s] || { color: 'default', text: s };
        return <Tag color={m.color}>{m.text}</Tag>;
      },
    },
    { title: '创建时间', dataIndex: 'created_at', render: (t: string) => t ? new Date(t).toLocaleString() : '-' },
  ];

  return (
    <div>
      <Card title="归因结果查询" style={{ marginBottom: 16 }}>
        <Select
          allowClear
          placeholder="按游戏筛选"
          style={{ width: 200 }}
          value={gameFilter}
          onChange={setGameFilter}
          options={games.map((g: any) => ({ label: g.app_name, value: g.id }))}
        />
      </Card>
      <Table dataSource={data} columns={columns} rowKey="id" loading={loading} />
    </div>
  );
}
