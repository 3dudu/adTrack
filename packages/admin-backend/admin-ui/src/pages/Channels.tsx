import { useEffect, useState } from 'react';
import { Table, Button, Modal, Form, Input, Select, message, Popconfirm, Tag, Space, Tooltip } from 'antd';
import { PlusOutlined, CopyOutlined, KeyOutlined } from '@ant-design/icons';
import { channelApi, gameApi, networkApi } from '../api';

const PROTOCOL_LABELS: Record<string, string> = {
  get: '标准 GET',
  srn_petalads: '鲸鸿动能 SRN',
};

export default function Channels() {
  const [data, setData] = useState<any[]>([]);
  const [games, setGames] = useState<any[]>([]);
  const [networks, setNetworks] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<any>(null);
  const [newApiKey, setNewApiKey] = useState<string | null>(null);
  const [form] = Form.useForm();

  const fetch = async () => {
    setLoading(true);
    try {
      const [ch, g, n] = await Promise.all([
        channelApi.list(),
        gameApi.list(),
        networkApi.list(),
      ]);
      setData(ch.data.data || []);
      setGames(g.data.data || []);
      setNetworks(n.data.data || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetch(); }, []);

  const resolveProtocol = (record: any): string => {
    const network = networks.find((n: any) => n.id === record.network_id);
    if (!network?.config) return 'get';
    const cfg = typeof network.config === 'string' ? JSON.parse(network.config) : network.config;
    return cfg.callback_protocol || 'get';
  };

  const copyApiKey = (key: string) => {
    navigator.clipboard.writeText(key).then(() => message.success('已复制 API Key'));
  };

  const buildMonitorUrl = (record: any) => {
    const proto = resolveProtocol(record);
    const host = window.location.hostname;
    const port = 4001;
    const protocol = proto === 'srn_petalads' ? 'impression' : 'click';
    return `http://${host}:${port}/api/v1/track/${protocol}?api_key=${record.api_key}`;
  };

  const handleSave = async () => {
    const values = await form.validateFields();
    if (editing) {
      await channelApi.update(editing.id, values);
      message.success('已更新');
    } else {
      const res = await channelApi.create(values);
      setNewApiKey(res.data.data?.api_key || null);
      message.success('渠道已创建，请保存 API Key');
    }
    setModalOpen(false);
    setEditing(null);
    form.resetFields();
    fetch();
  };

  const handleDelete = async (id: number) => {
    await channelApi.delete(id);
    message.success('已删除');
    fetch();
  };

  const openModal = (record?: any) => {
    setNewApiKey(null);
    if (record) {
      setEditing(record);
      form.setFieldsValue(record);
    } else {
      setEditing(null);
      form.resetFields();
    }
    setModalOpen(true);
  };

  const columns = [
    { title: 'ID', dataIndex: 'id', width: 60 },
    { title: '渠道名称', dataIndex: 'channel_name' },
    { title: '所属游戏', dataIndex: 'game_name' },
    { title: '所属媒体', dataIndex: 'network_name' },
    {
      title: '回报协议',
      key: 'protocol',
      render: (_: any, r: any) => <Tag>{PROTOCOL_LABELS[resolveProtocol(r)] || '标准 GET'}</Tag>,
    },
    {
      title: 'API Key / 监测链接',
      key: 'api_key',
      width: 300,
      render: (_: any, r: any) =>
        r.api_key ? (
          <Space direction="vertical" size={2} style={{ fontSize: 12 }}>
            <Space>
              <KeyOutlined style={{ color: '#999' }} />
              <code style={{ fontSize: 11 }}>{r.api_key}</code>
              <Tooltip title="复制 API Key">
                <CopyOutlined style={{ cursor: 'pointer', color: '#1677ff' }} onClick={() => copyApiKey(r.api_key)} />
              </Tooltip>
            </Space>
            <span style={{ color: '#999', fontSize: 11 }}>{buildMonitorUrl(r)}</span>
          </Space>
        ) : (
          <Tag color="orange">未生成</Tag>
        ),
    },
    { title: '状态', dataIndex: 'status', render: (s: number) => (s === 1 ? '启用' : '禁用'), width: 60 },
    {
      title: '操作',
      width: 120,
      render: (_: any, record: any) => (
        <Space>
          <a onClick={() => openModal(record)}>编辑</a>
          <Popconfirm title="确认删除?" onConfirm={() => handleDelete(record.id)}>
            <a style={{ color: 'red' }}>删除</a>
          </Popconfirm>
        </Space>
      ),
    },
  ];

  return (
    <div>
      <div style={{ marginBottom: 16 }}>
        <Button type="primary" icon={<PlusOutlined />} onClick={() => openModal()}>新增渠道</Button>
      </div>

      {newApiKey && (
        <div style={{ marginBottom: 16, padding: 16, background: '#f6ffed', border: '1px solid #b7eb8f', borderRadius: 6 }}>
          <strong>渠道已创建，请保存 API Key（创建后不再完整显示）：</strong>
          <div style={{ marginTop: 8, display: 'flex', gap: 8, alignItems: 'center' }}>
            <code style={{ fontSize: 14, background: '#fff', padding: '4px 8px', borderRadius: 4 }}>{newApiKey}</code>
            <Button size="small" icon={<CopyOutlined />} onClick={() => copyApiKey(newApiKey!)}>复制</Button>
          </div>
        </div>
      )}

      <Table dataSource={data} columns={columns} rowKey="id" loading={loading} pagination={false} />

      <Modal title={editing ? '编辑渠道' : '新增渠道'} open={modalOpen} onOk={handleSave} onCancel={() => { setModalOpen(false); setEditing(null); }} width={600}>
        <Form form={form} layout="vertical">
          <Form.Item name="game_id" label="关联游戏" rules={[{ required: true }]}>
            <Select options={games.map((g: any) => ({ label: g.app_name, value: g.id }))} />
          </Form.Item>
          <Form.Item name="network_id" label="关联媒体" rules={[{ required: true }]}>
            <Select
              options={networks.map((n: any) => ({ label: n.network_name, value: n.id }))}
              onChange={() => form.setFieldValue('callback_url', undefined)}
            />
          </Form.Item>
          <Form.Item name="channel_name" label="渠道名称" rules={[{ required: true }]}>
            <Input />
          </Form.Item>
          <Form.Item name="callback_url" label="归因回传地址">
            <Input placeholder={editing ? '留空不修改' : '非 SRN 媒体使用'} />
          </Form.Item>
          <Form.Item name="campaign_id" label="媒体活动ID">
            <Input />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
}
